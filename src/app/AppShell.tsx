"use client";

import React, { useEffect, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

import SideCart from "@/app/smart_groceries/SideCart";
import MobileSideCart from "@/app/smart_groceries/MobileSideCart";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { GuidedSearchModal } from "@/components/GuidedSearchModal";
import { usePathname } from 'next/navigation';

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

  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const pathname = usePathname(); 

  const chatHiddenPaths = [
    '/', // The homepage
    '/auth/login',
    '/auth/signup'
  ];

  const shouldShowChat = !chatHiddenPaths.includes(pathname);   
  
useEffect(() => {
  // The message listener is the same
  const handleExtensionResponse = (event: MessageEvent) => {
    if (event.source === window && event.data?.action === "extensionLoaded") {
      setExtensionInstalled(true);
    }
  };
  window.addEventListener("message", handleExtensionResponse);

  // If the extension is already found, we don't need to do anything else
  if (extensionInstalled) {
    return () => window.removeEventListener("message", handleExtensionResponse);
  }

  // Set up an interval to ping the extension every 2 seconds
  const pingInterval = setInterval(() => {
    window.postMessage({ action: "pingExtension" }, "*");
  }, 2000);

  // Cleanup function: this runs when the component unmounts OR when the effect re-runs
  return () => {
    window.removeEventListener("message", handleExtensionResponse);
    clearInterval(pingInterval); // This is crucial to stop the polling
  };
}, [extensionInstalled]); // The effect re-runs when extensionInstalled changes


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
          extensionInstalled={extensionInstalled} // <<< ADD THIS PROP

        />
      )}

     {shouldShowChat && (
        <>
          {/* The Chat Window now lives here and will be hidden on the correct pages */}
          <ChatWindow />

          {/* You might also want to hide your chat toggle button */}
          {/* <button onClick={toggleChat} ... > ... </button> */}
        </>
      )}
   
    </>
  );
}