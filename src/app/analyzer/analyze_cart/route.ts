// File: src/app/api/analyzer/analyze_cart/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'              // Adjust if needed
import {
  fetchUserPreferences,
  buildInitialAnalysisPrompt,
  callMistralAgent,
  parseJsonResponse,
  buildCandidatePickingPrompt,
} from '@/lib/aiUtils'                                      // Adjust if needed

// ── TYPE DEFINITIONS (ensure these match your codebase) ──────────────────────────
interface ClientCartItem {
  db_id: number
  product_id: string
  vendor: 'woolworths' | 'coles'
  name: string
  quantity: number
  price: number
  image_url?: string | null
  category_path?: string
}
interface PromptCartItemForInitialAI {
  product_id: string
  name: string
  quantity: number
  price: number
  vendor: 'woolworths' | 'coles'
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
interface EnrichedOriginalItem {
  db_id: number
  product_id: string
  name: string
  quantity: number
  price: number
  image_url?: string | null
  vendor_product_code: string
  canonical_department?: string | null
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
interface EnrichedAlternative {
  db_id: number
  product_id: string
  name: string
  price: number
  unit_price?: any
  image_url?: string | null
  reason: string
  vendor_product_code: string
  store?: 'woolworths' | 'coles'
  canonical_department?: string | null
}
interface EnrichedRecommendation {
  original_item: EnrichedOriginalItem
  alternatives: EnrichedAlternative[]
}
interface FinalAnalyzeResponse {
  analysisId?: number
  overall_alignment: number
  alignment_breakdown: Record<string, number>
  recommendations: EnrichedRecommendation[]
}

const MISTRAL_AGENT_ID = process.env.MISTRAL_AGENT_ID || ''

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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log(
      '📦 [Analyzer Route] Received request. User ID:',
      body.user_id,
      'Items count:',
      body.items?.length ?? (body.items ? 1 : 0)
    );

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

    // --- NEW HYBRID LOGIC ---
    let finalRecommendations: EnrichedRecommendation[] = [];
    let itemsForAI: ClientCartItem[] = [];
    // This will hold the AI analysis result if the AI stage is run
    let initialAIAnalysis: AIParsedResponse | null = null; 

    // --- STAGE 1: HEURISTICS (Fast DB Queries for "Easy Wins") ---
    console.log(`[Analyzer Route] Starting Stage 1: Heuristics for ${clientCartItems.length} items.`);
    for (const item of clientCartItems) {
      let easyWinFound = false;

      // 1. Check for a direct price match at the competing store
      const { data: priceMatch } = await supabase.rpc(
        'find_direct_price_match',
        { product_db_id: item.db_id, original_price: item.price }
      );

      if (priceMatch) {
        finalRecommendations.push({
          original_item: formatOriginalItem(item),
          alternatives: [{
            db_id: priceMatch.id,
            product_id: priceMatch.product_id,
            name: priceMatch.product_name,
            price: priceMatch.price,
            reason: `Found the same item for less at ${priceMatch.store}.`,
            unit_price: priceMatch.unit_price,
            image_url: priceMatch.image_url,
            vendor_product_code: priceMatch.product_id,
            store: priceMatch.store,
            canonical_department: priceMatch.canonical_department,
          }],
        });
        easyWinFound = true;
      }

      // 2. If no price match, check for a cheaper store-brand equivalent
      if (!easyWinFound) {
        const { data: storeBrand } = await supabase.rpc(
          'find_store_brand_equivalent',
          { product_db_id: item.db_id, original_price: item.price }
        );

        if (storeBrand) {
          finalRecommendations.push({
            original_item: formatOriginalItem(item),
            alternatives: [{
              db_id: storeBrand.id,
              product_id: storeBrand.product_id,
              name: storeBrand.product_name,
              price: storeBrand.price,
              reason: 'A cheaper store-brand alternative is available.',
              unit_price: storeBrand.unit_price,
              image_url: storeBrand.image_url,
              vendor_product_code: storeBrand.product_id,
              store: storeBrand.store,
              canonical_department: storeBrand.canonical_department,
            }],
          });
          easyWinFound = true;
        }
      }
      
      // If no "easy win" was found, this item is a candidate for AI analysis
      if (!easyWinFound) {
        itemsForAI.push(item);
      }
    }
    
