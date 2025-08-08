"use client";

import React, { useEffect } from "react";
import { useCart } from "@/contexts/CartContext";
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

import SideCart from "@/app/smart_groceries/SideCart";
import MobileSideCart from "@/app/smart_groceries/MobileSideCart";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { GuidedSearchModal } from "@/components/GuidedSearchModal";

// 1. Import the chat components and hook
import ChatWindow from "@/components/ChatWindow";
import { useChat } from "@/contexts/ChatContext";
import { MessageSquare } from "lucide-react";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const isMobileApp = useIsMobileApp();
  const { toggleChat } = useChat(); // 2. Get the toggle function from the context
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
    handleSwap,
    clearAll,
    addDynamicProducts,
    startGuidedSearch,
  } = cartContextValue;

  useEffect(() => {
    const openLoginBrowser = async () => {
      if (loginRequest) {
        if (Capacitor.isNativePlatform() && !Capacitor.isPluginAvailable('Browser')) {
          console.error("Capacitor Browser plugin is not available.");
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

  return (
    <>
      {children}
      
      <GuidedSearchModal />

      {/* --- Shopping Cart Components --- */}
      <button
        onClick={toggleCart}
        className="fixed z-40 bottom-28 right-40 p-4 bg-blue-500 rounded-full text-white shadow-lg right-4"

        style={{ bottom: "10%" }}
      >
        🛒 {totalQty}
      </button>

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
          setVendorFilter={setVendorFilter}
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
          setVendorFilter={setVendorFilter}
          sendToStore={sendToStore}
          sendToBoth={sendToBoth}
          onAddDynamicProducts={addDynamicProducts}
          startGuidedSearch={startGuidedSearch}
        />
      )}

      {/* --- 3. Add the Global Chat Components Here --- */}
      
      {/* The Chat Window now lives here and will work on every page */}
      <ChatWindow />

   
    </>
  );
}