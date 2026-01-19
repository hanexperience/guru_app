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
import { ArrowLeft, AlertTriangleIcon, Trash2, Settings, CheckCircle, RefreshCw, ShoppingCart, Download, AlertTriangle, Replace, ExternalLink, ArrowRight   } from 'lucide-react';
import { CompactRecommendationCard } from '../components/CompactRecommendationCard';
import { useCart } from '@/contexts/CartContext';
import { useCredits } from '@/contexts/CreditsContext';
import toast from 'react-hot-toast';
import CreditsDisplay from '../components/CreditsDisplay';
import { API_URL } from '@/lib/config';
import { FailedItemsOverlay } from '../components/FailedItemsOverlay'; // Adjust path if needed
import UpgradePopup from '../components/UpgradePopup'; // Import the popup
import { loadStripe } from "@stripe/stripe-js";
import { useDeviceType } from '@/hooks/useDeviceType';
import { purchasePremium, restorePurchases } from "@/services/iapService";
import CustomLoader from '../components/CustomLoader'; 
import { usePlatformDetection } from "@/hooks/usePlatformDetection";
// --- ADDED: moment for trial check ---
import moment from "moment";
// --- ADDED: Browser for native checkout ---
import { Browser } from '@capacitor/browser';
import { AuthWallModal } from '../components/AuthWallModal';

  
const CHROME_EXTENSION_URL = "https://chromewebstore.google.com/detail/covered/memhohcbdglbiihnajdhokkpaimcpkob";

type SelectedItem = CartSelectedItemLocal;
type Vendor = AppVendorFromTypes;
const allAxes = ['diet','budget','allergies','sustainability','protein','sugar'] as const
type Axis   = typeof allAxes[number]

export interface SideCartProps extends ExternalSideCartProps {
    onAddDynamicProducts: (products: GroceryItem[]) => void;
    startGuidedSearch: (store: Exclude<Vendor, "all">, items: any[]) => void;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;
    onShowHistory: (id: number, name: string) => void;
}

// --- Types for the recommendation flow ---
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

// --- This is the OLD component, it is unused but kept as requested ---
const FailedItemManager = ({ recommendation, onSwap, selectedItems }: {
    recommendation: RecommendationFromAnalysis;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;
    selectedItems: Record<number, SelectedItem>;
}) => {
    const originalItem = recommendation.original_item;
    const bestAlternative = recommendation.alternatives[0];
    const originalQuantity = selectedItems[originalItem.db_id]?.quantity || 0;

const handleSwap = () => {
    const originalQuantity = recommendation.original_item.quantity;
    const bestAlternative = recommendation.alternatives[0];

    console.log('%c--- SWAP DEBUG: Inside handleSwap ---', 'color: orange; font-weight: bold;');
    console.log('Value of bestAlternative:', bestAlternative);
    console.log('Value of originalQuantity (from recommendation):', originalQuantity);

    if (bestAlternative && originalQuantity > 0) {
        console.log('Condition PASSED. Calling onSwap...');
        onSwap(originalItem.db_id, bestAlternative.db_id, bestAlternative.price, originalQuantity);
        toast.success(`${originalItem.name} swapped!`);
    } else {
        console.error('Swap condition FAILED.');
        if (!bestAlternative) {
            console.error("Reason: No 'bestAlternative' was found.");
        }
        if (originalQuantity <= 0) {
             console.error("Reason: The original item's quantity is 0, even in the recommendation data.");
        }
        toast.error("Could not swap item.");
    }
};

return (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded-r-lg space-y-2">
            <div>
                <p className="font-semibold text-sm text-red-800 dark:text-red-200 line-through">{originalItem.name}</p>
                <p className="text-xs text-red-600 dark:text-red-400">Unavailable in store</p>
            </div>
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <Replace size={16} className="text-green-600 dark:text-green-400 flex-shrink-0" />
                    <p className="font-semibold text-sm text-green-800 dark:text-green-300">{bestAlternative.name} (${bestAlternative.price.toFixed(2)})</p>
                </div>
                <button 
                    onClick={handleSwap}
                      className="relative z-10 bg-green-500 hover:bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full transition-colors flex-shrink-0"
                >
                    Swap
                </button>
            </div>
        </div>
    );
};

type InjectionStatus = {
  status: 'idle' | 'sending' | 'complete' | 'partial';
  successCount?: number;
  failCount?: number;
  store?: 'woolworths' | 'coles';
};

