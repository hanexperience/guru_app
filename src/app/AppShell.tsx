"use client";

import React, { useEffect,  useCallback, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { useRouter } from 'next/navigation';
import SideCart from "@/app/smart_groceries/SideCart";
import MobileSideCart from "@/app/smart_groceries/MobileSideCart";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { GuidedSearchModal } from "@/components/GuidedSearchModal";
import { usePathname } from 'next/navigation';
import { API_URL } from "@/lib/config";
// Changed relative path to aliased path to match other component imports
import PriceHistoryModal, { PriceHistoryEntry } from "./components/PriceHistoryModal";


// 1. Import the chat components and hook
import ChatWindow from "@/components/ChatWindow";
import { useChat } from "@/contexts/ChatContext";
// 2. Import useUserData to get the theme
import { useUserData } from "@/contexts/UserDataContext";
import { MessageSquare } from "lucide-react";
// 3. Import supabase client (it was used but not imported)
import { supabase } from "@/lib/supabaseClient"; 

export default function AppShell({ children }: { children: React.ReactNode }) {
  const isMobileApp = useIsMobileApp();
  const router = useRouter();
  const { toggleChat } = useChat();
  // 4. Get theme, toggleTheme, and loading state from useUserData
  const { theme, toggleTheme, isLoading: isUserDataLoading } = useUserData(); 
  const cartContextValue = useCart();

  // This ref is to make sure we only run this check once
  const themeCheckRef = React.useRef(false);

  useEffect(() => {
    // Wait until the user context has finished loading its data
    if (!isUserDataLoading && !themeCheckRef.current) {
      // Mark as checked so this doesn't run on every re-render
      themeCheckRef.current = true;

      // Check if a theme is already saved in localStorage.
      // (We assume the key is 'theme' based on common practice)
      const savedTheme = localStorage.getItem('theme');

      // If there is NO saved theme AND the current theme is 'dark' (the wrong default)
      if (!savedTheme && theme === 'dark') {
        // Toggle the theme to 'light'.
        if (toggleTheme) {
          toggleTheme();
        }
      }
    }
  }, [isUserDataLoading, theme, toggleTheme]); // Depend on loading state and theme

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
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyData, setHistoryData] = useState<PriceHistoryEntry[]>([]);
  const [selectedProductForHistory, setSelectedProductForHistory] = useState<{ id: number; name: string } | null>(null);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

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

  const handleShowPriceHistory = useCallback(async (productId: number, productName: string) => {
    setIsHistoryModalOpen(true);
    setIsHistoryLoading(true);
    setHistoryData([]);
    setSelectedProductForHistory({ id: productId, name: productName });

    const item = allProductsForCart.find(p => p.id === productId);
    if (!item) {
      console.error("Could not find item in cart context for history lookup.");
      setIsHistoryLoading(false);
      return;
    }
    
    const vendorProductId = item.woolworths_product_id || item.coles_product_id;
    const store = item.woolworths_product_id ? 'woolworths' : 'coles';
    if (!vendorProductId || !store) { setIsHistoryLoading(false); return; }

    let finalProductId = productId;
    try {
      const { data: productData, error: productError } = await supabase.from('grocery_products').select('id').eq('product_id', vendorProductId).eq('store', store).limit(1).single();
      if (productError) throw productError;
      if (productData) { // Check if productData is not null
        finalProductId = productData.id;
      }
    } catch (error) {
      console.error("Failed to look up canonical product ID for history:", error);
    }
    
    try {
      const response = await fetch(`${API_URL}/get-price-history`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ productId: finalProductId }),
      });
      if (!response.ok) throw new Error("Failed to fetch price history");
      const data = await response.json();
      setHistoryData(data.history || []);
    } catch (error) {
      console.error("Error fetching price history:", error);
      setHistoryData([]);
    } finally {
      setIsHistoryLoading(false);
    }
  }, [allProductsForCart]);

  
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
      
            <PriceHistoryModal 
        isOpen={isHistoryModalOpen} 
        onClose={() => setIsHistoryModalOpen(false)} 
        productName={selectedProductForHistory?.name || ''} 
        history={historyData} 
        isLoading={isHistoryLoading} 
        theme={theme || 'light'} // 5. Use the dynamic theme, fallback to 'light'
      />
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
          onShowHistory={handleShowPriceHistory}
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
          extensionInstalled={extensionInstalled}
          onShowHistory={handleShowPriceHistory}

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
