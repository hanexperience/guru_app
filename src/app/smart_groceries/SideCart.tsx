'use client'
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
// Assuming GroceryItem and SelectedItem are correctly typed and imported from your page.tsx
import type { GroceryItem, SelectedItem as CartSelectedItemLocal } from './page'
// Assuming Vendor is correctly typed in your types.ts
import type { Vendor as AppVendorFromTypes } from './types'
import ActionPrompt from '../components/invoices/ActionPrompt' // Ensure path is correct
import { supabase } from '@/lib/supabaseClient' // Ensure path is correct
// Assuming SideCartProps is correctly defined in your types.ts
import type { SideCartProps as ExternalSideCartProps } from './types'

// Consistent type local aliases
type SelectedItem = CartSelectedItemLocal;
type Vendor = AppVendorFromTypes;

const allAxes = ['diet','budget','allergies','sustainability','protein','sugar'] as const
type Axis   = typeof allAxes[number]

export interface SideCartProps extends ExternalSideCartProps {
    onAddDynamicProducts: (products: GroceryItem[]) => void;
}
// --- Analysis Related Type Definitions ---
interface OriginalItemFromAnalysis {
  db_id: number;
  product_id: string; // Vendor SKU
  name: string;
  quantity: number;
  price: number;
  image_url?: string | null;
  vendor_product_code?: string;
  canonical_department?: string | null; // Added based on route.ts
}

interface AlternativeFromAnalysis {
  db_id: number;
  product_id: string; // Vendor SKU
  name: string;
  reason: string;
  price: number;
  vendor_product_code?: string;
  image_url?: string | null;
  availability?: string;
  unit_price?: any;
  store?: 'woolworths' | 'coles'; // Added based on route.ts
  canonical_department?: string | null; // Added based on route.ts
}

interface RecommendationFromAnalysis {
  original_item: OriginalItemFromAnalysis;
  alternatives: AlternativeFromAnalysis[];
}

interface AnalyzeResponse {
  analysisId?: number;
  overall_alignment: number;
  alignment_breakdown: Record<string, number>;
  recommendations: RecommendationFromAnalysis[];
}
// --- End Analysis Types ---