// --- This is the SendStatusFooter component to be used ---
const SendStatusFooter = ({ status, onSend, onClear, onReset, store, canSend, extensionInstalled, isMobileBrowser }: {
    status: InjectionStatus;
    onSend: () => void;
    onClear: () => void;
    onReset: () => void;
    store: Vendor;
    canSend: boolean;
    extensionInstalled: boolean;
    isMobileBrowser: boolean;
}) => {
    const STORE_URLS = {
        woolworths: { name: 'Woolworths', cartUrl: 'https://www.woolworths.com.au/shop/cart' },
        coles: { name: 'Coles', cartUrl: 'https://www.coles.com.au' }
    };
    const storeName = STORE_URLS[store]?.name || (store === 'all' ? 'Store' : store.charAt(0).toUpperCase() + store.slice(1));
    
    const showSendButton = isMobileBrowser || extensionInstalled;

    if (status.status === 'sending') {
        return ( <div className="p-4 text-center"><div className="flex items-center justify-center space-x-2 text-gray-500"><RefreshCw size={18} className="animate-spin" /><span className="font-semibold">Sending items to {storeName}...</span></div></div> );
    }
    if (status.status === 'complete' || status.status === 'partial') {
        return ( <div className="p-4 space-y-3"><div className="flex items-center justify-center space-x-2 text-green-600 dark:text-green-400"><CheckCircle size={20} /><p className="font-semibold text-center">{status.successCount} of {status.successCount + (status.failCount || 0)} items in {storeName} cart!</p></div><div className="flex space-x-2"><button onClick={onClear} className="px-3 py-2 text-sm font-semibold rounded-lg bg-red-500 hover:bg-red-600 text-white">Clear</button>{canSend ? (<button onClick={onSend} className="flex-1 flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold"><ArrowRight size={16} /><span>Send</span></button>) : (<button onClick={onReset} className="flex-1 py-2 px-4 text-sm font-semibold rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700">Done</button>)}<button onClick={() => window.open(STORE_URLS[status.store]?.cartUrl, '_blank')} className="flex-1 py-2 px-4 text-sm font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white flex items-center justify-center space-x-2"><span>Checkout</span><ExternalLink size={16} /></button></div></div> );
    }

    // Default Idle State
    return (
        <div className={`p-4 border-t flex items-center justify-between`}>
            <button onClick={onClear} className="flex items-center space-x-2 text-sm bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium">
              <ShoppingCart size={16} />
              <span>Clear</span>
            </button>
            <div className="flex flex-col items-end space-y-1">
                {showSendButton ? (
                    canSend ? (
                        <button onClick={onSend} className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium">
                          <ArrowRight size={16} />
                          <span>Send to {storeName}</span>
                        </button>
                    ) : (
                        <button disabled className="flex items-center space-x-2 bg-gray-400 text-white px-4 py-2 rounded-lg cursor-not-allowed">
                          <span>Select a Store</span>
                        </button>
                    )
                ) : (
                    <button
                      onClick={() => window.open(CHROME_EXTENSION_URL, '_blank')}
                      className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium"
                    >
                      <Download size={16} />
                      <span>Download Extension</span>
                    </button>
                )}
            </div>
        </div>
    );
};

export default function SideCart(props: SideCartProps) {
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
    startGuidedSearch,
    extensionInstalled,
    onShowHistory,
  } = props;

  const [isShowingCheckoutLoader, setIsShowingCheckoutLoader] = useState(false); 
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTriggerSource, setAuthTriggerSource] = useState("cart_action");
  const isDark = false;
  const { recommendationCredits, decrementRecommendationCredits, isTrialUser, trialEndsAt } = useCredits();
  const [isRecsPanelVisible, setIsRecsPanelVisible] = useState(false);
  const [promptConfig, setPromptConfig] = useState<{ title: string; message: React.ReactNode; gradientClass?: string; onConfirm: () => void; } | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const { 
    handleSwap: contextHandleSwap, 
    logSavingEvent, 
    adjustCurrentSessionSavings, 
    unavailableProductIds, 
    addUnavailableProductId,
    clearSuccessfulItems,
    dynamicProducts,
    priceAnalysis,
  } = useCart(); 
    
  console.log('[DEBUG 6] SideCart component received priceAnalysis state:', priceAnalysis);

  const [injectionStatus, setInjectionStatus] = useState<InjectionStatus>({ status: 'idle' });
  const { isNativeApp, isMobileBrowser } = useDeviceType();
  const [isAnalysisOptionsVisible, setIsAnalysisOptionsVisible] = useState(false);
  const isMobileApp = useIsMobileApp();
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isTrialEnded, setIsTrialEnded] = useState(false);
  const { isIOS, isAndroid, isDesktop } = usePlatformDetection();

  // --- ADDED: State for failed items ---
  const [failedItemRecommendations, setFailedItemRecommendations] = useState<RecommendationFromAnalysis[]>([]);
  const [isFindingReplacements, setIsFindingReplacements] = useState(false);
  const [isFailedItemsOverlayVisible, setIsFailedItemsOverlayVisible] = useState(false);
  const [searchingForReplacementIds, setSearchingForReplacementIds] = useState<Set<number>>(new Set());
  useEffect(() => {
    if (isTrialUser && trialEndsAt) {
      const trialEndDate = moment(trialEndsAt);
      const now = moment();
      const diffDays = trialEndDate.diff(now, 'days');
      setIsTrialEnded(diffDays <= 0);
    }
  }, [isTrialUser, trialEndsAt]);


