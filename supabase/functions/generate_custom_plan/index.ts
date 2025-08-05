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
    const { meal_types: mealTypesToPlan, days: daysToPlan, mode } = data;

    if (!mealTypesToPlan || !daysToPlan) {
      return new Response(JSON.stringify({ error: 'meal_types and days are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const newlyGeneratedPlan = {};
    const recentlyGeneratedInThisPlan = [];
    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + 1));
    const mealItemsToUpsert = [];

    for (const mealType of mealTypesToPlan) {
      newlyGeneratedPlan[mealType] = new Array(7).fill(null);
      for (const dayIndex of daysToPlan) {
        const newMeal = await generateSingleMealObject(
          userId,
          mealType,
          recentlyGeneratedInThisPlan
        );

        if (newMeal && newMeal.name !== "Generation Failed") {
          recentlyGeneratedInThisPlan.push(newMeal.name);
          const mealDate = new Date(startOfWeek);
          mealDate.setDate(mealDate.getDate() + dayIndex);

          mealItemsToUpsert.push({
            user_id: userId,
            date: mealDate.toISOString().split('T')[0],
            meal_type: mealType,
            meal_data: newMeal,
            plan_week: new Date(startOfWeek).toISOString().split('T')[0],
          });
        }
      }
    }
    
    // Upsert the complete plan to the database in a single batch
    const { error: dbError } = await supabaseAdmin
        .from('meal_plan_items')
        .upsert(mealItemsToUpsert, { onConflict: 'user_id, date, meal_type' });

    if (dbError) throw dbError;
    
    // Re-fetch the newly generated plan to ensure all IDs are correct
    const startOfCurrentWeek = new Date(today.setDate(today.getDate() - today.getDay() + 1));
    const endOfCurrentWeek = new Date(startOfCurrentWeek);
    endOfCurrentWeek.setDate(startOfCurrentWeek.getDate() + 7);

    const { data: fetchedItems, error: fetchError } = await supabaseAdmin
        .from('meal_plan_items')
        .select('id, meal_type, meal_data, date')
        .eq('user_id', userId)
        .gte('date', startOfCurrentWeek.toISOString().split('T')[0])
        .lt('date', endOfCurrentWeek.toISOString().split('T')[0])
        .order('date');

    if (fetchError) throw fetchError;
    
    const reconstructedPlan = {};
    for (const item of fetchedItems) {
        if (!reconstructedPlan[item.meal_type]) {
            reconstructedPlan[item.meal_type] = new Array(7).fill(null);
        }
        const mealDate = new Date(item.date);
        const dayIndex = mealDate.getDay() === 0 ? 6 : mealDate.getDay() - 1; // 0=Mon, 6=Sun
        const mealObj = item.meal_data;
        if (mealObj) {
          mealObj.plan_item_id = item.id;
        }
        reconstructedPlan[item.meal_type][dayIndex] = mealObj;
    }

    return new Response(JSON.stringify({ meals: reconstructedPlan }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /generate_custom_plan failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message || "Failed to generate custom plan" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});