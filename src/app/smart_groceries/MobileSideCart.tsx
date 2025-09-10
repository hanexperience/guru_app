// src/app/smart_groceries/MobileSideCart.tsx
'use client'
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';
import { RecommendationsOverlay } from '../components/RecommendationsOverlay';
import { CompactRecommendationCard } from '../components/CompactRecommendationCard';
import type { GroceryItem, SelectedItem, SideCartProps as ExternalSideCartProps, Vendor } from './types'; // Adjust import paths
import { useCart } from '@/contexts/CartContext'; 
import { Settings, Trash2 } from 'lucide-react';
import { useCredits } from '@/contexts/CreditsContext'; // Import useCredits
import CreditsDisplay from '../components/CreditsDisplay'; // Import CreditsDisplay
import toast from 'react-hot-toast';

// --- TYPE DEFINITIONS (from original SideCart) ---
const allAxes = ['diet', 'budget', 'allergies', 'sustainability', 'protein', 'sugar'] as const;
type Axis = typeof allAxes[number];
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
  recommendations: RecommendationFromAnalysis[];
}

// --- PROPS INTERFACE (Expanded for new features) ---
interface MobileSideCartProps extends Omit<ExternalSideCartProps, 'sendToStore' | 'sendToBoth'> {
    onAddDynamicProducts: (products: GroceryItem[]) => void;
    startGuidedSearch: (store: Exclude<Vendor, "all">, items: any[]) => void;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;

}

export default function MobileSideCart(props: MobileSideCartProps) {
  const {
    isOpen,
    onClose,
    selectedItems,
    groceryItems,
    onQuantityChange,
    onClearAll,
    vendorFilter,
    setVendorFilter,
    onAddDynamicProducts,
    onSwap,
  } = props;

  const { recommendationCredits, decrementRecommendationCredits, isTrialUser } = useCredits();

  const isDark = false; // Assuming a light theme for mobile cart for now

  // --- STATE MANAGEMENT (from original SideCart) ---
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [loadingAnalysis, setLoadingAnalysis] = useState<boolean>(false);
  const [isAnalysisOptionsVisible, setIsAnalysisOptionsVisible] = useState(false);

  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isRecsPanelVisible, setIsRecsPanelVisible] = useState(false);
  const [selectedAxes, setSelectedAxes] = useState<Axis[]>(['diet', 'budget', 'allergies']);
  const [appliedSwaps, setAppliedSwaps] = useState<Record<number, { replacement_db_id: number; price: number, replacement_vendor_sku: string }>>({});
  const { handleSwap } = useCart();
  // State for the save list feature
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // --- MEMOIZED HOOKS & HELPERS (from original SideCart) ---
  const getItemData = useCallback((target_db_id: number): (GroceryItem | OriginalItemFromAnalysis | AlternativeFromAnalysis) & { item_name?: string } | undefined => {
    const foundInGrocery = groceryItems.find(item => item && typeof item.id === 'number' && item.id === target_db_id);
    if (foundInGrocery) return foundInGrocery;

    if (analysis) {
        for (const rec of analysis.recommendations) {
            if (rec.original_item.db_id === target_db_id) {
                return { ...rec.original_item, item_name: rec.original_item.name };
            }
            // FIX: The lookup for an alternative item was failing here.
            // It was looking for `a.db_id`, but the alternative item object has an `id` property.
            const altMatch = rec.alternatives.find(a => ((a as any).db_id || (a as any).id) === target_db_id);
            if (altMatch) {
                return { ...altMatch, item_name: altMatch.name };
            }
        }
    }
    return undefined;
  }, [groceryItems, analysis]);

  const cartEntries = useMemo(() => Object.entries(selectedItems).filter(([, { quantity }]) => quantity > 0).map(([idStr, data]) => ({ db_id: Number(idStr), ...data })), [selectedItems]);
  const vendorsInCart = useMemo(() => {
    const vendors = new Set<'woolworths' | 'coles'>();
    cartEntries.forEach(({ db_id }) => {
      const item = getItemData(db_id) as GroceryItem;
      if (item?.woolworths_product_id) vendors.add('woolworths');
      if (item?.coles_product_id) vendors.add('coles');
    });
    return Array.from(vendors);
  }, [cartEntries, getItemData]);

  const vendorTabs: Vendor[] = useMemo(() => {
    const tabs: Vendor[] = [];
    if (vendorsInCart.includes('woolworths') && vendorsInCart.includes('coles')) tabs.push('all');
    if (vendorsInCart.includes('woolworths')) tabs.push('woolworths');
    if (vendorsInCart.includes('coles')) tabs.push('coles');
    return tabs.length > 0 ? tabs : ['all'];
  }, [vendorsInCart]);

  useEffect(() => {
    if (vendorTabs.length > 0 && !vendorTabs.includes(vendorFilter)) {
      setVendorFilter(vendorTabs[0] || 'all');
    }
  }, [vendorTabs, vendorFilter, setVendorFilter]);

  const getItemStore = (item: any): 'woolworths' | 'coles' | 'both' | 'none' => {
      if (!item) return 'none';
      const isWoolies = !!(item.vendor === 'woolworths' || item.store === 'woolworths' || item.woolworths_product_id);
      const isColes = !!(item.vendor === 'coles' || item.store === 'coles' || item.coles_product_id);

      if (isWoolies && isColes) return 'both';
      if (isWoolies) return 'woolworths';
      if (isColes) return 'coles';
      return 'none';
  };

  // Refactored logic for filtering cart entries
  const filteredCartEntries = useMemo(() => cartEntries.filter(({ db_id }) => {
    const item = getItemData(db_id);
    if (vendorFilter === 'all') return true;
    
    const store = getItemStore(item);
    // An item is included if its store matches the filter, or if it's available at both stores.
    return store === vendorFilter || store === 'both';
  }), [cartEntries, getItemData, vendorFilter]);
  
  // Refactored logic for filtering recommendations
  const filteredRecommendations = useMemo(() => {
    return analysis?.recommendations?.filter(rec => {
      const originalItem = getItemData(rec.original_item.db_id);
      if (!originalItem) return false;
      if (vendorFilter === 'all') return true;

      const store = getItemStore(originalItem);
      return store === vendorFilter || store === 'both';
    }) ?? [];
  }, [analysis, getItemData, vendorFilter]);

  const cartTotal = useMemo(() => filteredCartEntries.reduce((sum, { price, quantity }) => sum + (price * quantity), 0), [filteredCartEntries]);
  const itemCount = useMemo(() => filteredCartEntries.reduce((sum, { quantity }) => sum + quantity, 0), [filteredCartEntries]);

  // --- LOGIC FUNCTIONS (from original SideCart) ---
  const hideRecommendationsPanel = () => setIsRecsPanelVisible(false);
  const toggleAxis = (axis: Axis) => setSelectedAxes(prev => prev.includes(axis) ? prev.filter(a => a !== axis) : [...prev, axis]);
  