const getItemData = useCallback((target_db_id: number): any => {
    const componentName = 'SideCart';
    console.log(`[${componentName} > getItemData] Looking for ID: ${target_db_id}`);

    // 1. Check main grocery list
    const foundInGrocery = groceryItems?.find(item => item && typeof (item.db_id ?? item.id) === 'number' && (item.db_id ?? item.id) === target_db_id);
    if (foundInGrocery) {
        console.log(`[${componentName} > getItemData] Found ID ${target_db_id} in groceryItems:`, foundInGrocery);
        return foundInGrocery;
    }

    // 2. Check items added dynamically
    const foundInDynamic = dynamicProducts?.find(item => item && typeof (item.db_id ?? item.id) === 'number' && (item.db_id ?? item.id) === target_db_id);
    if (foundInDynamic) {
        console.log(`[${componentName} > getItemData] Found ID ${target_db_id} in dynamicProducts:`, foundInDynamic);
        return foundInDynamic;
    }
    
    // 3. Check analysis results (for swapped-in items)
    if (analysis) {
        for (const rec of analysis.recommendations) {
            if (rec.original_item.db_id === target_db_id) {
                return { ...rec.original_item, item_name: rec.original_item.name };
            }
            const altMatch = rec.alternatives?.find(a => ((a as any).db_id || (a as any).id) === target_db_id);
            if (altMatch) {
                return {
                    ...altMatch,
                    id: altMatch.db_id,
                    item_name: altMatch.name,
                    vendor: altMatch.store,
                    woolworths_product_id: altMatch.store === 'woolworths' ? altMatch.product_id : undefined,
                    coles_product_id: altMatch.store === 'coles' ? altMatch.product_id : undefined,
                };
            }
        }
    }
    
    // 4. Check failed item recommendations (for newly found alternatives)
    if (failedItemRecommendations) {
         for (const rec of failedItemRecommendations) {
            if (rec.original_item.db_id === target_db_id) {
                return { ...rec.original_item, item_name: rec.original_item.name };
            }
            const altMatch = rec.alternatives?.find(a => ((a as any).db_id || (a as any).id) === target_db_id);
            if (altMatch) {
                return {
                    ...altMatch,
                    id: altMatch.db_id,
                    item_name: altMatch.name,
                    vendor: altMatch.store,
                    woolworths_product_id: altMatch.store === 'woolworths' ? altMatch.product_id : undefined,
                    coles_product_id: altMatch.store === 'coles' ? altMatch.product_id : undefined,
                };
            }
        }
    }
    
    console.warn(`[${componentName} > getItemData] Item NOT FOUND for ID: ${target_db_id}`);
    return undefined;
}, [groceryItems, analysis, dynamicProducts, failedItemRecommendations]); // <-- ADDED failedItemRecommendations

  const cartEntries = useMemo(() =>
    Object.entries(selectedItems)
    .filter(([, { quantity }]) => quantity > 0)
    .map(([idStr, data]) => ({ db_id: Number(idStr), ...data }))
    .filter(entry => !!getItemData(entry.db_id)), 
    [selectedItems, getItemData]
  );

  const totalPotentialSavings = useMemo(() => {
    return Object.entries(selectedItems).reduce((total, [idStr, item]) => {
      const numericId = Number(idStr);
      const analysis = priceAnalysis[numericId];
      if (analysis?.isPriceHigh && analysis.medianPrice > 0) {
        const currentPrice = item.price;
        const potentialSavingPerUnit = currentPrice - analysis.medianPrice;
        if (potentialSavingPerUnit > 0) {
          total += potentialSavingPerUnit * item.quantity;
        }
      }
      return total;
    }, 0);
  }, [selectedItems, priceAnalysis]);

