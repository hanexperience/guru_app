// /supabase/functions/create-meal-item-with-data/index.ts

import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// --- FIX: Add a helper function to sanitize nutrition strings ---
const parseNumericValue = (value: any): number | null => {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return null;
  
  // Use a regular expression to find the first sequence of digits
  const match = value.match(/\d+/);
  return match ? parseInt(match[0], 10) : null;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { meal_type, date, meal_data } = await req.json();
    if (!meal_type || !date || !meal_data || !meal_data.name) {
      throw new Error("Missing required fields: meal_type, date, or meal_data with a name.");
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(req.headers.get('Authorization')!.replace('Bearer ', ''));
    if (userError || !user) throw new Error("User not found.");

    // --- FIX: Sanitize the incoming meal_data before saving ---
    const sanitizedMealData = {
      ...meal_data,
      calories: parseNumericValue(meal_data.calories),
      protein: parseNumericValue(meal_data.protein),
      carbs: parseNumericValue(meal_data.carbs),
      fats: parseNumericValue(meal_data.fats),
    };

    // Step 1: Upsert the sanitized recipe into the 'meals' table
    const { data: meal, error: mealError } = await supabaseAdmin
      .from('meals')
      .upsert({
        name: sanitizedMealData.name,
        calories: sanitizedMealData.calories,
        protein: sanitizedMealData.protein,
        carbs: sanitizedMealData.carbs,
        fats: sanitizedMealData.fats,
        ingredients: sanitizedMealData.ingredients,
        instructions: sanitizedMealData.instructions,
        image: sanitizedMealData.image,
        tags: sanitizedMealData.tags
      }, {
        onConflict: 'name'
      })
      .select('id')
      .single();

    if (mealError) throw mealError;
    const mealId = meal.id;

    // Step 2: Upsert the entry into the 'meal_plan_items' table
    const { data: planItem, error: planItemError } = await supabaseAdmin
      .from('meal_plan_items')
      .upsert({
        user_id: user.id,
        date: date,
        meal_type: meal_type,
        meal_id: mealId,
        meal_data: sanitizedMealData // Use the sanitized data here as well
      }, {
        onConflict: 'user_id,date,meal_type'
      })
      .select('id')
      .single();

    if (planItemError) throw planItemError;

    // Step 3: Return the complete object to the frontend
    const responsePayload = {
      ...sanitizedMealData,
      id: mealId,
      plan_item_id: planItem.id
    };

    return new Response(JSON.stringify({ meal: responsePayload }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /create-meal-item-with-data failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});