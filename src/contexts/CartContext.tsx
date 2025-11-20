
"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { supabase } from "@/lib/supabaseClient";
import { toast } from 'react-hot-toast';

// --- (All type imports remain the same) ---
import type {
    GroceryItem as PageGroceryItem,
    SelectedItem as PageSelectedItem
} from "@/app/smart_groceries/page";
import type {
    Vendor as AppVendor,
    ShopProduct as ContextShopProduct
} from "@/app/smart_groceries/ShopProductsSection";

import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { calculateMedian, predictNextDropDate } from '@/lib/utils';


export type SelectedItem = PageSelectedItem;
export type GroceryItem = PageGroceryItem;
export type ShopProduct = ContextShopProduct;
export type Vendor = AppVendor;

export interface PriceAnalysis {
  isPriceHigh: boolean;
  medianPrice: number;
  predictedDate?: string;
}

// --- (Interface remains the same) ---
interface CartContextType {
  selectedItems: Record<number, SelectedItem>;
  setSelectedItems: React.Dispatch<React.SetStateAction<Record<number, SelectedItem>>>;
  allProductsForCart: GroceryItem[];
  cartOpen: boolean;
  toggleCart: () => void;
  vendorFilter: Vendor;
  setVendorFilter: (v: Vendor) => void;
  sendToStore: (
    store: Exclude<Vendor, "all">,
    items: { vendor_product_code: string; quantity: number, item_name?: string }[]
  ) => void;
  sendToBoth: (items: { vendor_product_code: string; quantity: number }[]) => void;
  shopProductsByVendor: { woolworths: ShopProduct[]; coles: ShopProduct[] };
  handleShopProductsUpdate: (items: ShopProduct[], vendor: Vendor) => void;
  handleQuantityChange: (id: number, change: number, price: number, wasPrice?: number, itemName?: string) => void; // <-- Add itemName  handleSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void; 
  clearAll: () => void;
  setPredictedItemsInContext: (items: GroceryItem[]) => void;
  setOrderedItemsInContext: (items: GroceryItem[]) => void;
  addDynamicProducts: (newProducts: GroceryItem[]) => void;
  dynamicProducts: GroceryItem[]; 
  loginRequest: { store: 'woolworths' | 'coles' } | null;
  clearLoginRequest: () => void;
  isGuidedSearchActive: boolean;
  guidedItems: any[];
  currentGuidedItemIndex: number;
  startGuidedSearch: (store: Exclude<Vendor, "all">, items: any[]) => void;
  nextGuidedItem: () => void;
  endGuidedSearch: () => void;
  currentSessionSavings: number; 
  totalLifetimeSavings: number; 
  priceAnalysis: Record<number, PriceAnalysis>;
  logSavingEvent: (
    type: 'item_on_sale' | 'price_comparison_swap' | 'recommendation_swap' | 'session_total', 
    itemId: number | null, 
    originalPrice: number | null, 
    savedPrice: number | null, 
    quantity: number | null, 
    amountSaved: number, 
    sessionId?: string 
  ) => Promise<void>; 
  adjustCurrentSessionSavings: (amount: number) => void;
  addUnavailableProductId: (productId: string) => void;
  unavailableProductIds: Set<string>;
  clearSuccessfulItems: (failedItems: any[], allGroceryItems: GroceryItem[]) => void;
  handleSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  // --- (All state hooks remain the same) ---
  const isMobileApp = useIsMobileApp();
  const [retryAction, setRetryAction] = useState<{ store: Exclude<Vendor, "all">; items: any[] } | null>(null);
  const [userId, setUserId] = useState<string>("");
  const [predicted, setPredicted] = useState<GroceryItem[]>([]);
  const [ordered, setOrdered] = useState<GroceryItem[]>([]);
  const [dynamicProducts, setDynamicProducts] = useState<GroceryItem[]>([]);
  const [shopProductsByVendor, setShopProductsByVendor] = useState<{ woolworths: ShopProduct[]; coles: ShopProduct[] }>({ woolworths: [], coles: [] });
  const [selectedItems, setSelectedItems] = useState<Record<number, SelectedItem>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [vendorFilter, setVendorFilter] = useState<Vendor>("all");
  const [loginRequest, setLoginRequest] = useState<{ store: 'woolworths' | 'coles' } | null>(null);
  const [isGuidedSearchActive, setIsGuidedSearchActive] = useState(false);
  const [guidedItems, setGuidedItems] = useState<any[]>([]);
  const [currentGuidedItemIndex, setCurrentGuidedItemIndex] = useState(0);
  const [guidedStore, setGuidedStore] = useState<Exclude<Vendor, "all">>('woolworths');
  const [currentSessionSavings, setCurrentSessionSavings] = useState<number>(0);
  const [totalLifetimeSavings, setTotalLifetimeSavings] = useState<number>(0);
  const [unavailableProductIds, setUnavailableProductIds] = useState<Set<string>>(new Set());
  const [priceAnalysis, setPriceAnalysis] = useState<Record<number, PriceAnalysis>>({});

// In CartContext.tsx

const allProductsForCart: GroceryItem[] = useMemo(() => {
    // 1. Map ShopProducts to GroceryItem format, adding fallbacks
    const shopItemsAsGroceryItems: GroceryItem[] = Object.values(shopProductsByVendor).flat().map((p: ShopProduct): GroceryItem | null => {
        if (typeof p.db_id !== 'number') return null;
        const price = typeof p.price === 'number' ? p.price : 0;
        return {
            id: p.db_id,
            db_id: p.db_id,
            // --- FIX: Add fallback name during mapping ---
            item_name: p.product_name || 'Unnamed Shop Product',
            price,
            category: p.category_path ?? 'Shop',
            image_url: p.image_url ?? undefined,
            woolworths_product_id: p.vendor === 'woolworths' ? p.id : undefined,
            coles_product_id: p.vendor === 'coles' ? p.id : undefined,
            vendor: p.vendor,
            prices: {
                woolworths: p.vendor === 'woolworths' ? [{ price, source: 'woolworths' as const }] : [],
                coles: p.vendor === 'coles' ? [{ price, source: 'coles' as const }] : []
            },
            was_price: p.was_price ?? undefined,
            // Ensure size and other potential fields are mapped if needed
            size: p.size ?? undefined,
        };
    }).filter((item): item is GroceryItem => item !== null);

    // 2. Combine all product sources
    const allSources = [
        ...shopItemsAsGroceryItems,
        ...dynamicProducts,
        ...predicted,
        ...ordered
    ];

    // 3. Deduplicate, prioritizing items with names
    const uniqueMap = new Map<number, GroceryItem>();

    for (const item of allSources) {
        // Use db_id if present, otherwise fall back to id
        const canonicalId = item.db_id ?? item.id;

        // Ensure we have a valid numeric ID
        if (canonicalId && typeof canonicalId === 'number') {
            const existingItem = uniqueMap.get(canonicalId);

            if (!existingItem) {
                // If no item with this ID exists yet, add the current item
                uniqueMap.set(canonicalId, item);
            } else {
                // If an item with this ID already exists, check if we should replace it
                const existingHasName = existingItem.item_name && existingItem.item_name !== 'Unnamed Shop Product' && existingItem.item_name !== 'Unnamed Special';
                const currentHasName = item.item_name && item.item_name !== 'Unnamed Shop Product' && item.item_name !== 'Unnamed Special';

                if (!existingHasName && currentHasName) {
                    uniqueMap.set(canonicalId, item);
                }
                // --- Optional: Add logging for conflicting names ---
                 else if (existingHasName && currentHasName && existingItem.item_name !== item.item_name) {
                     console.warn(
                         `[DEBUG] ID Collision Detected in CartContext for ID: ${canonicalId}. Keeping existing item.`,
                         `\n  - Existing Item: "${existingItem.item_name}"`,
                         `\n  - Conflicting Item: "${item.item_name}"`
                     );
                 }
            }
        } else {
             console.warn("[DEBUG] Item skipped in CartContext deduplication due to missing/invalid ID:", item);
        }
    }

    // 4. Return the unique items as an array
    return Array.from(uniqueMap.values());

}, [predicted, ordered, shopProductsByVendor, dynamicProducts]); // Dependencies

