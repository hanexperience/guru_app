import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

/**
 * This function calls the Mistral AI API with a given prompt.
 * It's exported so other backend functions can use it if needed.
 */
export async function callMistralAI(promptContent: string) {
    const MISTRAL_API_KEY = Deno.env.get("MISTRAL_API_KEY");
    if (!MISTRAL_API_KEY) {
        throw new Error("MISTRAL_API_KEY is not set in the environment variables.");
    }

    const MISTRAL_MODEL = "mistral-large-latest";
    
    const mistralResponse = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${MISTRAL_API_KEY}`,
        },
        body: JSON.stringify({
            model: MISTRAL_MODEL,
            messages: [{ role: 'user', content: promptContent }],
            max_tokens: 8192, // Increased max tokens for more detailed responses    
            response_format: { "type": "json_object" }
        }),
    });

    if (!mistralResponse.ok) {
        const errorData = await mistralResponse.json();
        throw new Error(`Mistral API call failed: ${JSON.stringify(errorData)}`);
    }

    const mistralData = await mistralResponse.json();
    return mistralData.choices[0]?.message.content.trim();
}
/**
 * Generates a single meal object by calling an AI model.
 * It can operate in 'pantry' mode to prioritize using available ingredients.
 * @param supabaseAdmin - An authenticated Supabase admin client instance.
 * @param userId - The ID of the user for whom to generate the meal.
 * @param mealType - The type of meal to generate (e.g., "Dinner").
 * @param recentlyGenerated - An array of recent meal names to avoid duplicates.
 * @param mode - The generation mode: 'pantry' or 'preference'.
 * @returns A meal object or null if generation fails.
 */



export async function generateSingleMealObject(
  supabaseAdmin: SupabaseClient,
  userId: string,
  mealType: string,
  recentlyGenerated: string[] = [],
  mode: 'pantry' | 'preference' = 'preference'
) {
  // 1. Fetch user's profile
  const { data: userProfile, error: profileError } = await supabaseAdmin
    .from('users')
    .select('dietary_needs, meal_preferences, food_allergies')
    .eq('user_id', userId)
    .single();

  // 2. Build the pantry-aware prompt section
  let pantryPromptSection = "";
  if (mode === 'pantry') {
    const { data: pantryItems, error: pantryError } = await supabaseAdmin
      .from('predicted_groceries')
      .select('item_name') // Using just the name to keep the prompt concise
      .eq('user_id', userId);
    
    if (pantryError) {
      console.error("Could not fetch pantry items:", pantryError.message);
    } else if (pantryItems && pantryItems.length > 0) {
      const pantryList = pantryItems.map(item => item.item_name).join(', ');
      
      // FIX: New, smarter prompt for the AI
      pantryPromptSection = `
        CRITICAL INSTRUCTION: The user wants to use ingredients from their pantry. From the "Available Pantry Items" list below, first identify which items are most relevant for making a "${mealType}", and then create a single meal that heavily features those relevant items.
        
        Available Pantry Items:
        ${pantryList}
      `;
    } else {
       pantryPromptSection = `NOTE: The user wants to use items from their pantry, but their pantry is currently empty. Generate a simple, low-ingredient meal.`;
    }
  }

  // 3. Construct the full prompt
  const dietaryNeeds = Array.isArray(userProfile?.dietary_needs) ? userProfile.dietary_needs.join(', ') : (userProfile?.dietary_needs || 'None');
  const cuisinePrefs = Array.isArray(userProfile?.meal_preferences) ? userProfile.meal_preferences.join(', ') : (userProfile?.meal_preferences || 'Any');
  const foodAllergies = Array.isArray(userProfile?.food_allergies) ? userProfile.food_allergies.join(', ') : (userProfile?.food_allergies || 'None');
  const avoidanceInstruction = recentlyGenerated.length > 0 ?
    `Do NOT suggest any of these previously generated meals: ${recentlyGenerated.join(', ')}.` : '';

  const promptContent = `
    You are an expert meal planning AI. Your response MUST be a single, valid JSON object and nothing else.
    
    Generate a single meal suggestion for a user with the following profile:
    - Meal Type: "${mealType}"
    - Dietary Needs: ${dietaryNeeds}
    - Cuisine Preferences: ${cuisinePrefs}
    - Food Allergies: ${foodAllergies}
    
    ${pantryPromptSection}
    
    Constraints:
    - ${avoidanceInstruction}
    - The JSON object must have these exact top-level keys: "name", "calories", "protein", "carbs", "fats", "instructions", "ingredients".
    - Nutritional values must be numbers.
    - 'ingredients' must be an array of objects, where each object has a single key "name" of type string.
    - 'instructions' must be a single string, with steps separated by a newline character (\\n).
    
    Now, generate the meal and provide the JSON response.
  `;

  // 4. Call AI and parse response
  try {
    const rawResponse = await callMistralAI(promptContent);
    if (!rawResponse) {
      throw new Error("AI returned an empty or null response.");
    }
    const aiJson = JSON.parse(rawResponse);
    
    const safeParseInt = (val: any) => parseInt(String(val).match(/\d+/)?.[0] || '0') || 0;

    return {
        name: aiJson.name || "Unnamed Meal",
        calories: safeParseInt(aiJson.calories),
        protein: safeParseInt(aiJson.protein),
        carbs: safeParseInt(aiJson.carbs),
        fats: safeParseInt(aiJson.fats),
        instructions: Array.isArray(aiJson.instructions) ? aiJson.instructions.join('\n') : aiJson.instructions || "",
        ingredients: (aiJson.ingredients || []).map((ing: any) => ({ name: ing.name || ing, unused: false })),
    };
  } catch (e) {
    // Better logging to see the exact error
    console.error(`[CRITICAL] Failed to generate or parse AI response. Error: ${e.message}`);
    return null;
  }
}