async function handleAnalyze() {
    if (isTrialUser && recommendationCredits < 1) {
        toast.error("You're out of recommendation credits for today.");
        return;
    }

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

        if (isTrialUser) {
            await decrementRecommendationCredits(1);
        }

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


async function onAcceptSwap(originalItem: OriginalItemFromAnalysis, replacementAlternative: AlternativeFromAnalysis) {
    console.log('[Debug] onAcceptSwap called in MobileSideCart.tsx', { originalItem, replacementAlternative });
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
    console.log(`[Debug] handleSwapBack called in MobileSideCart.tsx for original ID: ${originalItemDbId}`); // <-- ADD DEBUG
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
        // NOTE: 'adjustCurrentSessionSavings' is not defined in MobileSideCart.tsx
        // You may need to pull it from useCart() context for this to work.
        // adjustCurrentSessionSavings(-lostSavingAmount); 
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
// REPLACE your existing handleSwapBack function with this one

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

    // This is the corrected line, within the full function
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

    const handleAnalyzeCart = async () => {
    setLoadingAnalysis(true);
    setError(null);
    setAppliedSwaps({});

    try {
      const itemsForApi = Object.entries(selectedItems)
        .map(([db_id, { quantity }]) => {
          const itemData = getItemData(Number(db_id));
          if (!itemData || !itemData.item_name) return null;
          return {
            db_id: Number(db_id),
            name: itemData.item_name,
            quantity: quantity,
            woolworths_product_id: (itemData as any).woolworths_product_id,
            coles_product_id: (itemData as any).coles_product_id,
          };
        })
        .filter(Boolean);

      if (itemsForApi.length === 0) {
        throw new Error("No items in the cart to analyze.");
      }

      const response = await fetch(`${API_URL}/cart-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: itemsForApi }),
      });

      if (!response.ok) {
        throw new Error(`Analysis failed with status: ${response.status}`);
      }

      const data = await response.json();
      
      // FIX: Add this line to save the analysis results to the component's state
      setAnalysis(data);

    } catch (e: any) {
      setError(e.message);
      setAnalysis(null);
    } finally {
      setLoadingAnalysis(false);
    }
  };
  // --- UPDATED SAVE LIST FUNCTION ---
  const handleSaveList = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        setSaveStatus({type: 'error', message: 'You must be logged in.'});
        setIsSaving(false);
        return;
    }
    if (filteredCartEntries.length === 0) {
        setSaveStatus({type: 'error', message: 'Your cart for this store is empty.'});
        setIsSaving(false);
        return;
    }

    const defaultListName = vendorFilter === 'all' ? 'My Shopping List' : `${vendorFilter.charAt(0).toUpperCase() + vendorFilter.slice(1)} List`;
    const listName = prompt("Please enter a name for your list:", defaultListName);
    if (!listName) { setIsSaving(false); return; }

    const itemsToSave = filteredCartEntries.map(({ db_id, quantity, price }) => {
      const itemData = getItemData(db_id) as GroceryItem;
      return {
        product_id: db_id,
        name: itemData?.item_name || 'Unknown Item',
        quantity,
        price,
        image_url: itemData?.image_url || null,
        vendor: vendorFilter === 'all' ? (itemData.woolworths_product_id ? 'woolworths' : 'coles') : vendorFilter,
      };
    });

    const { error } = await supabase.from('shopping_lists').insert({
        user_id: user.id,
        list_name: listName,
        items: itemsToSave,
        vendor: vendorFilter // <-- Save the current vendor filter
    });
    
    if (error) {
      setSaveStatus({ type: 'error', message: `Failed to save: ${error.message}` });
    } else {
      setSaveStatus({ type: 'success', message: `List "${listName}" saved!` });
      onClearAll();
      setTimeout(() => onClose(), 2000);
    }
    setIsSaving(false);
  };
  
  const ProductCard = ({ id, sel }: { id: number, sel: SelectedItem }) => {
    const item = getItemData(id);
    if (!item) return null;
    const imageUrl = (item as GroceryItem).image_url || '/api/placeholder/200/200';
    const displayName = (item as GroceryItem).item_name || 'Unnamed Product';
    
    return (
      <motion.div layout className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
        <div className="flex items-start space-x-4">
          <div className="relative w-16 h-16 flex-shrink-0">
            <Image src={imageUrl} alt={displayName} fill className="object-contain rounded-lg" onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'}/>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm text-gray-900">{displayName}</h4>
            <p className="text-sm text-gray-500">${sel.price.toFixed(2)} each</p>
            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center rounded-lg bg-gray-50">
                <button onClick={() => onQuantityChange(id, -1, sel.price)} className="p-2 text-gray-400 hover:text-gray-700" disabled={sel.quantity <= 0}>-</button>
                <span className="px-4 py-1 text-sm font-semibold text-gray-700">{sel.quantity}</span>
                <button onClick={() => onQuantityChange(id, 1, sel.price)} className="p-2 text-gray-400 hover:text-gray-700">+</button>
              </div>
              <p className="font-semibold text-gray-900">${(sel.price * sel.quantity).toFixed(2)}</p>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const AxisSelector = () => (
    <div>
        <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Analysis Focus</h4>
        <div className="flex flex-wrap gap-2">
            {allAxes.map((axis) => {
                const active = selectedAxes.includes(axis);
                const axisLabels: Record<Axis, string> = { diet: '🥗 Diet', budget: '💰 Budget', allergies: '⚠️ Allergies', sustainability: '🌱 Sustainability', protein: '💪 Protein', sugar: '🍯 Sugar' };
                return (
                    <button key={axis} onClick={() => toggleAxis(axis)} className={`px-3 py-2 rounded-full text-xs font-medium transition-all duration-200 ${ active ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'}` }>
                        {axisLabels[axis] || axis.charAt(0).toUpperCase() + axis.slice(1)}
                    </button>
                );
            })}
        </div>
    </div>
  );
  
  // --- JSX ---
  return (
    <>
      <RecommendationsOverlay
        show={isRecsPanelVisible && !!analysis}
        analysis={analysis}
        recommendations={filteredRecommendations}
        onClose={hideRecommendationsPanel}
        onAcceptSwap={onAcceptSwap}
        onSwapBack={handleSwapBack}
        onApplyAll={onApplyAll}
        appliedSwaps={appliedSwaps}
        selectedItems={selectedItems}
        isDark={isDark}
      />
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
            <motion.div className="fixed top-0 right-0 bottom-0 w-full max-w-md flex flex-col bg-slate-50 shadow-2xl z-50" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
              <header className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-xl font-bold">Your List</h3>
                                        <p className="text-blue-100 text-sm">{itemCount} items • ${cartTotal.toFixed(2)} total</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button 
                                            onClick={onClearAll} 
                                            className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-medium flex items-center gap-1.5 px-3"
                                            disabled={itemCount === 0}
                                        >
                                            <Trash2 size={16} />
                                            Clear
                                        </button>
                                        <button onClick={onClose} className="p-2 bg-white/20 rounded-full text-2xl leading-none w-8 h-8 flex items-center justify-center">&times;</button>
                                    </div>
                                </div>
                            </header>
              <div className="p-4 border-b bg-gray-100 border-gray-200">
                <div className="flex p-1 rounded-lg bg-white shadow-sm">
                  {vendorTabs.map(v => (<button key={v} onClick={() => setVendorFilter(v)} className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${vendorFilter === v ? 'bg-blue-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>{v === 'all' ? 'All' : v.charAt(0).toUpperCase() + v.slice(1)}</button>))}
                </div>
              </div>
              <main className="flex-1 overflow-y-auto space-y-3 p-4">
                {filteredCartEntries.length > 0 ? filteredCartEntries.map(({ db_id, ...selData }) => <ProductCard key={db_id} id={db_id} sel={selData as SelectedItem} />) : <div className="text-center py-20 text-gray-500"><p>Your cart is empty.</p></div>}
              </main>
              <footer className="p-4 border-t bg-white space-y-3">

                <AnimatePresence>
                  {isAnalysisOptionsVisible && (
                    <motion.div
                        key="axis-selector"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                    >
                        <AxisSelector />
                    </motion.div>
                  )}
                </AnimatePresence>

                {analysis && !isRecsPanelVisible && (
                    <button onClick={() => setIsRecsPanelVisible(true)} className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-gradient-to-r from-blue-500 to-cyan-500">Show Recommendations</button>
                )}

                {isTrialUser && (
                    <div className="flex items-center justify-between text-xs px-1">
                      <p className="text-gray-600">
                        You have <span className="font-bold text-indigo-600">{recommendationCredits} Smart credit{recommendationCredits !== 1 ? 's' : ''}</span> left.
                      </p>
                      <a href="/pricing" className="font-semibold text-indigo-600 hover:text-indigo-700">
                        Go Premium
                      </a>
                    </div>
                )}
                
                <div className="flex items-center gap-2">
                    <button 
                      onClick={handleAnalyze} 
                      disabled={analysisLoading} 
                      className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 disabled:bg-gray-400"
                    >
                      {analysisLoading ? 'Analyzing...' : (analysis ? 'Re-analyze Cart' : 'Get Smart Recommendations')}
                    </button>
                    <button
                        onClick={() => setIsAnalysisOptionsVisible(p => !p)}
                        className={`flex-shrink-0 p-3 rounded-xl transition-colors ${isAnalysisOptionsVisible ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                        title="Analysis Options"
                    >
                        <Settings size={20} />
                    </button>
                </div>

                <button 
                  onClick={handleSaveList} 
                  disabled={isSaving || filteredCartEntries.length === 0} 
                  className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {isSaving ? 'Saving...' : `Save ${vendorFilter !== 'all' ? vendorFilter : ''} List`}
                </button>
                
                {saveStatus && <p className={`text-sm text-center ${saveStatus.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{saveStatus.message}</p>}
              </footer>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
