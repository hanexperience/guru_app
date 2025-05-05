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
  toggleCart: () => void;
  cartOpen: boolean;

  vendorFilter: Vendor;
  setVendorFilter: (v: Vendor) => void;

  // Updated signatures:
  sendToStore: (
    store: Exclude<Vendor, "all">,
    items: { vendor_product_code: string; quantity: number }[]
  ) => void;
  sendToBoth: (items: { vendor_product_code: string; quantity: number }[]) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  // 1) cart contents
  const [selectedItems, setSelectedItems] = useState<Record<number, SelectedItem>>({});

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
    localStorage.setItem("myApp_selectedItems", JSON.stringify(selectedItems));
  }, [selectedItems]);

  // 5) send‐to‐store helpers now accept a payload built in SideCart
  const sendToStore = (
    store: Exclude<Vendor, "all">,
    items: { vendor_product_code: string; quantity: number }[]
  ) => {
    if (!items.length) {
      alert(`No items to send to ${capitalize(store)}!`);
      return;
    }
    window.postMessage(
      { action: `sendTo${capitalize(store)}`, items },
      "*"
    );
  };

  const sendToBoth = (items: { vendor_product_code: string; quantity: number }[]) => {
    if (!items.length) {
      alert(`No items to send to stores!`);
      return;
    }
    // Post separate messages for each
    window.postMessage({ action: "sendToWoolworths", items }, "*");
    window.postMessage({ action: "sendToColes",       items }, "*");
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
