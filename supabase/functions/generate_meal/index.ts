import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { generateSingleMealObject } from '../shared/meal_generation.ts';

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
    const userId = user.id;

    const data = await req.json();
        const { meal_type, recently_generated_meals = [], mode = 'preference' } = data;
    
    if (!meal_type) {
      return new Response(JSON.stringify({ error: "meal_type is required" }), { status: 400, headers: corsHeaders });
    }

    // Call the shared, robust meal generation helper function
    const newMealObject = await generateSingleMealObject(
    supabaseAdmin, 
    userId, 
    meal_type, 
    recently_generated_meals, 
    mode
);

    if (!newMealObject) {
      return new Response(JSON.stringify({ error: "Failed to generate a new meal." }), { status: 500, headers: corsHeaders });
    }
    
    return new Response(JSON.stringify({ meal: newMealObject }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /generate_meal failed: ${err.message}`);
    return new Response(JSON.stringify({ error: "Failed to generate meal", details: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});