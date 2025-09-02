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

// Helper function to extract JSON from a string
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

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    const { data: { user } } = await supabaseAdmin.auth.getUser(token);
    if (!user) throw new Error('Unauthorized');

    const { query } = await req.json();
    if (!query) throw new Error('No query provided');

    const recipePrompt = `
      You are a helpful recipe assistant. A user has asked for a recipe with the following request: "${query}".
      
      Your task is to generate a complete recipe based on this request.
      Respond with ONLY a single, valid JSON object. Do not include any text before or after the JSON.
      The JSON object must have the following structure:
      {
        "name": "Recipe Name",
        "calories": number,
        "protein": number,
        "carbs": number,
        "fats": number,
        "cookTime": number (in minutes),
        "servings": number,
        "difficulty": "Easy", "Medium", or "Hard",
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

    if (!mistralResponse.ok) {
        const errorData = await mistralResponse.json();
        throw new Error(`Mistral API error: ${JSON.stringify(errorData)}`);
    }

    const mistralData = await mistralResponse.json();
    const rawContent = mistralData.choices[0]?.message.content;

    // FIX: Use the helper function to safely parse the JSON
    const recipeJson = extractJson(rawContent);
    if (!recipeJson) {
      throw new Error("AI did not return a valid recipe format.");
    }

    return new Response(JSON.stringify({ recipe: recipeJson }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error("Error in ai_assistant function:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});