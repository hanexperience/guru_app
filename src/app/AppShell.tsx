"use client";

import React from "react";
import { useCart } from "@/contexts/CartContext";
import SideCart from "@/app/smart_groceries/SideCart";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const {
    cartOpen,
    toggleCart,
    selectedItems,
    vendorFilter,
    setVendorFilter,
    sendToStore,
    sendToBoth,
    allProductsForCart,
    handleQuantityChange,
    clearAll,
  } = useCart();

  const totalQty = Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0);

  return (
    <>
      {children}
      <button
        onClick={toggleCart}
        className="fixed bottom-4 right-4 z-50 p-3 bg-blue-500 rounded-full text-white shadow-lg"
      >
        🛒 {totalQty}
      </button>
      <SideCart
        isOpen={cartOpen}
        onClose={toggleCart}
        selectedItems={selectedItems}
        groceryItems={allProductsForCart}
        onQuantityChange={handleQuantityChange}
        onClearAll={clearAll}
        vendorFilter={vendorFilter}
        setVendorFilter={setVendorFilter}
        sendToStore={sendToStore}
        sendToBoth={sendToBoth}
      />
    </>
  );
}
