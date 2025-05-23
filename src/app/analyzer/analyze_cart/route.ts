// src/app/analyzer/analyze_cart/route.ts

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabaseClient'
import { Mistral } from '@mistralai/mistralai'

// ——— Types —————————————————————————————————————
interface CartItem {
  product_id: string
  name: string
  quantity: number
  price: number
}

interface AlternativeRaw {
  product_id: string
  name: string
  reason: string
  price: number
}

interface RecommendationRaw {
  original_item: CartItem
  alternatives: AlternativeRaw[]
}

interface AnalyzeResponse {
  analysisId?: number
  overall_alignment: number
  alignment_breakdown: Record<string, number>
  recommendations: RecommendationRaw[]
}

// ——— Mistral client setup ——————————————————————
const mistral = new Mistral({
  apiKey: process.env.MISTRAL_API_KEY!,
  serverURL: 'https://api.mistral.ai',  // point at the correct host
  debugLogger: console,
})
const MISTRAL_AGENT_ID = process.env.MISTRAL_AGENT_ID!

// ——— Helpers ——————————————————————————————————

async function fetchUserPreferences(userId: string) {
  const { data, error } = await supabase
    .from('users')
    .select('diet_type, food_allergies, meal_structure, cooking_time')
    .eq('user_id', userId)
    .maybeSingle()
  if (error || !data) throw new Error('User preferences not found')
  return {
    diet_type: data.diet_type,
    food_allergies: data.food_allergies as string[] | null,
    meal_structure: data.meal_structure,
    cooking_time: data.cooking_time,
  }
}

