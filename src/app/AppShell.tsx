"use client";

import React, { useEffect, useCallback, useState, Suspense } from "react"; 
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
import PriceHistoryModal, { PriceHistoryEntry } from "./components/PriceHistoryModal";
import ChatWindow from "@/components/ChatWindow";
import { useChat } from "@/contexts/ChatContext";
import { useUserData } from "@/contexts/UserDataContext";
import { MessageSquare } from "lucide-react";
import { supabase } from "@/lib/supabaseClient"; 

// Helper component to wrap the carts safely
const CartWrapper = ({ 
  isMobileApp, 
  cartOpen, 
  toggleCart, 
  selectedItems, 
  allProductsForCart, 
  handleQuantityChange, 
  handleSwap, 
  clearAll, 
  vendorFilter, 
  setVendorFilter, 
  addDynamicProducts, 
  startGuidedSearch, 
  handleShowPriceHistory, 
  sendToStore, 
  sendToBoth, 
  extensionInstalled 
}: any) => {
  if (isMobileApp) {
    return (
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
    );
  }
  return (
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
  );
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const isMobileApp = useIsMobileApp();
  const router = useRouter();
  const { toggleChat } = useChat();
  const { theme, toggleTheme, isLoading: isUserDataLoading } = useUserData(); 
  const cartContextValue = useCart();
  const themeCheckRef = React.useRef(false);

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
    '/', 
    '/auth/login',
    '/auth/signup'
  ];

  const shouldShowChat = !chatHiddenPaths.includes(pathname);   
  
  useEffect(() => {
    const handleExtensionResponse = (event: MessageEvent) => {
      if (event.source === window && event.data?.action === "extensionLoaded") {
        setExtensionInstalled(true);
      }
    };
    window.addEventListener("message", handleExtensionResponse);

    if (extensionInstalled) {
      return () => window.removeEventListener("message", handleExtensionResponse);
    }

    const pingInterval = setInterval(() => {
      window.postMessage({ action: "pingExtension" }, "*");
    }, 2000);

    return () => {
      window.removeEventListener("message", handleExtensionResponse);
      clearInterval(pingInterval);
    };
  }, [extensionInstalled]);

  const handleShowPriceHistory = useCallback(async (productId: number, productName: string) => {
    setIsHistoryModalOpen(true);
    setIsHistoryLoading(true);
    setHistoryData([]);
    setSelectedProductForHistory({ id: productId, name: productName });

    const item = allProductsForCart.find(p => p.id === productId);
    if (!item) {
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
      if (productData) { 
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
        // @ts-ignore
        await Browser.open({ url: loginUrls[loginRequest.store] });
        clearLoginRequest();
      }
    };
    openLoginBrowser();
  }, [loginRequest, clearLoginRequest]);
  
  return (
    <>
      {children}
      
      {/* 🟢 FIX: GLOBAL SUSPENSE FOR MODALS 
          If GuidedSearchModal uses useSearchParams, it MUST be wrapped in Suspense,
          or it will crash every page in the app.
      */}
      <Suspense fallback={null}>
        <PriceHistoryModal 
          isOpen={isHistoryModalOpen} 
          onClose={() => setIsHistoryModalOpen(false)} 
          productName={selectedProductForHistory?.name || ''} 
          history={historyData} 
          isLoading={isHistoryLoading} 
          theme={theme || 'light'}
        />
        <GuidedSearchModal />
      </Suspense>

      <Suspense fallback={null}>
        <CartWrapper 
          isMobileApp={isMobileApp}
          cartOpen={cartOpen}
          toggleCart={toggleCart}
          selectedItems={selectedItems}
          allProductsForCart={allProductsForCart}
          handleQuantityChange={handleQuantityChange}
          handleSwap={handleSwap}
          clearAll={clearAll}
          vendorFilter={vendorFilter}
          setVendorFilter={setVendorFilter}
          addDynamicProducts={addDynamicProducts}
          startGuidedSearch={startGuidedSearch}
          handleShowPriceHistory={handleShowPriceHistory}
          sendToStore={sendToStore}
          sendToBoth={sendToBoth}
          extensionInstalled={extensionInstalled}
        />
      </Suspense>
    </>
  );
}