// contexts/CartContext.tsx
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

// --- Type Imports ---
import type {
    GroceryItem as PageGroceryItem,
    SelectedItem as PageSelectedItem
} from "@/app/smart_groceries/page";
import type {
    Vendor as AppVendor,
    ShopProduct as ContextShopProduct
} from "@/app/smart_groceries/ShopProductsSection";

// --- Correct Imports for Mobile and Desktop ---
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Http } from '@capacitor-community/http';


// --- Type Definitions ---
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
    items: { vendor_product_code: string; quantity: number, item_name?: string }[]
  ) => void;
  sendToBoth: (items: { vendor_product_code: string; quantity: number }[]) => void;
  shopProductsByVendor: { woolworths: ShopProduct[]; coles: ShopProduct[] };
  handleShopProductsUpdate: (items: ShopProduct[], vendor: Vendor) => void;
  handleQuantityChange: (id: number, change: number, price: number) => void;
  clearAll: () => void;
  setPredictedItemsInContext: (items: GroceryItem[]) => void;
  setOrderedItemsInContext: (items: GroceryItem[]) => void;
  addDynamicProducts: (newProducts: GroceryItem[]) => void;
  loginRequest: { store: 'woolworths' | 'coles' } | null;
  clearLoginRequest: () => void;
  isGuidedSearchActive: boolean;
  guidedItems: any[];
  currentGuidedItemIndex: number;
  startGuidedSearch: (store: Exclude<Vendor, "all">, items: any[]) => void;
  nextGuidedItem: () => void;
  endGuidedSearch: () => void;
}


const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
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

  // --- NEW FUNCTIONS TO CONTROL THE GUIDED SEARCH ---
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

  const nextGuidedItem = () => {
    setCurrentGuidedItemIndex(prevIndex => prevIndex + 1);
  };

  const endGuidedSearch = () => {
    setIsGuidedSearchActive(false);
    setGuidedItems([]);
    setCurrentGuidedItemIndex(0);
  };
  
  useEffect(() => {
    const fetchUserSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUserId(session?.user?.id ?? "");
    };
    fetchUserSession();
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user?.id ?? ""));
    const savedShopProducts = localStorage.getItem("myApp_shopProducts");
    if (savedShopProducts) try { setShopProductsByVendor(JSON.parse(savedShopProducts)); } catch {}
    const savedCartItems = localStorage.getItem("myApp_selectedItems");
    if (savedCartItems) try { setSelectedItems(JSON.parse(savedCartItems)); } catch {}
    return () => { authListener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => { localStorage.setItem("myApp_shopProducts", JSON.stringify(shopProductsByVendor)); }, [shopProductsByVendor]);
  useEffect(() => { localStorage.setItem("myApp_selectedItems", JSON.stringify(selectedItems)); }, [selectedItems]);

