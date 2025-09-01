import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { getProductPrices } from '../shared/get_product_prices.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized: No Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace('Bearer ', '');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let allRows = [];
    let offset = 0;
    const limit = 500;
    while (true) {
      // FIX 1: Remove `size` from this query to prevent it from breaking.
      const { data, error } = await supabaseAdmin
        .from('predicted_groceries')
        .select(`
          id, item_name, price, estimated_next_purchase, predicted_quantity,
          woolworths_product_id, coles_product_id, image_url, category,
          frequency, source, last_purchased
        `)
        .eq('user_id', user.id)
        .range(offset, offset + limit - 1);
      
      if (error) throw error;
      if (!data || data.length === 0) break;

      allRows.push(...data);
      offset += limit;
    }

    const productIds = new Set<string>();
    allRows.forEach(row => {
        if (row.woolworths_product_id) productIds.add(row.woolworths_product_id);
        if (row.coles_product_id) productIds.add(row.coles_product_id);
    });

    const productIdsArray = Array.from(productIds);
    const latestPrices = await getProductPrices(productIdsArray);

    // FIX 2: Fetch the latest size information from the main products table.
    const { data: productDetails, error: detailsError } = await supabaseAdmin
      .from('grocery_products')
      .select('product_id, size')
      .in('product_id', productIdsArray);

    if (detailsError) throw detailsError;

    const sizeMap = new Map<string, string>();
    if (productDetails) {
      for (const detail of productDetails) {
        if (detail.product_id && detail.size) {
          sizeMap.set(detail.product_id, detail.size);
        }
      }
    }

    const grouped = {};
    allRows.forEach(row => {
        try {
            const catName = row.category || "Uncategorized";
            if (!grouped[catName]) grouped[catName] = [];
            
            const wooliesPid = row.woolworths_product_id;
            const colesPid = row.coles_product_id;
            
            let currentPrice = row.price;
            if (row.source === 'woolworths' && wooliesPid && latestPrices[wooliesPid]) {
                currentPrice = latestPrices[wooliesPid][0]?.price ?? currentPrice;
            } else if (row.source === 'coles' && colesPid && latestPrices[colesPid]) {
                currentPrice = latestPrices[colesPid][0]?.price ?? currentPrice;
            }

            const itemData = {
                ...row,
                price: currentPrice,
                // FIX 3: Add the correct, up-to-date size to the item data.
                size: sizeMap.get(wooliesPid) || sizeMap.get(colesPid) || null,
                prices: {
                    woolworths: latestPrices[wooliesPid] || [],
                    coles: latestPrices[colesPid] || []
                }
            };

            grouped[catName].push(itemData);
        } catch (e) {
            console.warn(`SKIPPING A PROBLEMATIC PREDICTED ITEM due to error: ${e.message}`);
        }
    });

    return new Response(JSON.stringify({ predicted_groceries: grouped }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('CRITICAL FAILURE in /get_predicted_groceries endpoint:', err.message);
    return new Response(JSON.stringify({ error: 'Failed to fetch predicted groceries', details: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

