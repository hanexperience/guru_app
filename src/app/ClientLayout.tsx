"use client";

import React, { useState, useEffect } from "react";
import { Toaster } from 'react-hot-toast';
import { useIsMobileApp } from "../hooks/useIsMobileApp";
import SplashScreen from "../components/SplashScreen";

// --- ADD THESE IMPORTS BACK ---
import { PHProvider } from './providers';
import AppShell from "./AppShell"; // AppLayout needs AppShell
import { CreditsProvider } from '@/contexts/CreditsContext';
import { CartProvider } from "@/contexts/CartContext";
import { ChatProvider, useChat } from "@/contexts/ChatContext";
import { UserDataProvider } from '@/contexts/UserDataContext';
import { IAPProvider } from '@/contexts/IAPContext';
import dynamic from "next/dynamic";
import CookingModal from "./components/CookingModal"; 
import { useSession } from "@supabase/auth-helpers-react"; 
import { useDeepLinkHandler } from '../hooks/useDeepLinkHandler';
// --- END OF IMPORTS ---

// --- ADD AppLayoutContent and AppLayout BACK ---
const AppLayoutContent = ({ children }: { children: React.ReactNode }) => {
  const { isCookingModalOpen, cookingModalMeal, closeCookingModal } = useChat();
  const session = useSession();
  useDeepLinkHandler();
  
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
              <AppLayoutContent>{children}</AppLayoutContent>
            </IAPProvider>
          </CartProvider>
        </ChatProvider>
      </CreditsProvider>
    </UserDataProvider>
  );
};
// --- END OF AppLayout ---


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
        // --- THIS IS THE CRITICAL CHANGE ---
        // We are replacing <>{children}</> with this:
        <PHProvider>
          <AppLayout>{children}</AppLayout>
        </PHProvider>
      )}

      <Toaster position="top-right" />
      <div id="modal-root"></div>
    </>
  );
}