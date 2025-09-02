import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { main_category_name } = await req.json();
    if (!main_category_name) throw new Error('main_category_name is required');

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const { data: parent } = await supabase.from('categories').select('id').eq('name', main_category_name).eq('level', 0).single();
    if (!parent) throw new Error(`Main category not found: ${main_category_name}`);

    const { data: subcategories, error } = await supabase.from('categories').select('id, name, store_specific').eq('level', 1).eq('parent_id', parent.id).order('name');
    if (error) throw error;

    const responsePayload = {
      woolworths: subcategories.filter(c => c.store_specific === 'woolworths'),
      coles: subcategories.filter(c => c.store_specific === 'coles'),
    };

    return new Response(JSON.stringify(responsePayload), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 });
  }
});