  // --- (All useEffects remain the same) ---
  useEffect(() => {
    const handleExtensionMessages = (event: MessageEvent) => {
        if (event.source !== window || !event.data?.action) { return; }
        if (event.data.action === "invoiceSaved") {
            if (event.data.status === "success") {
                const itemsSaved = event.data.data?.itemsSaved || 0;
                toast.success(`Order confirmed! ${itemsSaved} items saved to your history.`);
            } else {
                toast.error(`Order confirmation failed: ${event.data.message}`);
            }
        }
    };
    window.addEventListener("message", handleExtensionMessages);
    return () => { window.removeEventListener("message", handleExtensionMessages); };
  }, []);
  
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange( (event, session) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
            const token = session?.access_token;
            if (token) { window.postMessage({ action: 'setAuthToken', token: token }, "*"); }
        } else if (event === 'SIGNED_OUT') {
            window.postMessage({ action: 'clearAuthToken' }, "*");
        }
    });
    return () => { authListener.subscription.unsubscribe(); };
  }, []);
  const logSavingEvent = useCallback(async (
    type: 'item_on_sale' | 'price_comparison_swap' | 'recommendation_swap' | 'session_total', 
    itemId: number | null, 
    originalPrice: number | null, 
    savedPrice: number | null, 
    quantity: number | null, 
    amountSaved: number, 
    sessionId?: string
  ) => {
    if (!userId) { return; }
    if (amountSaved <= 0 && type !== 'session_total') return; 
    try {
      const { error } = await supabase.from('user_savings').insert({
          user_id: userId, session_id: sessionId, amount_saved: amountSaved, event_type: type,
          item_id: itemId, original_price: originalPrice, saved_price: savedPrice, quantity: quantity, 
        });
      if (error) { console.error("Error logging saving event:", error.message); } 
      else { if (type === 'session_total') { setTotalLifetimeSavings(prev => prev + amountSaved); } }
    } catch (e) { console.error("Exception logging saving event:", e); }
  }, [userId]);


    useEffect(() => {
  }, [dynamicProducts]);


  const analyzePrice = useCallback(async (itemId: number, currentPrice: number) => {
    if (priceAnalysis[itemId]) return; // Don't re-analyze
    console.log(`[DEBUG A] Starting analysis for item: ${itemId}`);

    try {
        const itemDetails = allProductsForCart.find(p => p.id === itemId);
        if (!itemDetails) return;
        const vendorProductId = itemDetails.woolworths_product_id || itemDetails.coles_product_id;
        const store = itemDetails.woolworths_product_id ? 'woolworths' : 'coles';
        if (!vendorProductId || !store) return;
        const { data: productData, error: lookupError } = await supabase.from('grocery_products').select('id').eq('product_id', vendorProductId).eq('store', store).limit(1).single();
        if (lookupError || !productData) return;
        const finalProductId = productData.id;

        const { data: historyData, error } = await supabase.rpc('get_price_history_for_product', {
            p_product_id: finalProductId
        });

        if (error) {
            console.error("Error fetching price history:", error.message);
            return;
        }

        // --- ADD THESE DEBUG LOGS ---
        console.log("[DATE DEBUG 1] Raw history data from RPC:", historyData);

        if (historyData && historyData.length > 0) {
            const prices = historyData.map(entry => entry.price);
            const dates = historyData.map(entry => entry.recorded_at);
            console.log("[DATE DEBUG 2] Extracted dates array:", dates);

            const medianPrice = calculateMedian(prices);
            const predictedDate = predictNextDropDate(dates);
            console.log("[DATE DEBUG 3] Final predicted date:", predictedDate);
            // --- END DEBUG LOGS ---

            if (currentPrice > medianPrice * 1.10) {
                setPriceAnalysis(prev => ({
                    ...prev,
                    [itemId]: { isPriceHigh: true, medianPrice: medianPrice, predictedDate: predictedDate }
                }));
            }
        } else {
             console.log("[DATE DEBUG 1] No history data was returned from the RPC.");
        }
    } catch (e) {
        console.error("Exception during price analysis:", e);
    }
  }, [priceAnalysis, allProductsForCart]);

  useEffect(() => {
    const fetchTotalSavings = async () => {
      if (!userId) return;
      try {
        const { data, error } = await supabase.from('user_savings').select('amount_saved').eq('user_id', userId);
        if (error) { return; }
        const sum = data.reduce((acc, current) => acc + current.amount_saved, 0);
        setTotalLifetimeSavings(sum);
      } catch (e) { console.error("Exception fetching total lifetime savings:", e); }
    };
    fetchTotalSavings();
  }, [userId]);
  const startGuidedSearch = (store: Exclude<Vendor, "all">, items: any[]) => {
    const itemsWithName = items.filter(item => item.quantity > 0 && item.item_name);
    if (itemsWithName.length > 0) {
      setGuidedItems(itemsWithName);
      setGuidedStore(store);
      setCurrentGuidedItemIndex(0);
      setIsGuidedSearchActive(true);
    } else {
      toast.error("No items with names to send.");
    }
  };
  const nextGuidedItem = () => { setCurrentGuidedItemIndex(prevIndex => prevIndex + 1); };
  const endGuidedSearch = () => {
    setIsGuidedSearchActive(false);
    setGuidedItems([]);
    setCurrentGuidedItemIndex(0);
  };

  // --- MODIFIED: PERSISTENCE LOGIC ---
  useEffect(() => {
    const fetchUserSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUserId(session?.user?.id ?? "");
    };
    fetchUserSession();
    
    // Load static shop products (already persisted)
    const savedShopProducts = localStorage.getItem("myApp_shopProducts");
    if (savedShopProducts) try { setShopProductsByVendor(JSON.parse(savedShopProducts)); } catch {}
    
    // Load selected items (cart IDs/Quantities)
    const savedCartItems = localStorage.getItem("myApp_selectedItems");
    if (savedCartItems) try { setSelectedItems(JSON.parse(savedCartItems)); } catch {}

    // --- ⭐️ FIX: RESTORE DYNAMIC PRODUCTS ---
    // This restores the product details for items found via search/recommendations
    const savedDynamic = localStorage.getItem("myApp_dynamicProducts");
    if (savedDynamic) {
        try {
            const parsed = JSON.parse(savedDynamic);
            if (Array.isArray(parsed)) {
                setDynamicProducts(parsed);
            }
        } catch (e) {
            console.error("Failed to restore dynamic products:", e);
        }
    }
  }, []);

  // Save state changes
  useEffect(() => { localStorage.setItem("myApp_shopProducts", JSON.stringify(shopProductsByVendor)); }, [shopProductsByVendor]);
  useEffect(() => { localStorage.setItem("myApp_selectedItems", JSON.stringify(selectedItems)); }, [selectedItems]);

  // --- ⭐️ FIX: SAVE DYNAMIC PRODUCTS ---
  // Save details ONLY for items currently in the cart to avoid bloating storage
  useEffect(() => {
      const cartItemIds = new Set(Object.keys(selectedItems).map(Number));
      const productsToSave = dynamicProducts.filter(p => {
          const id = p.db_id ?? p.id;
          return id && cartItemIds.has(id);
      });
      localStorage.setItem("myApp_dynamicProducts", JSON.stringify(productsToSave));
  }, [dynamicProducts, selectedItems]);

  // --- END OF MODIFICATIONS ---


