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
    const { meal_id, unused_ingredients } = data;

    if (!meal_id || !Array.isArray(unused_ingredients) || unused_ingredients.length === 0) {
      return new Response(JSON.stringify({ error: 'meal_id and at least one unused ingredient are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1. Fetch the original meal from the database
    const { data: originalMealData, error: dbError } = await supabaseAdmin
      .from('meal_plan_items')
      .select('meal_type, meal_data')
      .eq('id', meal_id)
      .eq('user_id', userId)
      .single();

    if (dbError) throw dbError;
    if (!originalMealData) {
      return new Response(JSON.stringify({ error: 'Meal not found or permission denied' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    // 2. Build the AI prompt and call the AI
    // We will reuse the generateSingleMealObject helper, but modify the prompt for revision
    const mealType = originalMealData.meal_type;
    const newMealObject = await generateSingleMealObject(
        userId,
        mealType,
        originalMealData.meal_data.ingredients,
        unused_ingredients
    );

    if (!newMealObject) {
      return new Response(JSON.stringify({ error: 'Failed to generate a new meal.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    // 3. Update the database with the revised meal
    const { error: updateError } = await supabaseAdmin
        .from('meal_plan_items')
        .update({ meal_data: newMealObject })
        .eq('id', meal_id)
        .eq('user_id', userId);
        
    if (updateError) throw updateError;
    
    return new Response(JSON.stringify(newMealObject), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /revise_meal_plan failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message || "Failed to revise meal" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});