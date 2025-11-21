// /app/ClientLayout.tsx

"use client";

import React, { useState, useEffect, Suspense } from "react"; // 1. Import Suspense
import { useIsMobileApp } from "../hooks/useIsMobileApp";
import SplashScreen from "../components/SplashScreen";
import { Toaster } from 'react-hot-toast';
import { PHProvider } from './providers';
import { CreditsProvider } from '@/contexts/CreditsContext';
import { CartProvider } from "@/contexts/CartContext";
import { ChatProvider, useChat } from "@/contexts/ChatContext";
import { UserDataProvider } from '@/contexts/UserDataContext';
import { IAPProvider } from '@/contexts/IAPContext';
import AppShell from "./AppShell";
import dynamic from "next/dynamic";
import CookingModal from "./components/CookingModal"; 
import { useSession } from "@supabase/auth-helpers-react"; 
import { useDeepLinkHandler } from '../hooks/useDeepLinkHandler';
// import CustomLoader from "@/app/components/CustomLoader"; // Uncomment if you have this component

const AppLayoutContent = ({ children }: { children: React.ReactNode }) => {
  // 🛑 This hook was likely causing the crash because it wasn't suspended
  useDeepLinkHandler(); 
  
  const { isCookingModalOpen, cookingModalMeal, closeCookingModal } = useChat();
  const session = useSession();

  const handleMealImageUpdate = (mealId: string, newImageUrl: string) => {
    console.log(`Meal ${mealId} image updated to ${newImageUrl}`);
  };

  const AppInitializer = dynamic(() => import("./components/AppInitializer"), {
    ssr: false,
  });

  const isMobileApp = useIsMobileApp();

  return (
    <>
      {isMobileApp ? (
        <AppInitializer>
          <AppShell>{children}</AppShell>
        </AppInitializer>
      ) : (
        <AppShell>{children}</AppShell>
      )}

      <CookingModal
        isOpen={isCookingModalOpen}
        meal={cookingModalMeal}
        onClose={closeCookingModal}
        session={session}
        onMealImageUpdate={handleMealImageUpdate}
      />
    </>
  );
};


const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
      <UserDataProvider>
        <CreditsProvider>
          <ChatProvider>
            <CartProvider>
              <IAPProvider>
                <PHProvider>
                  {/* 🟢 FIX: WRAP THE CONTENT IN SUSPENSE */}
                  {/* This protects useDeepLinkHandler and AppShell from crashing the build */}
                  <Suspense fallback={<div className="flex h-screen items-center justify-center"></div>}>
                    <AppLayoutContent>{children}</AppLayoutContent>
                  </Suspense>
                </PHProvider>
              </IAPProvider>
            </CartProvider>
          </ChatProvider>
        </CreditsProvider>
      </UserDataProvider>
  );
};

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const isMobileApp = useIsMobileApp();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isMobileApp === true) {
      const minimumDisplayPromise = new Promise(resolve => setTimeout(resolve, 2500));
      minimumDisplayPromise.finally(() => {
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }
  }, [isMobileApp]);

  return (
    <>
      {(isLoading && isMobileApp) ? (
        <SplashScreen />
      ) : (
        <AppLayout>{children}</AppLayout>
      )}
      <Toaster position="top-right" />
      <div id="modal-root"></div>
    </>
  );
}