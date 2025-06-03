// src/app/analyzer/analyze_cart/route.ts
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { Mistral } from '@mistralai/mistralai';

// --- Mistral Client Setup ---
const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY!;
const MISTRAL_AGENT_ID = process.env.MISTRAL_AGENT_ID!;

if (!MISTRAL_API_KEY || !MISTRAL_AGENT_ID) {
  console.error('🔥 Mistral API Key or Agent ID is not configured in Vercel Environment Variables!');
}
const mistral = new Mistral({ apiKey: MISTRAL_API_KEY });

// --- Type Definitions (ensure these match your actual needs) ---
interface ClientCartItem {
  db_id: number; product_id: string; vendor: 'woolworths' | 'coles'; name: string;
  quantity: number; price: number; image_url?: string | null; category_path?: string;
}
interface PromptCartItemForInitialAI {
  product_id: string; name: string; quantity: number; price: number; vendor: string; category_path?: string;
}
interface AIParsedOriginalItem { product_id: string; name: string; quantity: number; price: number; }
interface AIParsedAlternativeSuggestion { product_id: string; name: string; reason: string; price: number; }
interface AIParsedRecommendation { original_item: AIParsedOriginalItem; alternatives: AIParsedAlternativeSuggestion[]; }
interface AIParsedResponse { overall_alignment: number; alignment_breakdown: Record<string, number>; recommendations: AIParsedRecommendation[]; }

interface EnrichedOriginalItem {
  db_id: number; product_id: string; name: string; quantity: number; price: number;
  image_url?: string | null; vendor_product_code: string; canonical_department?: string | null;
}
interface DbCandidate {
    id: number; product_id: string; product_name: string; price: number;
    unit_price?: string | null; image_url?: string | null; store?: string;
    canonical_department?: string | null; similarity_score: number;
}
interface EnrichedAlternative {
  db_id: number; product_id: string; name: string; price: number; unit_price?: any;
  image_url?: string | null; reason: string; vendor_product_code: string;
  store?: 'woolworths' | 'coles'; canonical_department?: string | null;
}
interface EnrichedRecommendation { original_item: EnrichedOriginalItem; alternatives: EnrichedAlternative[]; }
interface FinalAnalyzeResponse { analysisId?: number; overall_alignment: number; alignment_breakdown: Record<string, number>; recommendations: EnrichedRecommendation[]; }

// --- Helper Functions (fetchUserPreferences, buildInitialAnalysisPrompt, buildCandidatePickingPrompt, callMistralAgent, parseJsonResponse) ---
// (These functions should be the same as the last complete version provided)
async function fetchUserPreferences(userId: string) {
    const { data, error } = await supabase.from('users').select('diet_type, food_allergies, meal_structure, cooking_time').eq('user_id', userId).maybeSingle();
    if (error || !data) {
        console.warn(`User preferences not found for user_id: ${userId}. Using defaults.`);
        return { diet_type: "balanced", food_allergies: [], meal_structure: "3 meals a day", cooking_time: "30-60 minutes" };
    }
    let allergies = [];
    try {
        if (typeof data.food_allergies === 'string' && data.food_allergies.trim() !== "") allergies = JSON.parse(data.food_allergies);
        else if (Array.isArray(data.food_allergies)) allergies = data.food_allergies;
    } catch (e) { console.warn("Could not parse food_allergies JSON from DB:", data.food_allergies); }
    return {
        diet_type: data.diet_type || "balanced",
        food_allergies: allergies as string[],
        meal_structure: data.meal_structure || "3 meals a day",
        cooking_time: data.cooking_time || "30-60 minutes",
    };
}

