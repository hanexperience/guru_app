// /supabase/functions/analyze-cart/index.ts

import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0'
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts'

// --- CORS HEADERS ---
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// --- MISTRAL API DETAILS ---
const MISTRAL_API_KEY = Deno.env.get('MISTRAL_API_KEY')

// --- TYPE DEFINITIONS ---
interface ClientCartItem {
  db_id: number;
  product_id: string;
  vendor: 'woolworths' | 'coles';
  name: string;
  quantity: number;
  price: number;
  image_url?: string | null;
  category_path?: string;
}

interface EnrichedRecommendation {
  original_item: any;
  alternatives: any[];
}

interface FinalAnalyzeResponse {
  analysisId?: number;
  overall_alignment: number;
  alignment_breakdown: Record<string, number>;
  recommendations: EnrichedRecommendation[];
}

interface AIParsedResponse {
  overall_alignment: number;
  alignment_breakdown: Record<string, number>;
  recommendations: any[];
}

// --- AI UTILS ---
async function fetchUserPreferences(supabase: SupabaseClient, userId: string) {
    const { data, error } = await supabase
        .from('users')
        .select('dietary_needs, food_allergies, goals, grocery_budget')
        .eq('user_id', userId)
        .single();
    if (error) throw new Error(`Failed to fetch user preferences: ${error.message}`);
    return data;
}


function buildInitialAnalysisPrompt(userId: string, items: any[], userPrefs: any, axes: string[]) {
  // This updated prompt encourages the AI to be more critical and provides clearer negative constraints.
  return `
    You are an expert grocery shopping assistant, acting as a strict but helpful coach. Your primary goal is to analyze the user's shopping cart and find opportunities for improvement based on their stated preferences and the chosen analysis axes.

    **Analysis Axes:** ${axes.join(', ')}

    **User ID:** ${userId}

    **User Preferences:**
    ${JSON.stringify(userPrefs, null, 2)}

    **Cart Items:**
    ${JSON.stringify(items.map(i => ({ product_id: i.product_id, name: i.name, price: i.price, quantity: i.quantity, category_path: i.category_path })), null, 2)}

    **Your Task:**
    1.  Critically review each item in the "Cart Items" list against the "User Preferences" and "Analysis Axes".
    2.  For each item, actively look for potential improvements. An item is a candidate for a swap if:
        - It's potentially too expensive for its category (for the 'budget' axis). Do not suggest a swap that saves less than 5%.
        - It conflicts with the user's dietary goals, like being high in sugar or low in protein (for 'diet', 'sugar', or 'protein' axes).
        - It contains a known or likely allergen (for the 'allergies' axis).
        - A healthier version might be available (e.g., low-fat, whole-grain).
    3.  Your goal is to find at least one meaningful improvement. Do not return an empty recommendations array unless the cart is absolutely flawless.
    4.  For each item you identify, create an entry in the "recommendations" array.

    **Output Format:**
    You MUST return ONLY a valid JSON object. Do not include any other text, greetings, or explanations. The JSON must follow this exact format:
    {
      "overall_alignment": <A score from 0 to 100 representing the overall quality of the cart>,
      "alignment_breakdown": { "diet": <score>, "budget": <score>, "allergies": <score> },
      "recommendations": [
        {
          "original_item": { "product_id": "PRODUCT_ID_OF_POOR_ITEM", "name": "PRODUCT_NAME_OF_POOR_ITEM" },
          "reason_for_swap": "A brief but clear explanation of WHY this item could be improved."
        }
      ]
    }
  `;
}

function buildCandidatePickingPrompt(originalItemName: string, originalProductId: string, originalPrice: number, originalVendor: string, department: string | null, candidates: any[], userPrefs: any, axes: string[]) {
    return `
      Given the original item and a list of potential alternatives, pick the best 1-3 replacements.
      Focus on the user's preferences for these axes: ${axes.join(', ')}.

      Original Item:
      - Name: ${originalItemName}
      - Product ID: ${originalProductId}
      - Price: ${originalPrice}
      - Store: ${originalVendor}
      - Department: ${department || 'Any'}

      User Preferences: ${JSON.stringify(userPrefs, null, 2)}

      Candidates:
      ${JSON.stringify(candidates.map(c => ({ product_id: c.product_id, name: c.product_name, price: c.price, store: c.store, similarity: c.similarity_score })), null, 2)}

      Return ONLY a valid JSON array of the best candidates in this exact format:
      [
        { "product_id": "CANDIDATE_ID", "name": "CANDIDATE_NAME", "reason": "EXPLANATION_OF_CHOICE" }
      ]
    `;
}

