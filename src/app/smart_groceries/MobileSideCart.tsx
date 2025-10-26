"use client"; 

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';
import { RecommendationsOverlay } from '../components/RecommendationsOverlay';
import { CompactRecommendationCard } from '../components/CompactRecommendationCard';
import type { GroceryItem, SelectedItem, Vendor } from './types';
import { useCart } from '@/contexts/CartContext'; 
import { Settings, Trash2, AlertTriangleIcon, Bookmark } from 'lucide-react';
import { useCredits } from '@/contexts/CreditsContext'; 
import CreditsDisplay from '../components/CreditsDisplay';
import toast from 'react-hot-toast';
import { Browser } from '@capacitor/browser';
import UpgradePopup from '../components/UpgradePopup';
import { loadStripe } from "@stripe/stripe-js";
import { API_URL } from '@/lib/config';
import { purchasePremium } from "@/services/iapService";
import CustomLoader from '../components/CustomLoader'; 
import { usePlatformDetection } from "@/hooks/usePlatformDetection";
import { useIAP } from '@/contexts/IAPContext';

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

interface MobileSideCartProps {
    isOpen: boolean;
    onClose: () => void;
    selectedItems: Record<number, SelectedItem>;
    groceryItems: GroceryItem[];
    onQuantityChange: (id: number, delta: number, price: number) => void;
    onClearAll: () => void;
    vendorFilter: Vendor;
    setVendorFilter: (v: Vendor) => void;
    onAddDynamicProducts: (products: GroceryItem[]) => void;
    startGuidedSearch: (store: Exclude<Vendor, "all">, items: any[]) => void;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;
    onShowHistory: (id: number, name: string) => void;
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
    onShowHistory,
  } = props;

  
  const isDark = false; 
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isTrialEnded, setIsTrialEnded] = useState(false);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isRecsPanelVisible, setIsRecsPanelVisible] = useState(false);
  const [selectedAxes, setSelectedAxes] = useState<Axis[]>(['diet', 'budget', 'allergies']);
  const [appliedSwaps, setAppliedSwaps] = useState<Record<number, { replacement_db_id: number }>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isAnalysisOptionsVisible, setIsAnalysisOptionsVisible] = useState(false);
  const { handleSwap, adjustCurrentSessionSavings, priceAnalysis, dynamicProducts } = useCart(); // Get dynamicProducts
  const { recommendationCredits, decrementRecommendationCredits, isTrialUser, trialEndsAt } = useCredits();
  const [isShowingCheckoutLoader, setIsShowingCheckoutLoader] = useState(false);
  const { isIAPReady, isUserIdentified } = useIAP();
  const { isIOS, isAndroid, isDesktop } = usePlatformDetection();
  const isMobileApp = isIOS || isAndroid;

  useEffect(() => {
    if (isTrialUser && trialEndsAt) {
      const trialEndDate = moment(trialEndsAt);
      const now = moment();
      const diffDays = trialEndDate.diff(now, 'days');
      setIsTrialEnded(diffDays <= 0);
    }
  }, [isTrialUser, trialEndsAt]);

