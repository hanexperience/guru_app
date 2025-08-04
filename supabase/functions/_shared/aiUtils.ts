// File: src/lib/aiUtils.ts

import { supabase } from './supabaseClient'
import { Mistral } from '@mistralai/mistralai'
import type { NextRequest } from 'next/server'

// ── Mistral Client Setup ─────────────────────────────────────────────────────────
const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY!
const MISTRAL_AGENT_ID = process.env.MISTRAL_AGENT_ID!

if (!MISTRAL_API_KEY || !MISTRAL_AGENT_ID) {
  console.error(
    '🔥 Mistral API Key or Agent ID is not configured in environment variables!'
  )
}
const mistral = new Mistral({ apiKey: MISTRAL_API_KEY })

// ── Types Used by Helpers ────────────────────────────────────────────────────────
interface UserPrefs {
  diet_type: string
  food_allergies: string[]
  meal_structure: string
  cooking_time: string
}

interface PromptCartItemForInitialAI {
  product_id: string
  name: string
  quantity: number
  price: number
  vendor: string
  category_path?: string | null
}

interface AIParsedOriginalItem {
  product_id: string
  name: string
  quantity: number
  price: number
}

interface AIParsedAlternativeSuggestion {
  product_id: string
  name: string
  reason: string
  price: number
}

interface AIParsedRecommendation {
  original_item: AIParsedOriginalItem
  alternatives: AIParsedAlternativeSuggestion[]
}

interface AIParsedResponse {
  overall_alignment: number
  alignment_breakdown: Record<string, number>
  recommendations: AIParsedRecommendation[]
}

interface DbCandidate {
  id: number
  product_id: string
  product_name: string
  price: number
  unit_price?: string | null
  image_url?: string | null
  store?: string
  canonical_department?: string | null
  similarity_score: number
}

/**
 * Fetch user preferences from Supabase.
 * Assumes a `users` table with columns:
 *   - user_id (uuid)
 *   - diet_type (text)
 *   - food_allergies (jsonb or text JSON)
 *   - meal_structure (text)
 *   - cooking_time (text)
 */
export async function fetchUserPreferences(
  userId: string
): Promise<UserPrefs> {
  const { data, error } = await supabase
    .from('users')
    .select(
      'diet_type, food_allergies, meal_structure, cooking_time'
    )
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !data) {
    console.warn(
      `⚠️ [aiUtils] User preferences not found for user_id: ${userId}. Using defaults.`
    )
    return {
      diet_type: 'balanced',
      food_allergies: [],
      meal_structure: '3 meals a day',
      cooking_time: '30-60 minutes',
    }
  }

  // Parse food_allergies if it’s a JSON string
  let allergies: string[] = []
  if (data.food_allergies) {
    try {
      if (typeof data.food_allergies === 'string') {
        allergies = JSON.parse(data.food_allergies)
      } else if (Array.isArray(data.food_allergies)) {
        allergies = data.food_allergies
      }
    } catch {
      console.warn(
        '⚠️ [aiUtils] Could not parse food_allergies JSON from DB:',
        data.food_allergies
      )
    }
  }

  return {
    diet_type: data.diet_type || 'balanced',
    food_allergies: allergies,
    meal_structure: data.meal_structure || '3 meals a day',
    cooking_time: data.cooking_time || '30-60 minutes',
  }
}

/**
 * Build the initial prompt for AI to analyze the shopping cart.
 * Embeds user preferences and cart items, and asks for alignment scores + recommendations.
 */
export function buildInitialAnalysisPrompt(
  userId: string,
  items: PromptCartItemForInitialAI[],
  prefs: UserPrefs,
  axes: string[]
): string {
  const itemsJsonForAI = JSON.stringify(
    items.map((i) => ({
      product_id: i.product_id,
      name: i.name,
      quantity: i.quantity,
      price: i.price,
      vendor: i.vendor,
      category: i.category_path || 'N/A',
    })),
    null,
    2
  )

  const allergiesList =
    prefs.food_allergies.length > 0
      ? prefs.food_allergies.join(', ')
      : 'none'

  const prefsSection = [
    `- Diet: ${prefs.diet_type}`,
    `- Allergies: ${allergiesList}`,
    `- Meal Structure: ${prefs.meal_structure}`,
    `- Cooking Time: ${prefs.cooking_time}`,
  ].join('\n')

  return `
You are a helpful shopping assistant. Your task is to analyze a user's shopping cart based on their preferences and the analysis axes provided.

User ID: ${userId}

User Preferences:
${prefsSection}

Analysis Axes: ${axes.join(', ')}

Cart Items:
${itemsJsonForAI}

Your Instructions:
1.  First, provide an "overall_alignment" score and a score for each axis in "alignment_breakdown" from 0 to 100.
2.  Next, review EVERY SINGLE ITEM in the user's cart. For EACH ITEM where a better alternative is plausible based on the user's preferences and the analysis axes, you MUST include it in the "recommendations" array.
3.  Do not be selective. Your goal is to return a recommendation object for every possible item that could be improved. If you believe no better alternative could exist for an item, you may omit it from the recommendations array.

Respond ONLY with valid JSON in this exact format:
{
  "overall_alignment": <number>,
  "alignment_breakdown": { "<axis>": <number>, ... },
  "recommendations": [
    {
      "original_item": {
        "product_id": <string>,
        "name": <string>,
        "quantity": <number>,
        "price": <number>
      },
      "alternatives": [
        { "product_id": "SUGGESTED_ALT_SKU", "name": "e.g., 'A lower-sugar yogurt alternative'", "reason": "This would better align with a low-sugar diet.", "price": 0.0 },
        ...
      ]
    },
    ...
  ]
}
`.trim();
}

