// contexts/CartContext.tsx
"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

type SelectedItem = { quantity: number; price: number };
type Vendor = "all" | "woolworths" | "coles";

interface CartContextType {
  selectedItems: Record<number, SelectedItem>;
  setSelectedItems: React.Dispatch<
    React.SetStateAction<Record<number, SelectedItem>>
  >;
  // your existing toggle
  toggleCart: () => void;
  cartOpen: boolean;

  // new vendor‐filter state
  vendorFilter: Vendor;
  setVendorFilter: (v: Vendor) => void;

  // send‐to‐store helpers
  sendToStore: (store: Exclude<Vendor, "all">) => void;
  sendToBoth: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  // 1) cart contents
  const [selectedItems, setSelectedItems] = useState<
    Record<number, SelectedItem>
  >({});

  // 2) open/close drawer
  const [cartOpen, setCartOpen] = useState(false);
  const toggleCart = () => setCartOpen((prev) => !prev);

  // 3) vendor‐filter tab
  const [vendorFilter, setVendorFilter] = useState<Vendor>("all");

  // 4) persist cart to localStorage
  useEffect(() => {
    const stored = localStorage.getItem("myApp_selectedItems");
    if (stored) {
      try {
        setSelectedItems(JSON.parse(stored));
      } catch {}
    }
  }, []);
  useEffect(() => {
    localStorage.setItem(
      "myApp_selectedItems",
      JSON.stringify(selectedItems)
    );
  }, [selectedItems]);

  // 5) helpers to send only the right items
  const sendToStore = (store: Exclude<Vendor, "all">) => {
    // Build payload: filter out quantity > 0, map to your product‐ID shape
    const payload = Object.entries(selectedItems)
      .filter(([, { quantity }]) => quantity > 0)
      .map(([id, { quantity }]) => {
        const numericId = Number(id);
        // TODO: lookup via your existing items list
        // e.g. const item = getItemById(numericId);
        // return { quantity, productId: item[store + "_product_id"] }
        return { id: numericId, quantity };
      })
      .filter((x) => !!x);

    if (!payload.length) {
      alert(`No items selected for ${store}!`);
      return;
    }
    window.postMessage(
      { action: `sendTo${capitalize(store)}`, items: payload },
      "*"
    );
  };

  const sendToBoth = () => {
    sendToStore("woolworths");
    sendToStore("coles");
  };

  return (
    <CartContext.Provider
      value={{
        selectedItems,
        setSelectedItems,
        toggleCart,
        cartOpen,
        vendorFilter,
        setVendorFilter,
        sendToStore,
        sendToBoth,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
};

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
