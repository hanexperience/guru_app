import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_ANON_KEY') ?? ''
        );
        
        const { searchParams } = new URL(req.url);
        const queryTerm = searchParams.get('query') || '';
        const storeFilter = (searchParams.get('store') || 'all').toLowerCase();
        const categoryDbIdFilter = searchParams.get('category_db_id');
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const onSpecialFilter = searchParams.get('on_special') === 'true';
        const pastOrderIdsStr = searchParams.get('past_order_ids');
        
        const isFilteringPastOrderSpecials = onSpecialFilter && pastOrderIdsStr;
        const pastOrderIdsList = pastOrderIdsStr ? pastOrderIdsStr.split(',').map(id => id.trim()) : [];

        // --- 1. FETCH THE CATEGORY NAME IF AN ID IS PROVIDED ---
        let categoryName = null;
        if (categoryDbIdFilter) {
          const { data: categoryData, error: categoryError } = await supabase
            .from('categories')
            .select('name')
            .eq('id', parseInt(categoryDbIdFilter))
            .single();

          if (categoryError) {
            console.error('Error fetching category name:', categoryError);
          } else if (categoryData) {
            categoryName = categoryData.name;
          }
        }

        if (!queryTerm && !categoryDbIdFilter && !onSpecialFilter) {
            return new Response(JSON.stringify({ results: [], suggestions: [], total_count: 0, category_name: categoryName }), {
                status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }
        
        let mainQuery = supabase
            .from('grocery_products')
            .select(`
                id, product_id, product_name, brand, price, image_url,
                canonical_department, unit_price, special, was_price, save_amount, size
            `, { count: 'exact' });

        if (storeFilter && storeFilter !== 'all') {
            mainQuery = mainQuery.eq('store', storeFilter);
        }
        if (onSpecialFilter) {
            mainQuery = mainQuery.eq('special', true);
        }
        if (isFilteringPastOrderSpecials && pastOrderIdsList.length > 0) {
            mainQuery = mainQuery.in('product_id', pastOrderIdsList);
        }
        if (queryTerm) {
            const ilikeQuery = `%${queryTerm}%`;
            mainQuery = mainQuery.or(`product_name.ilike.${ilikeQuery},brand.ilike.${ilikeQuery},description.ilike.${ilikeQuery}`);
        }
        if (categoryDbIdFilter) {
            const { data: categoryProducts, error: rpcError } = await supabase.rpc('get_products_in_category_tree', {
                p_category_id: parseInt(categoryDbIdFilter),
                p_store_vendor: storeFilter
            });
            
            if (rpcError) throw rpcError;
            
            const productIdsInCategory = categoryProducts ? categoryProducts.map(p => p.id) : [];

            if (productIdsInCategory.length === 0) {
                return new Response(JSON.stringify({ results: [], suggestions: [], total_count: 0, category_name: categoryName }), {
                    status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            mainQuery = mainQuery.in('id', productIdsInCategory);
        }
        
        const offset = (page - 1) * limit;
        const { data, count, error } = await mainQuery.range(offset, offset + limit - 1).order('product_name', { ascending: true });

        if (error) throw error;

        const results = (data || []).map(p => ({
            id: p.product_id,
            db_id: p.id,
            product_name: p.product_name,
            brand: p.brand,
            price: p.price,
            image_url: p.image_url,
            category_path: p.canonical_department,
            unit_price: p.unit_price,
            special: p.special,
            was_price: p.was_price,
            save_amount: p.save_amount,
            size: p.size,
        }));
        
        const suggestionsSet = new Set<string>();
        results.forEach(item => {
            if (item.brand) suggestionsSet.add(item.brand);
            if (item.category_path) suggestionsSet.add(item.category_path);
        });

        if (queryTerm) {
            const { data: categorySuggestions } = await supabase
                .from('categories')
                .select('name')
                .ilike('name', `%${queryTerm}%`)
                .order('name', { ascending: true })
                .limit(10);
            
            (categorySuggestions || []).forEach(cat => suggestionsSet.add(cat.name));
        }

        // --- 2. ADD THE NAME TO THE FINAL JSON RESPONSE ---
        return new Response(JSON.stringify({
            results: results,
            suggestions: Array.from(suggestionsSet).sort(),
            total_count: count,
            category_name: categoryName // <-- Correctly included here
        }), {
            status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (err: any) {
        console.error('Caught an uncaught exception:', err.message);
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});