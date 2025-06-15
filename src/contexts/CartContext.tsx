// CartContext.tsx
"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { supabase } from "@/lib/supabaseClient"; // Ensure this path is correct
// Ensure these type imports point to your canonical definitions
// GroceryItem.id should be the numeric db_id
// GroceryItem.price should be a number
import type { 
    GroceryItem as PageGroceryItem, 
    SelectedItem as PageSelectedItem 
} from "@/app/smart_groceries/page"; // Adjust path if needed
import type { 
    Vendor as AppVendor,
    ShopProduct as ContextShopProduct 
} from "@/app/smart_groceries/ShopProductsSection"; // Adjust path if needed

export type SelectedItem = PageSelectedItem;
export type GroceryItem = PageGroceryItem; 
export type ShopProduct = ContextShopProduct; 
export type Vendor = AppVendor; 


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
    items: { vendor_product_code: string; quantity: number }[]
  ) => void;
  sendToBoth: (items: { vendor_product_code: string; quantity: number }[]) => void;
  shopProductsByVendor: { woolworths: ShopProduct[]; coles: ShopProduct[] }; 
  handleShopProductsUpdate: (items: ShopProduct[], vendor: Vendor) => void;
  handleQuantityChange: (id: number, change: number, price: number) => void; 
  clearAll: () => void; 
  setPredictedItemsInContext: (items: GroceryItem[]) => void;
  setOrderedItemsInContext: (items: GroceryItem[]) => void;
  addDynamicProducts: (newProducts: GroceryItem[]) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [userId, setUserId] = useState<string>("");
  useEffect(() => {
    const fetchUserSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUserId(session?.user?.id ?? "");
    };
    fetchUserSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? "");
    });
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // State for predicted and ordered items, to be set by page.tsx via context setters
  const [predicted, setPredicted] = useState<GroceryItem[]>([]);
  const [ordered, setOrdered] = useState<GroceryItem[]>([]);
  const [dynamicProducts, setDynamicProducts] = useState<GroceryItem[]>([]);

  const [shopProductsByVendor, setShopProductsByVendor] = useState<{
    woolworths: ShopProduct[];
    coles: ShopProduct[];
  }>({ woolworths: [], coles: [] });

  // Load shopProductsByVendor from localStorage on initial mount
  useEffect(() => {
    const savedShopProducts = localStorage.getItem("myApp_shopProducts");
    if (savedShopProducts) {
      try {
        const parsed = JSON.parse(savedShopProducts);
        // Basic validation for the parsed structure
        if (parsed && typeof parsed === 'object' && 
            (('woolworths' in parsed && Array.isArray(parsed.woolworths)) || 
             ('coles' in parsed && Array.isArray(parsed.coles))) ) {
             setShopProductsByVendor(parsed);
        } else {
            console.warn("Parsed shopProducts from localStorage is not in the expected format, resetting.");
            setShopProductsByVendor({ woolworths: [], coles: [] }); // Reset to default if format is wrong
        }
      } catch (e) { 
        console.error("Failed to parse shop products from localStorage", e);
        setShopProductsByVendor({ woolworths: [], coles: [] }); // Reset on error
      }
    }
  }, []);

  // Persist shopProductsByVendor to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("myApp_shopProducts", JSON.stringify(shopProductsByVendor));
  }, [shopProductsByVendor]);

  const [selectedItems, setSelectedItems] = useState<Record<number, SelectedItem>>({});
  // Load selectedItems from localStorage on initial mount
  useEffect(() => {
    const savedCartItems = localStorage.getItem("myApp_selectedItems");
    if (savedCartItems) {
      try {
        const parsedItems = JSON.parse(savedCartItems);
        if (typeof parsedItems === 'object' && parsedItems !== null) {
            const validatedItems: Record<number, SelectedItem> = {};
            for (const key in parsedItems) {
                if (Object.prototype.hasOwnProperty.call(parsedItems, key)) {
                    const item = parsedItems[key];
                    const numKey = Number(key);
                    // Validate item structure before adding
                    if (item && typeof item.quantity === 'number' && typeof item.price === 'number' &&
                        !isNaN(item.quantity) && !isNaN(item.price) && !isNaN(numKey)) {
                        validatedItems[numKey] = {
                            quantity: Math.max(0, Math.floor(item.quantity)), // Ensure non-negative integer
                            price: item.price
                        };
                    } else {
                        console.warn(`[CartContext] Invalid item structure in localStorage for key ${key}:`, item);
                    }
                }
            }
            setSelectedItems(validatedItems);
        } else {
            setSelectedItems({}); // Reset if parsed data is not an object
        }
      } catch (e) {
        console.error("Failed to parse selected items from localStorage", e);
        setSelectedItems({}); // Reset on error
      }
    }
  }, []); // The empty dependency array ensures this runs only once on mount

  // Persist selectedItems to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("myApp_selectedItems", JSON.stringify(selectedItems));
  }, [selectedItems]);

  // Accumulate shop products instead of replacing them
  const handleShopProductsUpdate = useCallback((newItems: ShopProduct[], vendor: Vendor) => {
    if (!vendor || (vendor !== 'woolworths' && vendor !== 'coles')) {
        console.error("[CartContext] handleShopProductsUpdate called with invalid vendor:", vendor);
        return;
    }
    console.log(`[CartContext] handleShopProductsUpdate for ${vendor}. Received ${newItems.length} new items.`);
    setShopProductsByVendor(currentData => {
      const existingVendorItems = currentData[vendor] || [];
      const itemsMap = new Map<number, ShopProduct>();

      // Add existing items for this vendor to the map
      existingVendorItems.forEach(item => {
        if (item && typeof item.db_id === 'number') {
          itemsMap.set(item.db_id, item);
        }
      });

      // Add or update with new items for this vendor
      newItems.forEach(newItem => {
        if (newItem && typeof newItem.db_id === 'number') {
          itemsMap.set(newItem.db_id, newItem); // Replaces if key exists, effectively updating
        } else {
          console.warn("[CartContext] Shop item received without valid db_id:", newItem);
        }
      });

      const updatedVendorItemsList = Array.from(itemsMap.values());
      console.log(`[CartContext] ${vendor} products updated. Total unique for ${vendor}: ${updatedVendorItemsList.length}`);
      
      return {
        ...currentData,
        [vendor]: updatedVendorItemsList,
      };
    });
  }, []); // setShopProductsByVendor is stable

  const addDynamicProducts = useCallback((newProducts: GroceryItem[]) => {
    if (!newProducts || newProducts.length === 0) return;
    
    setDynamicProducts(currentDynamicProducts => {
      const productMap = new Map(currentDynamicProducts.map(p => [p.id, p]));
      newProducts.forEach(product => {
        if (!productMap.has(product.id)) {
          productMap.set(product.id, product);
        }
      });
      const updatedList = Array.from(productMap.values());
      console.log(`[CartContext] Added ${updatedList.length - currentDynamicProducts.length} new dynamic products. Total: ${updatedList.length}`);
      return updatedList;
    });
  }, []);


