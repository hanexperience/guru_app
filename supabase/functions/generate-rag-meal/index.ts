// /supabase/functions/generate-rag-meal/index.ts

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import postgres from 'https://deno.land/x/postgresjs@v3.4.2/mod.js';
import { callMistralAI } from '../_shared/ai-utils.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper to get the start of the week (Monday)
function getStartOfWeek(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  return new Date(d.setDate(diff)).toISOString().split('T')[0];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdminClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    const userAuthClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? '',
        { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );
    const { data: { user } } = await userAuthClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }
    const { userPreferences, pantryItems, mealType } = await req.json();
    const { data: job, error: jobError } = await supabaseAdminClient
      .from('meal_generation_jobs')
      .insert({ user_id: user.id, status: 'processing' })
      .select('id')
      .single();
    if (jobError) throw jobError;
    const jobId = job.id;

    EdgeRuntime.waitUntil((async () => {
      try {
        console.log(`[Job ${jobId}] Starting SINGLE-CALL background task...`);
        
        // --- NEW: Fetch existing meals for the week to ensure variety ---
        const startOfWeek = getStartOfWeek();
        const { data: existingMeals, error: existingMealsError } = await supabaseAdminClient
            .from('meal_plan_items')
            .select('meal_data')
            .eq('user_id', user.id)
            .gte('date', startOfWeek);

        if (existingMealsError) {
            console.warn(`[Job ${jobId}] Could not fetch existing meals for the week. Proceeding without them.`);
        }
        const existingMealNames = existingMeals?.map(item => item.meal_data?.name).filter(Boolean) || [];
        console.log(`[Job ${jobId}] Existing meals this week: ${existingMealNames.join(', ')}`);

        const searchQuery = `${userPreferences.diet || ''} ${mealType} recipe using ${pantryItems.slice(0, 5).join(', ')}`.trim();
        console.log(`[Job ${jobId}] Generated search query: "${searchQuery}"`);

        const { data: invokeResponse, error: invokeError } = await supabaseAdminClient.functions.invoke('get-embedding', {
          body: { input: searchQuery }
        });
        if (invokeError) throw new Error(`Embedding function failed: ${invokeError.message}`);
        const embeddingArray = invokeResponse.embedding;
        if (!Array.isArray(embeddingArray)) throw new Error(`Embedding data is not an array.`);
        const embeddingString = `[${embeddingArray.join(',')}]`;

        const directDbUrl = Deno.env.get('DATABASE_URL');
        if (!directDbUrl) throw new Error("DATABASE_URL secret is not set.");
        const sql = postgres(directDbUrl, { prepare: false });
        
        const retrievedRecipes = await sql`
            SELECT id, title, ingredients, link, 1 - (embedding <=> ${embeddingString}::vector) AS similarity
            FROM recipe_database
            ORDER BY embedding <=> ${embeddingString}::vector
            LIMIT 10
        `;
        await sql.end();
        console.log(`[Job ${jobId}] Retrieved ${retrievedRecipes.length} recipes from DB.`);

        const finalGenerationPrompt = `
          You are an expert recipe creator. Your task is to generate a single, complete meal recipe in JSON format based on the user's preferences and a list of potentially relevant recipes from a database.

          **User Preferences:**
          - Meal Type: ${mealType}
          - Diet: ${userPreferences.diet || 'Any'}
          - Target Calories: ~${userPreferences.calories || 2000}
          - Pantry Items to prioritize: ${pantryItems.join(', ') || 'None'}

          **Meals Already in This Week's Plan:**
          - ${existingMealNames.length > 0 ? existingMealNames.join(', ') : 'None'}

          **Relevant Recipes from Database (for inspiration):**
          ${JSON.stringify(retrievedRecipes, null, 2)}

          **Your Instructions:**
          1.  First, analyze all the information above to decide on the best possible meal concept.
          2.  IMPORTANT: The new meal MUST be different from the "Meals Already in This Week's Plan". Ensure variety.
          3.  Prioritize using pantry items and aligning with the user's diet. The retrieved recipes are for inspiration; you do not have to pick one directly if you can create a better one.
          4.  Second, generate a complete recipe for that single concept.
          5.  Respond with ONLY a single, valid JSON object with these exact keys: "name", "calories", "protein", "carbs", "fats", "ingredients" (an array of objects with a "name" key), "instructions", and "tags".
          6.  All nutritional values (calories, protein, carbs, fats) MUST be whole numbers (integers). Please round them.
          7.  If the database provided no relevant recipes, you MUST generate a new recipe from scratch.
        `;
        
        const finalRecipeString = await callMistralAI(finalGenerationPrompt);
        const finalRecipe = JSON.parse(finalRecipeString);

        await supabaseAdminClient.from('meal_generation_jobs')
          .update({ status: 'complete', result_data: finalRecipe })
          .eq('id', jobId);
        
        console.log(`[Job ${jobId}] Background task completed successfully.`);

      } catch (err) {
        console.error(`--- [Job ${jobId}] FULL BACKGROUND TASK ERROR ---`);
        console.error("Background RAG task failed. Full error object:", err);
        await supabaseAdminClient.from('meal_generation_jobs')
          .update({ status: 'failed', error_message: err.stack || err.message })
          .eq('id', jobId);
      }
    })());

    return new Response(JSON.stringify({ jobId }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 202,
    });
  } catch (err: any) {
    console.error("--- FULL ENTRYPOINT ERROR ---");
    console.error(`[ERROR] /generate-rag-meal failed. Full error object:`, err);
    return new Response(JSON.stringify({ error: err.stack || err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

