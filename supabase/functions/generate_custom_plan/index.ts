// /supabase/functions/generate_custom_plan/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';

// --- Shared Utilities (assuming these are similar to your other files) ---
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function callMistralAI(prompt: string, expectJson: boolean = true) {
  const MISTRAL_API_KEY = Deno.env.get('MISTRAL_API_KEY');
  const response = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${MISTRAL_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'mistral-large-latest',
      messages: [{ role: 'user', content: prompt }],
      ...(expectJson && { response_format: { type: "json_object" } })
    })
  });
  if (!response.ok) throw new Error(`Mistral API failed: ${await response.text()}`);
  const result = await response.json();
  return result.choices[0].message.content;
}

const parseNumericValue = (value: any): number | null => {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return null;
  const match = value.match(/\d+/);
  return match ? parseInt(match[0], 10) : null;
};


// --- Main Function Logic ---
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(req.headers.get('Authorization')!.replace('Bearer ', ''));
    if (userError || !user) throw new Error('Unauthorized');
    const userId = user.id;

    const { meal_types: mealTypesToPlan, days: daysToPlan, mode } = await req.json();
    if (!mealTypesToPlan || !daysToPlan) throw new Error('meal_types and days are required');

    const { data: userProfile, error: profileError } = await supabaseAdmin
        .from('users').select('dietary_needs, target_calories, target_protein').eq('user_id', userId).single();
    if (profileError) throw new Error('Could not fetch user profile.');
    
    // --- RAG Step 1: Brainstorm all ideas at once ---
    let pantryPromptSection = "";
    // ... (pantry logic remains the same)

    const ideaPrompt = `
      Generate a meal plan for a user.
      Preferences:
      - Dietary Needs: ${userProfile.dietary_needs?.join(', ') || 'None'}
      - Target Daily Calories: ~${userProfile.target_calories || 2000} kcal
      - Target Daily Protein: ~${userProfile.target_protein || 120}g
      ${pantryPromptSection}

      IMPORTANT: The user's daily targets are for the entire day, NOT per meal.
      Please distribute these totals reasonably across the requested meal types (e.g., Breakfast ~25%, Lunch ~35%, Dinner ~35%, Snacks ~5%).
      Each individual meal you generate should have a calorie and protein count appropriate for its type.
      
      Plan for these meal types ONLY: ${mealTypesToPlan.join(', ')}.
      Generate meals for these days ONLY (0=Mon, 1=Tue, ..., 6=Sun): ${daysToPlan.join(', ')}.
      Ensure there is a wide variety of different meals throughout the week. Do not repeat the same meal.
      Respond with ONLY a single, valid JSON object... 
      // ... (the rest of the prompt remains the same)
    `;

    console.log("RAG Step 1: Brainstorming all ideas...");
    const ideasResponseString = await callMistralAI(ideaPrompt);
    const dishIdeasByWeek = JSON.parse(ideasResponseString);
    console.log("RAG Step 1: Complete.");

    // --- FIX: Prepare a single batch of ideas for the RAG system ---
    const ideasForBatch = [];
    for (const mealType in dishIdeasByWeek) {
      if (mealTypesToPlan.includes(mealType)) {
        const ideasForType = dishIdeasByWeek[mealType] || [];
        for (let dayIndex = 0; dayIndex < ideasForType.length; dayIndex++) {
          const idea = ideasForType[dayIndex];
          if (idea && daysToPlan.includes(dayIndex)) {
            ideasForBatch.push({ idea, mealType, dayIndex });
          }
        }
      }
    }

    // --- RAG Step 2 & 3: Call the new batch endpoint once ---
    const RAILWAY_APP_URL = Deno.env.get('RAILWAY_APP_URL');
    if (!RAILWAY_APP_URL) throw new Error("RAILWAY_APP_URL is not set.");
    
    console.log(`Sending batch of ${ideasForBatch.length} ideas to RAG system...`);
    const batchResponse = await fetch(`${RAILWAY_APP_URL}/batch-generate-recipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': req.headers.get('Authorization')! },
      body: JSON.stringify({ 
        ideas: ideasForBatch,
        userPreferences: { diet: userProfile.dietary_needs?.join(', ') || '' }
      })
    });
    if (!batchResponse.ok) throw new Error(`Batch generation failed: ${await batchResponse.text()}`);
    const generatedMeals = await batchResponse.json();
    console.log(`Received ${generatedMeals.length} generated meals from RAG system.`);

    // --- Database Operations ---
    const today = new Date();
    const dayOfWeek = today.getDay();
    const offsetToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - offsetToMonday);

    const mealItemsToUpsert = [];

    for (const mealData of generatedMeals) {
      if (mealData && mealData.name) {
        const sanitizedData = {
          name: mealData.name,
          calories: parseNumericValue(mealData.calories),
          protein: parseNumericValue(mealData.protein),
          carbs: parseNumericValue(mealData.carbs),
          fats: parseNumericValue(mealData.fats),
          ingredients: mealData.ingredients,
          instructions: mealData.instructions,
          image: mealData.image,
        };

        const { data: meal, error: mealError } = await supabaseAdmin
          .from('meals').upsert(sanitizedData, { onConflict: 'name' })
          .select('id').single();
        if (mealError) throw mealError;

        const mealDate = new Date(startOfWeek);
        mealDate.setDate(mealDate.getDate() + mealData.original_day_index);
        
        mealItemsToUpsert.push({
            user_id: userId,
            date: mealDate.toISOString().split('T')[0],
            meal_type: mealData.original_meal_type,
            meal_data: sanitizedData,
            meal_id: meal.id,
        });
      }
    }
    
    // (The rest of the database upsert and re-fetch logic remains the same...)
    if (mealItemsToUpsert.length > 0) {
        const { error: dbError } = await supabaseAdmin
            .from('meal_plan_items')
            .upsert(mealItemsToUpsert, { onConflict: 'user_id,date,meal_type' });
        if (dbError) throw dbError;
    }
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const { data: fetchedItems, error: fetchError } = await supabaseAdmin
        .from('meal_plan_items')
        .select('id, meal_type, meal_data, date, meal_id')
        .eq('user_id', userId)
        .gte('date', startOfWeek.toISOString().split('T')[0])
        .lt('date', endOfWeek.toISOString().split('T')[0]);
    if (fetchError) throw fetchError;
    
    const reconstructedPlan = {};
    mealTypesToPlan.forEach(type => reconstructedPlan[type] = new Array(7).fill(null));

    for (const item of fetchedItems) {
        const mealDate = new Date(item.date + 'T00:00:00Z');
        const dayIndex = mealDate.getUTCDay();
        const dayIndexAdjusted = dayIndex === 0 ? 6 : dayIndex - 1; 
        const mealObj = { ...item.meal_data, id: item.meal_id, plan_item_id: item.id };
        if (reconstructedPlan[item.meal_type] && dayIndexAdjusted >= 0 && dayIndexAdjusted < 7) {
            reconstructedPlan[item.meal_type][dayIndexAdjusted] = mealObj;
        }
    }

    return new Response(JSON.stringify({ meals: reconstructedPlan }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /generate_custom_plan failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});