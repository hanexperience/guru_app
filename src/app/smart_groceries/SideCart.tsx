// SideCart.tsx
'use client'
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import type { GroceryItem, SelectedItem as CartSelectedItemLocal } from './page'
import type { Vendor as AppVendorFromTypes } from './types'
import ActionPrompt from '../components/invoices/ActionPrompt'
import { supabase } from '@/lib/supabaseClient'
import type { SideCartProps as ExternalSideCartProps } from './types'
import LoginButton from '../components/LoginButton';
import { useIsMobileApp } from '@/hooks/useIsMobileApp'
import { RecommendationsOverlay } from '../components/RecommendationsOverlay'; 
import { ArrowLeft, RefreshCw, ShoppingCart } from 'lucide-react';
import { CompactRecommendationCard } from '../components/CompactRecommendationCard';
import { useCart } from '@/contexts/CartContext'; // NEW

// ... (all type definitions remain the same)
type SelectedItem = CartSelectedItemLocal;
type Vendor = AppVendorFromTypes;
const allAxes = ['diet','budget','allergies','sustainability','protein','sugar'] as const
type Axis   = typeof allAxes[number]
export interface SideCartProps extends ExternalSideCartProps {
    onAddDynamicProducts: (products: GroceryItem[]) => void;
    startGuidedSearch: (store: Exclude<Vendor, "all">, items: any[]) => void;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;

}
interface OriginalItemFromAnalysis {
  db_id: number;
  product_id: string;
  name: string;
  quantity: number;
  price: number;
  image_url?: string | null;
  vendor_product_code?: string;
  canonical_department?: string | null;
}
interface AlternativeFromAnalysis {
  db_id: number;
  product_id: string;
  name: string;
  reason: string;
  price: number;
  vendor_product_code?: string;
  image_url?: string | null;
  availability?: string;
  unit_price?: any;
  store?: 'woolworths' | 'coles';
  canonical_department?: string | null;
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
    onSwap,
    startGuidedSearch, // Now TypeScript knows this function exists
  } = props;

  const [isRecsPanelVisible, setIsRecsPanelVisible] = useState(false);

  const [promptConfig, setPromptConfig] = useState<{
    title: string; message: React.ReactNode; gradientClass?: string; onConfirm: () => void;
  } | null>(null);

  // (All other state and hooks remain the same...)
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const { handleSwap, logSavingEvent, adjustCurrentSessionSavings } = useCart(); 

  const isMobileApp = useIsMobileApp();

   const hideRecommendationsPanel = () => {
    setIsRecsPanelVisible(false);
  };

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
  const vendorTabs: Vendor[] = useMemo(() => {
    const tabs: Vendor[] = [];
    const hasWoolies = vendorsInCart.includes('woolworths');
    const hasColes = vendorsInCart.includes('coles');
    if (hasWoolies && hasColes) tabs.push('all');
    if (hasWoolies) tabs.push('woolworths');
    if (hasColes) tabs.push('coles');
    return tabs.length > 0 ? tabs : ['all'];
  }, [vendorsInCart]);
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
    if ('vendor' in item && item.vendor === 'woolworths') isWoolies = true;
    if ('vendor' in item && item.vendor === 'coles') isColes = true;
    if ('store' in item && item.store === 'woolworths') isWoolies = true;
    if ('store' in item && item.store === 'coles') isColes = true;
    if (!('vendor' in item) && !('store' in item)) {
        if ('woolworths_product_id' in item && !!item.woolworths_product_id) isWoolies = true;
        if (!!item.coles_product_id) isColes = true;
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
    setAnalysisLoading(true);
    setAnalysisError(null);
    setAnalysis(null);
    setIsRecsPanelVisible(false);
    setAppliedSwaps({});

    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('You must be logged in to analyze your cart');
        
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
        
        const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/analyze-cart`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
                items: itemsForAnalysis,
                axes: selectedAxes
            })
        });

        const resultData = await res.json();
        
        if (!res.ok) throw new Error(resultData.error || resultData.message || `HTTP ${res.status}`);

        setAnalysis(resultData);

        if (resultData.recommendations && resultData.recommendations.length > 0) {
            setIsRecsPanelVisible(true);
        }

        if (resultData && resultData.recommendations) {
            const allAlternatives = resultData.recommendations.flatMap((rec: RecommendationFromAnalysis) => rec.alternatives);
            // FIX: This section was trying to use `alt.db_id` which was undefined.
            const newProductsForContext: GroceryItem[] = allAlternatives.map((alt: AlternativeFromAnalysis) => ({
                id: (alt as any).db_id || (alt as any).id, // Correctly access the ID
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
    } catch (e: any) {
        setAnalysisError(e.message || "Failed to analyze cart.");
        setAnalysis(null);
    }
    finally { setAnalysisLoading(false); }
}

const closeRecommendations = () => {
    setAnalysis(null);
  };
    const handleSend = (store: Exclude<Vendor, "all">) => {
    const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
      const item = getItemData(db_id);
      if (!item) return null;

      // This logic to find the product code is correct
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
        return null;
      }
      if (store === 'coles' && code.includes('_')) {
        code = code.split('_')[0];
      }

      // --- THIS IS THE FIX ---
      // We must include the item_name here so sendToStore can use it.
      return {
        vendor_product_code: code,
        quantity: quantity,
        item_name: item.item_name // <-- ADD THIS LINE
      };
    }).filter((x): x is { vendor_product_code: string; quantity: number; item_name?: string } => x !== null);

    if (itemsToSend.length === 0) {
      alert(`No items for ${store} to send.`);
      return;
    }

    // This part that shows the confirmation prompt remains unchanged
    if (isMobileApp) {
      startGuidedSearch(store, itemsToSend);
    } else {
      // This is the existing desktop logic that triggers the extension
      setPromptConfig({
        title: `Send to ${store.charAt(0).toUpperCase() + store.slice(1)}`,
        message: ( <p> Sending <strong>{itemsToSend.length}</strong> items to {store.charAt(0).toUpperCase() + store.slice(1)}.</p> ),
        gradientClass: store === 'woolworths' ? 'bg-gradient-to-br from-green-400 to-emerald-600' : 'bg-gradient-to-br from-red-400 to-pink-600',
        onConfirm: () => {
          setPromptConfig(null);
          if (typeof sendToStore === 'function') {
            sendToStore(store, itemsToSend);
          }
        },
      });
    }  };




async function onAcceptSwap(originalItem: OriginalItemFromAnalysis, replacementAlternative: AlternativeFromAnalysis) {
    console.log('[Debug] onAcceptSwap called in SideCart.tsx', { originalItem, replacementAlternative });
    if (!analysis || !analysis.analysisId) {
        console.log('[Debug] onAcceptSwap returning early: no analysis or analysisId.');
        return;
    }

    const originalDbId = originalItem.db_id;
    
    // FIX: The replacement item's ID might be in an 'id' property instead of 'db_id'.
    const replacementDbId = (replacementAlternative as any).db_id || (replacementAlternative as any).id;
    
    if (!replacementDbId) {
        console.error("[Debug] CRITICAL: replacementDbId is undefined. The alternative item object is missing its ID. Object:", replacementAlternative);
        return;
    }

    const originalCartItem = selectedItems[originalDbId];
    if (!originalCartItem) {
        console.log(`[Debug] onAcceptSwap returning early: originalCartItem with ID ${originalDbId} not found in selectedItems.`, selectedItems);
        return;
    }

    const quantityToSwap = originalCartItem.quantity;
    console.log(`[Debug] Calling onSwap with: originalId=${originalDbId}, replacementId=${replacementDbId}, price=${replacementAlternative.price}, qty=${quantityToSwap}`);

    onSwap(originalDbId, replacementDbId, replacementAlternative.price, quantityToSwap);

    const newSwapInfo = {
        replacement_db_id: replacementDbId,
        price: replacementAlternative.price,
        replacement_vendor_sku: replacementAlternative.product_id || replacementAlternative.vendor_product_code || ''
    };
    setAppliedSwaps(prev => ({ ...prev, [originalDbId]: newSwapInfo }));

    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("User not found");

        await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/update-cart-analysis`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
                analysis_id: analysis.analysisId,
                action: 'apply_swap',
                payload: {
                    original_item: originalItem,
                    alternative_item: replacementAlternative
                }
            })
        });
    } catch (error) {
        console.error('Failed to save swap to DB:', error);
    }
}