function buildInitialAnalysisPrompt( userId: string, items: PromptCartItemForInitialAI[], prefs: any, axes: string[] ): string {
  const itemsJsonForAI = JSON.stringify(items.map(i => ({ product_id: i.product_id, name: i.name, quantity: i.quantity, price: i.price, vendor: i.vendor, category: i.category_path || "N/A" })), null, 2);
  const allergiesList = prefs.food_allergies.length > 0 ? prefs.food_allergies.join(', ') : 'none';
  const prefsSection = [`- Diet: ${prefs.diet_type}`, `- Allergies: ${allergiesList}`, `- Meal Structure: ${prefs.meal_structure}`, `- Cooking Time: ${prefs.cooking_time}`].join('\n');
  return `User ID: ${userId}\nUser Preferences:\n${prefsSection}\n\nCart Items (product_id is vendor SKU, category is its display category/department):\n${itemsJsonForAI}\n\nAnalyze the cart based on axes: ${axes.join(', ')}.
1. For "overall_alignment" and each axis in "alignment_breakdown", provide a score from 0 to 100.
2. For "recommendations", identify items that could be improved. For each "original_item" (identified by "product_id", "name", "quantity", "price"), suggest generic types of "alternatives" (with "product_id" as a placeholder like "SUGGESTED_ALT_SKU", "name" as type/description, "reason", "price").
Respond ONLY with valid JSON: { "overall_alignment": ..., "alignment_breakdown": ..., "recommendations": [ { "original_item": ..., "alternatives": [...] } ] }`.trim();
}

function buildCandidatePickingPrompt(
  originalItemName: string, originalItemSku: string, originalItemPrice: number,
  originalItemVendor: string, originalItemDepartment: string | null,
  dbCandidates: DbCandidate[],
  userPrefs: { diet_type: string; food_allergies: string[]; }, axes: string[]
): string {
  const candidatesListBlock = dbCandidates.length > 0
    ? dbCandidates.map(c => 
        `- Name: ${c.product_name} | SKU: ${c.product_id} | Price: $${(c.price || 0).toFixed(2)} | Store: ${c.store || 'N/A'}${c.canonical_department ? ` | Dept: ${c.canonical_department}` : ''}${typeof c.similarity_score === 'number' ? ` | Sim: ${c.similarity_score.toFixed(3)}` : ''}`
      ).join('\n')
    : 'No specific alternatives found in database matching department, similarity, and price criteria.';
  return `
Original Item: ${originalItemName} (SKU: ${originalItemSku}, Price: $${originalItemPrice.toFixed(2)}, Store: ${originalItemVendor}, Department: ${originalItemDepartment || 'N/A'})
User Preferences: Diet: ${userPrefs.diet_type}, Allergies: ${(userPrefs.food_allergies || []).join(', ') || 'none'}
Analysis Axes: ${axes.join(', ')}

Available Alternatives (from our database, filtered by department, name similarity, and price):
${candidatesListBlock}

Choose up to 2 of the BEST alternatives FROM THE PROVIDED LIST. For each chosen alternative, you MUST provide its "product_id" (which is the SKU from the list), "name" (from the list), "price" (from the list), and a "reason" explaining how it's a better fit based on the user preferences and analysis axes.
The product_id MUST be one of the SKUs from the "Available Alternatives" list.

Respond ONLY with a JSON array of objects in this exact format:
[
  { "product_id": "SKU_FROM_LIST", "name": "Name From List", "price": <price_from_list_as_number>, "reason": "Detailed reason..." }
]
If no alternatives from the list are suitable, respond with an empty array [].
`.trim();
}

async function callMistralAgent(prompt: string, agentId: string): Promise<string> { 
    const messages = [{ role: 'user', content: prompt }];
    try {
        const resp = await mistral.agents.complete({ agentId, messages });
        if (!resp.choices?.length || !resp.choices[0].message?.content) {
            console.error('❌ [Mistral Call] Invalid response structure from Mistral:', resp);
            throw new Error('Mistral returned no message content or invalid structure.');
        }
        return resp.choices[0].message.content;
    } catch (err: any) {
        console.error('❌ [Mistral Call] API call failed:', err.message);
        if(err.response) console.error('❌ [Mistral Call] Response Data:', err.response.data);
        else console.error('❌ [Mistral Call] Error object:', err);
        throw new Error(`Mistral API error: ${err.message}`);
    }
}
function parseJsonResponse<T>(raw: string, context: string): T {
    if (!raw || typeof raw.trim !== 'function') {
        console.error(`⚠️ [JSON Parse] Invalid raw string for ${context}: Received type ${typeof raw}`, raw);
        throw new Error(`Parsing ${context}: expected a non-empty string, got ${typeof raw}.`);
    }
    let jsonStr = raw.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '').trim();
    try {
        return JSON.parse(jsonStr) as T;
    } catch (e: any) {
        console.error(`❌ [JSON Parse] Failed for ${context}: Original string (approx ${raw.length} chars). Processed: "${jsonStr.substring(0,500)}..." Error:`, e);
        throw new Error(`AI_InvalidResponse for ${context}: ${e.message}. Check AI output format.`);
    }
}


