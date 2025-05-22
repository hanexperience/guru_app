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

interface AnalyzeResponse {
  overall_alignment: number
  alignment_breakdown: Record<string, number>
  recommendations: {
    original_item: {
      product_id: string
      name: string
      quantity: number
      price: number
    }
    alternatives: Array<{
      product_id: string
      name: string
      reason: string
      // these will be filled in by our enrichment step:
      vendor_product_code?: string
      price?: number
      unit_price?: number
      availability?: string
      image_url?: string
    }>
  }[]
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
  // 1) Parse payload
  const { user_id, items } = await request.json()

  // 2) Fetch prefs, build prompt, call Mistral…
  const prefs = await fetchUserPreferences(user_id)
  const prompt = buildCartAnalysisPrompt(user_id, items, prefs)
  const rawAgent = await callMistralAgent(prompt)

  // 3) Parse into our type
  const analysis: AnalyzeResponse = parseAgentResponse(rawAgent)

  // 4) Enrichment: join each alternative to live product tables
  const enrichedRecs = await Promise.all(
    analysis.recommendations.map(async (rec) => {
      const enrichedAlts = await Promise.all(
        rec.alternatives.map(async (alt) => {
          // Try Coles first
          const { data: colesRow } = await supabase
            .from('coles_products')
            .select('product_id, price, unit_price, availability, image_url')
            .eq('id', alt.product_id)
            .maybeSingle()

          if (colesRow) {
            return {
              ...alt,
              vendor_product_code: colesRow.product_id,
              price: colesRow.price,
              unit_price: colesRow.unit_price,
              availability: colesRow.availability,
              image_url: colesRow.image_url,
            }
          }

          // Fallback to Woolworths
          const { data: woolRow } = await supabase
            .from('woolworths_products')
            .select(
              'woolworths_product_id, price, unit_price, availability, image_url'
            )
            .eq('id', alt.product_id)
            .maybeSingle()

          if (woolRow) {
            return {
              ...alt,
              vendor_product_code: woolRow.woolworths_product_id,
              price: woolRow.price,
              unit_price: woolRow.unit_price,
              availability: woolRow.availability,
              image_url: woolRow.image_url,
            }
          }

          // If no match, just return the original alt
          return alt
        })
      )

      return {
        ...rec,
        alternatives: enrichedAlts,
      }
    })
  )

  analysis.recommendations = enrichedRecs

  // 5) Return enriched response
  return NextResponse.json(analysis)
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

type CartItem = { product_id: string; name: string; quantity: number; price: number }

function buildCartAnalysisPrompt(
  userId: string,
  items: CartItem[],
  prefs: {
    diet_type: string
    food_allergies: string[]
    meal_structure: string
    cooking_time: string
    // …plus any other prefs you fetch…
  }
): string {
  const {
    diet_type,
    food_allergies = [],
    meal_structure,
    cooking_time,
  } = prefs

  const prefsSection = [
    `- Diet: ${diet_type}`,
    `- Allergies: ${food_allergies.join(', ') || 'none'}`,
    `- Meal Structure: ${meal_structure}`,
    `- Cooking Time: ${cooking_time}`,
    // add more axes here if you like
  ].join('\n')

  const itemsJson = JSON.stringify(
    items.map(i => ({
      name: i.name,
      quantity: i.quantity,
      price: i.price,
    })),
    null,
    2
  )


  return `
User ID: ${userId}

User Preferences:
${prefsSection}

Cart Items:
${itemsJson}

Please do two things:
1. Score how well each item aligns with their preferences (0–100).
2. For any under‐performing item, suggest up to 2 alternatives available in the same store, giving “reason” and a product_id.

Respond with JSON only in this shape:
{
  "overall_alignment": <number>,
  "alignment_breakdown": { "diet":<number>, "budget":<number>, "allergies":<number> },
  "recommendations": [
    {
      "original_item": { "product_id":"...", "name":"...", "quantity":1, "price":4.5 },
      "alternatives": [
        { "product_id":"...", "name":"...", "reason":"...", "price":3.99 }
      ]
    },
    …
  ]
}
`.trim()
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
