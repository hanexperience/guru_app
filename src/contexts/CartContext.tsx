"use client";

import React, { createContext, useContext, useState } from "react";

type SelectedItem = { quantity: number; price: number };

interface CartContextType {
  selectedItems: { [key: number]: SelectedItem };
  setSelectedItems: React.Dispatch<React.SetStateAction<{ [key: number]: SelectedItem }>>;
  toggleCart: () => void;
  cartOpen: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [selectedItems, setSelectedItems] = useState<{ [key: number]: SelectedItem }>({});
  const [cartOpen, setCartOpen] = useState(false);

  const toggleCart = () => setCartOpen(prev => !prev);

  return (
    <CartContext.Provider value={{ selectedItems, setSelectedItems, toggleCart, cartOpen }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