const sendToStore = useCallback(
    async (store: Exclude<Vendor, "all">, items: { vendor_product_code: string; quantity: number, item_name?: string }[]) => {
      const capitalizedStore = store.charAt(0).toUpperCase() + store.slice(1);
      const itemsWithQuantity = items.filter(item => item.quantity > 0 && item.item_name);
      if (itemsWithQuantity.length === 0) { toast.error(`No items with names to send to ${capitalizedStore}.`); return; }
      if (currentSessionSavings > 0) {
          logSavingEvent('session_total', null, null, null, null, currentSessionSavings, `session_${Date.now()}`);
          setCurrentSessionSavings(0);
      }
      if (!isMobileApp || !Capacitor.isNativePlatform()) { window.postMessage({ action: `sendTo${capitalizedStore}`, items: itemsWithQuantity }, "*"); return; }
      toast.loading(`Taking you to ${capitalizedStore}...`);
      let navigationUrl = '';
      if (store === 'woolworths') {
        const searchTerms = itemsWithQuantity.map(item => `searchTerm=${encodeURIComponent(item.item_name!)}`).join('&');
        navigationUrl = `https://www.woolworths.com.au/shop/search/products?${searchTerms}`;
      } else if (store === 'coles') {
        const searchTerms = encodeURIComponent(itemsWithQuantity.map(item => item.item_name!).join(' '));
        navigationUrl = `https://www.coles.com.au/search?q=${searchTerms}`;
      }
      if (navigationUrl) { await Browser.open({ url: navigationUrl }); toast.dismiss(); } 
      else { toast.error("Could not generate a search URL for the selected store."); }
    },
    [isMobileApp, currentSessionSavings, logSavingEvent]
  ); 
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      const listenerPromise = Browser.addListener('browserFinished', () => {
        if (retryAction) {
          toast.success("Login complete! Resending your cart...");
          sendToStore(retryAction.store, retryAction.items);
          setRetryAction(null);
        }
      });
      return () => { listenerPromise.then(listener => listener.remove()); };
    }
  }, [retryAction, sendToStore]);

  const clearLoginRequest = () => setLoginRequest(null);
  const toggleCart = useCallback(() => setCartOpen(prev => !prev), []);

  const handleShopProductsUpdate = useCallback((newItems: ShopProduct[], vendor: Vendor) => { 
    if (!vendor || (vendor !== 'woolworths' && vendor !== 'coles')) return; 
    setShopProductsByVendor(currentData => { 
        const itemsMap = new Map<number, ShopProduct>((currentData[vendor] || []).map(item => [item.db_id, item])); 
        newItems.forEach(newItem => { if (newItem?.db_id) itemsMap.set(newItem.db_id, newItem); }); 
        return { ...currentData, [vendor]: Array.from(itemsMap.values()) }; 
    }); 
  }, []);

