// File: src/app/api/analyzer/analyze_cart/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import {
  fetchUserPreferences,
  buildInitialAnalysisPrompt,
  callMistralAgent,
  parseJsonResponse,
  buildCandidatePickingPrompt,
} from '@/lib/aiUtils';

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

interface EnrichedOriginalItem {
  db_id: number;
  product_id: string;
  name: string;
  quantity: number;
  price: number;
  image_url?: string | null;
  vendor_product_code: string;
  canonical_department?: string | null;
}

// FIX: This interface now matches the exact structure the frontend expects.
interface EnrichedAlternative {
  db_id: number;
  product_id: string;
  item_name: string; // Used by modern components
  name: string; // FIX: Added for backwards compatibility with SideCart
  price: number;
  unit_price?: any;
  image_url?: string | null;
  reason: string;
  vendor_product_code: string;
  store?: 'woolworths' | 'coles';
  vendor?: 'woolworths' | 'coles'; // Added for consistency
  woolworths_product_id?: string; // Added
  coles_product_id?: string; // Added
  canonical_department?: string | null;
}

interface EnrichedRecommendation {
  original_item: EnrichedOriginalItem;
  alternatives: EnrichedAlternative[];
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
  recommendations: any[]; // Using 'any' as its structure is internal to this file
}

interface DbCandidate {
  id: number;
  product_id: string;
  product_name: string;
  price: number;
  unit_price?: string | null;
  image_url?: string | null;
  store?: string;
  canonical_department?: string | null;
  similarity_score: number;
}

const MISTRAL_AGENT_ID = process.env.MISTRAL_AGENT_ID || '';

// --- HELPER FUNCTIONS ---

function formatOriginalItem(item: ClientCartItem): EnrichedOriginalItem {
  return {
    db_id: item.db_id,
    product_id: item.product_id,
    name: item.name,
    quantity: item.quantity,
    price: item.price,
    image_url: item.image_url || null,
    vendor_product_code: item.product_id,
    canonical_department: item.category_path || null,
  };
}

/**
 * NEW: Formats any alternative candidate into the consistent frontend-facing structure.
 */
function formatAlternative(
  altCandidate: any, // Can be from RPC or a DB candidate object
  reason: string,
  pickedSku?: string
): EnrichedAlternative {
  const store = altCandidate.store as 'woolworths' | 'coles' | undefined;
  // Use the AI's picked SKU if available, otherwise fallback to the candidate's product_id
  const product_sku = pickedSku || altCandidate.product_id;
  // FIX: Add a fallback to prevent "unnamed product" issues from null data
  const productName = altCandidate.product_name || 'Unnamed Product';

  return {
    db_id: altCandidate.id,
    product_id: product_sku,
    item_name: productName,
    name: productName, // FIX: Added this duplicate field for compatibility with SideCart
    price: altCandidate.price,
    unit_price: altCandidate.unit_price,
    image_url: altCandidate.image_url,
    reason: reason,
    vendor_product_code: product_sku,
    store: store,
    vendor: store,
    woolworths_product_id: store === 'woolworths' ? product_sku : undefined,
    coles_product_id: store === 'coles' ? product_sku : undefined,
    canonical_department: altCandidate.canonical_department,
  };
}