const allProductsForCart: GroceryItem[] = useMemo(() => {
    const shopItemsAsGroceryItems: GroceryItem[] = 
      Object.values(shopProductsByVendor).flat()
      // ... mapping logic remains the same
      .map((p: ShopProduct): GroceryItem | null => {
          if (typeof p.db_id !== 'number') return null;
          const price = typeof p.price === 'number' ? p.price : 0;
          const woolworthsPriceEntry = p.vendor === 'woolworths' ? [{ price, source: 'woolworths' as const }] : [];
          const colesPriceEntry = p.vendor === 'coles' ? [{ price, source: 'coles' as const }] : [];
          return {
              id: p.db_id, item_name: p.product_name ?? 'Unknown', price,
              category: p.category_path ?? 'Shop', image_url: p.image_url ?? undefined,
              woolworths_product_id: p.vendor === 'woolworths' ? p.id : undefined,
              coles_product_id: p.vendor === 'coles' ? p.id : undefined,
              vendor: p.vendor,
              prices: { woolworths: woolworthsPriceEntry, coles: colesPriceEntry },
          };
      }).filter((item): item is GroceryItem => item !== null);

    const uniqueMap: Record<number, GroceryItem> = {};

    // Combine all sources
    [...predicted, ...ordered, ...shopItemsAsGroceryItems, ...dynamicProducts].forEach(item => {
      if (item && typeof item.id === 'number') {
        // *** NEW MERGING LOGIC STARTS HERE ***
        if (!uniqueMap[item.id]) {
            // If it's the first time we see this ID, just add it.
            uniqueMap[item.id] = { ...item };
        } else {
            // If we've seen this ID before, merge the new info into the existing record.
            const existing = uniqueMap[item.id];

            // Merge product IDs
            existing.woolworths_product_id = existing.woolworths_product_id || item.woolworths_product_id;
            existing.coles_product_id = existing.coles_product_id || item.coles_product_id;

            // Merge vendor property (useful for display)
            existing.vendor = existing.vendor || item.vendor;

            // Merge prices, ensuring no duplicates per store
            const existingWoolPrices = new Map((existing.prices?.woolworths || []).map(p => [p.price, p]));
            (item.prices?.woolworths || []).forEach(p => { if (!existingWoolPrices.has(p.price)) existingWoolPrices.set(p.price, p); });
            existing.prices.woolworths = Array.from(existingWoolPrices.values());

            const existingColesPrices = new Map((existing.prices?.coles || []).map(p => [p.price, p]));
            (item.prices?.coles || []).forEach(p => { if (!existingColesPrices.has(p.price)) existingColesPrices.set(p.price, p); });
            existing.prices.coles = Array.from(existingColesPrices.values());

            // If the existing item's name is generic, prefer the new one
            if (existing.item_name === 'Unknown' || existing.item_name === 'Alternatives') {
                existing.item_name = item.item_name;
            }
        }

      }
    });
    
    return Object.values(uniqueMap);
  }, [predicted, ordered, shopProductsByVendor, dynamicProducts]);


  const [cartOpen, setCartOpen] = useState(false);
  const toggleCart = useCallback(() => {
    console.log("[CartContext] toggleCart called.");
    setCartOpen(prev => !prev);
  }, []); 

  const [vendorFilter, setVendorFilter] = useState<Vendor>("all"); 

  const handleQuantityChange = useCallback(
    (id: number, change: number, price: number) => { 
      if(typeof id !== 'number' || isNaN(id)) {
        console.error("[CartContext] handleQuantityChange called with invalid ID:", id);
        return;
      }
      setSelectedItems(prev => {
        const existingItem = prev[id];
        const currentQuantity = existingItem?.quantity || 0;
        const itemPriceInCart = existingItem?.price || price; 

        // console.groupCollapsed(`[CartContext] handleQuantityChange for ID: ${id}`);
        // console.log("Input args: change =", change, ", priceForNewItem =", price);
        // console.log("Current state (prev[id]):", JSON.parse(JSON.stringify(existingItem || {})));
        // console.log("Resolved currentQuantity:", currentQuantity);
        // console.log("Resolved itemPriceInCart:", itemPriceInCart);

        let newQuantityAttempt = currentQuantity + change;
        // console.log("Attempted newQuantity (currentQuantity + change):", newQuantityAttempt);
        
        let finalNewQuantity = Math.max(0, newQuantityAttempt);
        // console.log("After Math.max(0, newQuantityAttempt):", finalNewQuantity);

        if (isNaN(finalNewQuantity) || !isFinite(finalNewQuantity)) {
            console.error(`[CartContext] Invalid finalNewQuantity for item ${id}. Resetting. change=${change}, currentQuantity=${currentQuantity}`);
            finalNewQuantity = (change > 0) ? Math.max(1, change) : 0; 
        }
        
        const updatedItem = { quantity: finalNewQuantity, price: itemPriceInCart };
        // console.log("Final updatedItem to be set:", JSON.parse(JSON.stringify(updatedItem)));
        // console.groupEnd();
        return { ...prev, [id]: updatedItem };
      });
    },
    [setSelectedItems] 
  );

  const clearAll = useCallback(() => {
    console.log("[CartContext] clearAll called.");
    setSelectedItems(prev => {
      const nextState = Object.fromEntries(
        Object.entries(prev).map(([key, value]) => [
          key,
          { ...value, quantity: 0 },
        ])
      );
      console.log("[CartContext] clearAll: new selectedItems state after clear:", nextState);
      return nextState;
    });
  }, [setSelectedItems]);

  const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const sendToStoreCallback = useCallback(
    (store: Exclude<Vendor, "all">, items: { vendor_product_code: string; quantity: number }[]) => {
      if (!items.length) { 
        alert(`No items to send to ${capitalize(store)}!`); 
        return; 
      }
      console.log(`[CartContext] Calling window.postMessage for ${store} with ${items.length} items.`);
      window.postMessage({ action: `sendTo${capitalize(store)}`, items }, "*");
    }, 
    [] 
  );

  const sendToBothCallback = useCallback(
    (items: { vendor_product_code: string; quantity: number }[]) => {
      if (!items.length) { 
        alert("No items to send to stores!"); 
        return; 
      }
      console.log(`[CartContext] Calling window.postMessage for BOTH stores with ${items.length} items.`);
      window.postMessage({ action: "sendToWoolworths", items }, "*");
      window.postMessage({ action: "sendToColes", items }, "*");
    }, 
    []
  );

  // Setters for predicted and ordered items, called by page.tsx
  const setPredictedItemsInContext = useCallback((items: GroceryItem[]) => {
    console.log("[CartContext] Setting predicted items in context, count:", items.length);
    setPredicted(items);
  }, []);
  const setOrderedItemsInContext = useCallback((items: GroceryItem[]) => {
    console.log("[CartContext] Setting ordered items in context, count:", items.length);
    setOrdered(items);
  }, []);

  // Logging to ensure callbacks are functions before providing them
  useEffect(() => {
    if (typeof sendToStoreCallback !== 'function') console.error("[CartContext PROVIDER] sendToStoreCallback IS NOT A FUNCTION. Actual value:", sendToStoreCallback);
    if (typeof sendToBothCallback !== 'function') console.error("[CartContext PROVIDER] sendToBothCallback IS NOT A FUNCTION. Actual value:", sendToBothCallback);
    if (typeof toggleCart !== 'function') console.error("[CartContext PROVIDER] toggleCart IS NOT A FUNCTION. Actual value:", toggleCart);
  }, [sendToStoreCallback, sendToBothCallback, toggleCart]);


return (
    <CartContext.Provider value={{
      selectedItems, setSelectedItems, allProductsForCart, cartOpen, toggleCart,
      vendorFilter, setVendorFilter, 
      sendToStore: sendToStoreCallback,
      sendToBoth: sendToBothCallback,
      shopProductsByVendor, handleShopProductsUpdate,
      handleQuantityChange, clearAll,
      setPredictedItemsInContext, 
      setOrderedItemsInContext,
      addDynamicProducts, // <-- This is the only line that has been added
    }}>  
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart must be used within a CartProvider");
  return c;
};