const addDynamicProducts = useCallback((newProducts: GroceryItem[]) => {
    console.log('[CartContext > addDynamicProducts] Received new products:', newProducts); // Log 1: Received

    if (!newProducts || newProducts.length === 0) {
        console.log('[CartContext > addDynamicProducts] No products received or empty array, skipping update.'); // Log 2: Skipped
        return;
    }

    setDynamicProducts(current => {
        console.log('[CartContext > addDynamicProducts > setState] Current dynamicProducts BEFORE update:', current); // Log 3: Before Update

        // Use db_id first, fallback to id for the map key
        const productMap = new Map(current.map(p => [(p.db_id ?? p.id), p]));

        newProducts.forEach(p => {
            // Use db_id first, fallback to id when setting
            const id = p.db_id ?? p.id;
            if (id && typeof id === 'number') { // Ensure ID is valid
                productMap.set(id, p);
            } else {
                 console.warn("[CartContext > addDynamicProducts > setState] Skipping product due to missing/invalid ID:", p);
            }
        });

        // --- CORRECTED PLACEMENT ---
        // This variable only exists inside this function scope
        const updatedProducts = Array.from(productMap.values());
        console.log('[CartContext > addDynamicProducts > setState] New dynamicProducts state calculated AFTER update:', updatedProducts); // Log 4: After Update (Inside setState)
        // --- END CORRECTION ---

        return updatedProducts; // Return the new state
    });
}, []);
  
    const addUnavailableProductId = useCallback((productId: string) => {
        if (!productId) return;
        setUnavailableProductIds(prevSet => {
            if (prevSet.has(productId)) {
                return prevSet; // No change needed
            }
            const newSet = new Set(prevSet);
            newSet.add(productId);
            console.log('[CartContext] Added to unavailable list:', productId, 'New list:', Array.from(newSet));
            return newSet;
        });
    }, []);


    useEffect(() => {
    if (Object.keys(priceAnalysis).length > 0) {
        console.log('[DEBUG 5] priceAnalysis state has been updated:', priceAnalysis);
    }
  }, [priceAnalysis]);

  const handleQuantityChange = useCallback((canonicalId: number, change: number, price: number, wasPrice?: number, itemName?: string) => {
    if (typeof canonicalId !== 'number' || isNaN(canonicalId)) return;
    
    setSelectedItems(prevItems => {
        const currentItem = prevItems[canonicalId];
        const currentQuantity = currentItem?.quantity || 0;
        const newQuantity = Math.max(0, currentQuantity + change);

        // --- TRIGGER ANALYSIS: If item is being added for the first time ---
        if (!currentItem && newQuantity > 0) {
            analyzePrice(canonicalId, price);
        }
        
        if (newQuantity === 0) {
            const { [canonicalId]: _, ...rest } = prevItems;
            // Also clean up analysis state
            setPriceAnalysis(prevAnalysis => {
                const { [canonicalId]: __, ...restAnalysis } = prevAnalysis;
                return restAnalysis;
            });
            return rest;
        }
       if (!currentItem && newQuantity > 0 && !itemName) {
           console.warn(`[CartContext] Adding item ID ${canonicalId} without itemName provided directly to handleQuantityChange.`);
       }
        return { ...prevItems, [canonicalId]: { quantity: newQuantity, price: price } };
    });

    if (wasPrice && wasPrice > price) {
        const savingPerUnit = wasPrice - price;
        const savingChangeForThisAction = savingPerUnit * change;
        setCurrentSessionSavings(prevSavings => prevSavings + savingChangeForThisAction);
    }
  }, [analyzePrice, setCurrentSessionSavings]); // <-- Add analyzePrice dependency

  // FIX: Replace the existing handleSwap with this more robust version
