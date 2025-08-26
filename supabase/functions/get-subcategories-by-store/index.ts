import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { category_id } = await req.json();
    if (!category_id) throw new Error('category_id is required');

    const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    const { data: category } = await supabaseAdmin.from('categories').select('name').eq('id', category_id).single();
    if (!category) throw new Error(`Category with ID ${category_id} not found.`);
    
    await supabaseAdmin.from('category_blocklist').upsert({ name: category.name }, { onConflict: 'name' });
    
    const { error: rpcError } = await supabaseAdmin.rpc('delete_category_recursively', { target_id: category_id });
    if (rpcError) throw rpcError;

    return new Response(JSON.stringify({ message: `Successfully blacklisted and deleted '${category.name}'.` }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 });
  }
});