import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Define an interface for the category data
interface ApiCategory {
  id: number;
  name: string;
  level: number;
  parent_id: number | null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '' // Public endpoint, use anon key
    );

    const { searchParams } = new URL(req.url);
    const level_filter = searchParams.get('level');
    const parent_id_filter = searchParams.get('parent_id');

    // 1. Start with the base query
    let queryBuilder = supabase
      .from('categories') // Your categories table
      .select('id, name, level, parent_id');

    // 2. Add filters based on query parameters, matching your Python logic
    if (level_filter !== null) {
      queryBuilder = queryBuilder.eq('level', parseInt(level_filter));
      if (parseInt(level_filter) === 0) {
        queryBuilder = queryBuilder.is('parent_id', null);
      }
    }

    if (parent_id_filter !== null) {
      queryBuilder = queryBuilder.eq('parent_id', parseInt(parent_id_filter));
    }
    
    // 3. Add the ORDER BY clause
    queryBuilder = queryBuilder.order('name');

    // 4. Execute the query
    const { data: categories, error } = await queryBuilder;

    if (error) {
      console.error('Supabase categories query error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(categories), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('Caught an uncaught exception:', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});