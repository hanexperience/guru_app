// /supabase/functions/generate-rag-meal/index.ts

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import postgres from 'https://deno.land/x/postgresjs@v3.4.2/mod.js';
import { callMistralAI } from '../_shared/ai-utils.ts'; // Correctly import the shared function

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // ... (existing initial setup code remains the same)
  console.log("--- generate-rag-meal function invoked ---");
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log("Step 1: Initializing Supabase clients...");
    const supabaseAdminClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    const userAuthClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? '',
        { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );
    console.log("- Clients initialized.");

    console.log("Step 2: Authenticating user...");
    const { data: { user } } = await userAuthClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }
    console.log(`- User authenticated: ${user.id}`);
    
    console.log("Step 3: Parsing request body...");
    const { userPreferences, pantryItems, mealType } = await req.json();
    console.log("- Request body parsed.");

    console.log("Step 4: Creating meal generation job...");
    const { data: job, error: jobError } = await supabaseAdminClient
      .from('meal_generation_jobs')
      .insert({ user_id: user.id, status: 'processing' })
      .select('id')
      .single();
    if (jobError) throw jobError;
    const jobId = job.id;
    console.log(`- Job created: ${jobId}`);


    EdgeRuntime.waitUntil((async () => {
      try {
        console.log(`[Job ${jobId}] Starting background task...`);
        const ideaGenerationPrompt = `
          Based on the user's goal, brainstorm 3 concise dish ideas.
          User Goal: A ${userPreferences.diet || ''} ${mealType}.
          Pantry Items to use: ${pantryItems.join(', ') || 'Any'}.
          Prioritize using pantry items. The ideas should be descriptive but AVOID brand names or overly specific preparation details. Focus on the core ingredients.
          Respond with ONLY a valid JSON object with a single key "ideas" which is an array of strings.
          Example: { "ideas": ["Spicy Chicken and Broccoli Stir-fry", "Cheesy Chicken Pasta Bake"] }
        `;
        const ideasResponseString = await callMistralAI(ideaGenerationPrompt);
        const { ideas } = JSON.parse(ideasResponseString);

        if (!ideas || !Array.isArray(ideas) || ideas.length === 0) {
          throw new Error("AI failed to generate initial ideas in the correct format.");
        }
        const bestIdea = ideas[0];

        const { data: invokeResponse, error: invokeError } = await supabaseAdminClient.functions.invoke('get-embedding', {
          body: { input: bestIdea }
        });
        if (invokeError) throw new Error(`Embedding function failed: ${invokeError.message}`);
        
        const embeddingArray = invokeResponse.embedding;
        if (!Array.isArray(embeddingArray)) {
            throw new Error(`Embedding data is not an array. Type: ${typeof embeddingArray}`);
        }

        const embeddingString = `[${embeddingArray.join(',')}]`;
        const directDbUrl = Deno.env.get('DATABASE_URL');
        if (!directDbUrl) throw new Error("DATABASE_URL secret is not set.");
        const sql = postgres(directDbUrl, { prepare: false });
        
        let retrievedRecipes = await sql`SELECT * FROM match_recipes(${embeddingString}::vector, 0.75, 5)`;
        if (retrievedRecipes.length === 0) {
            console.log(`[Job ${jobId}] Initial search failed. Retrying with 0.60 threshold...`);
            retrievedRecipes = await sql`SELECT * FROM match_recipes(${embeddingString}::vector, 0.60, 5)`;
        }
        await sql.end();

        let finalGenerationPrompt;

        if (retrievedRecipes.length > 0) {
            console.log(`[Job ${jobId}] Found ${retrievedRecipes.length} recipes. Generating from database context...`);
            finalGenerationPrompt = `
              You are a helpful recipe assistant. Select the best recipe from the list that fits the user's preferences and format it as a complete meal object.
              User Preferences: A ${userPreferences.diet || ''} ${mealType} with ~${userPreferences.calories || 2000} calories.
              Relevant Recipes:
              ${JSON.stringify(retrievedRecipes, null, 2)}
              Select the best fit. If multiple are good, pick the one with the highest similarity score.
              Respond with ONLY a single, valid JSON object with these exact keys: "name", "calories", "protein", "carbs", "fats", "ingredients" (an array of objects with a "name" key), "instructions", and "tags".
              Estimate macros and instructions based on the provided recipe data.
            `;
        } else {
            console.log(`[Job ${jobId}] All searches failed. Generating recipe from scratch...`);
            finalGenerationPrompt = `
              You are a helpful recipe assistant. You could not find any relevant recipes in the database. Your task is to generate a NEW recipe from scratch that fits the user's preferences.
              User Preferences: A ${userPreferences.diet || ''} ${mealType} with ~${userPreferences.calories || 2000} calories.
              Pantry Items to consider: ${pantryItems.join(', ') || 'None'}.
              Base the recipe on the meal idea: "${bestIdea}".
              Respond with ONLY a single, valid JSON object with these exact keys: "name", "calories", "protein", "carbs", "fats", "ingredients" (an array of objects with a "name" key), "instructions", and "tags".
              You must invent the instructions and estimate all nutritional values.
            `;
        }

        const finalRecipeString = await callMistralAI(finalGenerationPrompt);
        const finalRecipe = JSON.parse(finalRecipeString);

        // --- NEW LOGGING STEP ---
        console.log(`[Job ${jobId}] Final generated meal object:`, JSON.stringify(finalRecipe, null, 2));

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

