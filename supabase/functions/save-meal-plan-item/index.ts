// /supabase/functions/save-meal-plan-item/index.ts

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { mealData, mealType, date, userId } = await req.json();

    // --- NEW "FIND OR CREATE" LOGIC FOR MEALS ---
    let mealId;

    // Step 1: Check if a meal with the same name already exists for this user.
    const { data: existingMeal } = await supabaseAdmin
      .from('meals')
      .select('id')
      .eq('user_id', userId)
      .eq('name', mealData.name)
      .maybeSingle();

    if (existingMeal) {
      // If the meal exists, use its ID.
      mealId = existingMeal.id;
    } else {
      // If the meal does not exist, insert it into the 'meals' table.
      const { data: newMeal, error: mealError } = await supabaseAdmin
        .from('meals')
        .insert({
          name: mealData.name,
          calories: mealData.calories,
          protein: mealData.protein,
          carbs: mealData.carbs,
          fats: mealData.fats,
          ingredients: mealData.ingredients,
          instructions: mealData.instructions,
          tags: mealData.tags,
          user_id: userId,
        })
        .select('id')
        .single();

      if (mealError) {
        console.error('Error inserting new meal:', mealError);
        throw mealError;
      }
      mealId = newMeal.id;
    }
    // --- END OF NEW LOGIC ---

    // Step 2: Check for an existing meal plan item for that slot.
    const { data: existingPlanItem } = await supabaseAdmin
        .from('meal_plan_items')
        .select('id')
        .eq('user_id', userId)
        .eq('date', date)
        .eq('meal_type', mealType)
        .maybeSingle();

    // Step 3: Update or insert the meal plan item using the resolved mealId.
    if (existingPlanItem) {
        const { error: updateError } = await supabaseAdmin
            .from('meal_plan_items')
            .update({ 
                meal_id: mealId,
                meal_data: mealData
            })
            .eq('id', existingPlanItem.id);

        if (updateError) throw updateError;
    } else {
        const { error: insertError } = await supabaseAdmin
            .from('meal_plan_items')
            .insert({
                user_id: userId,
                meal_id: mealId,
                meal_type: mealType,
                date: date,
                meal_data: mealData
            });

        if (insertError) throw insertError;
    }

    return new Response(JSON.stringify({ success: true, mealId: mealId }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (err) {
    console.error("Error in save-meal-plan-item:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});

