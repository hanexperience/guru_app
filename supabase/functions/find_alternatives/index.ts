 import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
 import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
 // FIX: We no longer need the broken fuzzy score, but we keep parseUnitSize
 import { parseUnitSize } from '../shared/string_helpers.ts';

 const corsHeaders = {
   'Access-Control-Allow-Origin': '*',
   'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
 };

 // FIX: A new, reliable function to calculate string similarity score (0-100)
 const calculateLevenshteinScore = (a: string, b: string): number => {
   if (!a || !b) return 0;
   a = a.toLowerCase();
   b = b.toLowerCase();

   const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));
   for (let i = 0; i <= a.length; i++) { matrix[0][i] = i; }
   for (let j = 0; j <= b.length; j++) { matrix[j][0] = j; }

   for (let j = 1; j <= b.length; j++) {
     for (let i = 1; i <= a.length; i++) {
       const cost = a[i - 1] === b[j - 1] ? 0 : 1;
       matrix[j][i] = Math.min(
         matrix[j][i - 1] + 1,
         matrix[j - 1][i] + 1,
         matrix[j - 1][i - 1] + cost
       );
     }
   }

   const distance = matrix[b.length][a.length];
   const maxLength = Math.max(a.length, b.length);
   if (maxLength === 0) return 100;
   
   const similarity = (1 - distance / maxLength) * 100;
   return Math.round(similarity);
 };


 serve(async (req) => {
   if (req.method === 'OPTIONS') {
     return new Response('ok', { headers: corsHeaders });
   }

   try {
     const data = await req.json();
     if (!data || !data.items) {
       return new Response(JSON.stringify({ error: "Invalid request body: missing 'items'" }), { status: 400, headers: corsHeaders });
     }

     const { items: rawItems, storeFilter = 'all' } = data;
     
     const supabase = createClient(
       Deno.env.get('SUPABASE_URL') ?? '',
       Deno.env.get('SUPABASE_ANON_KEY') ?? ''
     );

     const alternativesMap = {};

     for (const rawItem of rawItems) {
       const rawKey = rawItem.id;
       const sku = rawItem.woolworths_product_id || rawItem.coles_product_id;
       
       const { data: productData, error: productError } = await supabase
         .from('grocery_products')
         .select('id, product_id, product_name, brand, store, price, image_url')
         .or(`id.eq.${rawKey},product_id.eq.${sku}`)
         .limit(1);

       if (productError || !productData || productData.length === 0) {
         alternativesMap[rawKey] = [];
         continue;
       }

       const prod = productData[0];
       const prodId = prod.id;
       const name = prod.product_name;
       const brand = prod.brand;
       const originalUnit = parseUnitSize(name);

       const { data: catData, error: catError } = await supabase
         .from('product_category_assignments')
         .select('categories!inner(id, level, parent_id)')
         .eq('product_id', prodId)
         .order('level', { ascending: false, foreignTable: 'categories' })
         .limit(1)
         .single();

       const cat = catData?.categories;
       if (catError || !cat) {
         alternativesMap[rawKey] = [];
         continue;
       }
       
       const categoryIdsToSearch = [cat.id];
       if (cat.parent_id) {
         categoryIdsToSearch.push(cat.parent_id);
       }

       const { data: assignments, error: assignmentsError } = await supabase
         .from('product_category_assignments')
         .select('product_id')
         .in('category_id', categoryIdsToSearch);

       if (assignmentsError) throw assignmentsError;
       
       const siblingIds = [...new Set(assignments.map(a => a.product_id))].filter(id => id !== prodId);

       if (siblingIds.length === 0) {
         alternativesMap[rawKey] = [];
         continue;
       }
       
       let { data: sibsData, error: sibsError } = await supabase
         .from('grocery_products')
         .select('id, product_name, product_id, store, image_url, brand, price')
         .in('id', siblingIds)
        .gt('price', 0); // FIX: Exclude items with a price of 0 or less.
       
       if (sibsError) throw sibsError;
       if (!sibsData) sibsData = [];

       if (storeFilter !== 'all') {
         sibsData = sibsData.filter(s => s.store === storeFilter);
       }

       const candidates = [];
       for (const alt of sibsData) {
         const altName = alt.product_name || '';
         const altUnit = parseUnitSize(altName);

         if (originalUnit && altUnit) {
           if (altUnit[1] !== originalUnit[1] || Math.abs(altUnit[0] - originalUnit[0]) / originalUnit[0] > 1.0) {
             continue;
           }
         }
         
         // FIX: Use our new, reliable scoring function
         const score = calculateLevenshteinScore(name, altName);

         if (score < 50) continue;
         
         candidates.push({
           ...alt,
           matchScore: score,
           isSameBrand: (brand && alt.brand === brand),
         });
       }
       
       const sortedCandidates = candidates.sort((a, b) => {
         const adjustedScoreA = a.matchScore + (a.isSameBrand ? 15 : 0);
         const adjustedScoreB = b.matchScore + (b.isSameBrand ? 15 : 0);

         if (adjustedScoreB !== adjustedScoreA) {
             return adjustedScoreB - adjustedScoreA;
         }
         return (a.price || Infinity) - (b.price || Infinity);
       });

       const formattedAlternatives = sortedCandidates.slice(0, 10).map(p => ({
         id: p.id,
         item_name: p.product_name,
         price: p.price,
         store: p.store,
         vendor: p.store,
         brand: p.brand,
         image_url: p.image_url,
         matchScore: p.matchScore,
         unitSize: parseUnitSize(p.product_name)?.[0],
         unitType: parseUnitSize(p.product_name)?.[1],
         woolworths_product_id: p.store === 'woolworths' ? p.product_id : null,
         coles_product_id: p.store === 'coles' ? p.product_id : null,
         category: 'Alternatives',
         prices: {
           woolworths: p.store === 'woolworths' ? [{ price: p.price, source: 'woolworths' }] : [],
           coles: p.store === 'coles' ? [{ price: p.price, source: 'coles' }] : []
         }
       }));

       alternativesMap[rawKey] = formattedAlternatives;
     }

     return new Response(JSON.stringify({ alternatives: alternativesMap }), {
       status: 200,
       headers: { ...corsHeaders, 'Content-Type': 'application/json' },
     });

   } catch (err: any) {
     console.error("Error in find_alternatives_refined:", err);
     return new Response(JSON.stringify({ error: `An internal server error occurred: ${err.message}` }), {
       status: 500,
       headers: { ...corsHeaders, 'Content-Type': 'application/json' },
     });
   }
 });