// --- Main POST Handler ---
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("📦 [Analyzer Route] Received request. User ID:", body.user_id, "Items count:", body.items?.length);

    const {
      user_id,
      items: clientCartItems,
      axes = ['diet', 'budget', 'allergies'],
    } = body as {
      user_id: string;
      items: ClientCartItem[];
      axes?: string[];
    };

    if (!user_id || !clientCartItems || clientCartItems.length === 0) {
      return NextResponse.json({ error: "user_id and items are required." }, { status: 400 });
    }

    const userPrefs = await fetchUserPreferences(user_id);

    const promptCartItemsForInitialAI: PromptCartItemForInitialAI[] = clientCartItems.map(item => ({
        product_id: item.product_id, name: item.name, quantity: item.quantity, price: item.price, vendor: item.vendor, category_path: item.category_path
    }));
    const initialAnalysisPrompt = buildInitialAnalysisPrompt(user_id, promptCartItemsForInitialAI, userPrefs, axes);
    const rawInitialAIResponse = await callMistralAgent(initialAnalysisPrompt, MISTRAL_AGENT_ID);
    const initialAIAnalysis = parseJsonResponse<AIParsedResponse>(rawInitialAIResponse, "initial analysis");

    const enrichedRecommendationsPromises = initialAIAnalysis.recommendations.map(async (recFromAI) => {
      const originalClientItemData = clientCartItems.find(
        cItem => cItem.product_id === recFromAI.original_item.product_id &&
                 cItem.name === recFromAI.original_item.name
      );
      if (!originalClientItemData) {
        console.warn(`[Enrich] Original item (SKU: ${recFromAI.original_item.product_id}, Name: ${recFromAI.original_item.name}) from AI not found in client's cart. Skipping.`);
        return null;
      }

      const { data: originalProductDetails, error: lookupErr } = await supabase
        .from('grocery_products')
        .select('id, product_id, product_name, price, image_url, store, canonical_department')
        .eq('id', originalClientItemData.db_id)
        .single();

      if (lookupErr || !originalProductDetails) {
        console.error(`[Enrich] DB lookup for original product (db_id ${originalClientItemData.db_id}) failed:`, lookupErr);
        return { 
            original_item: { 
                db_id: originalClientItemData.db_id, product_id: originalClientItemData.product_id,
                name: originalClientItemData.name, quantity: recFromAI.original_item.quantity,
                price: originalClientItemData.price, image_url: originalClientItemData.image_url,
                vendor_product_code: originalClientItemData.product_id,
                canonical_department: originalClientItemData.category_path || null 
            }, 
            alternatives: [] 
        };
      }
      
      const originalName = originalProductDetails.product_name;
      const originalPrice = originalProductDetails.price;
      const originalDepartment = originalProductDetails.canonical_department; 
      const originalStore = originalProductDetails.store as ClientCartItem['vendor'] || originalClientItemData.vendor;

      console.log(`[Enrich] Processing original item: "${originalName}", Dept: ${originalDepartment}, Store: ${originalStore}, Price: ${originalPrice}`);

      const { data: dbCandidatesRpc, error: rpcError } = await supabase.rpc('get_products_with_similarity', {
        search_term: originalName,
        department_filter: originalDepartment, 
        store_filter: originalStore,
        price_min: typeof originalPrice === 'number' ? originalPrice * 0.7 : null,
        price_max: typeof originalPrice === 'number' ? originalPrice * 1.3 : null,
        exclude_db_id: originalProductDetails.id,
        result_limit: 10
      });

      if (rpcError) {
        console.error(`[Enrich] RPC 'get_products_with_similarity' failed for "${originalName}":`, rpcError);
      }
      
      const validDbCandidates: DbCandidate[] = (dbCandidatesRpc || []).filter((c: any): c is DbCandidate => typeof c.similarity_score === 'number' && c.similarity_score >= 0.10); 
      console.log(`[Enrich] Found ${validDbCandidates.length} DB candidates via RPC for "${originalName}" (Dept: ${originalDepartment}).`);

      let enrichedAlts: EnrichedAlternative[] = [];
      if (validDbCandidates.length > 0) {
        const candidatePickingPrompt = buildCandidatePickingPrompt(
          originalName, originalProductDetails.product_id, originalPrice,
          originalStore, originalDepartment, 
          validDbCandidates, 
          userPrefs, axes
        );
        const pickRaw = await callMistralAgent(candidatePickingPrompt, MISTRAL_AGENT_ID);
        
        // Refactored picksFromAI initialization and assignment
        const getPicksFromAI = (rawResponse: string): Array<{ product_id: string; name: string; price: number; reason: string }> => {
            try {
                const parsed = parseJsonResponse<any>(rawResponse, "candidate picks");
                if (Array.isArray(parsed)) {
                    return parsed;
                }
                console.warn("[Enrich] Mistral picks were not an array. Raw:", rawResponse, "Parsed:", parsed);
                return [];
            } catch (e: any) {
                console.error('[Enrich] Failed to parse AI picks JSON:', rawResponse, e.message);
                return [];
            }
        };
        const picksFromAI = getPicksFromAI(pickRaw);
        
        if (picksFromAI.length > 0) {
            enrichedAlts = picksFromAI.map(pick => {
              const pickedDbCandidate = validDbCandidates.find(c => c.product_id === pick.product_id && c.product_name === pick.name);
              if (pickedDbCandidate) {
                return {
                  db_id: pickedDbCandidate.id, product_id: pick.product_id, name: pickedDbCandidate.product_name,
                  price: pickedDbCandidate.price, unit_price: pickedDbCandidate.unit_price,
                  image_url: pickedDbCandidate.image_url, reason: pick.reason,
                  vendor_product_code: pick.product_id, store: pickedDbCandidate.store as ('woolworths' | 'coles' | undefined),
                  canonical_department: pickedDbCandidate.canonical_department
                };
              }
              console.warn(`[Enrich] AI picked SKU ${pick.product_id} (Name: ${pick.name}) not found precisely in provided DB candidate list from RPC.`);
              return null;
            }).filter(alt => alt !== null) as EnrichedAlternative[];
        } else {
            console.log(`[Enrich] No valid alternatives picked by AI for "${originalName}", or AI returned empty array.`);
        }
      }
      
      return {
        original_item: {
          db_id: originalClientItemData.db_id, product_id: originalClientItemData.product_id,
          name: originalName, 
          quantity: recFromAI.original_item.quantity, price: originalPrice, 
          image_url: originalProductDetails.image_url, vendor_product_code: originalClientItemData.product_id,
          canonical_department: originalDepartment 
        },
        alternatives: enrichedAlts,
      };
    });

    const finalEnrichedRecommendations = (await Promise.all(enrichedRecommendationsPromises))
                                          .filter(rec => rec !== null && rec.original_item) as EnrichedRecommendation[];

    const finalResponsePayload: FinalAnalyzeResponse = {
      overall_alignment: initialAIAnalysis.overall_alignment,
      alignment_breakdown: initialAIAnalysis.alignment_breakdown,
      recommendations: finalEnrichedRecommendations,
    };
    
    const { data: savedAnalysis, error: saveError } = await supabase
      .from('cart_analyses')
      .insert({ user_id, alignment_breakdown: finalResponsePayload.alignment_breakdown, 
                recommendations: finalResponsePayload.recommendations, applied_swaps: [], axes, })
      .select('id').single();

    if (saveError) console.error('[Analyzer Route] Supabase error saving cart analysis:', saveError);
    else if (savedAnalysis) finalResponsePayload.analysisId = savedAnalysis.id;

    return NextResponse.json(finalResponsePayload);

  } catch (err: any) {
    console.error('🛑 [Analyzer Route] Full unhandled error in POST:', err.message, err.cause ? `Cause: ${err.cause}`: '', err.stack ? err.stack.substring(0, 1000) : 'No stack');
    const errorDetail = err.cause ? `${err.message} | Cause: ${String(err.cause).substring(0,200)}` : err.message;
    return NextResponse.json({ error: `Analysis critical failure: ${String(err.message).substring(0,100)}`, detail: errorDetail.substring(0,500) }, { status: 500 });
  }
}