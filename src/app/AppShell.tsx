// AppShell.tsx
"use client";

import React, { useEffect } from "react";
import { useCart } from "@/contexts/CartContext";
import SideCart from "@/app/smart_groceries/SideCart";
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
// Make sure to import the new modal component
import { GuidedSearchModal } from "@/components/GuidedSearchModal";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const cartContextValue = useCart();
  const {
    loginRequest,
    clearLoginRequest,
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
    // --- 1. Get the new function from the context ---
    startGuidedSearch,
  } = cartContextValue;

  // This useEffect for handling your separate login flow remains unchanged.
  useEffect(() => {
    const openLoginBrowser = async () => {
      if (loginRequest) {
        if (Capacitor.isNativePlatform() && !Capacitor.isPluginAvailable('Browser')) {
          console.error("Capacitor Browser plugin is not available. Please run 'npx cap sync' and rebuild your native project.");
          clearLoginRequest();
          return;
        }

        const loginUrls = {
          woolworths: "https://www.woolworths.com.au/shop/secure/login",
          coles: "https://www.coles.com.au/"
        };
        
        await Browser.open({ url: loginUrls[loginRequest.store] });
        clearLoginRequest();
      }
    };

    openLoginBrowser();
  }, [loginRequest, clearLoginRequest]);


  const totalQty = Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0);

  const handleToggleCartClick = () => {
    toggleCart();
  };

  return (
    <>
      {children}
      
      {/* The new modal for the guided search UI */}
      <GuidedSearchModal />

      <button
        onClick={handleToggleCartClick}
        className="fixed z-50 p-3 bg-blue-500 rounded-full text-white shadow-lg right-4"
        style={{ bottom: "10%" }} // Move up from bottom: 4 to bottom: 14%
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
        onAddDynamicProducts={addDynamicProducts}
        // --- 2. Pass the function down as a prop ---
        startGuidedSearch={startGuidedSearch}
      />
    </>
  );
}