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
import { purchasePremium } from "@/services/iapService";
import CustomLoader from '../components/CustomLoader'; 
import { usePlatformDetection } from "@/hooks/usePlatformDetection";



  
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

// --- NEW --- Types for the new recommendation flow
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

// --- NEW --- A dedicated component to display the failed items and their swaps
const FailedItemManager = ({ recommendation, onSwap, selectedItems }: {
    recommendation: RecommendationFromAnalysis;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;
    selectedItems: Record<number, SelectedItem>;
}) => {
    const originalItem = recommendation.original_item;
    const bestAlternative = recommendation.alternatives[0];
    const originalQuantity = selectedItems[originalItem.db_id]?.quantity || 0;

const handleSwap = () => {
    // FIX: Get the quantity from the recommendation object, not from the main cart state.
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

const SendStatusFooter = ({ status, onSend, onClear, onReset, store, canSend, extensionInstalled, isMobileBrowser }) => {
    const STORE_URLS = {
        woolworths: { name: 'Woolworths', cartUrl: 'https://www.woolworths.com.au/shop/cart' },
        coles: { name: 'Coles', cartUrl: 'https://www.coles.com.au' }
    };
    const storeName = STORE_URLS[store]?.name || store.charAt(0).toUpperCase() + store.slice(1);
    
    // The "Send to Store" button should be visible if you're on a mobile browser OR on desktop with the extension.
    const showSendButton = isMobileBrowser || extensionInstalled;

    // The rest of the component for 'sending' and 'complete' statuses remains the same...
    if (status.status === 'sending') {
        return ( <div className="p-4 text-center"><div className="flex items-center justify-center space-x-2 text-gray-500"><RefreshCw size={18} className="animate-spin" /><span className="font-semibold">Sending items to {storeName}...</span></div></div> );
    }
    if (status.status === 'complete' || status.status === 'partial') {
        return ( <div className="p-4 space-y-3"><div className="flex items-center justify-center space-x-2 text-green-600 dark:text-green-400"><CheckCircle size={20} /><p className="font-semibold text-center">{status.successCount} of {status.successCount + (status.failCount || 0)} items in {storeName} cart!</p></div><div className="flex space-x-2"><button onClick={onClear} className="px-3 py-2 text-sm font-semibold rounded-lg bg-red-500 hover:bg-red-600 text-white">Clear</button>{canSend ? (<button onClick={onSend} className="flex-1 flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold"><ArrowRight size={16} /><span>Send</span></button>) : (<button onClick={onReset} className="flex-1 py-2 px-4 text-sm font-semibold rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700">Done</button>)}<button onClick={() => window.open(STORE_URLS[status.store]?.cartUrl, '_blank')} className="flex-1 py-2 px-4 text-sm font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white flex items-center justify-center space-x-2"><span>Checkout</span><ExternalLink size={16} /></button></div></div> );
    }

    // Default Idle State with updated logic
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
                    // This will now ONLY show on desktop when the extension isn't installed.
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

export default function SideCart(props: SideCartProps) { // <-- Use the correct props type here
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
    onSwap, // This will now be correctly passed and defined
    startGuidedSearch,
    extensionInstalled,
    onShowHistory,
  } = props;

  const [isShowingCheckoutLoader, setIsShowingCheckoutLoader] = useState(false); 
  const isDark = false; // Assuming you have a theme context, otherwise hardcode for now
  const { recommendationCredits, decrementRecommendationCredits, isTrialUser, trialEndsAt } = useCredits(); // FIX: Add trialEndsAt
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
  const [failedItemRecommendations, setFailedItemRecommendations] = useState<RecommendationFromAnalysis[]>([]);
  const [isFindingReplacements, setIsFindingReplacements] = useState(false);
  const [isFailedItemsOverlayVisible, setIsFailedItemsOverlayVisible] = useState(false); // <-- ADD THIS
  const [isAnalysisOptionsVisible, setIsAnalysisOptionsVisible] = useState(false);
  const isMobileApp = useIsMobileApp();
  const [showUpgradePopup, setShowUpgradePopup] = useState(false); // FIX: State for popup visibility
  const [isRedirecting, setIsRedirecting] = useState(false); // FIX: State for redirecting status
  const [isTrialEnded, setIsTrialEnded] = useState(false); // FIX: State for trial status
  const { isIOS, isAndroid, isDesktop } = usePlatformDetection();

  // FIX: Add useEffect to check trial status
  useEffect(() => {
    if (isTrialUser && trialEndsAt) {
      const trialEndDate = moment(trialEndsAt);
      const now = moment();
      const diffDays = trialEndDate.diff(now, 'days');
      setIsTrialEnded(diffDays <= 0);
    }
  }, [isTrialUser, trialEndsAt]);


const getItemData = useCallback((target_db_id: number): any => {
    // --- START LOGS ---
    const componentName = isMobileBrowser ? 'SideCart' : 'MobileSideCart'; // Or determine based on props/state
    console.log(`[${componentName} > getItemData] Looking for ID: ${target_db_id}`);
    // console.log(`[${componentName} > getItemData] Searching groceryItems:`, groceryItems); // Uncomment if needed, but can be verbose
    // console.log(`[${componentName} > getItemData] Searching dynamicProducts:`, dynamicProducts); // Uncomment if needed
    // --- END LOGS ---

    // 1. Check main grocery list
    const foundInGrocery = groceryItems?.find(item => item && typeof (item.db_id ?? item.id) === 'number' && (item.db_id ?? item.id) === target_db_id);
    if (foundInGrocery) {
        console.log(`[${componentName} > getItemData] Found ID ${target_db_id} in groceryItems:`, foundInGrocery); // <-- LOG WHERE FOUND
        return foundInGrocery;
    }

    // 2. Check items added dynamically
    const foundInDynamic = dynamicProducts?.find(item => item && typeof (item.db_id ?? item.id) === 'number' && (item.db_id ?? item.id) === target_db_id);
    if (foundInDynamic) {
        console.log(`[${componentName} > getItemData] Found ID ${target_db_id} in dynamicProducts:`, foundInDynamic); // <-- LOG WHERE FOUND
        return foundInDynamic;
    }
        if (analysis) {
        for (const rec of analysis.recommendations) {
            // Check if it's one of the original items
            if (rec.original_item.db_id === target_db_id) {
                return { ...rec.original_item, item_name: rec.original_item.name };
            }

            // Check if it's one of the alternatives
            const altMatch = rec.alternatives?.find(a => ((a as any).db_id || (a as any).id) === target_db_id);
            if (altMatch) {
                // This correctly builds the full object so handleSend can find the product IDs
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
}, [groceryItems, analysis, dynamicProducts]);

  const cartEntries = useMemo(() =>
    Object.entries(selectedItems)
    .filter(([, { quantity }]) => quantity > 0)
    .map(([idStr, data]) => ({ db_id: Number(idStr), ...data }))
    // Add this filter line
    .filter(entry => !!getItemData(entry.db_id)), 
    [selectedItems, getItemData] // Now this is correct
  );

  const totalPotentialSavings = useMemo(() => {
    return Object.entries(selectedItems).reduce((total, [idStr, item]) => {
      const numericId = Number(idStr);
      const analysis = priceAnalysis[numericId];

      // Check if the item is flagged and has a valid median price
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

                  // --- THIS IS THE FIX ---
                  // Sanitize the Coles ID from your cart state to ensure it can be matched.
                  if (vendorFilter === 'coles' && itemVendorCode) {
                      itemVendorCode = itemVendorCode.split('_')[0];
                  }

                  if (itemVendorCode && failedVendorCodes.has(itemVendorCode)) {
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

          if (itemsForApi.length === 0) {
              toast.error("Could not find failed items in the cart.");
              setIsFindingReplacements(false);
              return;
          }
          // --- THIS IS THE CRUCIAL LOG WE NEED TO SEE ---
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
              item_name: alt.name, // The crucial mapping
              price: alt.price,
              vendor: alt.store,
              image_url: alt.image_url ?? undefined,
              woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined,
              coles_product_id: alt.store === 'coles' ? alt.product_id : undefined,
          }));

          onAddDynamicProducts(newProductsForContext); // Pass the correctly formatted products
          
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
      }
}, [vendorFilter, onAddDynamicProducts, cartEntries, getItemData, unavailableProductIds]);

  // --- NEW EFFECT --- This hook listens for the "reportFailedItems" message from the extension
  useEffect(() => {
    const handleExtensionMessages = (event: MessageEvent) => {
        const { action, ...data } = event.data;
        if (event.source !== window || !action) return;

        // --- CORRECTED LOGIC ---
        // Each 'if' statement is now separate, allowing each message type to be handled correctly.

        if (action === 'reportFailedItems') {
            const failedItems = data.items || [];
            console.log("[SideCart] Handling 'reportFailedItems' message with items:", failedItems);
            if (failedItems.length > 0) {
                failedItems.forEach(item => {
                    if(item.vendor_product_code) {
                        addUnavailableProductId(item.vendor_product_code);
                    }
                });
                findAlternativesForItems(failedItems);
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

            // --- THIS IS THE FIX ---
            // If the send was 100% successful (not partial), clear the cart.
            if (data.status === 'complete') {
                onClearAll();
            }
        }
    };

    window.addEventListener('message', handleExtensionMessages);
    return () => window.removeEventListener('message', handleExtensionMessages);
  }, [addUnavailableProductId, findAlternativesForItems, clearSuccessfulItems, onClearAll]); // <-- Add onClearAll
  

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

    // --- NOTE: returnUrl is now defined *inside* each platform's logic ---

    try {
        if (isIOS) {
            // --- 1. NATIVE iOS FLOW (RevenueCat) ---
            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) {
                localStorage.removeItem('isCheckingPayment');
                throw new Error("Purchase was cancelled or failed.");
            }
            // If successful, the IAP listener will handle toasts/redirects.
            setIsShowingCheckoutLoader(false);
            setIsRedirecting(false);

        } else if (isAndroid) {
            // --- 2. NATIVE ANDROID FLOW (Stripe + In-App Browser) ---
            
            // ✅ Set Android-specific returnUrl
            const returnUrl = `https://enjoycovered.com/payment-return`;

            let pageLoadedListener: any = null;
            let finishedListener: any = null;

            const cleanupListeners = () => {
                if (pageLoadedListener) pageLoadedListener.remove();
                if (finishedListener) finishedListener.remove();
            };
            
            pageLoadedListener = await Browser.addListener('browserPageLoaded', (info) => {
                console.log('In-app browser loaded URL:', info.url);

                if (info.url.startsWith(returnUrl)) {
                    cleanupListeners(); 
                
                    const url = new URL(info.url);
                    if (url.searchParams.get('session_id')) { // Stripe adds session_id on success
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
                // User closed the browser manually
                cleanupListeners();
                localStorage.removeItem('isCheckingPayment');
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
                body: JSON.stringify({ returnUrl: returnUrl }), // Sends the /payment-return URL
            });
            
            const data = await response.json();
            if (response.ok && data.url) {
                await Browser.open({ url: data.url });
                // The listeners will handle closing the loader
            } else {
                // If this fails, clean up listeners and throw
               cleanupListeners();
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        
        } else {
            // --- 3. WEB FLOW (Stripe Redirect) ---

           // ✅ Set Web-specific returnUrl
            const returnUrl = `https://enjoycovered.com/dashboard`;

            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
             if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
               method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: returnUrl }), // Sends the /dashboard URL
            });
            
             const data = await response.json();
           if (response.ok && data.url) {
                // Web redirect will trigger UserDataContext to reload on the dashboard
                window.location.href = data.url;
           } else {
                throw new Error(data.error || 'Failed to create a checkout session.');
         }
        }
    } catch (error: any) {
        // This is the safety net for all flows
        localStorage.removeItem('isCheckingPayment');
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

        // --- NEW: Filter out unavailable alternatives from the results ---
        if (resultData.recommendations) {
            // 1. For each recommendation, filter its list of alternatives
            resultData.recommendations.forEach((rec: RecommendationFromAnalysis) => {
                rec.alternatives = rec.alternatives.filter(alt => 
                    !unavailableProductIds.has(alt.product_id)
                );
            });
            // 2. Then, remove any top-level recommendation that no longer has any valid alternatives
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
    // On mobile web, we need to format items for the URL
    if (isMobileBrowser) {
        const itemsForUrl = filteredCartEntries.map(({ db_id, quantity }) => {
            const item = getItemData(db_id) as GroceryItem;
            if (!item || quantity <= 0) return null;
            
            const code = store === 'woolworths' ? item.woolworths_product_id : item.coles_product_id;
            if (!code) return null;
            
            return `${code}_${quantity}`;
        }).filter(Boolean) as string[];

        if (itemsForUrl.length === 0) {
            toast.error(`No items for ${store} to send.`);
            return;
        }

        // --- THIS IS THE FIX ---
        const cartUrl = store === 'woolworths'
            ? `https://www.woolworths.com.au/shop/add-items-to-cart?items=${itemsForUrl.join(',')}`
            : `https://www.coles.com.au/ext-cart?product_ids=${itemsForUrl.join('&product_ids=')}`; // Changed from .join(',')
        // --- END OF FIX ---
        
        toast.success(`Opening ${store} cart...`);
        window.open(cartUrl, '_blank');
        return;
    }

    // For the native app and desktop, we prepare items for the extension/native code
    const itemsToSend = filteredCartEntries.map(({ db_id, quantity }) => {
        const item = getItemData(db_id);
        if (!item) return null;
        let code: string | undefined | null = null;
        if ('woolworths_product_id' in item || 'coles_product_id' in item) {
            const gItem = item as GroceryItem;
            code = store === 'woolworths' ? gItem.woolworths_product_id : gItem.coles_product_id;
        } else if ('vendor_product_code' in item && 'store' in item) {
            const altItem = item as AlternativeFromAnalysis;
            if (altItem.store === store) code = altItem.vendor_product_code;
        }
        if (!code) return null;
        
        const sanitizedCode = typeof code === 'string' ? code.trim() : '';
        if (sanitizedCode.length === 0) return null;
        
        code = (store === 'coles' && sanitizedCode.includes('_')) ? sanitizedCode.split('_')[0] : sanitizedCode;
        return { vendor_product_code: code, quantity: quantity, item_name: item.item_name };

    }).filter((x): x is { vendor_product_code: string; quantity: number; item_name?: string } => x !== null);

    if (itemsToSend.length === 0) {
        toast.error(`No items for ${store} to send.`);
        return;
    }

    if (isNativeApp) {
        // Native app behavior is unchanged
        startGuidedSearch(store, itemsToSend);
    } else {
        // Desktop behavior is unchanged
        setPromptConfig({
            title: `Send to ${store.charAt(0).toUpperCase() + store.slice(1)}`,
            message: (<p>Sending <strong>{itemsToSend.length}</strong> items to {store.charAt(0).toUpperCase() + store.slice(1)}.</p>),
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
  // Call the original function to clear the items from the parent state
  onClearAll();

  // Reset all local analysis states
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
    handleSwap(replacement_db_id, originalItemDbId, original_item.price, quantityToSwap);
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
          onQuantityChange(originalDbId, -quantityToSwap, originalCartItem.price);
          onQuantityChange(bestAlternative.db_id, quantityToSwap, bestAlternative.price);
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
  
  const ProductCard = ({ id: db_id_str, sel, onShowHistory }: { 
    id: string, 
    sel: SelectedItem, 
    onShowHistory: (id: number, name: string) => void 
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
      
      <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className={`p-4 rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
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
                  Price may drop to ~<span className="font-semibold">${analysisResult.medianPrice.toFixed(2)}</span> around <span className="font-semibold">{analysisResult.predictedDate}</span>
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
    );
  };
  
  
  const AxisSelector = () => (
    <div className={`p-4 border-t ${isDark ? 'bg-gray-850 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
      <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Analysis Focus</h4>
      {isTrialUser && <CreditsDisplay creditCount={recommendationCredits} featureName="Smart Recommendations" icon="recommendation" />}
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
          {isMobileApp && (
        <FailedItemsOverlay
            show={isFailedItemsOverlayVisible}
            recommendations={failedItemRecommendations}
            onClose={() => setIsFailedItemsOverlayVisible(false)}
            onSwap={handleSwapAndClear}
            isDark={isDark}
        />
      )}

    {(isMobileApp || isMobileBrowser) && (
        <RecommendationsOverlay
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

<SendStatusFooter
    status={injectionStatus}
    store={vendorFilter}
    canSend={vendorFilter !== 'all' && vendorTabs.includes(vendorFilter)}
    extensionInstalled={extensionInstalled}
    isMobileBrowser={isMobileBrowser} // <-- ADD THIS LINE
    onSend={() => handleSend(vendorFilter as Exclude<Vendor, 'all'>)}
    onClick={handleClearAndReset} 
    onReset={() => setInjectionStatus({ status: 'idle' })}
/>
      <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeClick}
        isTrialEnded={isTrialEnded}
        isRedirecting={isRedirecting}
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
            
            {/* This flex container holds all side panels for desktop */}
            <motion.div
              key="side-cart-panels"
              className="fixed top-0 right-0 bottom-0 flex z-50"
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              {/* Renders the Failed Items panel ONLY on desktop */}
              {!isMobileApp && (
                <FailedItemsOverlay
                  show={isFailedItemsOverlayVisible}
                  recommendations={failedItemRecommendations}
                  onClose={() => setIsFailedItemsOverlayVisible(false)}
                  onSwap={handleSwapAndClear}
                  isDark={isDark}
                  isPanel={true} // This prop ensures it renders as a panel
                />
              )}
              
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
                        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 flex items-center gap-3">
                          <AlertTriangleIcon className="w-5 h-5 text-amber-500 flex-shrink-0" />
                          <p className="text-sm text-amber-100 dark:text-amber-900">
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
                      return (<ProductCard 
                                key={`cart-item-${db_id}`} 
                                id={String(db_id)} 
                                sel={selData as SelectedItem} 
                                onShowHistory={onShowHistory} // <-- ADD THIS LINE
                             />);
                    })}
                  </AnimatePresence>
                    </div>
                  )}
                </div>
                {/* --- NEW CONDITIONAL FOOTER AREA --- */}
<div className="mt-auto">
    <div className="p-4 border-t space-y-3 bg-white dark:bg-gray-850 dark:border-gray-700">
        
        {/* Conditionally rendered Analysis Options and Credits */}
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

        {/* "Show Recommendations" button appears after analysis */}
        {analysis && !isRecsPanelVisible && (
          <button onClick={() => setIsRecsPanelVisible(true)} className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-gradient-to-r from-blue-500 to-cyan-500">
            Show Recommendations
          </button>
        )}

        {/* Credits and Go Premium button for Trial Users */}
        {isTrialUser && (
          <div className="flex items-center justify-between text-xs px-1">
            <p className="text-gray-600 dark:text-gray-400">
              You have <span className="font-bold text-indigo-600 dark:text-indigo-400">{recommendationCredits} Smart credit{recommendationCredits !== 1 ? 's' : ''}</span> left (resets daily).
            </p>
            <button onClick={() => setShowUpgradePopup(true)} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">Go Premium</button>
          </div>
        )}

        {/* Main Action Buttons */}
        <div className="flex items-center gap-2">
            <button 
                onClick={handleAnalyze} 
                disabled={visibleEntries.length === 0 || analysisLoading} 
                className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {analysisLoading ? 'Analyzing...' : (analysis ? 'Re-analyze' : 'Get Smart Recommendations')}
            </button>
            <button
                onClick={() => setIsAnalysisOptionsVisible(p => !p)}
                className={`flex-shrink-0 p-3 rounded-xl transition-colors ${isAnalysisOptionsVisible ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300' : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                title="Analysis Options"
            >
                <Settings size={20} />
            </button>
        </div>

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