export default function SideCart(props: ExternalSideCartProps) {
  const {
    isOpen,
    onClose,
    selectedItems,
    groceryItems,
    onQuantityChange,
    onClearAll,
    vendorFilter,
    setVendorFilter,
    sendToStore,
    sendToBoth,
    onAddDynamicProducts,
  } = props;

  const [promptConfig, setPromptConfig] = useState<{
    title: string; message: React.ReactNode; gradientClass?: string; onConfirm: () => void;
  } | null>(null);

  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [selectedAxes, setSelectedAxes] = useState<Axis[]>(['diet','budget','allergies']);
  const [appliedSwaps, setAppliedSwaps] = useState<Record<number, { replacement_db_id: number; price: number, replacement_vendor_sku: string }>>({});

  const isDark = false;

  const cartEntries = useMemo(() =>
    Object.entries(selectedItems)
    .filter(([, { quantity }]) => quantity > 0)
    .map(([idStr, data]) => ({ db_id: Number(idStr), ...data })),
    [selectedItems]
  );

  const getItemData = useCallback((target_db_id: number): (GroceryItem | OriginalItemFromAnalysis | AlternativeFromAnalysis) & { item_name?: string } | undefined => {
    const foundInGrocery = groceryItems.find(item => item && typeof item.id === 'number' && item.id === target_db_id);
    if (foundInGrocery) return foundInGrocery;

    if (analysis) {
        for (const rec of analysis.recommendations) {
            if (rec.original_item.db_id === target_db_id) {
                return { ...rec.original_item, item_name: rec.original_item.name };
            }
            const altMatch = rec.alternatives.find(a => a.db_id === target_db_id);
            if (altMatch) {
                return { ...altMatch, item_name: altMatch.name };
            }
        }
    }
    console.warn(`[SideCart] getItemData: Did not find item with db_id ${target_db_id}`);
    return undefined;
  }, [groceryItems, analysis]);



  const vendorsInCart = useMemo(() => {
    const vendors = new Set<'woolworths' | 'coles'>();
    cartEntries.forEach(({ db_id }) => {
      const item = getItemData(db_id);
      if (item && 'woolworths_product_id' in item && item.woolworths_product_id) vendors.add('woolworths');
      if (item && 'coles_product_id' in item && item.coles_product_id) vendors.add('coles');
    });
    return Array.from(vendors);
  }, [cartEntries, getItemData]);

  // 2. This creates the tabs based on the vendors in the cart. It MUST come before the useEffect.
  const vendorTabs: Vendor[] = useMemo(() => {
    const tabs: Vendor[] = [];
    const hasWoolies = vendorsInCart.includes('woolworths');
    const hasColes = vendorsInCart.includes('coles');
    if (hasWoolies && hasColes) tabs.push('all');
    if (hasWoolies) tabs.push('woolworths');
    if (hasColes) tabs.push('coles');
    return tabs.length > 0 ? tabs : ['all'];
  }, [vendorsInCart]);

  // 3. This effect, which USES vendorTabs, must come AFTER vendorTabs is defined.
  useEffect(() => {
    if (vendorTabs.length > 0 && !vendorTabs.includes(vendorFilter)) {
      setVendorFilter(vendorTabs[0] || 'all');
    } else if (vendorTabs.length === 0 && vendorFilter !== 'all') {
      setVendorFilter('all');
    }
  }, [vendorTabs, vendorFilter, setVendorFilter]);

  useEffect(() => {
    if (vendorTabs.length > 0 && !vendorTabs.includes(vendorFilter)) {
      setVendorFilter(vendorTabs[0] || 'all');
    } else if (vendorTabs.length === 0 && vendorFilter !== 'all') {
      setVendorFilter('all');
    }
  }, [vendorTabs, vendorFilter, setVendorFilter]);

  const filteredCartEntries = useMemo(() => cartEntries.filter(({ db_id }) => {
    const item = getItemData(db_id);
    if (!item) return false;
    if (vendorFilter === 'all') return true;

    let isWoolies = false;
    let isColes = false;

    // Prioritize explicit vendor/store properties
    if ('vendor' in item && item.vendor === 'woolworths') isWoolies = true;
    if ('vendor' in item && item.vendor === 'coles') isColes = true;
    
    if ('store' in item && item.store === 'woolworths') isWoolies = true;
    if ('store' in item && item.store === 'coles') isColes = true;

    // Fallback to product IDs if no explicit vendor found
    if (!('vendor' in item) && !('store' in item)) {
        if ('woolworths_product_id' in item && !!item.woolworths_product_id) isWoolies = true;
        if ('coles_product_id' in item && !!item.coles_product_id) isColes = true;
    }

    if (vendorFilter === 'woolworths') return isWoolies;
    if (vendorFilter === 'coles') return isColes;

    return false;
  }), [cartEntries, getItemData, vendorFilter]);

  const filteredRecommendations = useMemo(() => {
    return analysis?.recommendations?.filter(rec => {
      if (!rec?.original_item || typeof rec.original_item.db_id !== 'number') return false;
      
      const origItem = getItemData(rec.original_item.db_id) as GroceryItem;
      if (!origItem) return false;
      if (vendorFilter === 'all') return true;

      let isWoolies = false;
      let isColes = false;

      if ('vendor' in origItem && origItem.vendor === 'woolworths') isWoolies = true;
      if ('vendor' in origItem && origItem.vendor === 'coles') isColes = true;

      if (!('vendor' in origItem)) {
        if (!!origItem.woolworths_product_id) isWoolies = true;
        if (!!origItem.coles_product_id) isColes = true;
      }
      
      if (vendorFilter === 'woolworths') return isWoolies;
      if (vendorFilter === 'coles') return isColes;
      
      return false;
    }) ?? [];
  }, [analysis, getItemData, vendorFilter]);

  async function handleAnalyze() {
    setAnalysisLoading(true); setAnalysisError(null); setAnalysis(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('You must be logged in to analyze your cart');
      const itemsForAnalysis = cartEntries.map(({ db_id, quantity }) => {
        const item = getItemData(db_id) as GroceryItem;
        if (!item) return null;
        let vendorForAnalysis: 'woolworths' | 'coles' | undefined;
        let skuForAnalysis: string | undefined;
        if (vendorFilter === 'woolworths' && item.woolworths_product_id) { vendorForAnalysis = 'woolworths'; skuForAnalysis = item.woolworths_product_id; }
        else if (vendorFilter === 'coles' && item.coles_product_id) { vendorForAnalysis = 'coles'; skuForAnalysis = item.coles_product_id; }
        else { vendorForAnalysis = item.woolworths_product_id ? 'woolworths' : 'coles'; skuForAnalysis = item.woolworths_product_id || item.coles_product_id; }
        if (!vendorForAnalysis || !skuForAnalysis) return null;
        return { db_id: item.id, product_id: skuForAnalysis, vendor: vendorForAnalysis, name: item.item_name, quantity, price: item.price, image_url: item.image_url, category_path: item.category };
      }).filter(Boolean);
      if (itemsForAnalysis.length === 0) throw new Error('No suitable items for analysis with current filter.');
      const res = await fetch('/analyzer/analyze_cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: user.id, items: itemsForAnalysis, axes: selectedAxes }) });
      const resultData = await res.json();
      if (!res.ok) throw new Error(resultData.error || resultData.message || `HTTP ${res.status}`);
      setAnalysis(resultData); setAppliedSwaps({});

            if (resultData && resultData.recommendations) {
        const allAlternatives = resultData.recommendations.flatMap((rec: RecommendationFromAnalysis) => rec.alternatives);
        
        const newProductsForContext: GroceryItem[] = allAlternatives.map((alt: AlternativeFromAnalysis) => ({
          id: alt.db_id,
          item_name: alt.name,
          price: alt.price,
          vendor: alt.store,
          image_url: alt.image_url ?? undefined,
          woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined,
          coles_product_id: alt.store === 'coles' ? alt.product_id : undefined,
          prices: {
            woolworths: alt.store === 'woolworths' ? [{ price: alt.price, source: 'woolworths' as const }] : [],
            coles: alt.store === 'coles' ? [{ price: alt.price, source: 'coles' as const }] : [],
          },
          category: alt.canonical_department || 'Alternatives',
        }));

        if (newProductsForContext.length > 0) {
          onAddDynamicProducts(newProductsForContext);
        }
      }
    } catch (e: any) { setAnalysisError(e.message || "Failed to analyze cart."); setAnalysis(null); }
    finally { setAnalysisLoading(false); }
  }

  const closeRecommendations = () => {
    setAnalysis(null);
  };

const handleSend = (store: Exclude<Vendor, "all">) => {
    const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
      const item = getItemData(db_id);
      if (!item) return null;

      let code: string | undefined | null = null;

      if ('woolworths_product_id' in item || 'coles_product_id' in item) {
          const gItem = item as GroceryItem;
          code = store === 'woolworths' ? gItem.woolworths_product_id : gItem.coles_product_id;
      }
      else if ('vendor_product_code' in item && 'store' in item) {
          const altItem = item as AlternativeFromAnalysis;
          if (altItem.store === store) {
              code = altItem.vendor_product_code;
          }
      }

      if (!code) {
        console.warn(`[handleSend] Could not find product code for store '${store}' for item db_id: ${db_id}.`);
        return null;
      }
      
      if (store === 'coles' && code.includes('_')) {
        code = code.split('_')[0];
      }
      
      return { vendor_product_code: code, quantity: quantity };

    }).filter((x): x is { vendor_product_code: string; quantity: number } => x !== null);
    
    if (itemsToSend.length === 0) { 
      alert(`No items for ${store} to send.`); 
      return; 
    }

    setPromptConfig({
      title: `Send to ${store.charAt(0).toUpperCase() + store.slice(1)}`,
      message: ( <p> Sending <strong>{itemsToSend.length}</strong> items to {store.charAt(0).toUpperCase() + store.slice(1)}.</p> ),
      gradientClass: store === 'woolworths' ? 'bg-gradient-to-br from-green-400 to-emerald-600' : 'bg-gradient-to-br from-red-400 to-pink-600',
      onConfirm: () => { 
        setPromptConfig(null); 
        if (typeof sendToStore === 'function') {
          // Add this console.log to see the data in your browser's dev tools
          console.log(`Sending to ${store}:`, itemsToSend);
          sendToStore(store, itemsToSend); 
        }
      },
    });
  };

  async function onAcceptSwap(originalItem: OriginalItemFromAnalysis, replacementAlternative: AlternativeFromAnalysis) {
    if (!analysis || !analysis.analysisId) return;
    const originalDbId = originalItem.db_id;
    const replacementDbId = replacementAlternative.db_id;
    const originalCartItem = selectedItems[originalDbId];
    if (!originalCartItem) return;
    const quantityToSwap = originalCartItem.quantity;
    
    // 1. Update client-side state
    onQuantityChange(originalDbId, -quantityToSwap, originalCartItem.price);
    onQuantityChange(replacementDbId, quantityToSwap, replacementAlternative.price);
    
    const newSwapInfo = { replacement_db_id: replacementDbId, price: replacementAlternative.price, replacement_vendor_sku: replacementAlternative.product_id || replacementAlternative.vendor_product_code || '' };
    setAppliedSwaps(prev => ({ ...prev, [originalDbId]: newSwapInfo }));

    // 2. Persist swap to backend (for analytics/history)
    // We recommend creating a route that ONLY updates the `applied_swaps` array.
    // The destructive update to `cart_items` in your original route.ts makes "swap back" difficult.
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("User not found");

        const { data: analysisRow, error: fetchErr } = await supabase.from('cart_analyses').select('applied_swaps').eq('id', analysis.analysisId).single();
        if (fetchErr) throw fetchErr;

        const currentSwaps = (analysisRow?.applied_swaps as any[]) || [];
        const newSwapRecord = { original_db_id: originalDbId, replacement_db_id: replacementDbId, swapped_at: new Date().toISOString() };
        const updatedSwaps = [...currentSwaps.filter(s => s.original_db_id !== originalDbId), newSwapRecord];

        const { error: updateError } = await supabase.from('cart_analyses').update({ applied_swaps: updatedSwaps }).eq('id', analysis.analysisId);
        if (updateError) throw updateError;
        console.log("Successfully logged swap in cart_analyses");
    } catch (error) {
        console.error('Failed to save swap to DB:', error);
    }
  }

  async function handleSwapBack(originalItemDbId: number) {
    if (!analysis || !analysis.analysisId) return;

    const swapToUndo = appliedSwaps[originalItemDbId];
    const recommendation = analysis.recommendations.find(rec => rec.original_item.db_id === originalItemDbId);
    if (!swapToUndo || !recommendation) return;

    const { replacement_db_id } = swapToUndo;
    const { original_item } = recommendation;

    const replacementCartItem = selectedItems[replacement_db_id];
    if (!replacementCartItem) return;

    const quantityToSwap = replacementCartItem.quantity;

    // 1. Update client-side state
    onQuantityChange(replacement_db_id, -quantityToSwap, replacementCartItem.price);
    onQuantityChange(originalItemDbId, quantityToSwap, original_item.price);

    const newAppliedSwaps = { ...appliedSwaps };
    delete newAppliedSwaps[originalItemDbId];
    setAppliedSwaps(newAppliedSwaps);
    
    // 2. Persist "un-swap" to backend
    // This requires a new route, e.g., `/analyzer/remove_swap`, that removes the swap from the analysis.
    try {
        const { data: analysisRow, error: fetchErr } = await supabase.from('cart_analyses').select('applied_swaps').eq('id', analysis.analysisId).single();
        if (fetchErr) throw fetchErr;

        const currentSwaps = (analysisRow?.applied_swaps as any[]) || [];
        const updatedSwaps = currentSwaps.filter(s => s.original_db_id !== originalItemDbId);
        
        const { error: updateError } = await supabase.from('cart_analyses').update({ applied_swaps: updatedSwaps }).eq('id', analysis.analysisId);
        if (updateError) throw updateError;
        console.log("Successfully removed swap from cart_analyses");
    } catch (error) {
        console.error('Failed to remove swap from DB:', error);
    }
  }
  async function onApplyAll() {
    if (!analysis || !analysis.recommendations || !analysis.analysisId) return;
    let allSwapsForDbUpdate: any[] = []; const newAppliedSwapsState: typeof appliedSwaps = {};
    for (const rec of filteredRecommendations) { // Iterate over filtered ones
      if (rec.alternatives.length > 0) {
        const bestAlternative = rec.alternatives[0];
        const originalDbId = rec.original_item.db_id;
        const replacementDbId = bestAlternative.db_id;
        const originalCartItem = selectedItems[originalDbId];
        if (originalCartItem && originalCartItem.quantity > 0) {
          const quantityToSwap = originalCartItem.quantity;
          onQuantityChange(originalDbId, -quantityToSwap, originalCartItem.price);
          onQuantityChange(replacementDbId, quantityToSwap, bestAlternative.price);
          const swapDetail = { replacement_db_id: replacementDbId, price: bestAlternative.price, replacement_vendor_sku: bestAlternative.product_id || bestAlternative.vendor_product_code };
          newAppliedSwapsState[originalDbId] = swapDetail;
          allSwapsForDbUpdate.push({ original_db_id: originalDbId, ...swapDetail });
        }
      }
    }
    setAppliedSwaps(newAppliedSwapsState);
    if (allSwapsForDbUpdate.length > 0) {
        try {
            const { error } = await supabase.from('cart_analyses').update({ applied_swaps: allSwapsForDbUpdate }).eq('id', analysis.analysisId);
            if (error) throw error;
        } catch (error) { console.error('Failed to save all applied swaps to DB:', error); }
    }
  }

  function toggleAxis(axis: Axis) { setSelectedAxes(prev => prev.includes(axis) ? prev.filter(a => a !== axis) : [...prev, axis]); }

  const visibleEntries = filteredCartEntries;
  const cartTotal = useMemo(() => visibleEntries.reduce((sum, { price, quantity }) => sum + (price * quantity), 0), [visibleEntries] );
  const itemCount = useMemo(() => visibleEntries.reduce((sum, { quantity }) => sum + quantity, 0), [visibleEntries]);
  const calculatePotentialSavings = useCallback((recs: RecommendationFromAnalysis[] | null) => {
    if (!recs) return 0;
    return recs.reduce((savings, rec) => {
      const originalCartItem = selectedItems[rec.original_item.db_id];
      if (!originalCartItem || originalCartItem.quantity === 0) return savings;
      const originalPrice = rec.original_item.price;
      if (rec.alternatives.length > 0) {
        const bestAlternative = rec.alternatives[0];
        if (bestAlternative.price < originalPrice) {
          return savings + ((originalPrice - bestAlternative.price) * originalCartItem.quantity);
        }
      }
      return savings;
    }, 0);
  }, [selectedItems]);

