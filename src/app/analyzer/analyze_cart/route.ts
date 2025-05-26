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


export async function POST(request: NextRequest) {
  try {
    // 1) Parse incoming payload
    const {
      user_id,
      items: cartItems,
      axes = ['diet', 'budget', 'allergies'],
    } = await request.json() as {
      user_id: string
      items: Array<{
        product_id: string       // vendor SKU
        vendor: 'woolworths' | 'coles'
        name: string
        quantity: number
        price: number
      }>
      axes?: string[]
    }

    // 2) Initial Mistral analysis
    const prefs    = await fetchUserPreferences(user_id)
    const prompt   = buildCartAnalysisPrompt(user_id, cartItems, prefs, axes)
    const raw      = await callMistralAgent(prompt)
    const analysis = parseAgentResponse(raw)

    // 3) Enrich each cart item
    const enrichedRecs = await Promise.all(
      cartItems.map(async orig => {
        const table  = orig.vendor === 'woolworths'
          ? 'woolworths_products'
          : 'coles_products'
        const skuCol = 'product_id'    // both tables share this column

        // 3a) Normalize SKU to a number
        const codeNum = Number(orig.product_id)
        if (Number.isNaN(codeNum)) {
          throw new Error(`Invalid SKU number: ${orig.product_id}`)
        }

        // 3b) Lookup the original product row (limit to 1)
        const selectOriginal = `
          ${skuCol},
          product_name,
          price,
          image_url,
          canonical_category_id,
          canonical_category:categories(name)
        `
        const { data: row, error: lookupErr } = await supabase
          .from(table)
          .select(selectOriginal)
          .eq(skuCol, codeNum)
          .limit(1)
          .maybeSingle()

        if (lookupErr) console.error('Supabase lookup error:', lookupErr)
        if (!row) {
          throw new Error(`Lookup failed for ${orig.vendor} SKU=${orig.product_id}`)
        }

        // Flatten the original row
        const originalRow = {
          product_id:            String((row as any)[skuCol]),
          product_name:          row.product_name,
          price:                 row.price,
          image_url:             row.image_url,
          category_path:         row.canonical_category?.name ?? '',
          canonical_category_id: row.canonical_category_id,
        }

        // 3c) Fetch 5 live candidates in same category & price‐band
        const { canonical_category_id: origCatId, price: origPrice } = originalRow
        const selectCandidates = `
          ${skuCol},
          product_name,
          price,
          unit_price,
          image_url
        `
        const { data: candidates, error: candErr } = await supabase
          .from(table)
          .select(selectCandidates)
          .eq('canonical_category_id', origCatId)
          .gte('price', origPrice * 0.9)
          .lte('price', origPrice * 1.1)
          .limit(5)

        if (candErr) console.error('Supabase candidates error:', candErr)
        const candidatesList = candidates ?? []

        // 3d) Ask Mistral to pick the best 2
        const listBlock = candidatesList
          .map(c => `- ${c.product_name} | SKU:${(c as any)[skuCol]} | $${c.price}`)
          .join('\n')
        const pickPrompt = `
Original: ${originalRow.product_name} (SKU ${originalRow.product_id}, $${originalRow.price})

Here are 5 live options in the same category (“${originalRow.category_path}”):
${listBlock}

Choose the best 2 to improve on diet, budget, and allergies.
Respond ONLY with a JSON array of objects:
[ { "product_id":"…", "reason":"…", "price":<number> }, … ]
        `.trim()

        let pickRaw = (await mistral.agents.complete({
          agentId: MISTRAL_AGENT_ID,
          messages: [{ role: 'user', content: pickPrompt }],
        })).choices[0].message.content.trim()

        if (pickRaw.startsWith('```')) {
          pickRaw = pickRaw.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '').trim()
        }

        let picks: Array<{ product_id: string; reason: string; price: number }>
        try {
          picks = JSON.parse(pickRaw)
        } catch (e: any) {
          console.error('Failed to parse picks JSON:', pickRaw, e)
          throw new Error(`Failed to parse picks JSON: ${e.message}`)
        }

// ── inside your picks.map(async pick => { … }) ──

// 3e) Stitch picks back to metadata, with smarter fallback
const alternatives = await Promise.all(
  picks.map(async pick => {
    // first try the 5 live store candidates
    let match = candidatesList.find(
      c => String((c as any)[skuCol]) === pick.product_id
    )

    if (!match) {
      // 1) try a full-table lookup in the same store
      const { data: extra, error: extraErr } = await supabase
        .from(table)
        .select(selectCandidates)
        .eq(skuCol, Number(pick.product_id))
        .limit(1)
        .maybeSingle()

      if (extraErr) console.error('Store fallback errored:', extraErr)
      if (extra) {
        match = extra
      }
    }

    if (!match) {
      // 2) FINAL fallback: check your grocery_items table by internal id
      const idNum = Number(pick.product_id)
      const { data: gi, error: giErr } = await supabase
        .from('grocery_items')
        .select(`
          id AS product_id,
          item_name AS product_name,
          price,
          image_url,
          unit_price
        `)
        .eq('id', idNum)
        .maybeSingle()
      if (giErr) console.error('Grocery_items lookup errored:', giErr)
      if (gi) {
        // adapt it to the same shape
        match = {
          [skuCol]:     String(gi.product_id),
          product_name: gi.product_name,
          price:        gi.price,
          image_url:    gi.image_url,
          unit_price:   (gi as any).unit_price,
        } as any
      }
    }

    if (!match) {
      // still not found anywhere? bail
      throw new Error(`Unable to look up SKU ${pick.product_id}`)
    }

    return {
      product_id: pick.product_id,
      name:        match.product_name,
      price:       pick.price,
      unit_price:  (match as any).unit_price,
      image_url:   match.image_url,
      reason:      pick.reason,
    }
  })
)

        return {
          original_item: {
            product_id:          orig.product_id,
            name:                orig.name,
            quantity:            orig.quantity,
            price:               orig.price,
            image_url:           originalRow.image_url,
            vendor_product_code: originalRow.product_id,
          },
          alternatives,
        }
      })
    )
   // 4) Save to cart_analysys
   const { data: saved, error: saveErr } = await supabase
   .from('cart_analysys')
   .insert({
     user_id,
     alignment_breakdown: JSON.stringify(analysis.alignment_breakdown),
     recommendations:     JSON.stringify(enrichedRecs),
     applied_swaps:       JSON.stringify([]),
   })
   .select('id')
   .single()

 if (saveErr) console.error('Could not save analysis:', saveErr)
 const analysisId = saved?.id

 // 5) Attach both recommendations **and** the new ID
 analysis.recommendations = enrichedRecs
 analysis.analysis_id     = analysisId

 return NextResponse.json(analysis)

} catch (err: any) {
 console.error('🛑 analyze_cart error:', err)
 return NextResponse.json({ error: err.message }, { status: 500 })
}
}