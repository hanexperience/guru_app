"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { supabase } from "@/lib/supabaseClient";
import type { GroceryItem } from "@/app/smart_groceries/page";
import type { Vendor, ShopProduct } from "@/app/smart_groceries/ShopProductsSection";

export type SelectedItem = { quantity: number; price: number };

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
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  // Auth & user
  const [userId, setUserId] = useState<string>("");
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? "");
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id ?? "");
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // DB-fetched groceries
  const [predicted, setPredicted] = useState<GroceryItem[]>([]);
  const [ordered, setOrdered] = useState<GroceryItem[]>([]);
  useEffect(() => {
    if (!userId) return;
    const fetchGroceries = async () => {
      const [{ data: pred }, { data: ord }] = await Promise.all([
        supabase.from("predicted_groceries").select("*").eq("user_id", userId),
        supabase.from("grocery_items").select("*").eq("user_id", userId),
      ]);
      setPredicted((pred || []).map(i => ({ ...i, image_url: i.image_url ?? null })));
      setOrdered((ord || []).map(i => ({ ...i, image_url: i.image_url ?? null })));
    };
    fetchGroceries();
  }, [userId]);

  // Shop-section products
  const [shopProductsByVendor, setShopProductsByVendor] = useState<{
    woolworths: ShopProduct[];
    coles: ShopProduct[];
  }>({ woolworths: [], coles: [] });
  useEffect(() => {
    const saved = localStorage.getItem("myApp_shopProducts");
    if (saved) {
      const p = JSON.parse(saved);
      if (Array.isArray(p)) setShopProductsByVendor({ woolworths: p, coles: [] });
      else setShopProductsByVendor(p);
    }
  }, []);
  useEffect(() => {
    localStorage.setItem("myApp_shopProducts", JSON.stringify(shopProductsByVendor));
  }, [shopProductsByVendor]);

  // Cart contents
  const [selectedItems, setSelectedItems] = useState<Record<number, SelectedItem>>({});
  useEffect(() => {
    const s = localStorage.getItem("myApp_selectedItems");
    if (s) {
      try { setSelectedItems(JSON.parse(s)); } catch {};
    }
  }, []);
  useEffect(() => {
    localStorage.setItem("myApp_selectedItems", JSON.stringify(selectedItems));
  }, [selectedItems]);

  // Compute unified product list
  const allProductsForCart: GroceryItem[] = [
    ...predicted,
    ...ordered,
    ...shopProductsByVendor.woolworths,
    ...shopProductsByVendor.coles,
  ];

  // Drawer state
  const [cartOpen, setCartOpen] = useState(false);
  const toggleCart = useCallback(() => setCartOpen(x => !x), []);

  // Vendor filter
  const [vendorFilter, setVendorFilter] = useState<Vendor>("all");

  // Handlers
  const handleShopProductsUpdate = useCallback(
    (items: ShopProduct[], vendor: Vendor) => {
      setShopProductsByVendor(m => ({ ...m, [vendor]: items }));
    }, []
  );
  const handleQuantityChange = useCallback(
    (id: number, change: number, price: number) => {
      setSelectedItems(prev => {
        const ex = prev[id] || { quantity: 0, price };
        return { ...prev, [id]: { quantity: Math.max(0, ex.quantity + change), price: ex.price } };
      });
    }, []
  );
  const clearAll = useCallback(() => {
    setSelectedItems(prev => Object.fromEntries(
      Object.entries(prev).map(([k, v]) => [k, { quantity: 0, price: v.price }])
    ));
  }, []);

  // Send helpers
  const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const sendToStore = useCallback(
    (store: Exclude<Vendor, "all">, items: { vendor_product_code: string; quantity: number }[]) => {
      if (!items.length) { alert(`No items to send to ${capitalize(store)}!`); return; }
      window.postMessage({ action: `sendTo${capitalize(store)}`, items }, "*");
    }, []
  );
  const sendToBoth = useCallback(
    (items: { vendor_product_code: string; quantity: number }[]) => {
      if (!items.length) { alert("No items to send to stores!"); return; }
      window.postMessage({ action: "sendToWoolworths", items }, "*");
      window.postMessage({ action: "sendToColes", items }, "*");
    }, []
  );

  return (
    <CartContext.Provider value={{
      selectedItems,
      setSelectedItems,
      allProductsForCart,
      cartOpen,
      toggleCart,
      vendorFilter,
      setVendorFilter,
      sendToStore,
      sendToBoth,
      shopProductsByVendor,
      handleShopProductsUpdate,
      handleQuantityChange,
      clearAll,
    }}>  
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart must be inside CartProvider");
  return c;
};