function buildCartAnalysisPrompt(
  userId: string,
  items: CartItem[],
  prefs: {
    diet_type: string
    food_allergies: string[] | null
    meal_structure: string
    cooking_time: string
  },
  axes: string[]
): string {
  // ensure food_allergies is an array
  const allergiesList = Array.isArray(prefs.food_allergies)
    ? prefs.food_allergies
    : []

  const prefsSection = [
    `- Diet: ${prefs.diet_type}`,
    `- Allergies: ${allergiesList.length ? allergiesList.join(', ') : 'none'}`,
    `- Meal Structure: ${prefs.meal_structure}`,
    `- Cooking Time: ${prefs.cooking_time}`,
  ].join('\n')

  const itemsJson = JSON.stringify(
    items.map((i) => ({
      product_id: i.product_id,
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

Do two things:
1. Score each dimension (${axes.join(', ')}) for the cart on a 0–100 scale.
2. For any item underperforming on any axis, suggest up to 2 alternatives, with “reason”, “product_id”, and “price”.

Respond **only** with JSON in this format:
{
  "overall_alignment": <number>,
  "alignment_breakdown": {
    ${axes.map((a) => `"${a}": <number>`).join(',\n    ')}
  },
  "recommendations":[
    {
      "original_item": { "product_id":"...", "name":"...", "quantity":1, "price":4.5 },
      "alternatives":[
        { "product_id":"...", "name":"...", "reason":"...", "price":3.99 }
      ]
    }
  ]
}
`.trim()
}

async function callMistralAgent(prompt: string): Promise<string> {
  // 🐞 debug: show the real agent ID
  console.log('🔎 Using Agent ID:', JSON.stringify(MISTRAL_AGENT_ID))

  // 🐞 debug: show the request body
  const messages = [{ role: 'user', content: prompt }]
  console.log('🔎 Mistral request:', JSON.stringify({ agentId: MISTRAL_AGENT_ID, messages }, null, 2))

  try {
    const resp = await mistral.agents.complete({
      agentId: MISTRAL_AGENT_ID,
      messages,
    })
    return resp.choices[0].message.content
  } catch (err: any) {
    // 🐞 debug: print every bit of the HTTP error
    console.error('❌ Mistral HTTP status:', err.response?.status)
    console.error('❌ Mistral statusText :', err.response?.statusText)
    console.error('❌ Mistral responseData:', JSON.stringify(err.response?.data, null, 2))
    throw err
  }
}


function parseAgentResponse(raw: string): AnalyzeResponse {
  let json = raw.trim()
  if (json.startsWith('```')) {
    json = json.replace(/```json?/, '').replace(/```$/, '').trim()
  }
  return JSON.parse(json)
}

// ——— The API Route ——————————————————————————
export async function POST(request: NextRequest) {
  console.log('🔑 Mistral API Key present:', Boolean(process.env.MISTRAL_API_KEY))
  console.log('🆔 Mistral Agent ID present:', Boolean(process.env.MISTRAL_AGENT_ID))
  console.log('👉 Supabase URL present:', Boolean(process.env.SUPABASE_URL))
  console.log('🔒 Supabase Key present:', Boolean(process.env.SUPABASE_KEY))
  try {
    // 1) Parse request body
    const { user_id, items, axes = ['diet', 'budget', 'allergies'] } =
      await request.json()

    // 2) Run analysis through Mistral
    const prefs = await fetchUserPreferences(user_id)
    const prompt = buildCartAnalysisPrompt(user_id, items as CartItem[], prefs, axes)
    const raw = await callMistralAgent(prompt)
    const analysis: AnalyzeResponse = parseAgentResponse(raw)

    // 3) Enrich recommendations
// … inside your POST handler, where you enrich each recommendation …
    const enrichedRecs = await Promise.all(
      analysis.recommendations.map(async (rec) => {
        const enrichedAlts = await Promise.all(
          rec.alternatives.map(async (alt) => {
            // Try Coles
                      const { data: colesRow } = await supabase
                        .from('coles_products')
                        .select('product_id, product_name, price, unit_price, availability, image_url')
                        // join on the SKU column, not our internal PK
                        .eq('product_id', alt.product_id)
                        .maybeSingle()
            if (colesRow) {
              console.log(`✅ [Enrich] Coles match for ${alt.product_id}`)
              return {
                name:             colesRow.product_name,
                vendor_product_code: colesRow.product_id,
                price:               colesRow.price,
                unit_price:          colesRow.unit_price,
                availability:        colesRow.availability,
                image_url:           colesRow.image_url,
                foundInDB:           true,    // <-- mark it
              }
            }

            // Fallback to Woolworths
            const { data: woolRow } = await supabase
              .from('woolworths_products')
              .select('woolworths_product_id, product_name, price, unit_price, availability, image_url')
              .eq('woolworths_product_id', alt.product_id)
              .maybeSingle()

            if (woolRow) {
              console.log(`✅ [Enrich] Woolworths match for ${alt.product_id}`)
              return {
                name:             woolRow.product_name,
                vendor_product_code: woolRow.woolworths_product_id,
                price:               woolRow.price,
                unit_price:          woolRow.unit_price,
                availability:        woolRow.availability,
                image_url:           woolRow.image_url,
                foundInDB:           true,
              }
            }

            // No match at all
            console.warn(`❌ [Enrich] No DB match for ${alt.product_id}`)
            return {
              ...alt,
              foundInDB: false,        // <-- explicitly false
            }
          })
        )

        return {
          ...rec,
          alternatives: enrichedAlts,
        }
      })
    )
    analysis.recommendations = enrichedRecs


    // 4) Persist and attach analysisId
    const { data: saved, error: saveErr } = await supabase
      .from('cart_analyses')
      .insert([
        {
          user_id,
          alignment_breakdown: analysis.alignment_breakdown,
          recommendations: analysis.recommendations,
        },
      ])
      .select('id')
      .single()
    if (!saveErr && saved) analysis.analysisId = saved.id

    // 5) Return the result
    return NextResponse.json(analysis)
  } catch (err: any) {
    console.error('🛑 analyze_cart error:', err)
    return NextResponse.json({ error: err.message || 'Unknown error' }, { status: 500 })
  }
}