// --- COMPACT RECOMMENDATION CARD --- //
interface CompactRecCardProps {
    recommendation: RecommendationFromAnalysis;
    index: number;
    onAcceptSwap: (original: OriginalItemFromAnalysis, alternative: AlternativeFromAnalysis) => void;
    onSwapBack: (originalDbId: number) => void;
    isSwapped: boolean;
    selectedItems: Record<number, SelectedItem>;
    isDark: boolean;
}

const CompactRecommendationCard: React.FC<CompactRecCardProps> = ({
    recommendation, index, onAcceptSwap, onSwapBack, isSwapped, selectedItems, isDark
}) => {
    const [selectedAlternativeIndex, setSelectedAlternativeIndex] = useState(0);
    const [isExpanded, setIsExpanded] = useState(false);
    const { original_item: original, alternatives } = recommendation;

    // Card for when no alternatives are found
    if (!alternatives || alternatives.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                className={`p-4 border rounded-xl flex items-center space-x-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
            >
                <div className="relative w-12 h-12 flex-shrink-0">
                    <Image src={original.image_url || '/api/placeholder/200/200'} alt={original.name} fill className="object-contain rounded-md bg-white" onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'} />
                </div>
                <div className="flex-1">
                  <h4 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>{original.name}</h4>
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>No better options found.</p>
                </div>
            </motion.div>
        );
    }
    
    const currentAlt = alternatives[Math.min(selectedAlternativeIndex, alternatives.length - 1)];
    const originalCartItemQty = selectedItems[original.db_id]?.quantity || 0;
    const unitSavings = original.price - currentAlt.price;

    const handleSelectNext = () => setSelectedAlternativeIndex(i => (i + 1) % alternatives.length);
    const handleSelectPrev = () => setSelectedAlternativeIndex(i => (i - 1 + alternatives.length) % alternatives.length);

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
            className={`relative rounded-xl border transition-shadow duration-200 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
        >
            <div className="p-4">
                <div className="grid grid-cols-[1fr,auto,1fr] items-start gap-x-4">
                    {/* Original Item Column */}
                    <div>
                        <div className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>YOUR ITEM</div>
                         <div className="flex items-start space-x-3 mt-1">
                            <div className="relative w-12 h-12 flex-shrink-0">
                                <Image src={original.image_url || '/api/placeholder/200/200'} alt={original.name} fill className="object-contain rounded-md bg-white" onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'} />
                            </div>
                            <div className="flex-1">
                                <h4 className={`font-semibold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{original.name}</h4>
                                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>${original.price.toFixed(2)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Arrow Divider */}
                    <div className="flex items-center h-full pt-6">
                        <svg className={`w-6 h-6 transition-colors duration-300 ${isSwapped ? 'text-blue-500' : 'text-gray-300'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                           {isSwapped ? <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /> : <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />}
                        </svg>
                    </div>

                    {/* Recommendation Column */}
                    <div>
                        <div className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>RECOMMENDED</div>
                        <div className="flex items-start space-x-3 mt-1">
                            <div className="relative w-12 h-12 flex-shrink-0">
                                <Image src={currentAlt.image_url || '/api/placeholder/200/200'} alt={currentAlt.name} fill className="object-contain rounded-md bg-white" onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'} />
                            </div>
                            <div className="flex-1">
                                <h4 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{currentAlt.name}</h4>
                                <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-500'}`}>${currentAlt.price.toFixed(2)}</p>
                                {unitSavings !== 0 && (
                                    <div className={`inline-block px-1.5 py-0.5 rounded text-xs font-bold mt-1 ${unitSavings > 0 ? (isDark ? 'bg-green-500/20 text-green-300' : 'bg-green-100 text-green-700') : (isDark ? 'bg-red-500/20 text-red-300' : 'bg-red-100 text-red-700')}`}>
                                        {unitSavings > 0 ? `SAVE $${unitSavings.toFixed(2)}` : `+ $${Math.abs(unitSavings).toFixed(2)}`}
                                    </div>
                                )}
                            </div>
                        </div>
                        {/* RE-ADD THE REASON HERE */}
                        <p className={`text-xs mt-2 italic ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>&ldquo;{currentAlt.reason}&rdquo;</p>
                    </div>                </div>
                 {/* Action Button Area */}
                <div className="mt-4">
                    {isSwapped ? (
                        <button
                            onClick={() => onSwapBack(original.db_id)}
                            className={`w-full py-2 px-4 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center space-x-2 ${isDark ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-blue-100 hover:bg-blue-200 text-blue-800'}`}
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 15l-3-3m0 0l3-3m-3 3h12a6 6 0 010 12h-3" /></svg>
                            <span>Undo Swap</span>
                        </button>
                    ) : (
                        <button
                            onClick={() => onAcceptSwap(original, currentAlt)}
                            disabled={originalCartItemQty === 0}
                            className={`w-full py-2 px-4 rounded-lg text-sm font-semibold transition-all duration-200 ${originalCartItemQty === 0 ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'}`}
                        >
                            Make This Swap
                        </button>
                    )}
                </div>
            </div>
            {/* Footer for multiple alternatives and expand button */}
            {(alternatives.length > 1 || isExpanded) && (
                <div className={`border-t px-4 py-2 flex items-center justify-between text-xs rounded-b-xl ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50'}`}>
                {alternatives.length > 1 ? (
                    <div className="flex items-center space-x-2 font-medium">
                    <button onClick={handleSelectPrev} className={`p-1 rounded-full ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'}`}>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                    </button>
                    <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                        Option {selectedAlternativeIndex + 1} of {alternatives.length}
                    </span>
                    <button onClick={handleSelectNext} className={`p-1 rounded-full ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'}`}>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                    </div>
                ) : <div />}
                <button onClick={() => setIsExpanded(!isExpanded)} className={`flex items-center space-x-1 font-semibold p-1 rounded-md ${isDark ? 'text-gray-400 hover:text-white hover:bg-gray-600' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'}`}>
                    <span>{isExpanded ? 'Hide' : 'Details'}</span>
                    <motion.svg animate={{rotate: isExpanded ? 180 : 0}} className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"></path></motion.svg>
                </button>
                </div>
            )}

            <AnimatePresence>
                {isExpanded && (
                <motion.div
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className={`overflow-hidden border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
                >
                    <div className={`p-4 space-y-2 ${isDark ? 'bg-gray-900/50' : 'bg-gray-50/50'}`}>
                    <h6 className={`text-xs font-bold uppercase ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>All Alternatives</h6>
                    {alternatives.map((alt, idx) => (
                        <div
                        key={`exp-alt-${alt.db_id}`} onClick={() => setSelectedAlternativeIndex(idx)}
                        className={`p-3 rounded-lg cursor-pointer transition-colors flex items-center space-x-3 ${selectedAlternativeIndex === idx ? (isDark ? 'bg-indigo-500/20' : 'bg-indigo-50') : (isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100')}`}
                        >
                            <div className="relative w-10 h-10 flex-shrink-0">
                                <Image
                                    src={alt.image_url || '/api/placeholder/200/200'}
                                    alt={alt.name}
                                    fill
                                    className="object-contain rounded-md bg-white"
                                    onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'}
                                />
                            </div>
                        <div className="flex-1 flex justify-between items-start">
                            <p className={`flex-1 font-semibold text-sm pr-4 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{alt.name}</p>
                            <div className="text-right">
                            <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-black'}`}>${alt.price.toFixed(2)}</p>
                            <p className={`text-xs font-medium ${(original.price - alt.price > 0) ? (isDark ? 'text-green-400' : 'text-green-600') : (isDark ? 'text-orange-400' : 'text-orange-500')}`}>
                                {original.price - alt.price > 0 ? `Save $${(original.price - alt.price).toFixed(2)}` : `+ $${(alt.price - original.price).toFixed(2)}`}
                            </p>
                            </div>
                        </div>
                        </div>
                    ))}
                    </div>
                </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};



  const ProductCard = ({ id: db_id_str, sel }: { id: string, sel: SelectedItem }) => {
    const numericId = Number(db_id_str);
    const item = getItemData(numericId);

    // FIX: Add this loading state check
    if (!item) {
      return (
        <motion.div
          layout
          className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
        >
          <div className="flex items-center space-x-4">
            <div className="w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
            <div className="flex-1">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2 animate-pulse"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse"></div>
            </div>
          </div>
        </motion.div>
      );
    }

    // The rest of your component logic remains the same
    const imageUrl = item.image_url || (item.woolworths_product_id ? `https://cdn0.woolworths.media/content/wowproductimages/large/${item.woolworths_product_id}.jpg` : '/api/placeholder/400/400');
    const displayName = item.item_name || 'Unnamed Product';

    return (
      <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
        className={`p-4 rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
        <div className="flex items-start space-x-4">
          <div className="relative w-20 h-20 flex-shrink-0"><Image src={imageUrl} alt={displayName} fill className="object-contain rounded-lg" onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'}/></div>
          <div className="flex-1 min-w-0">
            <h4 className={`font-semibold text-sm L2 MB1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{displayName}</h4>
            <p className={`SM MB3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>${(sel.price ?? 0).toFixed(2)} each</p>
            <div className="flex items-center justify-between">
              <div className={`flex items-center RNDLG ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <button onClick={() => onQuantityChange(numericId, -1, sel.price)} className={`P2 RNDL TAC D:OP50 ${isDark ? 'HBG6 DTG5' : 'HBG2 DTG4'}`} disabled={sel.quantity <= 0}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M18 12H6"/></svg></button>
                <span className={`PX4 PY2 SM Semibold MINW3R TAC ${isDark ? 'text-white' : 'text-gray-700'}`}>{sel.quantity}</span>
                <button onClick={() => onQuantityChange(numericId, 1, sel.price)} className={`P2 RNDR TAC ${isDark ? 'HBG6' : 'HBG2'}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg></button>
              </div>
              <div className="text-right"><p className={`Semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>${(sel.price * sel.quantity).toFixed(2)}</p></div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };
  const AxisSelector = () => (
    <div className={`p-4 border-t ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
      <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Analysis Focus</h4>
      <div className="flex flex-wrap gap-2">
        {allAxes.map((axis) => {
          const active = selectedAxes.includes(axis);
          const axisLabels: Record<Axis, string> = {
            diet: '🥗 Diet',
            budget: '💰 Budget',
            allergies: '⚠️ Allergies',
            sustainability: '🌱 Sustainability',
            protein: '💪 Protein',
            sugar: '🍯 Sugar'
          };

          return (
            <button
              key={axis}
              onClick={() => toggleAxis(axis)}
              className={`px-3 py-2 rounded-full text-xs font-medium transition-all duration-200
                ${active
                  ? `${isDark ? 'bg-indigo-500 text-white shadow-sm' : 'bg-indigo-600 text-white shadow-sm'}`
                  : `${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'}`
                }`}
            >
              {axisLabels[axis] || axis.charAt(0).toUpperCase() + axis.slice(1)}
            </button>
          );
        })}
      </div>
    </div>
  );

if (!isOpen) {
    return null;
  }

  // Determine if specific send buttons should be enabled
  const canSendToWoolworths = vendorsInCart.includes('woolworths') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.woolworths_product_id);
  const canSendToColes = vendorsInCart.includes('coles') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.coles_product_id);

  return (
    // Use a standard fragment here as the main wrapper
    <>
      <AnimatePresence>
        {/* AnimatePresence now only wraps the conditional prompt */}
        {promptConfig && (
            <ActionPrompt
              key="action-prompt" // Add a stable key
              title={promptConfig.title}
              message={promptConfig.message}
              gradientClass={promptConfig.gradientClass}
              onConfirm={promptConfig.onConfirm}
              onCancel={() => setPromptConfig(null)}
              actionLabel="Continue"
            />
          )}
      </AnimatePresence>

      {/* The rest of the SideCart UI is rendered normally */}
      <motion.div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div className="fixed top-0 right-0 bottom-0 flex z-50" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
        {analysis && analysis.recommendations && analysis.recommendations.length > 0 && (
          <motion.div className={`border-l overflow-hidden ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'} w-[34rem]`} initial={{ x: '100%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: '100%', opacity: 0 }} transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 30 }}>
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 flex-shrink-0">
              <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold">Smart Recommendations</h3>
                    <p className="text-indigo-100 text-sm">{analysis.overall_alignment}% alignment • {filteredRecommendations.length} suggestions</p>
                </div>
                <button
                    onClick={closeRecommendations}
                    className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors"
                    aria-label="Close recommendations"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
              </div>
            </div>
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 h-[calc(100vh-5rem)]">
              {filteredRecommendations.map((rec, index) => (
                <CompactRecommendationCard
                  key={`rec-${rec.original_item.db_id}`}
                  recommendation={rec}
                  index={index}
                  onAcceptSwap={onAcceptSwap}
                  onSwapBack={handleSwapBack} // Pass the new function
                  isSwapped={!!appliedSwaps[rec.original_item.db_id]}
                  selectedItems={selectedItems}
                  isDark={isDark}
                />
              ))}
            </div>
          </motion.div>
        )}

        <motion.div className={`w-96 flex flex-col overflow-hidden shadow-2xl ${isDark ? 'bg-gray-900' : 'bg-slate-50'}`} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ delay: (analysis && analysis.recommendations?.length > 0) ? 0.2 : 0, type: 'spring', stiffness: 300, damping: 30 }}>
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
            <div className="flex items-center justify-between">
              <div><h3 className="text-xl font-bold">Your Cart</h3><p className="text-blue-100 text-sm">{itemCount} items • ${cartTotal.toFixed(2)} total</p></div>
              <button onClick={onClose} className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
          </div>
          <div className={`p-4 border-b ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
            <div className={`flex p-1 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
              {vendorTabs.map(v => (
                <button key={v} onClick={() => setVendorFilter(v)} className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${vendorFilter === v ? (isDark ? 'bg-blue-600 text-white' : 'bg-blue-600 text-white shadow-sm') : (isDark ? 'text-gray-400 hover:text-white hover:bg-gray-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50')}`}>{v === 'all' ? 'All Items' : v.charAt(0).toUpperCase() + v.slice(1)}</button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {visibleEntries.length === 0 ? (
              <div className={`flex flex-col items-center justify-center h-64 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                <svg className="w-16 h-16 mb-4 text-gray-300 dark:text-gray-600" /> <p>No items in this view</p>
              </div>
            ) : (
              <div className="p-4 space-y-3"><AnimatePresence>
                {visibleEntries.map(({ db_id, ...selData }) => {
                  if (typeof db_id !== 'number') return null;
                  return (<ProductCard key={`cart-item-${db_id}`} id={String(db_id)} sel={selData as SelectedItem} />);
                })}
              </AnimatePresence></div>
            )}
          </div>
          <AxisSelector />
          <div className={`p-4 border-t ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-white border-gray-200'}`}>
            <motion.button
              onClick={handleAnalyze}
              disabled={visibleEntries.length === 0 || analysisLoading}
              className={`w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-xl font-semibold transition-all duration-200 ${
                visibleEntries.length === 0 || analysisLoading
                  ? `${isDark ? 'bg-gray-700 text-gray-500' : 'bg-gray-300 text-gray-500'} cursor-not-allowed`
                  : `bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl`
              }`}
              whileTap={{ scale: 0.95 }}
            >
              {analysisLoading ? ( <><svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg><span>Analyzing...</span></> )
                              : ( <><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg><span>Get Smart Recommendations</span></> )}
            </motion.button>
            {analysisError && ( <p className="text-red-500 text-sm mt-2 text-center">{analysisError}</p> )}
          </div>
          <div className={`p-4 border-t flex items-center justify-between ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
            <button onClick={onClearAll} className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              <span>Clear Quantities</span>
            </button>
            {vendorFilter === 'all' || !vendorTabs.includes(vendorFilter as ('woolworths'|'coles')) ? (
              <button
                disabled
                className="flex items-center space-x-2 bg-gray-400 text-white px-4 py-2 rounded-lg font-medium transition-all cursor-not-allowed"
              > <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                <span>Send</span>
              </button>
            ) : (
              <button onClick={() => handleSend(vendorFilter as Exclude<Vendor, 'all'>)}

                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              > <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                <span>Send to {vendorFilter.charAt(0).toUpperCase() + vendorFilter.slice(1)}</span>
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </>
  )
}