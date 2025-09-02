// supabase/functions/ai_assistant/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';

const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://localhost',
  'https://enjoycovered.com',
  'http://www.enjoycovered.com',
];

const MISTRAL_API_KEY = Deno.env.get("MISTRAL_API_KEY")!;
const MISTRAL_MODEL = "mistral-small-latest"; 

function extractJson(str: string): object | null {
  const match = str.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      return JSON.parse(match[0]);
    } catch (e) {
      console.error("Failed to parse extracted JSON:", e);
      return null;
    }
  }
  return null;
}

serve(async (req) => {
  const origin = req.headers.get('Origin') || '';
  const corsHeaders = {
    'Access-Control-Allow-Origin': allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Unauthorized');
    const token = authHeader.replace('Bearer ', '');
    const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SERVICE_ROLE_KEY') ?? '');
    const { data: { user } } = await supabaseAdmin.auth.getUser(token);
    if (!user) throw new Error('Unauthorized');

    const { query } = await req.json();
    if (!query) throw new Error('No query provided');

    // --- STEP 1: CLASSIFICATION ---
    // FIX: A much more detailed prompt with examples to improve accuracy.
    const classificationPrompt = `
      Analyze the user's query to determine their intent. The two possible intents are "recipe_generation" or "general_chat".

      - Use "recipe_generation" if the user is asking for a specific recipe, a type of recipe, or ideas for what to cook.
      - Use "general_chat" for greetings, questions about cooking techniques, or any other conversational text.

      Here are some examples:
      - Query: "Give me a recipe for lasagna" -> Intent: "recipe_generation"
      - Query: "I have chicken and rice, what can I make?" -> Intent: "recipe_generation"
      - Query: "Hi there!" -> Intent: "general_chat"
      - Query: "are you able to assist me in making a meal?" -> Intent: "general_chat"
      - Query: "How do I poach an egg?" -> Intent: "general_chat"

      Now, classify the following user query: "${query}"

      Respond with ONLY a single, valid JSON object with one key: "intent".
    `;

    const classificationResponse = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${MISTRAL_API_KEY}` },
      body: JSON.stringify({
        model: MISTRAL_MODEL,
        messages: [{ role: 'user', content: classificationPrompt }],
        response_format: { type: 'json_object' }
      }),
    });

    if (!classificationResponse.ok) throw new Error("Intent classification failed.");
    const classificationData = await classificationResponse.json();
    const intent = JSON.parse(classificationData.choices[0]?.message.content).intent;
    console.log(`Determined user intent: ${intent}`);


    // --- STEP 2: EXECUTION (No changes needed here) ---
    if (intent === 'recipe_generation') {
      const recipePrompt = `
        You are a helpful recipe assistant. A user has asked for a recipe with the following request: "${query}".
        Your task is to generate a complete recipe based on this request.
        Respond with ONLY a single, valid JSON object with the exact following structure:
        {
          "name": "Recipe Name", "calories": number, "protein": number, "carbs": number, "fats": number,
          "cookTime": number (in minutes), "servings": number, "difficulty": "Easy" | "Medium" | "Hard",
          "ingredients": [ { "name": "Ingredient Name", "amount": "e.g., 2 cups" } ],
          "instructions": [ "Step 1...", "Step 2..." ]
        }
      `;
      
      const mistralResponse = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${MISTRAL_API_KEY}` },
        body: JSON.stringify({
          model: MISTRAL_MODEL,
          messages: [{ role: 'user', content: recipePrompt }],
          response_format: { type: 'json_object' }
        }),
      });

      if (!mistralResponse.ok) throw new Error("Mistral API error during recipe generation.");
      
      const mistralData = await mistralResponse.json();
      const rawContent = mistralData.choices[0]?.message.content;
      const recipeJson = extractJson(rawContent);
      if (!recipeJson) throw new Error("AI did not return a valid recipe format.");

      return new Response(JSON.stringify({ recipe: recipeJson }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });

    } else {
      const generalPrompt = `You are a friendly and helpful assistant. Please answer the user's question conversationally: "${query}"`;

      const mistralResponse = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${MISTRAL_API_KEY}` },
        body: JSON.stringify({
          model: MISTRAL_MODEL,
          messages: [{ role: 'user', content: generalPrompt }]
        }),
      });

      if (!mistralResponse.ok) throw new Error("Mistral API error during general chat.");

      const mistralData = await mistralResponse.json();
      const reply = mistralData.choices[0]?.message.content.trim();
      
      return new Response(JSON.stringify({ reply: reply }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

  } catch (err: any) {
    console.error("Error in ai_assistant function:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});