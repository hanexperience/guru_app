// /supabase/functions/generate-rag-meal/index.ts

import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

// This is a shared utility for calling the Mistral AI API
const MISTRAL_API_KEY = Deno.env.get('MISTRAL_API_KEY');
async function callMistralAI(prompt: string, expectJson: boolean = true) {
  const response = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${MISTRAL_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'mistral-large-latest',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4096, // A reasonable limit for a single recipe
      ...(expectJson && { response_format: { type: "json_object" } })
    })
  });
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Mistral API failed: ${errorBody}`);
  }
  const result = await response.json();
  return result.choices[0].message.content;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { userPreferences, pantryItems, mealType } = await req.json();
    const RAILWAY_APP_URL = Deno.env.get('RAILWAY_APP_URL');
    if (!RAILWAY_APP_URL) {
      throw new Error("RAILWAY_APP_URL environment variable is not set.");
    }

    // --- Step 1: AI BRAINSTORMS DISH IDEAS ---
    console.log("Step 1: Brainstorming ideas...");
    const ideaGenerationPrompt = `
      Based on the user's goal, brainstorm 3 creative and specific dish ideas.
      User Goal: A ${userPreferences.diet || ''} ${mealType}.
      Pantry Items to use: ${pantryItems.join(', ') || 'Any'}.
      Prioritize using the pantry items.
      Respond with ONLY a valid JSON object with a single key "ideas" which is an array of strings.
      Example: { "ideas": ["Spicy Chicken and Broccoli Stir-fry", "Cheesy Chicken Pasta Bake"] }
    `;

    const ideasResponseString = await callMistralAI(ideaGenerationPrompt);
    const { ideas } = JSON.parse(ideasResponseString);
    if (!ideas || ideas.length === 0) throw new Error("AI failed to generate initial ideas.");
    
    const bestIdea = ideas[0]; // Use the first and best idea as the search query
    console.log(`Step 1 Complete. Best idea: "${bestIdea}"`);

    // --- Step 2: RETRIEVE RECIPES FROM YOUR RAILWAY API ---
    console.log("Step 2: Retrieving recipes from Railway...");
    const searchResponse = await fetch(`${RAILWAY_APP_URL}/search-recipes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: bestIdea })
    });
    if (!searchResponse.ok) throw new Error(`Recipe search failed: ${await searchResponse.text()}`);
    
    const retrievedRecipes = await searchResponse.json();
    if (!retrievedRecipes || retrievedRecipes.length === 0) throw new Error(`No relevant recipes found for query: "${bestIdea}"`);
    console.log(`Step 2 Complete. Found ${retrievedRecipes.length} recipes.`);

    // --- Step 3: AI GENERATES FINAL RECIPE FROM CONTEXT ---
    console.log("Step 3: Generating final recipe...");
    const finalGenerationPrompt = `
      You are a helpful recipe assistant. Your task is to select the best recipe from the provided list that fits the user's preferences and format it as a complete meal object.
      User Preferences: A ${userPreferences.diet || ''} ${mealType} with ~${userPreferences.calories || 2000} calories.
      
      Here are some relevant recipes from a trusted source:
      ${JSON.stringify(retrievedRecipes, null, 2)}
      
      Please analyze the recipes above and select the one that is the best fit. If multiple are good, pick the one with the highest similarity score.
      After selecting the best recipe, generate a list of relevant categories or tags for the meal (e.g., "Italian", "Vegetarian", "Quick", "Low-Carb", "Breakfast", etc.). The meal must have tags.
      Respond with ONLY a single, valid JSON object for the chosen meal.
      The meal object must have these exact keys: "name" (string), "calories" (number), "protein" (number), "carbs" (number), "fats" (number), "ingredients" (an array of objects with a "name" key), "instructions" (string), and "tags" (an array of strings).
      Estimate the macros and instructions based on the provided recipe data.
    `;
    
    const finalRecipeString = await callMistralAI(finalGenerationPrompt);
    const finalRecipeObject = JSON.parse(finalRecipeString);
    console.log("Step 3 Complete. Final recipe generated.");

    // --- Step 4: RESPOND TO THE FRONT-END ---
    return new Response(JSON.stringify(finalRecipeObject), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /generate-rag-meal failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});