const handleSwap = useCallback((originalId: number, replacementId: number, replacementPrice: number, quantity: number) => {
    console.log(
      `%c[CartContext] handleSwap`,
      "color: blue; font-weight: bold;",
      {
        originalId,
        replacementId,
        replacementPrice,
        quantity,
      }
    );

    setSelectedItems(prevItems => {
        console.log(`[CartContext] handleSwap > update (before):`, { ...prevItems });
        
        // Create a mutable copy of the previous items
        const newItems = { ...prevItems };

        // Remove the original item if it exists
        if (newItems[originalId]) {
            delete newItems[originalId];
        } else {
            console.warn(`[CartContext] handleSwap: Original ID ${originalId} was not in the cart to begin with.`);
        }

        // Add the new item with the correct quantity and price
        newItems[replacementId] = {
            quantity: quantity,
            price: replacementPrice
        };
        
        console.log(`[CartContext] handleSwap > update (after):`, { ...newItems });
        return newItems;
    });
  }, [setSelectedItems]);


  const adjustCurrentSessionSavings = useCallback((amount: number) => {
    setCurrentSessionSavings(prev => prev + amount);
  }, [setCurrentSessionSavings]);

  const clearAll = useCallback(() => {
    setSelectedItems({});
    setCurrentSessionSavings(0); 
  }, [setSelectedItems, setCurrentSessionSavings]);

  const sendToBoth = useCallback((items: { vendor_product_code: string, quantity: number }[]) => { 
    if (isMobileApp && Capacitor.isNativePlatform()) { 
        toast.error("Sending to both stores at once is not currently supported on mobile."); 
    } else { 
        window.postMessage({ action: "sendToWoolworths", items }, "*"); 
        window.postMessage({ action: "sendToColes", items }, "*"); 
    } 
  }, [isMobileApp]);

  const setPredictedItemsInContext = useCallback((items: GroceryItem[]) => setPredicted(items), []);
  const setOrderedItemsInContext = useCallback((items: GroceryItem[]) => setOrdered(items), []);