async function callMistralAI(prompt: string, expectJson: boolean = true) {
    const response = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${MISTRAL_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'mistral-large-latest',
            messages: [{ role: 'user', content: prompt }],
            ...(expectJson && { response_format: { type: "json_object" } })
        })
    });
    if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Mistral API failed with status ${response.status}: ${errorBody}`);
    }
    const result = await response.json();
    return result.choices[0].message.content;
}

function parseJsonResponse<T>(rawJson: string, context: string): T {
  try {
    // Clean the raw string by removing markdown code fences and trimming whitespace.
    const cleanedJson = rawJson.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanedJson) as T;
  } catch (e) {
    console.error(`[DEBUG] Failed to parse JSON for ${context}. Raw data:`, rawJson);
    throw new Error(`AI response for ${context} was not valid JSON.`);
  }
}
// --- MAIN SERVER LOGIC ---
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log("--- DEBUG: ANALYZE-CART FUNCTION START ---");
    const { items: clientCartItemsInput, axes = ['diet', 'budget', 'allergies'] } = await req.json();
    
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    const authHeader = req.headers.get('Authorization')!;
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) throw new Error("User not found");
    const user_id = user.id;

    const clientCartItems: ClientCartItem[] = Array.isArray(clientCartItemsInput) ? clientCartItemsInput : [clientCartItemsInput];
    if (clientCartItems.length === 0) {
      throw new Error('A non-empty array of items is required.');
    }
    console.log(`[DEBUG] Received ${clientCartItems.length} items from client.`);

    let finalRecommendations: EnrichedRecommendation[] = [];
    let itemsForAI: ClientCartItem[] = [];
    let initialAIAnalysis: AIParsedResponse | null = null;

    // --- STAGE 1: HEURISTICS ---
    console.log("--- DEBUG: STAGE 1: HEURISTICS START ---");
    for (const item of clientCartItems) {
      let easyWinFound = false;
      const { data: priceMatch } = await supabaseAdmin.rpc('find_direct_price_match', { product_db_id: item.db_id, original_price: item.price });
      if (priceMatch) {
        console.log(`[DEBUG] Heuristic WIN for "${item.name}": Found direct price match.`);
        finalRecommendations.push({
          original_item: { ...item, vendor_product_code: item.product_id },
          alternatives: [{ ...priceMatch, item_name: priceMatch.product_name, name: priceMatch.product_name, reason: `Found the same item for less at ${priceMatch.store}.`, vendor_product_code: priceMatch.product_id }],
        });
        easyWinFound = true;
      }

      if (!easyWinFound) {
        const { data: storeBrand } = await supabaseAdmin.rpc('find_store_brand_equivalent', { product_db_id: item.db_id, original_price: item.price });
        if (storeBrand) {
          console.log(`[DEBUG] Heuristic WIN for "${item.name}": Found store brand equivalent.`);
          finalRecommendations.push({
            original_item: { ...item, vendor_product_code: item.product_id },
            alternatives: [{ ...storeBrand, item_name: storeBrand.product_name, name: storeBrand.product_name, reason: 'A cheaper store-brand alternative is available.', vendor_product_code: storeBrand.product_id }],
          });
          easyWinFound = true;
        }
      }
      
      if (!easyWinFound) {
        itemsForAI.push(item);
      }
    }
    console.log(`[DEBUG] Heuristics complete. Found ${finalRecommendations.length} easy wins. ${itemsForAI.length} items remaining for AI.`);

    // --- STAGE 2: AI ANALYSIS ---
    if (itemsForAI.length > 0) {
      console.log("--- DEBUG: STAGE 2: AI ANALYSIS START ---");
      const userPrefs = await fetchUserPreferences(supabaseAdmin, user_id);
      const initialAnalysisPrompt = buildInitialAnalysisPrompt(user_id, itemsForAI, userPrefs, axes);
      
      console.log("[DEBUG] Sending initial analysis prompt to Mistral...");
      const rawInitialAIResponse = await callMistralAI(initialAnalysisPrompt);
      console.log("[DEBUG] Raw initial AI response:", rawInitialAIResponse);

      initialAIAnalysis = parseJsonResponse<AIParsedResponse>(rawInitialAIResponse, 'initial analysis');
      console.log("[DEBUG] Parsed initial AI analysis:", JSON.stringify(initialAIAnalysis, null, 2));
      
      if (initialAIAnalysis?.recommendations && initialAIAnalysis.recommendations.length > 0) {
        // --- START OF FIX: Use Promise.allSettled for resilience ---
        const enrichedPromises = initialAIAnalysis.recommendations.map(async (recFromAI) => {
          const originalClientItem = itemsForAI.find(c => c.product_id === recFromAI.original_item.product_id);
          if (!originalClientItem) {
            // Throw an error to be caught by allSettled
            throw new Error(`Original item with product_id ${recFromAI.original_item.product_id} not found in the cart.`);
          }

          console.log(`--- DEBUG: ENRICHING RECOMMENDATION FOR: "${originalClientItem.name}" ---`);
          const { data: candidates } = await supabaseAdmin.rpc('get_products_with_similarity', {
            search_term: originalClientItem.name,
            department_filter: originalClientItem.category_path,
            store_filter: originalClientItem.vendor,
            price_min: originalClientItem.price * 0.7,
            price_max: originalClientItem.price * 1.3,
            exclude_db_id: originalClientItem.db_id,
            result_limit: 10,
          });
          console.log(`[DEBUG] Found ${candidates?.length || 0} DB candidates for alternatives.`);

          let alternatives: any[] = [];
          if (candidates && candidates.length > 0) {
            const pickingPrompt = buildCandidatePickingPrompt(originalClientItem.name, originalClientItem.product_id, originalClientItem.price, originalClientItem.vendor, originalClientItem.category_path || null, candidates, userPrefs, axes);
            console.log(`[DEBUG] Sending candidate picking prompt for "${originalClientItem.name}"...`);
            const picksRaw = await callMistralAI(pickingPrompt, true);
            console.log("[DEBUG] Raw AI picks response:", picksRaw);

            const picks = parseJsonResponse<any[]>(picksRaw, 'candidate picks');
            console.log("[DEBUG] Parsed AI picks:", JSON.stringify(picks, null, 2));

            alternatives = picks.map(pick => {
              const dbCandidate = candidates.find(c => c.product_id === pick.product_id);
              if (!dbCandidate) return null;
              return { ...dbCandidate, item_name: dbCandidate.product_name, name: dbCandidate.product_name, reason: pick.reason, vendor_product_code: dbCandidate.product_id };
            }).filter(Boolean);
          }
          
          return { original_item: { ...originalClientItem, vendor_product_code: originalClientItem.product_id }, alternatives };
        });
        
        const settledResults = await Promise.allSettled(enrichedPromises);
        const aiRecs = settledResults
          .filter(result => {
            if (result.status === 'rejected') {
              console.error('[DEBUG] A recommendation promise failed:', result.reason);
              return false; // Filter out rejected promises
            }
            return true;
          })
          .map(result => (result as PromiseFulfilledResult<EnrichedRecommendation>).value)
          .filter(Boolean) as EnrichedRecommendation[];
        // --- END OF FIX ---
        
        finalRecommendations.push(...aiRecs);
      }
    }
    // --- FINALIZE AND RESPOND ---
    const finalResponsePayload: FinalAnalyzeResponse = {
      overall_alignment: initialAIAnalysis?.overall_alignment ?? 100,
      alignment_breakdown: initialAIAnalysis?.alignment_breakdown ?? {},
      recommendations: finalRecommendations,
    };

    console.log("--- DEBUG: FINALIZING RESPONSE ---");
    console.log("Final recommendations object:", JSON.stringify(finalResponsePayload, null, 2));

    const { data: savedAnalysis } = await supabaseAdmin.from('cart_analyses').insert({
      user_id,
      alignment_breakdown: finalResponsePayload.alignment_breakdown,
      recommendations: finalResponsePayload.recommendations,
      applied_swaps: [],
      axes,
    }).select('id').single();

    if (savedAnalysis) {
      finalResponsePayload.analysisId = savedAnalysis.id;
    }

    return new Response(JSON.stringify(finalResponsePayload), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (err: any) {
    console.error('--- DEBUG: FATAL ERROR in analyze-cart function ---', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});