/**
 * Build the prompt that asks the AI to pick from a list of DB candidates.
 * originalItemDepartment may be null if unknown.
 */
export function buildCandidatePickingPrompt(
  originalItemName: string,
  originalItemSku: string,
  originalItemPrice: number,
  originalItemVendor: string,
  originalItemDepartment: string | null,
  dbCandidates: DbCandidate[],
  userPrefs: { diet_type: string; food_allergies: string[] },
  axes: string[]
): string {
  const candidatesListBlock = dbCandidates.length
    ? dbCandidates
        .map(
          (c) =>
            `- Name: ${c.product_name} | SKU: ${c.product_id} | Price: $${c.price.toFixed(
              2
            )}${c.store ? ` | Store: ${c.store}` : ''}${
              c.canonical_department ? ` | Dept: ${c.canonical_department}` : ''
            }${typeof c.similarity_score === 'number'
              ? ` | Sim: ${c.similarity_score.toFixed(3)}`
              : ''}`
        )
        .join('\n')
    : 'No specific alternatives found.'

  const allergiesList =
    userPrefs.food_allergies.length > 0
      ? userPrefs.food_allergies.join(', ')
      : 'none'

  return `
Original Item: ${originalItemName} (SKU: ${originalItemSku}, Price: $${originalItemPrice.toFixed(
    2
  )}, Store: ${originalItemVendor}, Department: ${
    originalItemDepartment || 'N/A'
  })
User Preferences: Diet: ${userPrefs.diet_type}, Allergies: ${allergiesList}
Analysis Axes: ${axes.join(', ')}

Available Alternatives (filtered by department, similarity, price):
${candidatesListBlock}

Choose up to 2 of the BEST alternatives FROM THE PROVIDED LIST. For each chosen alternative, provide:
  - product_id (must match SKU in list)
  - name (exactly as in list)
  - price (as number)
  - reason (why it’s a better fit based on preferences & axes)

Return ONLY a JSON array of objects, e.g.:
[
  {
    "product_id": "ABC123",
    "name": "Example Substitute",
    "price": 4.99,
    "reason": "Lower sugar content and matches dietary preference"
  },
  ...
]

If none are suitable, return [].
`.trim()
}

/**
 * Call the Mistral agent via the @mistralai/mistralai SDK.
 * Uses mistral.agents.complete(...) exactly as your working code did.
 */
export async function callMistralAgent(
  prompt: string,
  agentId: string
): Promise<string> {
  try {
    const resp = await mistral.agents.complete({
      agentId,
      messages: [{ role: 'user', content: prompt }],
    })
    // The SDK returns: { choices: [ { message: { content: "..." }, ... }, ... ] }
    if (
      !resp.choices?.length ||
      !resp.choices[0].message?.content
    ) {
      console.error(
        '❌ [Mistral Call] Invalid response from Mistral:',
        JSON.stringify(resp)
      )
      throw new Error(
        'Mistral returned no message content or invalid structure.'
      )
    }
    return resp.choices[0].message.content
  } catch (err: any) {
    console.error('❌ [Mistral Call] API call failed:', err.message)
    if (err.response) {
      console.error('❌ [Mistral Call] Response Data:', err.response.data)
    } else {
      console.error('❌ [Mistral Call] Error object:', err)
    }
    throw new Error(`Mistral API error: ${err.message}`)
  }
}

/**
 * Parse a JSON‐formatted AI response safely.
 * Strips markdown fences (```json … ```) if present, then does JSON.parse.
 */
// In src/lib/aiUtils.ts, replace parseJsonResponse with:

export function parseJsonResponse<T>(raw: string, context: string): T {
  if (!raw || typeof raw !== 'string') {
    console.error(
      `⚠️ [JSON Parse] Expected string for ${context}, got ${typeof raw}:`,
      raw
    )
    throw new Error(
      `Parsing ${context}: expected a non-empty string, got ${typeof raw}.`
    )
  }

  // 1) Remove triple‐backtick fences if present:
  let jsonStr = raw
    .trim()
    .replace(/^```(?:json)?\s*/, '')
    .replace(/\s*```$/, '')
    .trim()

  // 2) Remove any trailing commas before } or ]:
  //    e.g. change `[ { ... }, ]` to `[ { ... } ]`
  jsonStr = jsonStr.replace(/,\s*(?=[}\]])/g, '')

  try {
    return JSON.parse(jsonStr) as T
  } catch (e: any) {
    console.error(
      `❌ [JSON Parse] Failed for ${context}. Processed string (first 500 chars):\n`,
      jsonStr.substring(0, 500),
      '\nError:',
      e
    )
    throw new Error(
      `AI_InvalidResponse for ${context}: ${e.message}. Check AI output format.`
    )
  }
}