const findAlternativesForItems = useCallback(async (failedItems: any[]) => {
      setIsFindingReplacements(true);
      setFailedItemRecommendations([]);
      try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) throw new Error("Authentication session not found.");
          
          const failedVendorCodes = new Set(failedItems.map(item => item.vendor_product_code));
          
          const itemsForApi = cartEntries
              .map(cartItem => {
                  const itemData = getItemData(cartItem.db_id);
                  if (!itemData) return null;

                  let itemVendorCode = vendorFilter === 'woolworths' 
                    ? itemData.woolworths_product_id 
                    : itemData.coles_product_id;

                  if (vendorFilter === 'coles' && itemVendorCode) {
                      itemVendorCode = itemVendorCode.split('_')[0];
                  }

                  if (itemVendorCode && failedVendorCodes.has(itemVendorCode)) {
                      return {
                          // --- ⭐️ USE itemData.id (which is the db_id) ---
                          id: itemData.id,
                          name: itemData.item_name,
                          woolworths_product_id: itemData.woolworths_product_id,
                          coles_product_id: itemData.coles_product_id,
                          quantity: cartItem.quantity,
                          price: itemData.price,
                          image_url: itemData.image_url
                      };
                  }
                  else if (!itemVendorCode && failedItems.some(f => f.item_name === itemData.item_name)) {
                       return {
                          id: itemData.id,
                          name: itemData.item_name,
                          woolworths_product_id: itemData.woolworths_product_id,
                          coles_product_id: itemData.coles_product_id,
                          quantity: cartItem.quantity,
                          price: itemData.price,
                          image_url: itemData.image_url
                      };
                  }
                  return null;
              })
              .filter((item): item is NonNullable<typeof item> => item !== null);

          // --- ⭐️ ADD THIS BLOCK ---
          // Set the IDs of items we are actively searching for
          if (itemsForApi.length > 0) {
            const idsToSearch = new Set(itemsForApi.map(item => item.id));
            setSearchingForReplacementIds(idsToSearch);
          }
          // --- ⭐️ END OF BLOCK ---


          if (itemsForApi.length === 0) {
              toast.error("Could not find failed items in the cart.");
              setIsFindingReplacements(false);
              return;
          }
          
          console.log('%c[SideCart] Sending this payload to /find_alternatives:', 'color: blue; font-weight: bold;', { items: itemsForApi, storeFilter: vendorFilter });

          const res = await fetch(`${API_URL}/find_alternatives`, {
              method: 'POST',
              headers: { 
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${session.access_token}` 
              },
              body: JSON.stringify({ items: itemsForApi, storeFilter: vendorFilter })
          });
          const resultData = await res.json();
          if (!res.ok) throw new Error(resultData.error || 'Failed to find alternatives');
          
          if (resultData.alternatives) {
              resultData.alternatives.forEach((rec: RecommendationFromAnalysis) => {
                  rec.alternatives = rec.alternatives.filter(alt => 
                      !unavailableProductIds.has(alt.product_id)
                  );
              });
              resultData.alternatives = resultData.alternatives.filter(
                  (rec: RecommendationFromAnalysis) => rec.alternatives.length > 0
              );
          }

      const alternatives = resultData.alternatives || [];
      if (alternatives.length > 0) {
          const allAlternatives = alternatives.flatMap((rec: any) => rec.alternatives);

          const newProductsForContext = allAlternatives.map((alt: AlternativeFromAnalysis) => ({
              id: (alt as any).db_id || (alt as any).id,
              db_id: (alt as any).db_id || (alt as any).id,
              item_name: alt.name,
              price: alt.price,
              vendor: alt.store,
              image_url: alt.image_url ?? undefined,
              woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined,
              coles_product_id: alt.store === 'coles' ? alt.product_id : undefined,
              prices: { woolworths: [], coles: [] }, 
              category: 'Alternatives', 
          }));

          onAddDynamicProducts(newProductsForContext as GroceryItem[]);
          
          setFailedItemRecommendations(alternatives);
          setIsFailedItemsOverlayVisible(true);
      } else {
          toast.error("No alternatives found for the unavailable item.");
      }

      } catch (error: any) {
          console.error("Failed to fetch replacements:", error);
          toast.error(error.message || "Could not fetch replacements.");
      } finally {
          setIsFindingReplacements(false);
          setSearchingForReplacementIds(new Set()); // <-- ⭐️ CLEAR STATE HERE
      }
}, [vendorFilter, onAddDynamicProducts, cartEntries, getItemData, unavailableProductIds, supabase]);


  // --- ADDED: useEffect to listen to extension messages ---
  useEffect(() => {
    const handleExtensionMessages = (event: MessageEvent) => {
        const { action, ...data } = event.data;
        if (event.source !== window || !action) return;

        if (action === 'reportFailedItems') {
            const failedItems = data.items || [];
            console.log("[SideCart] Handling 'reportFailedItems' message with items:", failedItems);
            if (failedItems.length > 0) {
                // Add failed IDs to the 'unavailable' list
                failedItems.forEach(item => {
                    if(item.vendor_product_code) {
                        addUnavailableProductId(item.vendor_product_code);
                    }
                });
                // Find alternatives for the failed items
                findAlternativesForItems(failedItems);
                // Clear the *successful* items from the cart
                clearSuccessfulItems(failedItems, groceryItems);
            }
        }
        
        if (action === 'injectionStatusUpdate') {
            console.log("[SideCart] Handling 'injectionStatusUpdate' message:", data);
            setInjectionStatus({
                status: data.status,
                successCount: data.successCount,
                failCount: data.failCount,
                store: data.store,
            });

            // If the send was 100% successful (not partial), clear the cart.
            if (data.status === 'complete') {
                onClearAll();
            }
        }
    };

    window.addEventListener('message', handleExtensionMessages);
    return () => window.removeEventListener('message', handleExtensionMessages);
  }, [addUnavailableProductId, findAlternativesForItems, clearSuccessfulItems, onClearAll, groceryItems]); // Added groceryItems
  

  // --- ADDED: handleSwapAndClear function ---
  const handleSwapAndClear = (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => {
    onSwap(originalId, replacementId, replacementPrice, quantity);
    
    setFailedItemRecommendations(prev => {
        const newRecommendations = prev.filter(rec => rec.original_item.db_id !== originalId);
        if (newRecommendations.length === 0) {
            setIsFailedItemsOverlayVisible(false);
        }
        return newRecommendations;
    });
  };

  const hideRecommendationsPanel = () => {
    setIsRecsPanelVisible(false);
  };
  const [selectedAxes, setSelectedAxes] = useState<Axis[]>(['diet','budget','allergies']);
  const [appliedSwaps, setAppliedSwaps] = useState<Record<number, { replacement_db_id: number; price: number, replacement_vendor_sku: string }>>({});
  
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

const getStripe = async () => {
    const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!STRIPE_PUBLISHABLE_KEY) {
      throw new Error("Stripe public key is not set.");
    }
    return await loadStripe(STRIPE_PUBLISHABLE_KEY);
  };

const handleUpgradeClick = async () => {
    setIsShowingCheckoutLoader(true);
    setShowUpgradePopup(false);
    setIsRedirecting(true);
    try {
        if (isIOS) {
            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) {
                localStorage.removeItem('isCheckingPayment');
                throw new Error("Purchase was cancelled or failed.");
            }
            setIsShowingCheckoutLoader(false);
            setIsRedirecting(false);

        } else if (isAndroid) {
            const returnUrl = `https://enjoycovered.com/payment-return`;
            let pageLoadedListener: any = null;
            let finishedListener: any = null;

            const cleanupListeners = () => {
                if (pageLoadedListener) pageLoadedListener.remove();
                if (finishedListener) finishedListener.remove();
            };
            
            pageLoadedListener = await Browser.addListener('browserPageLoaded', (info) => {
                if (info.url.startsWith(returnUrl)) {
                    cleanupListeners(); 
                    const url = new URL(info.url);
                    if (url.searchParams.get('session_id')) {
                        toast.success('Purchase successful! Verifying...');
                        localStorage.setItem('isCheckingPayment', 'true');
                    } else {
                        toast.error('Purchase was cancelled.');
                        localStorage.removeItem('isCheckingPayment');
                    }
                    Browser.close();
                }
            });

            finishedListener = await Browser.addListener('browserFinished', () => {
                cleanupListeners();
                localStorage.removeItem('isCheckingPayment');
                setIsShowingCheckoutLoader(false);
                setIsRedirecting(false);
            });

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
                await Browser.open({ url: data.url });
            } else {
                cleanupListeners();
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        
        } else {
            // WEB FLOW
            const returnUrl = `https://enjoycovered.com/dashboard`;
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
                window.location.href = data.url;
            } else {
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        }
    } catch (error: any) {
        localStorage.removeItem('isCheckingPayment');
        console.error("handleUpgradeClick Error:", error.message);
        if (!error.message.includes("cancelled")) {
          toast.error(`Failed to start subscription: ${error.message}`);
        }
        setIsShowingCheckoutLoader(false);
        setIsRedirecting(false);
    }
};

// --- FIX 2: Add this new handler function ---
const handleRestorePurchases = async () => {
  // Only run this on iOS
  if (!isIOS) return;

  // Use isRedirecting to disable buttons and prevent double-clicks
  setIsRedirecting(true);
  try {
    const success = await restorePurchases();
    if (success) {
      // The iapService shows a success toast
      // We can also close the popup
      setShowUpgradePopup(false);
    }
    // The iapService already shows an error toast if it fails
  } catch (error: any) {
    console.error("Restore failed:", error);
    toast.error(error.message || "Failed to restore purchases.");
  } finally {
    // Re-enable buttons
    setIsRedirecting(false);
  }
};

async function handleAnalyze() {
  const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
          setAuthTriggerSource("analyze_cart");
          setShowAuthModal(true);
          return;
      }
    if (isTrialUser && recommendationCredits < 1) {
        toast.error("You are out of recommendation credits for today.");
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
        }).filter((item): item is NonNullable<typeof item> => item !== null);

        if (itemsForAnalysis.length === 0) throw new Error('No suitable items for analysis with current filter.');
        
        const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/analyze-cart`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({ items: itemsForAnalysis, axes: selectedAxes })
        });

        const resultData = await res.json();
        if (!res.ok) throw new Error(resultData.error || resultData.message || `HTTP ${res.status}`);

        if (resultData.recommendations) {
            resultData.recommendations.forEach((rec: RecommendationFromAnalysis) => {
                rec.alternatives = rec.alternatives.filter(alt => 
                    !unavailableProductIds.has(alt.product_id)
                );
            });
            resultData.recommendations = resultData.recommendations.filter(
                (rec: RecommendationFromAnalysis) => rec.alternatives.length > 0
            );
        }
        
        setAnalysis(resultData);

        if (isTrialUser) {
            await decrementRecommendationCredits(1);
        }
        if (resultData.recommendations && resultData.recommendations.length > 0) {
            setIsRecsPanelVisible(true);
        }
        if (resultData && resultData.recommendations) {
            const allAlternatives = resultData.recommendations.flatMap((rec: RecommendationFromAnalysis) => rec.alternatives);
            const newProductsForContext: GroceryItem[] = allAlternatives.map((alt: AlternativeFromAnalysis) => ({
                id: (alt as any).db_id || (alt as any).id,
                db_id: (alt as any).db_id || (alt as any).id,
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
                onAddDynamicProducts(newProductsForContext as GroceryItem[]);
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

const handleSend = async (store: Exclude<Vendor, "all">) => {
    
    // Now 'await' will work correctly
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
        setAuthTriggerSource(`send_${store}`);
        setShowAuthModal(true);
        return;
    }
 (async () => { // Fire-and-forget async function
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return; // Not logged in, can't save

        const itemsToLog = filteredCartEntries
          .filter(({ db_id }) => {
            // Ensure item is valid for the selected store
            const item = getItemData(db_id);
            if (!item) return false;
            if (store === 'woolworths') return !!item.woolworths_product_id;
            if (store === 'coles') return !!item.coles_product_id;
            return false;
          })
          .map(({ db_id, quantity, price }) => {
            const itemData = getItemData(db_id);
            let vendor_product_code = store === 'woolworths' 
                ? itemData?.woolworths_product_id 
                : itemData?.coles_product_id;
            
            // Match sanitization logic for Coles from this file's send logic
            if (store === 'coles' && vendor_product_code && vendor_product_code.includes('_')) {
                vendor_product_code = vendor_product_code.split('_')[0];
            }

            return {
              product_id: db_id,
              name: itemData?.item_name || 'Unknown Item',
              quantity,
              price,
              vendor_product_code: vendor_product_code
            };
          });

        if (itemsToLog.length > 0) {
          const total_price = itemsToLog.reduce((sum, item) => sum + (item.price * item.quantity), 0);
          const item_count = itemsToLog.length;

          // Insert into DB. We don't block the UI on this.
          const { error } = await supabase.from('checkout').insert({
            user_id: user.id,
            store: store,
            items: itemsToLog,
            item_count: item_count,
            total_price: total_price
          });

          if (error) {
            console.error('Failed to log checkout:', error.message);
          }
        }
      } catch (error) {
        console.error('Error logging checkout:', error);
      }
    })(); // <-- Immediately invoke
    // --- END: LOGGING LOGIC ---
  
    if (isMobileBrowser) {
        const itemsForUrl = filteredCartEntries.map(({ db_id, quantity }) => {
            const item = getItemData(db_id) as GroceryItem;
            if (!item || quantity <= 0) return null;
            
            const code = store === 'woolworths' ? item.woolworths_product_id : item.coles_product_id;
            if (!code) return null;

            // --- FIX FOR COLES MOBILE ID ---
            let sanitizedCode = code;
            if (store === 'coles' && code.includes('_')) {
                sanitizedCode = code.split('_')[0];
            }
            return `${sanitizedCode}_${quantity}`;
            // --- END FIX ---

        }).filter(Boolean) as string[];

        if (itemsForUrl.length === 0) {
            toast.error(`No items for ${store} to send.`);
            return;
        }

        // --- FIX FOR COLES MOBILE URL ---
        const cartUrl = store === 'woolworths'
            ? `https://www.woolworths.com.au/shop/add-items-to-cart?items=${itemsForUrl.join(',')}`
            : `https://www.coles.com.au/ext-cart?product_ids=${itemsForUrl.join(',')}`; // Corrected format
        // --- END OF FIX ---
        
        toast.success(`Opening ${store} cart...`);
        window.open(cartUrl, '_blank');
        return;
    }

    // --- THIS IS THE CORRECTED DESKTOP/EXTENSION LOGIC ---
    const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
        const item = getItemData(db_id);
        
        // We must have an item and a name to search for
        if (!item || !item.item_name) {
            console.warn("Skipping item in handleSend, no item data or name:", db_id);
            return null;
        }

        let code: string | undefined | null = null;
        
        // Try to get the store-specific code from the item data
        if (store === 'woolworths') {
            code = item.woolworths_product_id;
        } else if (store === 'coles') {
            code = item.coles_product_id;
        }

        // Sanitize the code *if it exists*
        let sanitizedCode: string | undefined | null = code;
        if (typeof sanitizedCode === 'string' && sanitizedCode.trim().length > 0) {
             sanitizedCode = sanitizedCode.trim();
             // Sanitize Coles codes
             if (store === 'coles' && sanitizedCode.includes('_')) {
                 sanitizedCode = sanitizedCode.split('_')[0];
             }
        } else {
            // If code is empty, null, or undefined, set it to null.
            // This explicitly tells the extension to search by name.
            sanitizedCode = null;
        }

        // Return the object for the extension/native app
        return { 
            vendor_product_code: sanitizedCode, 
            quantity: quantity, 
            item_name: item.item_name 
        };

    }).filter((x): x is { vendor_product_code: string | null; quantity: number; item_name: string } => x !== null);
    // --- END OF CORRECTED LOGIC ---


    if (itemsToSend.length === 0) {
        toast.error(`No items for ${store} to send.`);
        return;
    }

    if (isNativeApp) {
        // Native app behavior
        startGuidedSearch(store, itemsToSend);
    } else {

        // --- THIS IS THE MODIFIED PROMPT ---
        setPromptConfig({
            title: `Send to ${store.charAt(0).toUpperCase() + store.slice(1)}`,
            message: (
              <>
                <p>Sending <strong>{itemsToSend.length}</strong> items to {store.charAt(0).toUpperCase() + store.slice(1)}.</p>
                {/* This is the new warning text */}
                <p className="text-sm text-yellow-500 dark:text-yellow-400 mt-3 font-semibold">
                  ⚠️ Please make sure you're logged in to the {store.charAt(0).toUpperCase() + store.slice(1)} site in another tab first.
                </p>
              </>
            ),
            onConfirm: () => {
                setPromptConfig(null);
                if (typeof sendToStore === 'function') {
                    sendToStore(store, itemsToSend);
                }
            },
        });
    }
  };