// REPLACE your existing handleSwapBack function with this one

async function handleSwapBack(originalItemDbId: number) {
    console.log(`[Debug] handleSwapBack called in SideCart.tsx for original ID: ${originalItemDbId}`); // <-- ADD DEBUG
    if (!analysis || !analysis.analysisId) {
        console.log('[Debug] handleSwapBack returning early: no analysis or analysisId.'); // <-- ADD DEBUG
        return;
    }
    const swapToUndo = appliedSwaps[originalItemDbId];
    const recommendation = analysis.recommendations.find(rec => rec.original_item.db_id === originalItemDbId);
    if (!swapToUndo || !recommendation) {
        console.log('[Debug] handleSwapBack returning early: no swapToUndo or recommendation found.'); // <-- ADD DEBUG
        return;
    }

    const { replacement_db_id } = swapToUndo;
    const { original_item } = recommendation;

    const replacementCartItem = selectedItems[replacement_db_id];
    if (!replacementCartItem) {
        console.log(`[Debug] handleSwapBack returning early: replacementCartItem with ID ${replacement_db_id} not found in selectedItems.`, selectedItems); // <-- ADD DEBUG
        return;
    }

    const quantityToSwap = replacementCartItem.quantity;

    console.log(`[Debug] Calling onSwap to revert: originalId=${replacement_db_id}, replacementId=${originalItemDbId}, price=${original_item.price}, qty=${quantityToSwap}`); // <-- ADD DEBUG
    onSwap(replacement_db_id, originalItemDbId, original_item.price, quantityToSwap);

    // This part that adjusts savings is correct
    if (replacementCartItem.price < original_item.price && quantityToSwap > 0) {
        const lostSavingAmount = (original_item.price - replacementCartItem.price) * quantityToSwap;
        adjustCurrentSessionSavings(-lostSavingAmount);
    }

    const newAppliedSwaps = { ...appliedSwaps };
    delete newAppliedSwaps[originalItemDbId];
    setAppliedSwaps(newAppliedSwaps);
    
    // The backend logic to update the analysis log remains the same
    try {
        const { data: analysisRow, error: fetchErr } = await supabase.from('cart_analyses').select('applied_swaps').eq('id', analysis.analysisId).single();
        if (fetchErr) throw fetchErr;
        const currentSwaps = (analysisRow?.applied_swaps as any[]) || [];
        const updatedSwaps = currentSwaps.filter(s => s.original_db_id !== originalItemDbId);
        const { error: updateError } = await supabase.from('cart_analyses').update({ applied_swaps: updatedSwaps }).eq('id', analysis.analysisId);
        if (updateError) throw updateError;
    } catch (error) {
        console.error('Failed to remove swap from DB:', error);
    }
}