const getItemData = useCallback((target_db_id: number): any => {
    // 1. Check main grocery list
    const foundInGrocery = groceryItems?.find(item => item && typeof item.id === 'number' && item.id === target_db_id);
    if (foundInGrocery) return foundInGrocery;

    // 2. Check items added dynamically (like from a previous analysis)
    const foundInDynamic = dynamicProducts?.find(item => item && typeof item.id === 'number' && item.id === target_db_id);
    if (foundInDynamic) return foundInDynamic;

    // 3. Fallback: Check the *current* analysis data
    if (analysis) {
        for (const rec of analysis.recommendations) {
            // Check if it's one of the original items
            if (rec.original_item.db_id === target_db_id) {
                return { ...rec.original_item, item_name: rec.original_item.name };
            }

            // Check if it's one of the alternatives
            const altMatch = rec.alternatives?.find(a => ((a as any).db_id || (a as any).id) === target_db_id);
            if (altMatch) {
                // --- THIS IS THE FIX ---
                // Instead of returning the raw 'altMatch', we build the full
                // object with the properties the "Send to..." buttons need.
                return {
                    ...altMatch,
                    id: altMatch.db_id,
                    item_name: altMatch.name,
                    vendor: altMatch.store,
                    woolworths_product_id: altMatch.store === 'woolworths' ? altMatch.product_id : undefined,
                    coles_product_id: altMatch.store === 'coles' ? altMatch.product_id : undefined,
                };
                // --- END OF FIX ---
            }
        }
    }
    return undefined;
  }, [groceryItems, analysis, dynamicProducts]);


  const cartEntries = useMemo(() => Object.entries(selectedItems)
    .filter(([, { quantity }]) => quantity > 0)
    .map(([idStr, data]) => ({ db_id: Number(idStr), ...data }))
    // Add this filter line
    .filter(entry => !!getItemData(entry.db_id)), 
  [selectedItems, getItemData]); // Now this is correct

  const vendorsInCart = useMemo(() => {
    const vendors = new Set<'woolworths' | 'coles'>();
    cartEntries.forEach(({ db_id }) => {
      const item = getItemData(db_id); // <-- Safely get the item
      // Safely check for the properties
      if (item && 'woolworths_product_id' in item && item.woolworths_product_id) vendors.add('woolworths');
      if (item && 'coles_product_id' in item && item.coles_product_id) vendors.add('coles');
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

  const filteredCartEntries = useMemo(() => cartEntries.filter(({ db_id }) => {
    const item = getItemData(db_id);
    if (vendorFilter === 'all') return true;
    const store = getItemStore(item);
    return store === vendorFilter || store === 'both';
  }), [cartEntries, getItemData, vendorFilter]);
  
  const filteredRecommendations = useMemo(() => {
    return analysis?.recommendations?.filter(rec => {
      const originalItem = getItemData(rec.original_item.db_id);
      if (!originalItem) return false;
      if (vendorFilter === 'all') return true;
      const store = getItemStore(originalItem);
      return store === vendorFilter || store === 'both';
    }) ?? [];
  }, [analysis, getItemData, vendorFilter]);

  const canSendToWoolworths = vendorsInCart.includes('woolworths') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.woolworths_product_id);
  const canSendToColes = vendorsInCart.includes('coles') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.coles_product_id);

  const cartTotal = useMemo(() => filteredCartEntries.reduce((sum, { price, quantity }) => sum + (price * quantity), 0), [filteredCartEntries]);
  const itemCount = useMemo(() => filteredCartEntries.reduce((sum, { quantity }) => sum + quantity, 0), [filteredCartEntries]);

  const totalPotentialSavings = useMemo(() => {
    return Object.entries(selectedItems).reduce((total, [idStr, item]) => {
      const numericId = Number(idStr);
      const analysis = priceAnalysis[numericId];
      if (analysis?.isPriceHigh && analysis.medianPrice > 0) {
        const potentialSavingPerUnit = item.price - analysis.medianPrice;
        if (potentialSavingPerUnit > 0) {
          total += potentialSavingPerUnit * item.quantity;
        }
      }
      return total;
    }, 0);
  }, [selectedItems, priceAnalysis]);

const getStripe = async () => {
    const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!STRIPE_PUBLISHABLE_KEY) {
      throw new Error("Stripe public key is not set.");
    }
    return await loadStripe(STRIPE_PUBLISHABLE_KEY);
};

const handleUpgradeNowClick = async () => {
    setIsShowingCheckoutLoader(true);
    setShowUpgradePopup(false);
    setIsRedirecting(true);

    // We'll tell Stripe to return to your app's homepage.
    // The listeners below will catch this redirect.
    const returnUrl = window.location.origin;

    try {
        if (isIOS) {
            // --- 1. NATIVE iOS FLOW (RevenueCat) ---

            // --- ADD THIS LINE ---
            localStorage.setItem('isCheckingPayment', 'true');
            // --- END OF LINE ---

            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) {
                throw new Error("Purchase was cancelled or failed.");
            }
            // If successful, the IAP listener will handle toasts/redirects.
            setIsShowingCheckoutLoader(false);
            setIsRedirecting(false);

        } else if (isAndroid) {
            // --- 2. NATIVE ANDROID FLOW (Stripe + In-App Browser) ---
            
            // We must set up listeners *before* opening the browser
            // to catch the redirect and the manual close.
            let pageLoadedListener: any = null;
            let finishedListener: any = null;

            const cleanupListeners = () => {
              if (pageLoadedListener) pageLoadedListener.remove();
              if (finishedListener) finishedListener.remove();
            };
            
            pageLoadedListener = await Browser.addListener('browserPageLoaded', (info) => {
              // Check if the loaded URL is our returnUrl
              if (info.url.startsWith(returnUrl)) {
                // It's our return URL! This means Stripe is done.
                Browser.close();
                cleanupListeners();
                
                // Check if it was a success or cancel
                const url = new URL(info.url);
                if (url.searchParams.get('session_id')) { // Stripe adds session_id on success
                   toast.success('Purchase successful! Refreshing...');
                   // Reload the window to refresh subscription status
                   window.location.reload();
                } else {
                   toast.error('Purchase was cancelled.');
                }
              }
            });

            finishedListener = await Browser.addListener('browserFinished', () => {
               // User closed the browser manually
               cleanupListeners();
               setIsShowingCheckoutLoader(false);
               setIsRedirecting(false);
            });

            // Now, get the Stripe session
            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: returnUrl }),
            });
            
            const data = await response.json();
            if (response.ok && data.url) {
                // --- ADD THIS LINE ---
                localStorage.setItem('isCheckingPayment', 'true');
                // --- END OF LINE ---

                // Open the Stripe URL in the in-app browser
                await Browser.open({ url: data.url });
                // The listeners will handle closing the loader
            } else {
                // If this fails, clean up listeners and throw
                cleanupListeners();
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        
        } else {
            // --- 3. WEB FLOW (Stripe Redirect) ---
            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
             if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: returnUrl }),
            });
            
             const data = await response.json();
            if (response.ok && data.url) {
                // --- ADD THIS LINE ---
                localStorage.setItem('isCheckingPayment', 'true');
                // --- END OF LINE ---

                // Standard web redirect
                window.location.href = data.url;
           } else {
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        }
    } catch (error: any) {
        console.error("handleUpgradeClick Error:", error.message);
        if (!error.message.includes("cancelled")) {
          toast.error(`Failed to start subscription: ${error.message}`);
       }
        // If an error happens, hide the loader and reset state
        setIsShowingCheckoutLoader(false);
        setIsRedirecting(false);
    }
};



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

        if (!itemsForAnalysis.length) throw new Error('No suitable items for analysis.');
        
        const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/analyze-cart`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({ items: itemsForAnalysis, axes: selectedAxes })
        });

        const resultData = await res.json();
        if (!res.ok) throw new Error(resultData.error || resultData.message || `HTTP ${res.status}`);

        setAnalysis(resultData);
        if (isTrialUser) await decrementRecommendationCredits(1);
        if (resultData.recommendations?.length > 0) setIsRecsPanelVisible(true);
        if (resultData.recommendations) {
            const allAlternatives = resultData.recommendations.flatMap((rec: RecommendationFromAnalysis) => rec.alternatives);
            onAddDynamicProducts(allAlternatives.map((alt: AlternativeFromAnalysis) => ({
                id: alt.db_id, item_name: alt.name, price: alt.price, vendor: alt.store,
                image_url: alt.image_url, woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined,
                coles_product_id: alt.store === 'coles' ? alt.product_id : undefined,
                prices: { woolworths: [], coles: [] }, category: alt.canonical_department || 'Alternatives',
            })));
        }
    } catch (e: any) {
        setAnalysisError(e.message || "Failed to analyze cart.");
        setAnalysis(null);
    } finally {
        setAnalysisLoading(false);
    }
  }

  async function onAcceptSwap(originalItem: OriginalItemFromAnalysis, replacementAlternative: AlternativeFromAnalysis) {
    if (!analysis?.analysisId) return;

    const originalDbId = originalItem.db_id;
    const replacementDbId = (replacementAlternative as any).db_id || (replacementAlternative as any).id;
  
    if (!replacementDbId) return;

    const originalCartItem = selectedItems[originalDbId];
    if (!originalCartItem) return;

    onSwap(originalDbId, replacementDbId, replacementAlternative.price, originalCartItem.quantity);
    setAppliedSwaps(prev => ({ ...prev, [originalDbId]: { replacement_db_id: replacementDbId } }));
  }

  async function handleSwapBack(originalItemDbId: number) {
    if (!analysis?.analysisId) return;
    const swapToUndo = appliedSwaps[originalItemDbId];
    const recommendation = analysis.recommendations?.find(rec => rec.original_item.db_id === originalItemDbId);
    if (!swapToUndo || !recommendation) return;

    const { replacement_db_id } = swapToUndo;
    const { original_item } = recommendation;
    const replacementCartItem = selectedItems[replacement_db_id];
    if (!replacementCartItem) return;
    
    onSwap(replacement_db_id, originalItemDbId, original_item.price, replacementCartItem.quantity);
    
    if (replacementCartItem.price < original_item.price) {
        const lostSavingAmount = (original_item.price - replacementCartItem.price) * replacementCartItem.quantity;
        adjustCurrentSessionSavings(-lostSavingAmount);
    }

    const newAppliedSwaps = { ...appliedSwaps };
    delete newAppliedSwaps[originalItemDbId];
    setAppliedSwaps(newAppliedSwaps);
  }

  async function onApplyAll() {
    if (!analysis?.recommendations) return;
    const newAppliedSwapsState: typeof appliedSwaps = {};
    for (const rec of filteredRecommendations) {
        if (rec.alternatives.length > 0) {
            const bestAlternative = rec.alternatives[0];
            const originalDbId = rec.original_item.db_id;
            const originalCartItem = selectedItems[originalDbId];
            if (originalCartItem?.quantity > 0) {
                onSwap(originalDbId, bestAlternative.db_id, bestAlternative.price, originalCartItem.quantity);
                newAppliedSwapsState[originalDbId] = { replacement_db_id: bestAlternative.db_id };
            }
        }
    }
    setAppliedSwaps(newAppliedSwapsState);
  }

const handleSend = useCallback(async (store: Exclude<Vendor, "all">) => {
    
    // --- WOOLWORTHS LOGIC ---
    if (store === 'woolworths') {
        const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
            const item = getItemData(db_id);
            if (!item) return null;
            const code = item.woolworths_product_id; // Woolies code is fine as-is
            if (!code || quantity <= 0) return null;
            return `${code}_${quantity}`; // Format: [PRODUCT_ID]_[QUANTITY]
        }).filter(Boolean);

        if (itemsToSend.length === 0) {
            toast.error(`No items for Woolworths to send.`);
            return;
        }
        
        const cartUrl = `https://www.woolworths.com.au/shop/add-items-to-cart?items=${itemsToSend.join(',')}`;
        try {
            await Browser.open({ url: cartUrl });
        } catch (error) {
            toast.error("Could not open browser. Please try again.");
        }
        return; // Exit after handling Woolworths
    }

    // --- COLES LOGIC (This is the fix) ---
    if (store === 'coles') {
        const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
            const item = getItemData(db_id);
            if (!item) return null;
            
            const code = item.coles_product_id; // This might be "123456_0_1"
            if (!code || quantity <= 0) return null;

            // 1. Get the base ID by splitting at the FIRST underscore
            const baseId = code.split('_')[0]; 
            
            // 2. Create the correct format: [BASE_ID]_[QUANTITY]
            return `${baseId}_${quantity}`;
        }).filter(Boolean);

        if (itemsToSend.length === 0) {
            toast.error(`No items for Coles to send.`);
            return;
        }

        // 3. Create the URL with a single "product_ids" param and comma-separated items
        const cartUrl = `https://www.coles.com.au/ext-cart?product_ids=${itemsToSend.join(',')}`;

        try {
            await Browser.open({ url: cartUrl });
        } catch (error) {
            toast.error("Could not open browser. Please try again.");
        }
        return; // Exit after handling Coles
    }
  }, [filteredCartEntries, getItemData]);

  
  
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
    const listName = prompt("Name your list:", defaultListName);

    if (!listName || listName.trim() === '' || listName.length > 100) {
        setSaveStatus({ type: 'error', message: 'Invalid list name.' });
        setIsSaving(false);
        return;
    }

    const itemsToSave = filteredCartEntries.map(({ db_id, quantity, price }) => {
      const itemData = getItemData(db_id) as GroceryItem;
      return {
        product_id: db_id, name: itemData?.item_name || 'Unknown Item',
        quantity, price, image_url: itemData?.image_url,
        vendor: vendorFilter === 'all' ? (itemData.woolworths_product_id ? 'woolworths' : 'coles') : vendorFilter,
      };
    });

    const { error } = await supabase.from('shopping_lists').insert({
        user_id: user.id, list_name: listName.trim(), items: itemsToSave, vendor: vendorFilter 
    });
    
    if (error) {
      setSaveStatus({ type: 'error', message: `Failed to save: ${error.message}` });
    } else {
      setSaveStatus({ type: 'success', message: `List "${listName.trim()}" saved!` });
      onClearAll();
      setTimeout(() => onClose(), 2000);
    }
    setIsSaving(false);
  };

  const hideRecommendationsPanel = () => setIsRecsPanelVisible(false);
  const toggleAxis = (axis: Axis) => setSelectedAxes(prev => prev.includes(axis) ? prev.filter(a => a !== axis) : [...prev, axis]);
  
  const ProductCard = ({ id, sel, onShowHistory }: { id: number, sel: SelectedItem, onShowHistory: (id: number, name: string) => void }) => {
    const item = getItemData(id);
    const analysisResult = priceAnalysis[id];

    if (!item) return null;
    const imageUrl = (item as GroceryItem).image_url || '/api/placeholder/200/200';
    const displayName = (item as GroceryItem).item_name || 'Unnamed Product';
    
    return (
      <motion.div layout className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
        <div className="flex items-start space-x-4">
          <div className="relative w-16 h-16 flex-shrink-0">
            <Image src={imageUrl} alt={displayName} fill className="object-contain rounded-lg" onError={(e) => e.currentTarget.src = '/images/placeholder.png'}/>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-sm leading-tight text-gray-900">{displayName}</h4>
            
            {analysisResult?.isPriceHigh && (
              <div 
                onClick={() => onShowHistory(id, displayName)}
                className="flex items-center text-xs mt-1.5 cursor-pointer group"
              >
                <AlertTriangleIcon className="w-4 h-4 text-amber-500 mr-1.5 flex-shrink-0 group-hover:scale-110 transition-transform" />
                <span className="text-gray-600 group-hover:text-gray-900 transition-colors">
                  Price may drop to ~<span className="font-semibold">${analysisResult.medianPrice.toFixed(2)}</span> around <span className="font-semibold">{analysisResult.predictedDate}</span>
                </span>
              </div>
            )}

            <p className="text-sm text-gray-500 mt-1">${sel.price.toFixed(2)} each</p>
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
  
  return (
    <>
    <AnimatePresence>
      {isShowingCheckoutLoader && (
        <motion.div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <CustomLoader size={64} />
          <p className="mt-4 text-white font-semibold text-lg">
            Connecting to secure payment...
          </p>
        </motion.div>
      )}
    </AnimatePresence>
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
    <UpgradePopup
      isOpen={showUpgradePopup}
      onClose={() => setShowUpgradePopup(false)}
      onUpgradeClick={handleUpgradeNowClick}
      isTrialEnded={isTrialEnded}
      isRedirecting={isRedirecting}
      isIOS={isIOS}
      // These are now correctly defined in the parent scope
      isIAPReady={isIAPReady} 
      isUserIdentified={isUserIdentified}
    />
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
            <motion.div className="fixed top-0 right-0 bottom-0 w-full max-w-md flex flex-col bg-slate-50 shadow-2xl z-50" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
              <header className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-bold">Your Cart</h3>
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
                        <button 
                            onClick={handleSaveList} 
                            className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-medium flex items-center gap-1.5 px-3"
                            disabled={isSaving || filteredCartEntries.length === 0} 
                        >
                            <Bookmark size={16} />
                            {isSaving ? 'Saving...' : 'Save List'}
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
              <main className="flex-1 overflow-y-auto p-4">
                <AnimatePresence>
                  {totalPotentialSavings > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -20, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -20, height: 0 }}
                      className="pb-3"
                    >
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3">
                        <AlertTriangleIcon className="w-5 h-5 text-amber-500 flex-shrink-0" />
                        <p className="text-sm text-amber-800">
                          You could save approx. <span className="font-bold">${totalPotentialSavings.toFixed(2)}</span> by waiting to purchase the flagged items.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                
                <div className="space-y-3">
                    {filteredCartEntries.length > 0 ? (
                        filteredCartEntries.map(({ db_id, ...selData }) => (
                            <ProductCard key={db_id} id={db_id} sel={selData as SelectedItem} onShowHistory={onShowHistory} />
                        ))
                    ) : (
                        <div className="text-center py-20 text-gray-500"><p>Your cart is empty.</p></div>
                    )}
                </div>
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
                          You have <span className="font-bold text-indigo-600">{recommendationCredits} Smart credit{recommendationCredits !== 1 ? 's' : ''}</span> left (resets daily).
                        </p>
                        <button onClick={() => setShowUpgradePopup(true)} className="font-semibold text-indigo-600 hover:text-indigo-700">Go Premium</button>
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
                  <div className="flex flex-col gap-2">
                      {canSendToWoolworths && (
                          <button
                              onClick={() => handleSend('woolworths')}
                              className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-green-600 hover:bg-green-700 disabled:bg-gray-400"
                              disabled={!canSendToWoolworths}
                          >
                              Send to Woolworths
                          </button>
                      )}
                      {canSendToColes && (
                          <button
                              onClick={() => handleSend('coles')}
                              className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-red-600 hover:bg-red-700 disabled:bg-gray-400"
                              disabled={!canSendToColes}
                          >
                              Send to Coles
                          </button>
                      )}
                  </div>
                  
                  {saveStatus && <p className={`text-sm text-center ${saveStatus.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{saveStatus.message}</p>}
              </footer>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

