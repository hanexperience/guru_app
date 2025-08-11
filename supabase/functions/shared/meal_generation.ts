import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

async function getUserDataForPrompt(userId: string) {
    const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    // This is placeholder data and should be replaced with actual user data fetching
    return {
        user_prefs_string: "User preferences: a balanced diet with no allergies.",
        pantry_list: []
    };
}

async function searchRecipes(searchQuery: string) {
    const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    // This is placeholder data and should be replaced with actual recipe searching
    return [
        { name: "Spicy Chicken Stir-Fry", ingredients: ["Chicken", "Broccoli", "Soy Sauce"] },
        { name: "Creamy Pesto Pasta", ingredients: ["Pasta", "Pesto", "Cream"] }
    ];
}

// FIX: Added the 'export' keyword to make this function available to other files.
export async function callMistralAI(promptContent: string) {
    const MISTRAL_API_KEY = Deno.env.get("MISTRAL_API_KEY");
    if (!MISTRAL_API_KEY) {
        throw new Error("MISTRAL_API_KEY is not set in the environment variables.");
    }

    const MISTRAL_MODEL = "mistral-large-latest"; // Using the latest model
    
    const mistralResponse = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${MISTRAL_API_KEY}`,
        },
        body: JSON.stringify({
            model: MISTRAL_MODEL,
            messages: [{ role: 'user', content: promptContent }]
        }),
    });

    if (!mistralResponse.ok) {
        const errorData = await mistralResponse.json();
        throw new Error(`Mistral API call failed with status: ${mistralResponse.status}. Details: ${JSON.stringify(errorData)}`);
    }

    const mistralData = await mistralResponse.json();
    const rawContent = mistralData.choices[0]?.message.content.trim();

    // Clean the response to ensure it's valid JSON
    let cleanedContent = rawContent;
    if (cleanedContent.startsWith("```json")) {
        cleanedContent = cleanedContent.substring("```json".length);
    }
    if (cleanedContent.endsWith("```")) {
        cleanedContent = cleanedContent.substring(0, cleanedContent.length - "```".length);
    }
    
    const firstBrace = cleanedContent.indexOf('{');
    const lastBrace = cleanedContent.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
        cleanedContent = cleanedContent.substring(firstBrace, lastBrace + 1);
    }
    
    cleanedContent = cleanedContent.trim();
    
    console.log(`[DEBUG] Cleaned Mistral Response:`, cleanedContent);

    return cleanedContent;
}

// Helper to safely parse a string as an integer, handling units like "g"
function safeParseInt(value: any): number {
  if (typeof value === 'string') {
    const match = value.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
  }
  return parseInt(value) || 0;
}

export async function generateSingleMealObject(
    userId: string,
    mealType: string,
    recentlyGenerated: any[] = []
) {
    const { user_prefs_string, pantry_list } = await getUserDataForPrompt(userId);

    let searchQuery = "";
    const mealKeywords = {
        "Breakfast": ["oatmeal", "smoothie"],
        "Lunch": ["hearty soup", "grain bowl"],
        "Dinner": ["stir-fry", "roast"],
        "Snacks": ["energy bites", "fruit parfait"]
    };
    const randomKeyword = mealKeywords[mealType]?.[0] || "tasty";
    searchQuery = `A creative ${randomKeyword} ${mealType} recipe that fits the profile: ${user_prefs_string}`;
    
    const retrievedRecipes = await searchRecipes(searchQuery);
    const retrievedContext = retrievedRecipes.map(recipe => `Title: ${recipe.name}`).join('\n\n');

    const avoidanceInstruction = recentlyGenerated.length > 0 ?
        `CRITICAL: Avoid generating meals similar to these: ${recentlyGenerated.join(', ')}.` : '';

    const promptContent = (
        `You are a meal planning expert. Your response MUST be a single, valid JSON object and nothing else. ` +
        `The JSON object must have the following top-level keys: 'name', 'ingredients', 'calories', 'protein', 'carbs', 'fats', 'instructions'. ` +
        `The 'ingredients' key must be an array of objects with a 'name' key. ` +
        `The nutritional values ('calories', 'protein', etc.) must be numbers, not strings with units. ` +
        `Provide the 'instructions' as a single string, with each step separated by a newline character.` +
        `Based on all the above, create a creative and unique meal for a single meal card, and provide the JSON response now.`
    );

    const rawResponse = await callMistralAI(promptContent);

    let meal;
    try {
        const aiResponse = JSON.parse(rawResponse);
        
        // Final, defensive reformatting
        const mealDataFromAI = aiResponse[mealType.toLowerCase()] || aiResponse;

        // Check if the instructions field is an array or a string
        let instructions = mealDataFromAI.instructions;
        if (Array.isArray(instructions)) {
            instructions = instructions.join('\n');
        } else if (typeof instructions !== 'string') {
            instructions = "";
        }

        meal = {
            id: aiResponse.id || crypto.randomUUID(),
            name: mealDataFromAI.title || mealDataFromAI.name || "Unnamed Meal",
            ingredients: (mealDataFromAI.ingredients || []).map(ing => ({ 
                name: ing.name || ing.item || ing, 
                unused: false 
            })),
            calories: safeParseInt(mealDataFromAI.calories || mealDataFromAI.nutritional_info?.calories || "0"),
            protein: safeParseInt(mealDataFromAI.protein || mealDataFromAI.nutritional_info?.protein || "0"),
            carbs: safeParseInt(mealDataFromAI.carbs || mealDataFromAI.nutritional_info?.carbohydrates || "0"),
            fats: safeParseInt(mealDataFromAI.fats || mealDataFromAI.nutritional_info?.healthy_fats || "0"),
            instructions: instructions,
            tags: mealDataFromAI.tags || mealDataFromAI.categories || [],
            image: mealDataFromAI.image || null,
        };
    } catch (e) {
        console.error(`[ERROR] Failed to parse or reformat Mistral response. The raw response was: "${rawResponse}"`);
        meal = { name: "Generation Failed", ingredients: [], calories: 0, protein: 0, carbs: 0, fats: 0, instructions: "AI failed to return a valid meal." };
    }
    
    return meal;
}
