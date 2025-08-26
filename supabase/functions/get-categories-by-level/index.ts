// supabase/functions/get-categories-by-level/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2.39.7';
import { corsHeaders } from '../_shared/cors.ts';

const normalizeName = (name: string | null): string => {
  if (!name) return '';
  return name.replace(/\s*\/\s*/g, '/').trim();
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { store, level, parent_id } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Step 1: Fetch the base categories
    let query = supabase.from('categories').select('id, name');
    if (level === 0) {
      query = query.eq('level', 0).or(`store_specific.eq.${store},store_specific.is.null,store_specific.eq.''`);
    } else {
      query = query.eq('store_specific', store);
      if (level !== undefined) query = query.eq('level', level);
      if (parent_id) query = query.eq('parent_id', parent_id);
    }
    const { data: categories, error } = await query.order('name');
    if (error) throw error;

    // Step 2: For each category, call the new SQL function to get its product count
    const categoriesWithCounts = await Promise.all(
      categories.map(async (cat) => {
        const { data: count, error: rpcError } = await supabase.rpc('count_products_in_category', {
          cat_id: cat.id,
          store_vendor: store
        });
        if (rpcError) console.error(`Error counting products for cat ID ${cat.id}:`, rpcError);
        return { ...cat, product_count: count || 0 };
      })
    );

    const uniqueData = Array.from(new Map(categoriesWithCounts.map(item => [normalizeName(item.name), item])).values());

    return new Response(JSON.stringify(uniqueData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
