// supabase/functions/analyze-cart/index.ts

import { createClient } from '@supabase/supabase-js'
import {
  fetchUserPreferences,
  buildInitialAnalysisPrompt,
  callMistralAgent,
  parseJsonResponse,
  buildCandidatePickingPrompt,
} from '../_shared/aiUtils.ts'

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
interface EnrichedAlternative {
  db_id: number;
  product_id: string;
  item_name: string;
  name: string;
  price: number;
  unit_price?: any;
  image_url?: string | null;
  reason: string;
  vendor_product_code: string;
  store?: 'woolworths' | 'coles';
  vendor?: 'woolworths' | 'coles';
  woolworths_product_id?: string;
  coles_product_id?: string;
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
  recommendations: any[];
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


// --- HELPER FUNCTIONS ---
function formatOriginalItem(item: ClientCartItem, specificDepartment?: string | null): EnrichedOriginalItem {
  return {
    db_id: item.db_id,
    product_id: item.product_id,
    name: item.name,
    quantity: item.quantity,
    price: item.price,
    image_url: item.image_url || null,
    vendor_product_code: item.product_id,
    canonical_department: specificDepartment || item.category_path || null,
  };
}
function formatAlternative(
  altCandidate: any,
  reason: string,
  pickedSku?: string
): EnrichedAlternative {
  const store = altCandidate.store as 'woolworths' | 'coles' | undefined;
  const product_sku = pickedSku || altCandidate.product_id;
  const productName = altCandidate.product_name || 'Unnamed Product';
  return {
    db_id: altCandidate.id,
    product_id: product_sku,
    item_name: productName,
    name: productName,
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


// Function to create a JSON response with CORS headers
function createJsonResponse(data: any, status: number) {
  return new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    },
    status: status,
  });
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests for browser-based calls
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' } });
  }

  try {
    const MISTRAL_AGENT_ID = Deno.env.get('MISTRAL_AGENT_ID') || '';
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SERVICE_ROLE_KEY')!
    );

    const body = await req.json();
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
      return createJsonResponse(
        { error: 'user_id and a non-empty array of items are required.' },
        400
      );
    }

    let finalRecommendations: EnrichedRecommendation[] = [];
    let itemsForAI: ClientCartItem[] = [];
    let initialAIAnalysis: AIParsedResponse | null = null; 

    // --- STAGE 1: HEURISTICS ---
    for (const item of clientCartItems) {
      let easyWinFound = false;

      const { data: priceMatch } = await supabaseAdmin.rpc(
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
        const { data: storeBrand } = await supabaseAdmin.rpc(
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
    
    // --- STAGE 2: AI ANALYSIS ---
    if (itemsForAI.length > 0) {
      const userPrefs = await fetchUserPreferences(user_id);
      const initialAnalysisPrompt = buildInitialAnalysisPrompt(user_id, itemsForAI, userPrefs, axes);
      
      const rawInitialAIResponse = await callMistralAgent(initialAnalysisPrompt, MISTRAL_AGENT_ID);
      initialAIAnalysis = parseJsonResponse<AIParsedResponse>(rawInitialAIResponse, 'initial analysis');
      
      if (initialAIAnalysis && Array.isArray(initialAIAnalysis.recommendations)) {
        const enrichedRecommendationsPromises = initialAIAnalysis.recommendations.map(
          async (recFromAI) => {
            if (!recFromAI || !recFromAI.original_item) return null;
            const originalClientItemData = itemsForAI.find(cItem => cItem.product_id === recFromAI.original_item.product_id);
            if (!originalClientItemData) return null;

            let departmentFilter = originalClientItemData.category_path || null;
            const { data: catAssignData } = await supabaseAdmin
              .from('product_category_assignments')
              .select('categories!inner(id, name, level)')
              .eq('product_id', originalClientItemData.db_id)
              .order('level', { foreignTable: 'categories', ascending: false })
              .limit(1)
              .single();

            if (catAssignData && catAssignData.categories) {
                departmentFilter = catAssignData.categories.name;
            }
            
            const { data: dbCandidatesRpc } = await supabaseAdmin.rpc('get_products_with_similarity', {
                search_term: originalClientItemData.name,
                department_filter: departmentFilter,
                store_filter: originalClientItemData.vendor,
                price_min: originalClientItemData.price * 0.7,
                price_max: originalClientItemData.price * 1.3,
                exclude_db_id: originalClientItemData.db_id,
                result_limit: 10,
            });

            const validDbCandidates: DbCandidate[] = (dbCandidatesRpc || []).filter((c: any) => c.similarity_score >= 0.1);
            
            let enrichedAlts: EnrichedAlternative[] = [];
            if (validDbCandidates.length > 0) {
              const candidatePickingPrompt = buildCandidatePickingPrompt(originalClientItemData.name, originalClientItemData.product_id, originalClientItemData.price, originalClientItemData.vendor, departmentFilter, validDbCandidates, userPrefs, axes);
              const pickRaw = await callMistralAgent(candidatePickingPrompt, MISTRAL_AGENT_ID);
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
              original_item: formatOriginalItem(originalClientItemData, departmentFilter),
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

    const { data: savedAnalysis, error: saveError } = await supabaseAdmin.from('cart_analyses').insert({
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

    return createJsonResponse(finalResponsePayload, 200);

  } catch (err: any) {
    console.error('🛑 [analyze-cart function] Error:', err.message);
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
    return createJsonResponse({ error: 'An unexpected error occurred during analysis.', details: errorMessage }, 500);
  }
});