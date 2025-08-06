// AppShell.tsx
"use client";

import React, { useEffect } from "react";
import { useCart } from "@/contexts/CartContext";
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

// --- 1. Import all necessary components and hooks ---
import SideCart from "@/app/smart_groceries/SideCart";
import MobileSideCart from "@/app/smart_groceries/MobileSideCart"; // The component from your Canvas
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { GuidedSearchModal } from "@/components/GuidedSearchModal";

export default function AppShell({ children }: { children: React.ReactNode }) {
  // --- 2. Use the hook to determine the platform ---
  const isMobileApp = useIsMobileApp();

  const cartContextValue = useCart();
  const {
    loginRequest,
    clearLoginRequest,
    cartOpen,
    toggleCart,
    selectedItems,
    vendorFilter,
    setVendorFilter, // This is the function we need to pass
    sendToStore,
    sendToBoth,
    allProductsForCart,
    handleQuantityChange,
    handleSwap,
    clearAll,
    addDynamicProducts,
    startGuidedSearch,
  } = cartContextValue;

  // This useEffect for handling the login flow remains unchanged.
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
      
      <GuidedSearchModal />

      <button
        onClick={handleToggleCartClick}
        className="fixed z-50 p-3 bg-blue-500 rounded-full text-white shadow-lg right-4"
        style={{ bottom: "10%" }}
      >
        🛒 {totalQty}
      </button>

      {/* --- 3. Conditionally render the correct side cart with all required props --- */}
      {isMobileApp ? (
        <MobileSideCart
          isOpen={cartOpen}
          onClose={toggleCart}
          selectedItems={selectedItems}
          groceryItems={allProductsForCart}
          onQuantityChange={handleQuantityChange}
          onSwap={handleSwap} 
          onClearAll={clearAll}
          vendorFilter={vendorFilter}
          setVendorFilter={setVendorFilter} // <-- This prop is now correctly passed
          onAddDynamicProducts={addDynamicProducts}
          startGuidedSearch={startGuidedSearch}
        />
      ) : (
        <SideCart
          isOpen={cartOpen}
          onClose={toggleCart}
          selectedItems={selectedItems}
          groceryItems={allProductsForCart}
          onQuantityChange={handleQuantityChange}
          onClearAll={clearAll}
          onSwap={handleSwap} 
          vendorFilter={vendorFilter}
          setVendorFilter={setVendorFilter} // The desktop cart also needs it
          sendToStore={sendToStore}
          sendToBoth={sendToBoth}
          onAddDynamicProducts={addDynamicProducts}
          startGuidedSearch={startGuidedSearch}
        />
      )}
    </>
  );
}
