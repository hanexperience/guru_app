import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { generateSingleMealObject } from '../shared/meal_generation.ts'; // A new shared helper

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
    const { meal_type, day_index, recently_generated_meals = [], mode = 'preference' } = data;

    if (!meal_type || day_index === null) {
      return new Response(JSON.stringify({ error: 'meal_type and day_index are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1. Generate the meal object using the shared helper
    const newMealObject = await generateSingleMealObject(
    supabaseAdmin, 
    userId, 
    meal_type, 
    recently_generated_meals, 
    mode
);

    // Handle the case where meal generation fails
    if (!newMealObject) {
      return new Response(JSON.stringify({ error: 'Failed to generate a new meal.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    // 2. Calculate the meal date and plan week
    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + 1));
    const mealDate = new Date(startOfWeek.setDate(startOfWeek.getDate() + day_index));
    const planWeekStr = new Date(startOfWeek.setDate(startOfWeek.getDate() - day_index)).toISOString().split('T')[0];

    // 3. Upsert the meal into the database
    const { data: savedMeal, error: dbError } = await supabaseAdmin
      .from('meal_plan_items')
      .upsert({
        user_id: userId,
        date: mealDate.toISOString().split('T')[0],
        meal_type: meal_type,
        meal_data: newMealObject, // Supabase can handle JSON objects directly
        plan_week: planWeekStr,
      })
      .select('id')
      .single();

    if (dbError) throw dbError;

    // 4. Inject the database ID back into the meal object and return
    newMealObject.plan_item_id = savedMeal.id;

    return new Response(JSON.stringify({ meal: newMealObject }), {
      status: 201, // 201 Created
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /create_meal_item failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message || "Failed to save new meal" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});