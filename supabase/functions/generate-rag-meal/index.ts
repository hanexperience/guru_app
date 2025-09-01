import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

async function callMistralAI(prompt: string, expectJson: boolean = true) {
  const MISTRAL_API_KEY = Deno.env.get('MISTRAL_API_KEY');
  if (!MISTRAL_API_KEY) {
      throw new Error("MISTRAL_API_KEY is not set in environment variables.");
  }
  const response = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${MISTRAL_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'mistral-large-latest',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4096,
      ...(expectJson && { response_format: { type: "json_object" } })
    })
  });
  if (!response.ok) {
    const errorBody = await response.text();
    console.error("Mistral API Error Response:", errorBody);
    throw new Error(`Mistral API request failed with status ${response.status}`);
  }
  const result = await response.json();
  console.log("Full Mistral AI Response:", JSON.stringify(result, null, 2));
  if (result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content) {
    return result.choices[0].message.content;
  } else {
    throw new Error("Mistral API response did not contain the expected content.");
  }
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

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Step 1: Brainstorm ideas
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
    
    const bestIdea = ideas[0];
    console.log(`Step 1 Complete. Best idea: "${bestIdea}"`);

    // Step 2: Get embedding and retrieve recipes
    console.log("Step 2: Generating embedding and matching recipes...");
    const { data: embeddingData, error: invokeError } = await supabaseClient.functions.invoke('get-embedding', {
        body: { input: bestIdea },
    });
    if (invokeError) throw new Error(`Failed to get embedding: ${invokeError.message}`);
    if (!embeddingData || !embeddingData.embedding) throw new Error("Embedding function did not return an embedding.");

    let finalEmbedding = embeddingData.embedding;

    // --- ADD THIS SAFETY CHECK ---
    // If the embedding is accidentally nested (e.g., [[0.1, 0.2...]]), flatten it.
    if (Array.isArray(finalEmbedding[0])) {
        console.log("Detected nested embedding, flattening it...");
        finalEmbedding = finalEmbedding[0];
    }

    const { data: retrievedRecipes, error: rpcError } = await supabaseClient.rpc('match_recipes', {
        query_embedding: finalEmbedding, // Use the corrected variable
        match_threshold: 0.75,
        match_count: 5
    });

    if (rpcError) {
        // This is where the current error is happening. Let's log the detailed reason.
        console.error("Database RPC error:", rpcError);
        throw new Error("Failed to search for recipes.");
    }
    if (!retrievedRecipes || retrievedRecipes.length === 0) throw new Error(`No relevant recipes found for query: "${bestIdea}"`);
    console.log(`Step 2 Complete. Found ${retrievedRecipes.length} recipes.`);

    // Step 3: Generate final recipe from context
    console.log("Step 3: Generating final recipe...");
    const finalGenerationPrompt = `
      You are a helpful recipe assistant. Your task is to select the best recipe from the provided list that fits the user's preferences and format it as a complete meal object.
      User Preferences: A ${userPreferences.diet || ''} ${mealType} with ~${userPreferences.calories || 2000} calories.
      Here are some relevant recipes from a trusted source:
      ${JSON.stringify(retrievedRecipes, null, 2)}
      Please analyze the recipes and select the one that is the best fit. If multiple are good, pick the one with the highest similarity score.
      After selecting the best recipe, generate a list of relevant categories or tags for the meal. The meal must have tags.
      Respond with ONLY a single, valid JSON object for the chosen meal. The object must have these exact keys: "name", "calories", "protein", "carbs", "fats", "ingredients" (an array of objects with a "name" key), "instructions", and "tags".
      Estimate the macros and instructions based on the provided recipe data.
    `;
    const finalRecipeString = await callMistralAI(finalGenerationPrompt);
    const finalRecipeObject = JSON.parse(finalRecipeString);
    console.log("Step 3 Complete. Final recipe generated.");

    // Step 4: Respond to the front-end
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