    // --- STAGE 2: AI ANALYSIS (for remaining "Hard" items) ---
    if (itemsForAI.length > 0) {
      console.log(`[Analyzer Route] Stage 1 complete. Found ${finalRecommendations.length} easy wins. Sending ${itemsForAI.length} items to AI for Stage 2.`);
      
      const userPrefs = await fetchUserPreferences(user_id);

      // IMPORTANT: Map over the filtered `itemsForAI` list, not the original `clientCartItems`
      const promptCartItemsForInitialAI: PromptCartItemForInitialAI[] =
        itemsForAI.map((item) => ({
          product_id: item.product_id,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          vendor: item.vendor,
          category_path: item.category_path || null,
        }));

      const initialAnalysisPrompt = buildInitialAnalysisPrompt(
        user_id,
        promptCartItemsForInitialAI,
        userPrefs,
        axes
      );

      const rawInitialAIResponse = await callMistralAgent(
        initialAnalysisPrompt,
        MISTRAL_AGENT_ID
      );
      
      // Store the parsed analysis to use its metadata later
      initialAIAnalysis = parseJsonResponse<AIParsedResponse>(
        rawInitialAIResponse,
        'initial analysis'
      );

            // ADD THIS CRITICAL LOG:
      console.log(
        `[Debug] The initial AI analysis identified ${initialAIAnalysis?.recommendations?.length ?? 0} items to process further.`
      );
      
      if (!initialAIAnalysis || !Array.isArray(initialAIAnalysis.recommendations)) {
        console.warn('[Analyzer Route] AI analysis did not return valid recommendations. Skipping AI stage.');
      } else {
        // This is your full, existing enrichment logic that finds candidates and has AI pick the best ones
    const enrichedRecommendationsPromises = initialAIAnalysis.recommendations.map(
      async (recFromAI) => {
        if (!recFromAI || !recFromAI.original_item) {
            console.warn('[Enrich] Malformed recommendation from AI:', recFromAI);
            return null;
        }

        const originalClientItemData = clientCartItems.find(
          (cItem) =>
            cItem.product_id === recFromAI.original_item.product_id &&
            cItem.name === recFromAI.original_item.name
        );

        if (!originalClientItemData) {
          console.warn(
            `[Enrich] Original item from AI (SKU: ${recFromAI.original_item.product_id}, Name: ${recFromAI.original_item.name}) not found in client's cart. Skipping.`
          );
          return null;
        }

        let originalName: string;
        let originalPrice: number;
        let originalDepartment: string | null = null;
        let originalStore: 'woolworths' | 'coles';
        let originalProductId: number;
        let originalImageUrl: string | null = null;
        let canonicalCatIdToLookup: number | null = null; // For ID-based department lookup
        let departmentNameDirect: string | null = null; // For text-based department from source
        let lookupErr: any = null;

        // Attempt to find in grocery_products (Shop Mode)
        const shopRes = await supabase
          .from('grocery_products')
          .select('id, product_id, product_name, price, image_url, store, canonical_department') // Select product_name and canonical_department (text)
          .eq('id', originalClientItemData.db_id)
          .single();

        if (!shopRes.error && shopRes.data) {
          originalProductId = shopRes.data.id;
          originalName = shopRes.data.product_name!;
          originalPrice = shopRes.data.price;
          originalStore = (shopRes.data.store as 'woolworths' | 'coles') || originalClientItemData.vendor;
          originalImageUrl = shopRes.data.image_url || null;
          departmentNameDirect = shopRes.data.canonical_department || null; 
        } else {
          // Fallback to grocery_items (History Mode)
          const historyRes = await supabase
            .from('grocery_items')
            .select('id, woolworths_product_id, coles_product_id, product_name:item_name, price, image_url, canonical_category_id:category_id') // Alias category_id
            .eq('id', originalClientItemData.db_id)
            .single();

          if (!historyRes.error && historyRes.data) {
            originalProductId = historyRes.data.id;
            originalName = historyRes.data.product_name!; 
            originalPrice = historyRes.data.price!;
            originalStore = historyRes.data.woolworths_product_id ? 'woolworths' : 'coles';
            originalImageUrl = historyRes.data.image_url || null;
            canonicalCatIdToLookup = historyRes.data.canonical_category_id; 
          } else {
            // Fallback to predicted_groceries (Predicted Mode)
            // Assumes 'predicted_groceries' has 'item_name' and 'category' (text) based on error hint
            const predictedRes = await supabase
              .from('predicted_groceries') 
              .select('id, woolworths_product_id, coles_product_id, product_name:item_name, price, image_url, category') // Select 'category' directly
              .eq('id', originalClientItemData.db_id)
              .single();

            if (!predictedRes.error && predictedRes.data) {
              originalProductId = predictedRes.data.id;
              originalName = predictedRes.data.product_name!; 
              originalPrice = predictedRes.data.price!;
              originalStore = predictedRes.data.woolworths_product_id ? 'woolworths' : 'coles';
              originalImageUrl = predictedRes.data.image_url || null;
              departmentNameDirect = predictedRes.data.category || null; // Get department name directly from 'category' column
            } else {
              lookupErr = predictedRes.error || historyRes.error || shopRes.error;
              console.error(
                `[Enrich] DB lookup for original product (db_id ${originalClientItemData.db_id}) failed across all tables. Last error:`,
                lookupErr
              );
              return {
                original_item: {
                  db_id: originalClientItemData.db_id,
                  product_id: originalClientItemData.product_id,
                  name: originalClientItemData.name,
                  quantity: recFromAI.original_item.quantity,
                  price: originalClientItemData.price,
                  image_url: originalClientItemData.image_url || null,
                  vendor_product_code: originalClientItemData.product_id,
                  canonical_department: originalClientItemData.category_path || null,
                },
                alternatives: [],
              } as EnrichedRecommendation;
            }
          }
        }
        
        // Determine originalDepartment
        if (departmentNameDirect) {
          originalDepartment = departmentNameDirect; 
        } else if (canonicalCatIdToLookup !== null) { 
          const { data: catNameRow, error: catNameErr } = await supabase
            .from('canonical_categories') 
            .select('name')
            .eq('id', canonicalCatIdToLookup)
            .single();

          if (!catNameErr && catNameRow) {
            originalDepartment = catNameRow.name;
          } else {
            console.warn(
              `[Enrich] Failed to look up department name for canonical_category_id ${canonicalCatIdToLookup}. Error: ${catNameErr?.message}`
            );
          }
        } else if (!lookupErr) { 
          const productNameForLog = (typeof originalName === 'string' && originalName) ? ` (Name: ${originalName})` : '';
          console.warn(
            `[Enrich] No department ID or direct department name found for product db_id ${originalClientItemData.db_id}${productNameForLog}. Department may be null.`
          );
        }

        const { data: dbCandidatesRpc, error: rpcError } = await supabase.rpc(
          'get_products_with_similarity',
          {
            search_term: originalName, 
            department_filter: originalDepartment, 
            store_filter: originalStore, 
            price_min: typeof originalPrice === 'number' ? originalPrice * 0.7 : null,
            price_max: typeof originalPrice === 'number' ? originalPrice * 1.3 : null,
            exclude_db_id: originalProductId, 
            result_limit: 10,
          }
        );

        if (rpcError) {
          console.error(
            `[Enrich] RPC 'get_products_with_similarity' failed for "${originalName}":`,
            rpcError
          );
        }

        const validDbCandidates: DbCandidate[] = (dbCandidatesRpc || [])
          .filter(
            (c: any): c is DbCandidate =>
              typeof c.similarity_score === 'number' && c.similarity_score >= 0.1
          );
        
        console.log(
          `[Enrich] Found ${validDbCandidates.length} DB candidates via RPC for "${originalName}" (Dept: ${originalDepartment}, Store: ${originalStore}).`
        );

        let enrichedAlts: EnrichedAlternative[] = [];
        if (validDbCandidates.length > 0) {
          const candidatePickingPrompt = buildCandidatePickingPrompt(
            originalName,
            originalClientItemData.product_id, 
            originalPrice,
            originalStore,
            originalDepartment,
            validDbCandidates,
            userPrefs,
            axes
          );
          const pickRaw = await callMistralAgent(candidatePickingPrompt, MISTRAL_AGENT_ID);
          const getPicksFromAI = (rawResponse: string): Array<{ product_id: string; name: string; price: number; reason: string; }> => {
            try {
              const parsed = parseJsonResponse<any>(rawResponse, 'candidate picks');
              if (Array.isArray(parsed)) return parsed;
              console.warn('[Enrich] Mistral picks were not an array. Raw:', rawResponse, 'Parsed:', parsed);
              return [];
            } catch (e: any) {
              console.error('[Enrich] Failed to parse AI picks JSON:', rawResponse, e.message);
              return [];
            }
          };
          const picksFromAI = getPicksFromAI(pickRaw);

          if (picksFromAI.length > 0) {
            enrichedAlts = picksFromAI
              .map((pick) => {
                const pickedDbCandidate = validDbCandidates.find(
                  (c) => c.product_id === pick.product_id && c.product_name === pick.name
                );
                if (pickedDbCandidate) {
                  return {
                    db_id: pickedDbCandidate.id,
                    product_id: pick.product_id,
                    name: pickedDbCandidate.product_name,
                    price: pickedDbCandidate.price,
                    unit_price: pickedDbCandidate.unit_price,
                    image_url: pickedDbCandidate.image_url,
                    reason: pick.reason,
                    vendor_product_code: pick.product_id, 
                    store: pickedDbCandidate.store as 'woolworths' | 'coles' | undefined,
                    canonical_department: pickedDbCandidate.canonical_department,
                  };
                }
                console.warn(`[Enrich] AI picked SKU ${pick.product_id} (Name: ${pick.name}) not found in DB candidate list.`);
                return null;
              })
              .filter((alt) => alt !== null) as EnrichedAlternative[];
          } else {
            console.log(`[Enrich] No valid alternatives picked by AI for "${originalName}".`);
          }
        }

        return {
          original_item: {
            db_id: originalClientItemData.db_id, 
            product_id: originalClientItemData.product_id, 
            name: originalName, 
            quantity: recFromAI.original_item.quantity,
            price: originalPrice, 
            image_url: originalImageUrl, 
            vendor_product_code: originalClientItemData.product_id, 
            canonical_department: originalDepartment || null, 
          } as EnrichedOriginalItem,
          alternatives: enrichedAlts,
        } as EnrichedRecommendation;
      }
    );

   const successfulAIRecommendations = (
          await Promise.all(enrichedRecommendationsPromises)
        ).filter((rec): rec is EnrichedRecommendation => rec !== null);

        // Add the successfully processed AI recommendations to our final list.
        finalRecommendations.push(...successfulAIRecommendations);
      }
    } else {
        console.log(`[Analyzer Route] Stage 1 complete. Found ${finalRecommendations.length} easy wins. No items remaining for AI analysis.`);
    }

    // --- FINALIZE AND RESPOND ---
    const finalResponsePayload: FinalAnalyzeResponse = {
      overall_alignment: initialAIAnalysis?.overall_alignment ?? 100,
      alignment_breakdown: initialAIAnalysis?.alignment_breakdown ?? {},
      recommendations: finalRecommendations,
    };

    const { data: savedAnalysis, error: saveError } = await supabase
      .from('cart_analyses')
      .insert({
        user_id,
        alignment_breakdown: finalResponsePayload.alignment_breakdown,
        recommendations: finalResponsePayload.recommendations, 
        applied_swaps: [], 
        axes,
      })
      .select('id')
      .single();

    if (saveError) {
      console.error('[Analyzer Route] Supabase error saving cart analysis:', saveError);
    } else if (savedAnalysis) {
      finalResponsePayload.analysisId = savedAnalysis.id;
    }

    console.log(`[Analyzer Route] Responding with ${finalResponsePayload.recommendations.length} total recommendations.`);
    return NextResponse.json(finalResponsePayload);

  } catch (err: any) {
    console.error('🛑 [Analyzer Route] Full unhandled error in POST:', err);
    return NextResponse.json({ error: 'An unexpected error occurred during analysis.' }, { status: 500 });
  }
}