const sendToStore = useCallback(
    async (store: Exclude<Vendor, "all">, items: { vendor_product_code: string; quantity: number, item_name?: string }[]) => {
      const capitalizedStore = store.charAt(0).toUpperCase() + store.slice(1);
      const itemsWithQuantity = items.filter(item => item.quantity > 0 && item.item_name);

      if (itemsWithQuantity.length === 0) {
        toast.error(`No items with names to send to ${capitalizedStore}.`);
        return;
      }

      // Desktop flow remains unchanged
      if (!isMobileApp || !Capacitor.isNativePlatform()) {
        window.postMessage({ action: `sendTo${capitalizedStore}`, items: itemsWithQuantity }, "*");
        return;
      }

      toast.loading(`Taking you to ${capitalizedStore}...`);
      let navigationUrl = '';

      if (store === 'woolworths') {
        // Woolworths supports multiple "searchTerm" parameters for a multi-product search.
        const searchTerms = itemsWithQuantity
          .map(item => `searchTerm=${encodeURIComponent(item.item_name!)}`)
          .join('&');
        navigationUrl = `https://www.woolworths.com.au/shop/search/products?${searchTerms}`;

      } else if (store === 'coles') {
        // Coles works best with a single search query with space-separated terms.
        const searchTerms = encodeURIComponent(itemsWithQuantity.map(item => item.item_name!).join(' '));
        navigationUrl = `https://www.coles.com.au/search?q=${searchTerms}`;
      }

      if (navigationUrl) {
        // We use the stable pop-up browser for both.
        await Browser.open({ url: navigationUrl });
        toast.dismiss();
      } else {
        toast.error("Could not generate a search URL for the selected store.");
      }
    },
    [isMobileApp]
  ); 
  // Auto-retry listener for mobile login flow - with corrected dependency array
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
  }, [retryAction, sendToStore]); // Added sendToStore to dependency array


  const clearLoginRequest = () => setLoginRequest(null);
  const toggleCart = useCallback(() => setCartOpen(prev => !prev), []);
  const handleShopProductsUpdate = useCallback((newItems: ShopProduct[], vendor: Vendor) => { if (!vendor || (vendor !== 'woolworths' && vendor !== 'coles')) return; setShopProductsByVendor(currentData => { const itemsMap = new Map<number, ShopProduct>((currentData[vendor] || []).map(item => [item.db_id, item])); newItems.forEach(newItem => { if (newItem?.db_id) itemsMap.set(newItem.db_id, newItem); }); return { ...currentData, [vendor]: Array.from(itemsMap.values()) }; }); }, []);
  const addDynamicProducts = useCallback((newProducts: GroceryItem[]) => { if (!newProducts || newProducts.length === 0) return; setDynamicProducts(current => { const productMap = new Map(current.map(p => [p.id, p])); newProducts.forEach(p => productMap.set(p.id, p)); return Array.from(productMap.values()); }); }, []);
  const handleQuantityChange = useCallback((id: number, change: number, price: number) => { if (typeof id !== 'number' || isNaN(id)) return; setSelectedItems(prev => { const currentQuantity = prev[id]?.quantity || 0; const newQuantity = Math.max(0, currentQuantity + change); if (newQuantity === 0) { const { [id]: _, ...rest } = prev; return rest; } return { ...prev, [id]: { quantity: newQuantity, price: prev[id]?.price || price } }; }); }, []);
  const clearAll = useCallback(() => { setSelectedItems({}); }, []);
  const sendToBoth = useCallback((items: { vendor_product_code: string, quantity: number }[]) => { if (isMobileApp && Capacitor.isNativePlatform()) { toast.error("Sending to both stores at once is not currently supported on mobile."); } else { window.postMessage({ action: "sendToWoolworths", items }, "*"); window.postMessage({ action: "sendToColes", items }, "*"); } }, [isMobileApp]);
  const setPredictedItemsInContext = useCallback((items: GroceryItem[]) => setPredicted(items), []);
  const setOrderedItemsInContext = useCallback((items: GroceryItem[]) => setOrdered(items), []);
  const allProductsForCart: GroceryItem[] = useMemo(() => { const shopItemsAsGroceryItems: GroceryItem[] = Object.values(shopProductsByVendor).flat().map((p: ShopProduct): GroceryItem | null => { if (typeof p.db_id !== 'number') return null; const price = typeof p.price === 'number' ? p.price : 0; return { id: p.db_id, item_name: p.product_name ?? 'Unknown', price, category: p.category_path ?? 'Shop', image_url: p.image_url ?? undefined, woolworths_product_id: p.vendor === 'woolworths' ? p.id : undefined, coles_product_id: p.vendor === 'coles' ? p.id : undefined, vendor: p.vendor, prices: { woolworths: p.vendor === 'woolworths' ? [{ price, source: 'woolworths' as const }] : [], coles: p.vendor === 'coles' ? [{ price, source: 'coles' as const }] : [] }, }; }).filter((item): item is GroceryItem => item !== null); const uniqueMap: Record<number, GroceryItem> = {}; [...predicted, ...ordered, ...shopItemsAsGroceryItems, ...dynamicProducts].forEach(item => { if (item?.id) { const existing = uniqueMap[item.id] || {}; uniqueMap[item.id] = { ...existing, ...item }; } }); return Object.values(uniqueMap); }, [predicted, ordered, shopProductsByVendor, dynamicProducts]);

  return (
    <CartContext.Provider value={{
      selectedItems, setSelectedItems, allProductsForCart, cartOpen, toggleCart,
      vendorFilter, setVendorFilter, sendToStore, sendToBoth,
      shopProductsByVendor, handleShopProductsUpdate,
      handleQuantityChange, clearAll,
      setPredictedItemsInContext, setOrderedItemsInContext, addDynamicProducts,
      loginRequest, clearLoginRequest, isGuidedSearchActive,
      guidedItems,
      currentGuidedItemIndex,
      startGuidedSearch,
      nextGuidedItem,
      endGuidedSearch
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