// In CartContext.tsx

const clearSuccessfulItems = useCallback((failedItems: any[], allGroceryItems: GroceryItem[]) => {
    const failedItemIds = new Set(failedItems.map(item => {
        // FIX 4: Add ?. to allGroceryItems
        const found = allGroceryItems?.find(g => {
            if (!g || !item.vendor_product_code) return false;
            // --- THIS IS THE FIX ---
            // We compare both IDs as strings to avoid type mismatches.
            return String(g.woolworths_product_id) === String(item.vendor_product_code) ||
                   String(g.coles_product_id) === String(item.vendor_product_code);
        });
        return found ? found.id : null;
    }).filter(Boolean));

    setSelectedItems(prevItems => {
        const newSelectedItems: Record<number, SelectedItem> = {};
        for (const id of failedItemIds) {
            const numId = Number(id);
            if (prevItems[numId]) {
                newSelectedItems[numId] = prevItems[numId];
            }
        }
        return newSelectedItems;
    });
}, []);

// Then, add the new function to the context value
const value = {
    // ...your existing values
    clearSuccessfulItems,
};

  return (
    <CartContext.Provider value={{
      selectedItems, setSelectedItems, allProductsForCart, cartOpen, toggleCart,
      vendorFilter, setVendorFilter, sendToStore, sendToBoth,
      shopProductsByVendor, handleShopProductsUpdate,
      handleQuantityChange, 
      handleSwap,
      clearAll,
      setPredictedItemsInContext, setOrderedItemsInContext, addDynamicProducts, dynamicProducts,
      loginRequest, clearLoginRequest, isGuidedSearchActive,
      guidedItems,
      currentGuidedItemIndex,
      startGuidedSearch,
      nextGuidedItem,
      endGuidedSearch,
      currentSessionSavings, 
      totalLifetimeSavings, 
      logSavingEvent,
      adjustCurrentSessionSavings,
      addUnavailableProductId,  
      unavailableProductIds,
      clearSuccessfulItems,
      priceAnalysis,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
