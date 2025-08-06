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
        // --- ✅ ADD THIS DEBUG LOG ---
        console.log("Request received. Headers:", Object.fromEntries(req.headers));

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

        // Handle early exit conditions from your Python code
        if (!queryTerm && !categoryDbIdFilter && !onSpecialFilter) {
            return new Response(JSON.stringify({ results: [], suggestions: [], total_count: 0 }), {
                status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }
        
        // --- Build the main query for results ---
        let mainQuery = supabase
            .from('grocery_products')
            .select(`
                id,
                product_id,
                product_name,
                brand,
                price,
                image_url,
                canonical_department,
                unit_price,
                special,
                was_price,
                save_amount
            `, { count: 'exact' });

        // --- Apply all WHERE clauses based on the Python logic ---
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
             // For text search, we'll use Supabase's `ilike` and `or` filters
             // This is a direct translation of your `ILIKE` conditions
            const ilikeQuery = `%${queryTerm}%`;
            mainQuery = mainQuery.or(`product_name.ilike.${ilikeQuery},brand.ilike.${ilikeQuery},description.ilike.${ilikeQuery}`);
        }
        if (categoryDbIdFilter) {
            console.log(`[Debug] Filtering by categoryDbIdFilter: ${categoryDbIdFilter} for store: ${storeFilter}`);

            // ✅ FIX: Pass the new p_store_vendor parameter to the RPC call.
            const { data: categoryProducts, error: rpcError } = await supabase.rpc('get_products_in_category_tree', {
                p_category_id: parseInt(categoryDbIdFilter),
                p_store_vendor: storeFilter // Pass the store filter from the URL
            });
            
            if (rpcError) {
                console.error('[Debug] RPC Error from get_products_in_category_tree:', rpcError);
                throw rpcError;
            }
            
            const productIdsInCategory = categoryProducts ? categoryProducts.map(p => p.id) : [];

            console.log(`[Debug] RPC returned ${productIdsInCategory.length} product IDs for category ${categoryDbIdFilter} and store ${storeFilter}.`);

            if (productIdsInCategory.length === 0) {
                return new Response(JSON.stringify({ results: [], suggestions: [], total_count: 0 }), {
                    status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            // This line is now correct and will work as expected.
            mainQuery = mainQuery.in('id', productIdsInCategory);
        }
        // --- Execute the main query with pagination ---
        const offset = (page - 1) * limit;
        const { data, count, error } = await mainQuery.range(offset, offset + limit - 1).order('product_name', { ascending: true });

        if (error) {
            console.error('Supabase query error:', error);
            return new Response(JSON.stringify({ error: error.message }), {
                status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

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
        }));
        
        // --- Generate Suggestions ---
        const suggestionsSet = new Set<string>();
        results.forEach(item => {
            if (item.brand) suggestionsSet.add(item.brand);
            if (item.category_path) suggestionsSet.add(item.category_path);
        });

        // Additional suggestions from categories table if there's a query term
        if (queryTerm) {
            const { data: categorySuggestions } = await supabase
                .from('categories')
                .select('name')
                .ilike('name', `%${queryTerm}%`)
                .order('name', { ascending: true })
                .limit(10);
            
            (categorySuggestions || []).forEach(cat => suggestionsSet.add(cat.name));
        }

        return new Response(JSON.stringify({
            results: results,
            suggestions: Array.from(suggestionsSet).sort(),
            total_count: count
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