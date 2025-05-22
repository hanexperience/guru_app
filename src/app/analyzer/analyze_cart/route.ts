// src/app/analyzer/analyze_cart/route.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { Mistral } from '@mistralai/mistralai';

// --- Type Definitions ---------------------------------
interface CartItem {
  product_id: string;
  name: string;
  quantity: number;
  price: number;
}

interface AnalyzeCartRequest {
  user_id: string;
  items: CartItem[];
}

interface AnalyzeCartResponse {
  overall_alignment: number;
  alignment_breakdown: Record<string, number>;
  recommendations: Recommendation[];
}

interface Recommendation {
  original_item: CartItem;
  alternatives: Alternative[];
}

interface Alternative {
  product_id: string;
  name: string;
  reason: string;
  price: number;
}

// --- Initialize Mistral Client -----------------------
const mistralApiKey = process.env.MISTRAL_API_KEY!;
const mistralAgentId = process.env.MISTRAL_AGENT_ID!;
if (!mistralApiKey || !mistralAgentId) {
  console.error('Mistral API key or Agent ID are missing in env');
}
const mistralClient = new Mistral({ apiKey: mistralApiKey });

// --- API Route ---------------------------------------
export async function POST(request: NextRequest) {
  try {
    const { user_id, items } = (await request.json()) as AnalyzeCartRequest;

    // 1. Fetch user preferences
    const userPrefs = await fetchUserPreferences(user_id);
    if (!userPrefs) {
      return NextResponse.json({ error: 'User preferences not found' }, { status: 404 });
    }

    // 2. Build the Mistral prompt
    const prompt = buildCartAnalysisPrompt(user_id, items, userPrefs);

    // 3. Call the Mistral agent
    const agentRaw = await callMistralAgent(prompt);

    // 4. Parse and map to our response shape
    const analysis = parseAgentResponse(agentRaw);

    return NextResponse.json(analysis);
  } catch (err: any) {
    console.error('analyze_cart error', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// --- Helper Functions --------------------------------

async function fetchUserPreferences(userId: string): Promise<any | null> {
  const { data, error } = await supabase
    .from('users')
    .select('diet_type, goals, medical_conditions, grocery_budget, meal_preferences, activity_level, meal_structure, cooking_time, food_allergies, household')
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    console.error('fetchUserPreferences error', error);
    return null;
  }

  return {
    diet: data.diet_type,
    goals: data.goals,
    medical_conditions: data.medical_conditions,
    grocery_budget: data.grocery_budget,
    meal_preferences: data.meal_preferences,
    activity_level: data.activity_level,
    meal_structure: data.meal_structure,
    cooking_time: data.cooking_time,
    allergies: data.food_allergies ? JSON.parse(data.food_allergies) : [],
    household: data.household ? JSON.parse(data.household) : {}
  };
}

function buildCartAnalysisPrompt(userId: string, items: CartItem[], prefs: any): string {
  const prefsSection = [
    `- Diet: ${prefs.diet}`,
    `- Allergies: ${prefs.allergies.join(', ')}`,
    `- Meal Structure: ${prefs.meal_structure}`,
    `- Cooking Time: ${prefs.cooking_time}`,
    `- Goals: ${prefs.goals}`,
    `- Budget: $${prefs.grocery_budget}`
  ].join('\n');

  const itemsJson = JSON.stringify(items, null, 2);

  return `Generate a shopping cart analysis for user ${userId}.\n` +
         `Use only items they have in their cart and align with their preferences.\n\n` +
         `User Preferences:\n${prefsSection}\n\n` +
         `Cart Items (JSON):\n${itemsJson}\n\n` +
         `Tasks:\n` +
         `1) Score overall alignment (0-100) and per-axis (diet, budget, allergies).\n` +
         `2) For items scoring <80 on any axis, suggest up to 3 alternatives with reasons (e.g., lower cost, higher protein).\n\n` +
         `Respond with valid JSON **only** in this format:\n` +
         `{
` +
         `  "overall_alignment": number,\n` +
         `  "alignment_breakdown": {"diet": number, "budget": number, "allergies": number},\n` +
         `  "recommendations": [\n` +
         `    {\n` +
         `      "original_item": {"product_id":"...","name":"...","quantity":0,"price":0},\n` +
         `      "alternatives": [\n` +
         `        {"product_id":"...","name":"...","reason":"...","price":0}\n` +
         `      ]\n` +
         `    }\n` +
         `  ]\n` +
         `}`;
}

async function callMistralAgent(prompt: string): Promise<any> {
  const response = await mistralClient.agents.complete({
    agentId: mistralAgentId,
    messages: [{ role: 'user', content: prompt }]
  });

  let content = response.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response from Mistral agent');

  // Strip markdown code fences if present
  let jsonString = content.trim();
  if (jsonString.startsWith('```')) {
    jsonString = jsonString.replace(/^```[a-z]*\r?\n/, '').replace(/```$/, '').trim();
  }

  try {
    return JSON.parse(jsonString);
  } catch (e) {
    console.error('Raw Mistral response:', content);
    throw new Error('Failed to parse Mistral response as JSON');
  }
}

function parseAgentResponse(raw: any): AnalyzeCartResponse {
  return {
    overall_alignment: raw.overall_alignment ?? 0,
    alignment_breakdown: raw.alignment_breakdown ?? {},
    recommendations: raw.recommendations ?? []
  };
}
