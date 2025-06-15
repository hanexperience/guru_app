// AppShell.tsx
"use client";

import React from "react";
import { useCart } from "@/contexts/CartContext";
import SideCart from "@/app/smart_groceries/SideCart"; //

export default function AppShell({ children }: { children: React.ReactNode }) {
  const cartContextValue = useCart(); // Get the whole context once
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
    addDynamicProducts,
  } = cartContextValue;

  // Log values from context in AppShell
  console.log("[AppShell] cartOpen from useCart():", cartOpen); //
  console.log("[AppShell] Value of sendToStore from useCart():", 
                sendToStore, 
                "Type:", typeof sendToStore);
  // console.log("[AppShell] Full cart context value:", cartContextValue); // Log the whole object

  const totalQty = Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0);

  const handleToggleCartClick = () => {
    console.log("[AppShell] Cart toggle button clicked.");
    toggleCart(); // Call the function from context
  };

  return (
    <>
      {children}
      <button
        onClick={handleToggleCartClick} // Use the new handler for logging
        className="fixed bottom-4 right-4 z-50 p-3 bg-blue-500 rounded-full text-white shadow-lg"
      >
        🛒 {totalQty}
      </button>
      <SideCart
        isOpen={cartOpen}
        onClose={toggleCart} // Pass toggleCart for closing as well
        selectedItems={selectedItems}
        groceryItems={allProductsForCart}
        onQuantityChange={handleQuantityChange}
        onClearAll={clearAll}
        vendorFilter={vendorFilter}
        setVendorFilter={setVendorFilter}
        sendToStore={sendToStore}
        sendToBoth={sendToBoth} // Make sure SideCartProps includes this if used
        onAddDynamicProducts={addDynamicProducts}
      />
    </>
  );
}