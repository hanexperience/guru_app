// supabase/functions/blacklist-category/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Now accepts an optional 'delete_products' flag
    const { category_id, delete_products } = await req.json();
    if (!category_id) throw new Error('category_id is required');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Get the category's FULL details before deleting
    const { data: category, error: fetchError } = await supabaseAdmin
      .from('categories')
      .select('id, name, level, parent_id, store_specific')
      .eq('id', category_id)
      .single();

    if (fetchError) throw fetchError;
    if (!category) throw new Error(`Category with ID ${category_id} not found.`);

    // 2. Add the FULL category details to the blocklist for restoration
    const { error: blocklistError } = await supabaseAdmin
      .from('category_blocklist')
      .upsert({
        name: category.name,
        level: category.level,
        parent_id: category.parent_id,
        store_specific: category.store_specific
      }, { onConflict: 'name' });

    if (blocklistError) throw blocklistError;

    // 3. Call the RPC to delete the category, now passing the delete_products flag
    const { error: rpcError } = await supabaseAdmin.rpc('delete_category_recursively', {
      target_id: category_id,
      should_delete_products: !!delete_products // Ensure it's a boolean
    });

    if (rpcError) throw rpcError;

    return new Response(JSON.stringify({ message: `Successfully blacklisted '${category.name}'.` }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