async function onApplyAll() {
    if (!analysis || !analysis.recommendations || !analysis.analysisId) return;
    
    let allSwapsForDbUpdate: any[] = []; 
    const newAppliedSwapsState: typeof appliedSwaps = {};

    // This part that updates the local state remains the same
    for (const rec of filteredRecommendations) {
      if (rec.alternatives.length > 0) {
        const bestAlternative = rec.alternatives[0];
        const originalDbId = rec.original_item.db_id;
        const originalCartItem = selectedItems[originalDbId];
        if (originalCartItem && originalCartItem.quantity > 0) {
          const quantityToSwap = originalCartItem.quantity;
          onQuantityChange(originalDbId, -quantityToSwap, originalCartItem.price);
          onQuantityChange(bestAlternative.db_id, quantityToSwap, bestAlternative.price);
          const swapDetail = { replacement_db_id: bestAlternative.db_id, price: bestAlternative.price, replacement_vendor_sku: bestAlternative.product_id || bestAlternative.vendor_product_code };
          newAppliedSwapsState[originalDbId] = swapDetail;
          allSwapsForDbUpdate.push({ original_db_id: originalDbId, ...swapDetail });
        }
      }
    }
    setAppliedSwaps(newAppliedSwapsState);

    // --- THIS IS THE UPDATED FETCH CALL ---
    if (allSwapsForDbUpdate.length > 0) {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error("User not found");

            await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/update-cart-analysis`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                  analysis_id: analysis.analysisId,
                  action: 'log_swaps', // Specify the action
                  payload: { // Send the required data in the payload
                    applied_swaps: allSwapsForDbUpdate 
                  }
                })
            });
        } catch (error) { 
            console.error('Failed to save all applied swaps to DB:', error);
        }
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
  // (CompactRecommendationCard, ProductCard, and AxisSelector components remain the same...)
  interface CompactRecCardProps {
    recommendation: RecommendationFromAnalysis;
    index: number;
    onAcceptSwap: (original: OriginalItemFromAnalysis, alternative: AlternativeFromAnalysis) => void;
    onSwapBack: (originalDbId: number) => void;
    isSwapped: boolean;
    selectedItems: Record<number, SelectedItem>;
    isDark: boolean;
  }

  const ProductCard = ({ id: db_id_str, sel }: { id: string, sel: SelectedItem }) => {
    const numericId = Number(db_id_str);
    const item = getItemData(numericId);
    if (!item) {
      return (
        <motion.div layout className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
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
    const imageUrl = item.image_url || (item.woolworths_product_id ? `https://cdn0.woolworths.media/content/wowproductimages/large/${item.woolworths_product_id}.jpg` : '/api/placeholder/400/400');
    const displayName = item.item_name || 'Unnamed Product';
    return (
      <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className={`p-4 rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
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
          const axisLabels: Record<Axis, string> = { diet: '🥗 Diet', budget: '💰 Budget', allergies: '⚠️ Allergies', sustainability: '🌱 Sustainability', protein: '💪 Protein', sugar: '🍯 Sugar' };
          return (
            <button key={axis} onClick={() => toggleAxis(axis)} className={`px-3 py-2 rounded-full text-xs font-medium transition-all duration-200 ${ active ? `${isDark ? 'bg-indigo-500 text-white shadow-sm' : 'bg-indigo-600 text-white shadow-sm'}` : `${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'}` }`}>
              {axisLabels[axis] || axis.charAt(0).toUpperCase() + axis.slice(1)}
            </button>
          );
        })}
      </div>
    </div>
  );

 if (!isOpen) return null;
 
  const canSendToWoolworths = vendorsInCart.includes('woolworths') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.woolworths_product_id);
  const canSendToColes = vendorsInCart.includes('coles') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.coles_product_id);

return (
    <>
      {/* 1. The Mobile Recommendations Overlay - this is separate and overlays everything */}
      {isMobileApp && (
          <RecommendationsOverlay
            // This `show` prop now controls the overlay's visibility
            show={isRecsPanelVisible && !!analysis}
            recommendations={filteredRecommendations}
            analysis={analysis}
            onClose={hideRecommendationsPanel}
            onAcceptSwap={onAcceptSwap}
            onSwapBack={handleSwapBack}
            onApplyAll={onApplyAll}
            appliedSwaps={appliedSwaps}
            selectedItems={selectedItems}
            isDark={isDark}
          />
      )}

      {/* 2. AnimatePresence now controls all elements that appear when the cart is open */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* This is the faded background overlay */}
            <motion.div
              key="side-cart-backdrop"
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />

            {/* This is the main container for all sliding panels (cart, desktop recs) */}
            <motion.div
              key="side-cart-panels"
              className="fixed top-0 right-0 bottom-0 flex z-50"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              {/* This is your existing DESKTOP recommendations panel */}
              {analysis && analysis.recommendations && analysis.recommendations.length > 0 && isRecsPanelVisible && !isMobileApp && (
                <motion.div
                  className={`border-l overflow-hidden ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'} w-[34rem]`}
                  initial={{ x: '100%', opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: '100%', opacity: 0 }}
                  transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 30 }}
                >
                  <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 flex-shrink-0">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-bold">Smart Recommendations</h3>
                        <p className="text-indigo-100 text-sm">{analysis.overall_alignment}% alignment • {filteredRecommendations.length} suggestions</p>
                      </div>
                      <button onClick={hideRecommendationsPanel} className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors" aria-label="Close recommendations" >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 h-[calc(100vh-5rem)]">
                    {filteredRecommendations.map((rec, index) => (
                      <CompactRecommendationCard
                           key={`rec-${rec.original_item.db_id}`}
                           recommendation={rec}
                           index={index}
                           onAcceptSwap={onAcceptSwap}
                           onSwapBack={handleSwapBack}
                           isSwapped={!!appliedSwaps[rec.original_item.db_id]}
                           selectedItems={selectedItems}
                           isDark={isDark}
                       />
                    ))}
                  </div>
                </motion.div>
              )}

              {/* This is your main CART panel */}
              <motion.div className={`w-96 flex flex-col overflow-hidden shadow-2xl ${isDark ? 'bg-gray-900' : 'bg-slate-50'}`}>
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
                  {/* ✅ FIX: Enhanced empty state message */}
                  {visibleEntries.length === 0 ? (
                    <div className={`flex flex-col items-center justify-center h-full p-8 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        <ShoppingCart size={48} className="mb-4 opacity-70" />
                        <h4 className={`text-lg font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Your cart is empty</h4>
                        <p className="text-sm mt-1">Add items from the Grocery Hub to see them here.</p>
                    </div>
                  ) : (
                    <div className="p-4 space-y-3">
                      <AnimatePresence>
                        {visibleEntries.map(({ db_id, ...selData }) => {
                          if (typeof db_id !== 'number') return null;
                          // Pass was_price to ProductCard if available (optional)
                          const item = getItemData(db_id);
                          // Ensure ProductCard gets accurate price and was_price for its own display
                          return (<ProductCard key={`cart-item-${db_id}`} id={String(db_id)} sel={selData as SelectedItem} />);
                        })}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
                <AxisSelector />
                   <div className={`p-4 border-t ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-white border-gray-200'}`}>
                  
                  {/* If there's a cached analysis and the panel is hidden, show the "re-open" button */}
                  {analysis && !isRecsPanelVisible ? (
                    <motion.button
                      onClick={() => setIsRecsPanelVisible(true)}
                      className={`w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-xl font-semibold transition-all duration-200 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white shadow-lg hover:shadow-xl`}
                      whileTap={{ scale: 0.95 }}
                    >
                      Show Recommendations
                    </motion.button>
                  ) : (
                    // Otherwise, show the original "Get Recommendations" button
                    <motion.button
                      onClick={handleAnalyze}
                      disabled={visibleEntries.length === 0 || analysisLoading}
                      className={`w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-xl font-semibold transition-all duration-200 ${ visibleEntries.length === 0 || analysisLoading ? `${isDark ? 'bg-gray-700 text-gray-500' : 'bg-gray-300 text-gray-500'} cursor-not-allowed` : `bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl` }`}
                      whileTap={{ scale: 0.95 }}
                    >
                      {analysisLoading ? 'Analyzing...' : 'Get Smart Recommendations'}
                    </motion.button>
                  )}

                  {analysisError && ( <p className="text-red-500 text-sm mt-2 text-center">{analysisError}</p> )}
                </div>
                <div className={`p-4 border-t flex items-center justify-between ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
                    <button onClick={onClearAll} className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      <span>Clear</span>
                    </button>
                    <div className="flex flex-col items-end space-y-1">
                      {vendorFilter === 'all' || !vendorTabs.includes(vendorFilter as ('woolworths'|'coles')) ? (
                        <button disabled className="flex items-center space-x-2 bg-gray-400 text-white px-4 py-2 rounded-lg font-medium transition-all cursor-not-allowed">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                          <span>Select a Store</span>
                        </button>
                      ) : (
                        <button onClick={() => handleSend(vendorFilter as Exclude<Vendor, 'all'>)} className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                          <span>Send to {vendorFilter.charAt(0).toUpperCase() + vendorFilter.slice(1)}</span>
                        </button>
                      )}
                      {(vendorFilter === 'woolworths' || vendorFilter === 'coles') && (
                        <LoginButton store={vendorFilter} />
                      )}
                    </div>
                </div>
              </motion.div>
            </motion.div>
            
            {/* The ActionPrompt now sits inside the isOpen block, but as a sibling to the main panel container */}
            {promptConfig && (
              <div className="relative z-[60]">
                <ActionPrompt
                    key="action-prompt"
                    title={promptConfig.title}
                    message={promptConfig.message}
                    gradientClass={promptConfig.gradientClass}
                    onConfirm={promptConfig.onConfirm}
                    onCancel={() => setPromptConfig(null)}
                    actionLabel="Continue"
                />
              </div>
            )}
          </>
        )}
      </AnimatePresence>
    </>
  );
}