const handleClearAndReset = () => {
  onClearAll();
  setAnalysis(null);
  setAnalysisError(null);
  setIsRecsPanelVisible(false);
  setIsAnalysisOptionsVisible(false);
  setAppliedSwaps({});
  setFailedItemRecommendations([]);
  setInjectionStatus({ status: 'idle' });
  toast.success("Cart cleared and reset!");
};

  async function onAcceptSwap(originalItem: OriginalItemFromAnalysis, replacementAlternative: AlternativeFromAnalysis) {
    if (!analysis || !analysis.analysisId) return;
    const originalDbId = originalItem.db_id;
    const replacementDbId = (replacementAlternative as any).db_id || (replacementAlternative as any).id;
    if (!replacementDbId) {
        console.error("Critical error: replacement item is missing its ID.", replacementAlternative);
        return;
    }
    const originalCartItem = selectedItems[originalDbId];
    if (!originalCartItem) return;
    const quantityToSwap = originalCartItem.quantity;
  contextHandleSwap(originalDbId, replacementDbId, replacementAlternative.price, quantityToSwap);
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
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({
                analysis_id: analysis.analysisId,
                action: 'apply_swap',
                payload: { original_item: originalItem, alternative_item: replacementAlternative }
            })
        });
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
    
    // --- FIX: Use contextHandleSwap (the prop is onSwap) ---
    onSwap(replacement_db_id, originalItemDbId, original_item.price, quantityToSwap);
    
    if (replacementCartItem.price < original_item.price && quantityToSwap > 0) {
        const lostSavingAmount = (original_item.price - replacementCartItem.price) * quantityToSwap;
        adjustCurrentSessionSavings(-lostSavingAmount);
    }
    const newAppliedSwaps = { ...appliedSwaps };
    delete newAppliedSwaps[originalItemDbId];
    setAppliedSwaps(newAppliedSwaps);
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
    for (const rec of filteredRecommendations) {
      if (rec.alternatives.length > 0) {
        const bestAlternative = rec.alternatives[0];
        const originalDbId = rec.original_item.db_id;
        const originalCartItem = selectedItems[originalDbId];
        if (originalCartItem && originalCartItem.quantity > 0) {
          const quantityToSwap = originalCartItem.quantity;
          
          // --- FIX: Use contextHandleSwap (the prop is onSwap) ---
          onSwap(originalDbId, bestAlternative.db_id, bestAlternative.price, quantityToSwap);
          
          const swapDetail = { replacement_db_id: bestAlternative.db_id, price: bestAlternative.price, replacement_vendor_sku: bestAlternative.product_id || bestAlternative.vendor_product_code };
          newAppliedSwapsState[originalDbId] = swapDetail;
          allSwapsForDbUpdate.push({ original_db_id: originalDbId, ...swapDetail });
        }
      }
    }
    setAppliedSwaps(newAppliedSwapsState);
    if (allSwapsForDbUpdate.length > 0) {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error("User not found");
            await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/update-cart-analysis`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({
                  analysis_id: analysis.analysisId,
                  action: 'log_swaps',
                  payload: { applied_swaps: allSwapsForDbUpdate }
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
  
const ProductCard = ({ id: db_id_str, sel, onShowHistory, isFindingReplacement }: { 
    id: string, 
    sel: SelectedItem, 
    onShowHistory: (id: number, name: string) => void,
    isFindingReplacement?: boolean // <-- The new prop
  }) => {
    const numericId = Number(db_id_str);
    const item = getItemData(numericId);
    
    const analysisResult = priceAnalysis[numericId];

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
    const displayName = item?.product_name || item?.item_name || 'Unnamed Product';    
    return (
      
      <>
        {/* --- THIS IS THE NEW BANNER --- */}
        {isFindingReplacement && (
          <motion.div
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`p-3 rounded-t-xl border border-b-0 -mb-px ${isDark ? 'bg-blue-900/20 border-blue-700' : 'bg-blue-50 border-blue-200'}`}
          >
            <div className="flex items-center gap-3">
              <CustomLoader size={20} speed="fast" />
              <div className="flex-1">
                <p className={`text-sm font-semibold ${isDark ? 'text-blue-200' : 'text-blue-800'}`}>Item unavailable</p>
                <p className={`text-xs ${isDark ? 'text-blue-300' : 'text-blue-600'}`}>Searching for alternatives...</p>
              </div>
            </div>
          </motion.div>
        )}

        <motion.div 
          layout 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          exit={{ opacity: 0, y: -20 }} 
          // --- THIS CLASSNAME IS MODIFIED ---
          className={`p-4 border shadow-sm hover:shadow-md transition-all duration-200 ${
            isDark 
              ? 'bg-gray-800 border-gray-700' 
              : 'bg-white border-gray-100'
          } ${
            isFindingReplacement 
              ? (isDark ? 'rounded-b-xl border-t-blue-700' : 'rounded-b-xl border-t-blue-200')
              : 'rounded-xl'
          }`}
        >
          <div className="flex items-start space-x-4">
            <div className="relative w-20 h-20 flex-shrink-0">
              <Image 
                src={imageUrl} 
                alt={displayName} 
                fill 
                className="object-contain rounded-lg" 
                onError={(e) => e.currentTarget.src = '/images/placeholder.png'}
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className={`font-semibold text-sm leading-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>{displayName}</h4>
              
              {analysisResult?.isPriceHigh && (
                <div 
                  onClick={() => onShowHistory(numericId, displayName)}
                  className="flex items-center text-xs mt-1.5 cursor-pointer group"
                >
                  <AlertTriangleIcon className="w-4 h-4 text-amber-500 mr-1.5 flex-shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-200 transition-colors">
                    Price may drop to ~<span className="font-semibold">${analysisResult.medianPrice.toFixed(2)}</span>
                    {analysisResult.predictedDate && (
                      <>
                        {' '}around <span className="font-semibold">{analysisResult.predictedDate}</span>
                      </>
                    )}
                  </span>
                </div>
              )}

              <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>${(sel.price ?? 0).toFixed(2)} each</p>
              
              <div className="flex items-center justify-between mt-2">
                <div className={`flex items-center rounded-lg ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <button onClick={() => onQuantityChange(numericId, -1, sel.price)} className={`p-2 transition-opacity rounded-l-lg ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'} disabled:opacity-50`} disabled={sel.quantity <= 0}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 12H6"/></svg>
                  </button>
                  <span className={`px-4 py-2 text-sm font-semibold min-w-[3rem] text-center ${isDark ? 'text-white' : 'text-gray-700'}`}>{sel.quantity}</span>
                  <button onClick={() => onQuantityChange(numericId, 1, sel.price)} className={`p-2 transition-opacity rounded-r-lg ${isDark ? 'hover:bg-gray-600' : 'hover:bg-gray-200'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
                  </button>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>${(sel.price * sel.quantity).toFixed(2)}</p>
                </div>
              </div>

            </div>
          </div>
        </motion.div>
      </>
    );
  };
    
  

 if (!isOpen) return null;
 const canSendToWoolworths = vendorsInCart.includes('woolworths') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.woolworths_product_id);
 const canSendToColes = vendorsInCart.includes('coles') && filteredCartEntries.some(({db_id}) => getItemData(db_id)?.coles_product_id);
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
    
      {/* --- ADDED: FailedItemsOverlay for Mobile --- */}
      {isMobileApp && (
        <FailedItemsOverlay
            show={isFailedItemsOverlayVisible}
            recommendations={failedItemRecommendations}
            onClose={() => setIsFailedItemsOverlayVisible(false)}
            onSwap={handleSwapAndClear}
            isDark={isDark}
        />
      )}


    {/* --- REMOVED: Old SendStatusFooter --- */}
      <AuthWallModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} triggerSource={authTriggerSource} />
      <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeClick}
        onRestoreClick={handleRestorePurchases}
        isTrialEnded={isTrialEnded}
        isRedirecting={isRedirecting}
        // --- ADDED: Props for mobile IAP ---
        isIOS={isIOS}
        isIAPReady={true} // Placeholder
        isUserIdentified={true} // Placeholder
      />

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              key="side-cart-backdrop"
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
              onClick={onClose}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            />
            
            <motion.div
              key="side-cart-panels"
              className="fixed top-0 right-0 bottom-0 flex z-50"
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              {/* --- ADDED: FailedItemsOverlay for Desktop --- */}
              {!isMobileApp && (
                <FailedItemsOverlay
                  show={isFailedItemsOverlayVisible}
                  recommendations={failedItemRecommendations}
                  onClose={() => setIsFailedItemsOverlayVisible(false)}
                  onSwap={handleSwapAndClear}
                  isDark={isDark}
                  isPanel={true}
                />
              )}
              
              
              {/* --- Main Cart Panel --- */}
              <motion.div className={`${isMobileBrowser ? 'w-full max-w-md' : 'w-96'} flex flex-col overflow-hidden shadow-2xl ${isDark ? 'bg-gray-900' : 'bg-slate-50'}`}>
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
                      <div className="flex items-center justify-between">
                          <div>
                              <h3 className="text-xl font-bold">Your Cart</h3>
                              <p className="text-blue-100 text-sm">{itemCount} items • ${cartTotal.toFixed(2)} total</p>
                          </div>
                          <div className="flex items-center gap-2">
                              <button 
                                  onClick={handleClearAndReset}  
                                  className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-medium flex items-center gap-1.5 px-3"
                                  disabled={itemCount === 0}
                              >
                                  <Trash2 size={16} />
                                  Clear
                              </button>
                              <button onClick={onClose} className="p-2 bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition-colors">&times;</button>
                          </div>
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
                    <AnimatePresence>
                    {totalPotentialSavings > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: -20, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: 'auto' }}
                        exit={{ opacity: 0, y: -20, height: 0 }}
                        className="p-4"
                      >
                        <div className="p-3 rounded-lg bg-amber-100 border border-amber-200 flex items-center gap-3">
                          <AlertTriangleIcon className="w-5 h-5 text-amber-600 flex-shrink-0" />
                          <p className="text-sm text-amber-900">
                            You could save approx. <span className="font-bold">${totalPotentialSavings.toFixed(2)}</span> by waiting to purchase the flagged items.
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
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
                      // --- ⭐️ ADD THIS LINE ---
                      const isSearching = searchingForReplacementIds.has(db_id);
                      return (<ProductCard 
                                key={`cart-item-${db_id}`} 
                                id={String(db_id)} 
                                sel={selData as SelectedItem} 
                                onShowHistory={onShowHistory}
                                isFindingReplacement={isSearching} // <-- ⭐️ PASS PROP
                             />);
                    })}
                  </AnimatePresence>
                    </div>
                  )}
                </div>
                
                {/* --- Footer Area --- */}
                <div className="mt-auto">
                    <div className="p-4 border-t space-y-3 bg-white dark:bg-gray-850 dark:border-gray-700">
                        
                        <AnimatePresence>
                            {isAnalysisOptionsVisible && (
                                <motion.div
                                    key="axis-selector"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="overflow-hidden"
                                >
                                    <AxisSelector />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* --- DEVICE-SPECIFIC SEND BUTTONS --- */}
                        {isMobileBrowser ? (
                            <div className="flex flex-col gap-2">
                                {canSendToWoolworths && (
                                    <button onClick={() => handleSend('woolworths')} className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-green-600 hover:bg-green-700" disabled={!canSendToWoolworths}>
                                        Send to Woolworths
                                    </button>
                                )}
                                {canSendToColes && (
                                    <button onClick={() => handleSend('coles')} className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-red-600 hover:bg-red-700" disabled={!canSendToColes}>
                                        Send to Coles
                                    </button>
                                )}
                            </div>
                        ) : (
                            <SendStatusFooter
                                status={injectionStatus}
                                store={vendorFilter}
                                canSend={vendorFilter !== 'all' && vendorTabs.includes(vendorFilter)}
                                extensionInstalled={extensionInstalled}
                                isMobileBrowser={isMobileBrowser}
                                onSend={() => handleSend(vendorFilter as Exclude<Vendor, 'all'>)}
                                onClear={handleClearAndReset}
                                onReset={() => setInjectionStatus({ status: 'idle' })}
                            />
                        )}
                    </div>
                </div>
              </motion.div>
            </motion.div>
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