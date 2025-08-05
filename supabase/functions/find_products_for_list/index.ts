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

    const data = await req.json();
    const { ingredient_names, store = 'woolworths' } = data;

    if (!ingredient_names || !Array.isArray(ingredient_names) || ingredient_names.length === 0) {
      return new Response(JSON.stringify({ results: [] }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const processedResults = [];
    for (const name of ingredient_names) {
        if (!name || typeof name !== 'string' || name.trim() === '') {
            continue;
        }

        // Call the PostgreSQL stored procedure for fuzzy matching
        const { data: bestMatch, error: rpcError } = await supabaseAdmin
            .rpc('find_best_match_for_ingredient', {
                ingredient_name: name,
                store_filter: store
            });

        if (rpcError) throw rpcError;
        
        if (bestMatch && bestMatch.length > 0) {
            const match = bestMatch[0];
            processedResults.push({
                db_id: match.db_id,
                id: match.product_id,
                product_name: match.product_name,
                vendor: match.store,
                price: parseFloat(match.price),
                was_price: parseFloat(match.was_price),
                image_url: match.image_url,
                category_path: match.canonical_department
            });
        }
    }

    return new Response(JSON.stringify({ results: processedResults }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /fetch_shopping_list_products failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message || "Failed to find products for list" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});