export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      user_id,
      items: clientCartItemsInput,
      axes = ['diet', 'budget', 'allergies'],
    } = body as {
      user_id: string;
      items: ClientCartItem[] | ClientCartItem;
      axes?: string[];
    };

    const clientCartItems: ClientCartItem[] = Array.isArray(clientCartItemsInput)
      ? clientCartItemsInput
      : (clientCartItemsInput ? [clientCartItemsInput] : []);

    if (!user_id || clientCartItems.length === 0) {
      return NextResponse.json(
        { error: 'user_id and a non-empty array of items are required.' },
        { status: 400 }
      );
    }

    let finalRecommendations: EnrichedRecommendation[] = [];
    let itemsForAI: ClientCartItem[] = [];
    let initialAIAnalysis: AIParsedResponse | null = null; 

    // --- STAGE 1: HEURISTICS (Fast DB Queries for "Easy Wins") ---
    for (const item of clientCartItems) {
      let easyWinFound = false;

      const { data: priceMatch } = await supabase.rpc(
        'find_direct_price_match',
        { product_db_id: item.db_id, original_price: item.price }
      );

      if (priceMatch) {
        finalRecommendations.push({
          original_item: formatOriginalItem(item),
          alternatives: [formatAlternative(priceMatch, `Found the same item for less at ${priceMatch.store}.`)],
        });
        easyWinFound = true;
      }

      if (!easyWinFound) {
        const { data: storeBrand } = await supabase.rpc(
          'find_store_brand_equivalent',
          { product_db_id: item.db_id, original_price: item.price }
        );
        if (storeBrand) {
          finalRecommendations.push({
            original_item: formatOriginalItem(item),
            alternatives: [formatAlternative(storeBrand, 'A cheaper store-brand alternative is available.')],
          });
          easyWinFound = true;
        }
      }
      
      if (!easyWinFound) {
        itemsForAI.push(item);
      }
    }
    
    // --- STAGE 2: AI ANALYSIS (for remaining "Hard" items) ---
    if (itemsForAI.length > 0) {
      const userPrefs = await fetchUserPreferences(user_id);
      const initialAnalysisPrompt = buildInitialAnalysisPrompt(user_id, itemsForAI, userPrefs, axes);
      const rawInitialAIResponse = await callMistralAgent(initialAnalysisPrompt, MISTRAL_AGENT_ID);
      
      // DEBUG: Log the raw initial AI response concisely
      console.log(`[AI Initial Raw Response] Length: ${rawInitialAIResponse.length}`);

      initialAIAnalysis = parseJsonResponse<AIParsedResponse>(rawInitialAIResponse, 'initial analysis');
      
      if (initialAIAnalysis && Array.isArray(initialAIAnalysis.recommendations)) {
        // DEBUG: Log the number of recommendations the AI returned
        console.log(`[AI Initial Parsed] Found ${initialAIAnalysis.recommendations.length} items to check for alternatives.`);

        const enrichedRecommendationsPromises = initialAIAnalysis.recommendations.map(
          async (recFromAI) => {
            if (!recFromAI || !recFromAI.original_item) return null;
            const originalClientItemData = itemsForAI.find(cItem => cItem.product_id === recFromAI.original_item.product_id);
            if (!originalClientItemData) return null;
            
            const { data: dbCandidatesRpc, error: rpcError } = await supabase.rpc('get_products_with_similarity', {
                search_term: originalClientItemData.name,
                department_filter: originalClientItemData.category_path,
                store_filter: originalClientItemData.vendor,
                price_min: originalClientItemData.price * 0.7,
                price_max: originalClientItemData.price * 1.3,
                exclude_db_id: originalClientItemData.db_id,
                result_limit: 10,
            });

            if (rpcError) {
              console.error(`[Enrich] RPC failed for "${originalClientItemData.name}":`, rpcError.message);
            }
            const validDbCandidates: DbCandidate[] = (dbCandidatesRpc || []).filter((c: any) => c.similarity_score >= 0.1);
            
            let enrichedAlts: EnrichedAlternative[] = [];
            if (validDbCandidates.length > 0) {
              const candidatePickingPrompt = buildCandidatePickingPrompt(originalClientItemData.name, originalClientItemData.product_id, originalClientItemData.price, originalClientItemData.vendor, originalClientItemData.category_path || null, validDbCandidates, userPrefs, axes);
              const pickRaw = await callMistralAgent(candidatePickingPrompt, MISTRAL_AGENT_ID);

              // DEBUG: Log the second AI's response for picking candidates
              console.log(`[AI Pick for "${originalClientItemData.name}"] Raw Response (first 100 chars): ${pickRaw.substring(0, 100)}...`);
              
              const picksFromAI = parseJsonResponse<any[]>(pickRaw, 'candidate picks');

              if (picksFromAI.length > 0) {
                enrichedAlts = picksFromAI.map((pick) => {
                  const pickedDbCandidate = validDbCandidates.find(c => c.product_id === pick.product_id && c.product_name === pick.name);
                  if (pickedDbCandidate) {
                    return formatAlternative(pickedDbCandidate, pick.reason, pick.product_id);
                  }
                  return null;
                }).filter(alt => alt !== null) as EnrichedAlternative[];
              }
            }

            return {
              original_item: formatOriginalItem(originalClientItemData),
              alternatives: enrichedAlts,
            };
          }
        );

        const successfulAIRecommendations = (await Promise.all(enrichedRecommendationsPromises)).filter((rec): rec is EnrichedRecommendation => rec !== null);
        finalRecommendations.push(...successfulAIRecommendations);
      }
    }

    // --- FINALIZE AND RESPOND ---
    const finalResponsePayload: FinalAnalyzeResponse = {
      overall_alignment: initialAIAnalysis?.overall_alignment ?? 100,
      alignment_breakdown: initialAIAnalysis?.alignment_breakdown ?? {},
      recommendations: finalRecommendations,
    };

    const { data: savedAnalysis, error: saveError } = await supabase.from('cart_analyses').insert({
      user_id,
      alignment_breakdown: finalResponsePayload.alignment_breakdown,
      recommendations: finalResponsePayload.recommendations, 
      applied_swaps: [], 
      axes,
    }).select('id').single();

    if (saveError) {
      console.error('[Analyzer Route] Supabase error saving analysis:', saveError);
    } else if (savedAnalysis) {
      finalResponsePayload.analysisId = savedAnalysis.id;
    }

    return NextResponse.json(finalResponsePayload);

  } catch (err: any) {
    console.error('🛑 [Analyzer Route] Full unhandled error in POST:', err.message);
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
    return NextResponse.json({ error: 'An unexpected error occurred during analysis.', details: errorMessage }, { status: 500 });
  }
}
