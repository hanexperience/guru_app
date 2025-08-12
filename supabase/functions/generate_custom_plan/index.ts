import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { callMistralAI } from '../shared/meal_generation.ts';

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
    if (!authHeader) throw new Error('Unauthorized');
    const token = authHeader.replace('Bearer ', '');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) throw new Error('Unauthorized');
    const userId = user.id;

    const { meal_types: mealTypesToPlan, days: daysToPlan, mode } = await req.json();
    if (!mealTypesToPlan || !daysToPlan) throw new Error('meal_types and days are required');

    // 1. Fetch user preferences
    const { data: userProfile, error: profileError } = await supabaseAdmin
        .from('users')
        .select('dietary_needs, target_calories, target_protein')
        .eq('user_id', userId)
        .single();
    if (profileError) throw new Error('Could not fetch user profile.');

    // --- NEW: Pantry-Aware Prompt Logic ---
    let pantryPromptSection = "";
    if (mode === 'pantry') {
        const { data: pantryItems, error: pantryError } = await supabaseAdmin
            .from('predicted_groceries')
            .select('item_name, estimated_next_purchase')
            .eq('user_id', userId)
            .order('estimated_next_purchase', { ascending: true });
        
        if (pantryError) {
            console.error("Could not fetch pantry items, proceeding without them.");
        } else if (pantryItems && pantryItems.length > 0) {
            const pantryList = pantryItems.map(item => `${item.item_name} (use by ${item.estimated_next_purchase})`).join(', ');
            pantryPromptSection = `
              CRITICAL INSTRUCTION: The user wants to use up ingredients they already have. Prioritize creating meals that heavily feature these items, especially those expiring soon:
              - Pantry Items: ${pantryList}
            `;
        }
    }

    // 2. Construct the prompt, now including the pantry section if applicable
    const prompt = `
      Generate a full 7-day meal plan for a user with the following preferences:
      - Dietary Needs: ${userProfile.dietary_needs?.join(', ') || 'None'}
      - Target Daily Calories: ~${userProfile.target_calories || 2000} kcal
      - Target Daily Protein: ~${userProfile.target_protein || 120}g
      ${pantryPromptSection}
      The plan should only include the following meal types: ${mealTypesToPlan.join(', ')}.
      Generate meals for all 7 days of the week (day 0 to day 6).
      IMPORTANT: Ensure there is a variety of different meals throughout the week. Do not repeat the same meal.
      Respond with ONLY a single, valid JSON object. The keys should be the meal types ("Breakfast", "Lunch", "Dinner", "Snacks").
      The value for each key should be an array of 7 items, where each item is either a meal object or null.
      Each meal object must have these exact keys: "name" (string), "calories" (number), "protein" (number), "ingredients" (an array of objects, each with a "name" key).
      Example format:
      {
        "Breakfast": [ { "name": "Oatmeal", ... }, { "name": "Yogurt", ... }, ... ],
        "Lunch": [ { "name": "Salad", ... }, null, ... ],
        "Dinner": [ { "name": "Steak", ... }, { "name": "Pasta", ... }, ... ]
      }
    `;

    // 3. Make ONE call to the AI
    const aiResponseString = await callMistralAI(prompt);
    const weeklyPlanObject = JSON.parse(aiResponseString);

    // 4. Prepare the data for a bulk database insert
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1)); // Set to Monday
    const planWeekStr = startOfWeek.toISOString().split('T')[0];
    
    const mealItemsToUpsert = [];

    for (const mealType of Object.keys(weeklyPlanObject)) {
        const mealsForType = weeklyPlanObject[mealType];
        for (let dayIndex = 0; dayIndex < mealsForType.length; dayIndex++) {
            const mealData = mealsForType[dayIndex];
            if (mealData) {
                const mealDate = new Date(startOfWeek);
                mealDate.setDate(mealDate.getDate() + dayIndex);
                
                mealItemsToUpsert.push({
                    user_id: userId,
                    date: mealDate.toISOString().split('T')[0],
                    meal_type: mealType,
                    meal_data: mealData,
                    plan_week: planWeekStr,
                });
            }
        }
    }

    // 5. Upsert the entire plan in a single database operation
    if (mealItemsToUpsert.length > 0) {
        const { error: dbError } = await supabaseAdmin
            .from('meal_plan_items')
            .upsert(mealItemsToUpsert, { onConflict: 'user_id, date, meal_type' });
        if (dbError) throw dbError;
    }
    
    // 6. Re-fetch the newly created plan to return it with database IDs
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const { data: fetchedItems, error: fetchError } = await supabaseAdmin
        .from('meal_plan_items')
        .select('id, meal_type, meal_data, date')
        .eq('user_id', userId)
        .gte('date', startOfWeek.toISOString().split('T')[0])
        .lt('date', endOfWeek.toISOString().split('T')[0]);

    if (fetchError) throw fetchError;
    
    // 7. Reconstruct the plan object to send back to the client
    const reconstructedPlan = {};
    mealTypesToPlan.forEach(type => {
        reconstructedPlan[type] = new Array(7).fill(null);
    });

    for (const item of fetchedItems) {
        const mealDate = new Date(item.date);
        const dayIndex = (mealDate.getDay() + 6) % 7; 
        const mealObj = item.meal_data;
        if (mealObj) {
          mealObj.plan_item_id = item.id;
        }
        if (reconstructedPlan[item.meal_type]) {
            reconstructedPlan[item.meal_type][dayIndex] = mealObj;
        }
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
