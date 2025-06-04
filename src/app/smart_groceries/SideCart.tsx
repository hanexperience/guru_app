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
    sendToBoth, // Added from your AppShell.tsx
  } = props;

  useEffect(() => {
    console.log("[SideCart] Props Update. isOpen:", isOpen, "sendToStore type:", typeof sendToStore);
  }, [isOpen, sendToStore]);

  const [promptConfig, setPromptConfig] = useState<{
    title: string; message: React.ReactNode; gradientClass?: string; onConfirm: () => void;
  } | null>(null);

  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [selectedAxes, setSelectedAxes] = useState<Axis[]>(['diet','budget','allergies']);
  const [appliedSwaps, setAppliedSwaps] = useState<Record<number, { replacement_db_id: number; price: number, replacement_vendor_sku: string }>>({});
  
  const isDark = false; // Placeholder for theme - pass as prop or use context if needed

  const cartEntries = useMemo(() => 
    Object.entries(selectedItems)
    .filter(([, { quantity }]) => quantity > 0)
    .map(([idStr, data]) => ({ db_id: Number(idStr), ...data })), 
    [selectedItems]
  );

  const getItemData = useCallback((target_db_id: number): GroceryItem | undefined => {
    const found = groceryItems.find(item => item && typeof item.id === 'number' && item.id === target_db_id); 
    if (found) return found;

    if (analysis) {
      for (const rec of analysis.recommendations) {
        if (rec.original_item.db_id === target_db_id && appliedSwaps[target_db_id]) {
            const swapInfo = appliedSwaps[target_db_id];
            const replacementInGroceryItems = groceryItems.find(gi => gi.id === swapInfo.replacement_db_id);
            if (replacementInGroceryItems) return replacementInGroceryItems;
             const swappedAlternative = rec.alternatives.find(alt => alt.db_id === swapInfo.replacement_db_id);
             if(swappedAlternative) {
                return {
                    id: swappedAlternative.db_id, item_name: swappedAlternative.name,
                    price: swappedAlternative.price, category: "Swapped Item", 
                    image_url: swappedAlternative.image_url,
                    woolworths_product_id: swappedAlternative.vendor_product_code, 
                    coles_product_id: swappedAlternative.vendor_product_code, 
                } as GroceryItem; 
             }
        }
        const altMatch = rec.alternatives.find(a => a.db_id === target_db_id);
        if (altMatch) {
          return { 
            id: altMatch.db_id, item_name: altMatch.name, price: altMatch.price,
            woolworths_product_id: altMatch.vendor_product_code,
            coles_product_id: altMatch.vendor_product_code,
            category: "Recommended Item", image_url: altMatch.image_url,
          } as GroceryItem; 
        }
      }
    }
    console.warn(`[SideCart] getItemData: Did not find item with db_id ${target_db_id}`);
    return undefined;
  }, [groceryItems, analysis, appliedSwaps]);

  const vendorsInCart = useMemo(() => {
    const vendors = new Set<'woolworths' | 'coles'>();
    cartEntries.forEach(({ db_id }) => {
      const item = getItemData(db_id);
      if (item?.woolworths_product_id) vendors.add('woolworths');
      if (item?.coles_product_id) vendors.add('coles');
    });
    const result = Array.from(vendors);
    // console.log("[SideCart] Computed vendorsInCart:", result);
    return result;
  }, [cartEntries, getItemData]);

  const vendorTabs: Vendor[] = useMemo(() => {
    const tabs: Vendor[] = [];
    const hasWoolies = vendorsInCart.includes('woolworths');
    const hasColes = vendorsInCart.includes('coles');
    if (hasWoolies && hasColes) tabs.push('all');
    if (hasWoolies) tabs.push('woolworths');
    if (hasColes) tabs.push('coles');
    const finalTabs = tabs.length > 0 ? tabs : ['all'];
    // console.log("[SideCart] Computed vendorTabs:", finalTabs);
    return finalTabs;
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
    if (!item && selectedItems[db_id]?.quantity > 0) return vendorFilter === 'all'; 
    if (!item) return false; 
    if (vendorFilter === 'all') return true;
    if (vendorFilter === 'woolworths') return !!item.woolworths_product_id;
    if (vendorFilter === 'coles') return !!item.coles_product_id;
    return true; 
  }), [cartEntries, getItemData, vendorFilter, selectedItems]);

  const filteredRecommendations = useMemo(() => {
      const recs = analysis?.recommendations?.filter(rec => {
        if (!rec?.original_item || typeof rec.original_item.db_id !== 'number') return false;
        const origItem = getItemData(rec.original_item.db_id); 
        if (!origItem) return false; 
        if (vendorFilter === 'all') return true;
        if (vendorFilter === 'woolworths') return !!origItem.woolworths_product_id;
        if (vendorFilter === 'coles') return !!origItem.coles_product_id;
        return true; 
      }) ?? [];
      // console.log("[SideCart] Filtered recommendations for display:", recs);
      return recs;
    }, [analysis, getItemData, vendorFilter]);

  async function handleAnalyze() {
    setAnalysisLoading(true); setAnalysisError(null); setAnalysis(null); 
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('You must be logged in to analyze your cart');

      const itemsForAnalysis = cartEntries.map(({ db_id, quantity, price }) => {
        const item = getItemData(db_id)
        if (!item) return null

        let vendorForAnalysis: 'woolworths' | 'coles' | undefined
        let skuForAnalysis: string | undefined
        if (vendorFilter === 'woolworths' && item.woolworths_product_id) {
          vendorForAnalysis = 'woolworths'
          skuForAnalysis = item.woolworths_product_id
        } else if (vendorFilter === 'coles' && item.coles_product_id) {
          vendorForAnalysis = 'coles'
          skuForAnalysis = item.coles_product_id
        } else if (vendorFilter === 'all') {
          if (item.woolworths_product_id) {
            vendorForAnalysis = 'woolworths'
            skuForAnalysis = item.woolworths_product_id
          } else if (item.coles_product_id) {
            vendorForAnalysis = 'coles'
            skuForAnalysis = item.coles_product_id
          }
        } else {
          // fallback in case vendorFilter is missing
          if (item.woolworths_product_id) {
            vendorForAnalysis = 'woolworths'
            skuForAnalysis = item.woolworths_product_id
          } else if (item.coles_product_id) {
            vendorForAnalysis = 'coles'
            skuForAnalysis = item.coles_product_id
          }
        }

        if (!vendorForAnalysis || !skuForAnalysis) return null

        return {
          db_id: item.id,                // <— make sure this is always defined
          product_id: skuForAnalysis,
          vendor: vendorForAnalysis,
          name: item.item_name,
          quantity,
          price: item.price,
          image_url: item.image_url,
          category_path: item.category,  // you can also send item.canonical_category_id if you like
        }
      }).filter(Boolean)

      if (itemsForAnalysis.length === 0) throw new Error('No suitable items for analysis with current filter.');
      console.log('[SideCart] ➡️ Sending to /analyzer/analyze_cart:', JSON.stringify({ user_id: user.id, items: itemsForAnalysis, axes: selectedAxes }, null, 2));

      const res = await fetch('/analyzer/analyze_cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: user.id, items: itemsForAnalysis, axes: selectedAxes }) });
      const resultData = await res.json();
      if (!res.ok) throw new Error(resultData.error || resultData.message || `HTTP ${res.status}`);
      console.log("[SideCart] Analysis data received from server:", resultData);
      setAnalysis(resultData); 
      setAppliedSwaps({}); 
    } catch (e: any) { setAnalysisError(e.message || "Failed to analyze cart."); setAnalysis(null); } 
    finally { setAnalysisLoading(false); }
  }

  const handleSend = (store: Exclude<Vendor, "all">) => {
    const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
      const item = getItemData(db_id);
      if (!item) return null; 
      const code = store === 'woolworths' ? item.woolworths_product_id : item.coles_product_id;
      if (!code) return null;
      return { vendor_product_code: code, quantity: quantity };
    }).filter(Boolean) as { vendor_product_code: string; quantity: number }[];
    if (itemsToSend.length === 0) { alert(`No items for ${store} to send.`); return; }
    setPromptConfig({
      title: `Send to ${store.charAt(0).toUpperCase() + store.slice(1)}`,
      message: ( <p> Sending <strong>{itemsToSend.length}</strong> items to {store.charAt(0).toUpperCase() + store.slice(1)}.</p> ),
      gradientClass: store === 'woolworths' ? 'bg-gradient-to-br from-green-400 to-emerald-600' : 'bg-gradient-to-br from-red-400 to-pink-600',
      onConfirm: () => {
        setPromptConfig(null);
        if (typeof sendToStore === 'function') sendToStore(store, itemsToSend);
        else console.error("Error: sendToStore prop is not a function.", sendToStore);
      },
    });
  };

  const handleSendBoth = () => {
      if (typeof sendToBoth !== 'function') { console.error("Error: sendToBoth prop is not a function.", sendToBoth); alert("Internal error."); return; }
      const itemsToSend = cartEntries.map(({ db_id, quantity }) => {
        const item = getItemData(db_id);
        if (!item) return null;
        const product_code = item.woolworths_product_id || item.coles_product_id || item.item_name; 
        return { vendor_product_code: product_code, quantity: quantity, name: item.item_name };
      }).filter((x): x is NonNullable<typeof x> => x !== null && x.vendor_product_code !== undefined);
      if (itemsToSend.length === 0) { alert("No items to send."); return; }
      setPromptConfig({ title: "Send to Both Stores", message: <p>Sending <strong>{itemsToSend.length}</strong> items to both stores.</p>,
          onConfirm: () => { setPromptConfig(null); sendToBoth(itemsToSend); }
      });
  };

  async function onAcceptSwap(originalItem: OriginalItemFromAnalysis, replacementAlternative: AlternativeFromAnalysis ) {
    if (!analysis || !analysis.analysisId) { console.error("[SideCart] Cannot accept swap: No valid analysisId."); return; }
    const originalDbId = originalItem.db_id;
    const replacementDbId = replacementAlternative.db_id;
    const originalCartItem = selectedItems[originalDbId];
    if (!originalCartItem) { console.error(`Original item (db_id: ${originalDbId}) not found in cart.`); return; }
    const quantityToSwap = originalCartItem.quantity;
    onQuantityChange(originalDbId, -quantityToSwap, originalCartItem.price);
    onQuantityChange(replacementDbId, quantityToSwap, replacementAlternative.price);
    const newSwapInfo = { replacement_db_id: replacementDbId, price: replacementAlternative.price, replacement_vendor_sku: replacementAlternative.product_id || replacementAlternative.vendor_product_code };
    const updatedLocallyAppliedSwaps = { ...appliedSwaps, [originalDbId]: newSwapInfo };
    setAppliedSwaps(updatedLocallyAppliedSwaps);
    try {
        const { data: currentAnalysisData, error: fetchError } = await supabase.from('cart_analyses').select('applied_swaps').eq('id', analysis.analysisId).single();
        if (fetchError) throw fetchError;
        const existingDbSwaps = (currentAnalysisData?.applied_swaps || []) as any[];
        const finalDbSwaps = [ ...existingDbSwaps.filter(s => s.original_db_id !== originalDbId), { original_db_id: originalDbId, ...newSwapInfo }];
        const { error: updateError } = await supabase.from('cart_analyses').update({ applied_swaps: finalDbSwaps }).eq('id', analysis.analysisId);
        if (updateError) throw updateError;
    } catch (error) { console.error('Failed to save swap to DB:', error); }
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
  
const EnhancedRecommendationCard = ({ recommendation, index }: {
  recommendation: RecommendationFromAnalysis;
  index: number;
}) => {
  const [selectedAlternativeIndex, setSelectedAlternativeIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  if (!recommendation || !recommendation.original_item || typeof recommendation.original_item.db_id !== 'number' || typeof recommendation.original_item.price !== 'number') {
    console.warn("[EnhancedCard] Invalid original_item data:", recommendation);
    return <div className="p-4 text-xs text-red-500 bg-red-50 rounded-xl border border-red-200">Invalid recommendation data</div>;
  }
  
  const original = recommendation.original_item;
  const alternatives = recommendation.alternatives || [];

  if (alternatives.length === 0) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ delay: index * 0.1 }}
        className={`p-6 border rounded-2xl relative overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}
      >
        <div className="flex items-center space-x-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2M4 13h2m13-8l-4 4 4 4M9 9l4 4-4 4" />
            </svg>
          </div>
          <div className="flex-1">
            <h4 className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{original.name}</h4>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>No alternatives found for this item</p>
          </div>
        </div>
      </motion.div>
    );
  }

  const currentAlternativeIdx = Math.min(selectedAlternativeIndex, alternatives.length - 1);
  const currentAlt = alternatives[currentAlternativeIdx];

  if (!currentAlt || typeof currentAlt.db_id !== 'number' || typeof currentAlt.price !== 'number') {
    console.warn("[EnhancedCard] Invalid currentAlt data:", currentAlt);
    return <div className="p-4 text-xs text-red-500 bg-red-50 rounded-xl border border-red-200">Alternative data error</div>;
  }
  
  const originalCartItemQty = selectedItems[original.db_id]?.quantity || 0;
  const unitSavings = original.price - currentAlt.price;
  const unitSavingsPercent = original.price !== 0 ? ((unitSavings / original.price) * 100).toFixed(0) : "0";
  const totalSavings = unitSavings * originalCartItemQty;
  const isSwapped = !!appliedSwaps[original.db_id];
  const swappedToThisAlternative = isSwapped && appliedSwaps[original.db_id]?.replacement_db_id === currentAlt.db_id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ delay: index * 0.1 }}
      className={`group relative overflow-hidden rounded-2xl transition-all duration-300 hover:shadow-xl ${
        isDark 
          ? 'bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 hover:border-gray-600' 
          : 'bg-white border border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-lg'
      }`}
    >
      {/* Gradient overlay for visual appeal */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      {/* Header with original item */}
      <div className={`relative p-6 border-b ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-start space-x-4 flex-1">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className={`font-bold text-lg leading-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {original.name}
              </h4>
              <div className="flex items-center space-x-4 mt-2">
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  <span className="font-medium">${original.price.toFixed(2)}</span> × {originalCartItemQty}
                </p>
                <div className={`px-2 py-1 rounded-lg text-xs font-medium ${isDark ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-50 text-blue-600'}`}>
                  In Cart
                </div>
              </div>
            </div>
          </div>
          
          {/* Expand/Collapse Button */}
          <motion.button 
            onClick={() => setIsExpanded(!isExpanded)}
            className={`p-2 rounded-xl transition-all duration-200 ${
              isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
            }`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <motion.svg 
              className="w-5 h-5" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </motion.svg>
          </motion.button>
        </div>
      </div>

      {/* Main recommendation content */}
      <div className="relative p-6">
        <div className="flex items-start space-x-4">
          {/* Product Image */}
          <motion.div 
            className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 shadow-md"
            whileHover={{ scale: 1.05 }}
          >
            <Image 
              src={currentAlt.image_url || '/api/placeholder/200/200'} 
              alt={currentAlt.name} 
              fill 
              className="object-cover" 
              onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
          </motion.div>
          
          {/* Product Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h5 className={`font-bold text-lg leading-tight mb-1 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  {currentAlt.name}
                </h5>
                <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  {currentAlt.reason}
                </p>
              </div>
            </div>
            
            {/* Price and Savings */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  ${currentAlt.price.toFixed(2)}
                </span>
                {unitSavings > 0 && (
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="flex items-center space-x-2"
                  >
                    <div className="bg-gradient-to-r from-green-400 to-emerald-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-md">
                      Save ${unitSavings.toFixed(2)} ({unitSavingsPercent}%)
                    </div>
                    {originalCartItemQty > 1 && (
                      <div className={`px-2 py-1 rounded-lg text-xs font-medium ${isDark ? 'bg-green-500/20 text-green-300' : 'bg-green-50 text-green-600'}`}>
                        Total: ${totalSavings.toFixed(2)}
                      </div>
                    )}
                  </motion.div>
                )}
                {unitSavings < 0 && (
                  <div className="bg-gradient-to-r from-orange-400 to-red-400 text-white px-3 py-1 rounded-full text-sm font-bold shadow-md">
                    +${Math.abs(unitSavings).toFixed(2)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Alternative selector (if multiple options) */}
        {alternatives.length > 1 && (
          <motion.div 
            className={`mt-6 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <p className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              Other options ({alternatives.length - 1} more):
            </p>
            <div className="flex space-x-2 overflow-x-auto pb-2">
              {alternatives.map((alt, idx) => (
                <motion.button
                  key={`alt-sel-${alt.db_id}-${idx}`}
                  onClick={() => setSelectedAlternativeIndex(idx)}
                  className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    currentAlternativeIdx === idx 
                      ? `${isDark ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg' : 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md'}` 
                      : `${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600' : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'}`
                  }`}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="text-center">
                    <div>Option {idx + 1}</div>
                    <div className="text-xs opacity-75">${alt.price.toFixed(2)}</div>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Action Button */}
        <div className="mt-6">
          <motion.button
            onClick={() => onAcceptSwap(original, currentAlt)}
            disabled={isSwapped || originalCartItemQty === 0}
            className={`w-full flex items-center justify-center space-x-3 px-6 py-4 rounded-xl font-bold text-lg transition-all duration-200 ${
              isSwapped || originalCartItemQty === 0
                ? `${isDark ? 'bg-gray-700 text-gray-500 border-2 border-gray-600' : 'bg-gray-100 text-gray-400 border-2 border-gray-200'} cursor-not-allowed`
                : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl border-2 border-transparent'
            }`}
            whileHover={!(isSwapped || originalCartItemQty === 0) ? { scale: 1.02, y: -2 } : {}}
            whileTap={!(isSwapped || originalCartItemQty === 0) ? { scale: 0.98 } : {}}
          >
            <motion.div
              animate={!(isSwapped || originalCartItemQty === 0) ? { rotate: [0, 10, -10, 0] } : {}}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </motion.div>
            <span>
              {isSwapped 
                ? (swappedToThisAlternative ? '✓ Swapped to This Item' : 'Switch to This Option') 
                : originalCartItemQty === 0 
                  ? 'Item Not in Cart'
                  : 'Make This Swap'
              }
            </span>
          </motion.button>
        </div>
      </div>

      {/* Expanded section with all alternatives */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className={`border-t overflow-hidden ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-50 border-gray-200'}`}
          >
            <div className="p-6">
              <h6 className={`font-bold text-lg mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                All Available Alternatives
              </h6>
              <div className="space-y-3">
                {alternatives.map((alt, idx) => {
                  const altSavings = original.price - alt.price;
                  return (
                    <motion.div
                      key={`exp-alt-${alt.db_id}-${idx}`}
                      onClick={() => setSelectedAlternativeIndex(idx)}
                      className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                        currentAlternativeIdx === idx
                          ? `${isDark ? 'border-indigo-500 bg-indigo-500/10' : 'border-indigo-400 bg-indigo-50'}`
                          : `${isDark ? 'border-gray-600 bg-gray-700 hover:border-gray-500 hover:bg-gray-650' : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'}`
                      }`}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                              currentAlternativeIdx === idx
                                ? 'bg-indigo-500 text-white'
                                : `${isDark ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-600'}`
                            }`}>
                              {idx + 1}
                            </div>
                            <h6 className={`font-semibold ${isDark ? 'text-gray-200' : 'text-gray-900'}`}>
                              {alt.name}
                            </h6>
                          </div>
                          <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {alt.reason}
                          </p>
                        </div>
                        <div className="text-right ml-4">
                          <p className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            ${alt.price.toFixed(2)}
                          </p>
                          {altSavings !== 0 && (
                            <p className={`text-sm font-medium ${
                              altSavings > 0 
                                ? `${isDark ? 'text-green-400' : 'text-green-600'}` 
                                : `${isDark ? 'text-orange-400' : 'text-orange-600'}`
                            }`}>
                              {altSavings > 0 ? 'Save' : '+'} ${Math.abs(altSavings).toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

  const ProductCard = ({ id: db_id_str, sel }: { id: string, sel: SelectedItem }) => { /* ... (Full ProductCard from previous response) ... */ 
    const numericId = Number(db_id_str); 
    const item = getItemData(numericId);
    if (!item) { return ( <motion.div className="p-2 text-xs text-red-400">Item ID: {numericId} details missing (Qty: {sel.quantity})</motion.div> ); }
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
    <AnimatePresence>
    {promptConfig && (
            <ActionPrompt
              title={promptConfig.title}
              message={promptConfig.message}
              gradientClass={promptConfig.gradientClass}
              onConfirm={promptConfig.onConfirm} // onConfirm from promptConfig is used here
              onCancel={() => setPromptConfig(null)}
              actionLabel="Continue" // Or your desired label
            />
          )}
        <>
          <motion.div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div className="fixed top-0 right-0 bottom-0 flex z-50" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
            {analysis && analysis.recommendations && analysis.recommendations.length > 0 && (
              <motion.div className={`border-l overflow-hidden ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'} ${analysis.recommendations.length > 2 ? 'w-[32rem]' : 'w-96'}`} initial={{ x: '100%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: '100%', opacity: 0 }} transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 30 }}>
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 flex-shrink-0"> {/* Header */}
                  <div className="flex items-center justify-between">
                    <div><h3 className="text-lg font-bold">Smart Recommendations</h3><p className="text-indigo-100 text-sm">{analysis.overall_alignment}% alignment • {filteredRecommendations.length} suggestions shown</p></div>
                  </div>
                </div>
                <div className="flex-1 overflow-hidden flex flex-col h-[calc(100vh-5rem)]"> {/* Scrollable + Fixed actions */}
                  <div className={`p-4 border-b flex-shrink-0 ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-50 border-gray-200'}`}> {/* Actions Bar */}
                    <div className="flex items-center justify-between">
                      <div className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}><span className="font-medium">{filteredRecommendations.length}</span> recommendations</div>
                      <button onClick={onApplyAll} disabled={filteredRecommendations.length === 0} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center space-x-1 ${filteredRecommendations.length === 0 ? (isDark ? 'bg-gray-700 text-gray-500' : 'bg-gray-300 text-gray-400') + ' cursor-not-allowed' : (isDark ? 'bg-indigo-500 hover:bg-indigo-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white')}`}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        <span>Apply All Visible</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto"> {/* Recommendations List */}
                    <div className="p-4 space-y-4">
                      {filteredRecommendations.map((rec, index) => {
                        const originalDbId = rec.original_item?.db_id;
                        if (typeof originalDbId !== 'number') return null;
                        return (<EnhancedRecommendationCard key={`rec-${originalDbId}-${index}`} recommendation={rec} index={index} />);
                      })}
                    </div>
                  </div>
                  <div className={`border-t p-4 flex-shrink-0 ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-white border-gray-200'}`}> {/* Summary Footer */}
                    <div className="flex items-center justify-between text-sm">
                      <span className={`${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Potential savings: <span className={`font-semibold ${calculatePotentialSavings(filteredRecommendations) > 0 ? (isDark ? 'text-green-400' : 'text-green-600') : ''}`}>${calculatePotentialSavings(filteredRecommendations).toFixed(2)}</span></span>
                      <span className={`${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{Object.keys(appliedSwaps).length} of {analysis.recommendations.length} applied overall</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            <motion.div className={`w-96 flex flex-col overflow-hidden shadow-2xl ${isDark ? 'bg-gray-900' : 'bg-slate-50'}`} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ delay: (analysis && analysis.recommendations?.length > 0) ? 0.2 : 0, type: 'spring', stiffness: 300, damping: 30 }}>
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4"> {/* Header */}
                <div className="flex items-center justify-between">
                  <div><h3 className="text-xl font-bold">Your Cart</h3><p className="text-blue-100 text-sm">{itemCount} items • ${cartTotal.toFixed(2)} total</p></div>
                  <button onClick={onClose} className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>
              </div>
              <div className={`p-4 border-b ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-100 border-gray-200'}`}> {/* Vendor Tabs */}
                <div className={`flex p-1 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-white shadow-sm'}`}>
                  {vendorTabs.map(v => (
                    <button key={v} onClick={() => setVendorFilter(v)} className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${vendorFilter === v ? (isDark ? 'bg-blue-600 text-white' : 'bg-blue-600 text-white shadow-sm') : (isDark ? 'text-gray-400 hover:text-white hover:bg-gray-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50')}`}>{v === 'all' ? 'All Items' : v.charAt(0).toUpperCase() + v.slice(1)}</button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto"> {/* Items List */}
                {visibleEntries.length === 0 ? (
                  <div className={`flex flex-col items-center justify-center h-64 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    <svg className="w-16 h-16 mb-4 text-gray-300 dark:text-gray-600" /* ... */ /> <p>No items in this view</p>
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
    </AnimatePresence>
  )
}