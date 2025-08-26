// supabase/functions/get-products-in-category/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2.39.7';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { category_id, store_vendor } = await req.json();
    if (!category_id || !store_vendor) {
      throw new Error('Category ID and store are required.');
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // This query recursively finds all product names under a given category ID for a specific store.
    const { data, error } = await supabaseAdmin.rpc('get_products_in_category_recursive', {
      cat_id: category_id,
      store_vendor: store_vendor
    });

    if (error) throw error;

    return new Response(JSON.stringify(data || []), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
