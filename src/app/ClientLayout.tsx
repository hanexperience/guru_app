// /app/ClientLayout.tsx

"use client";

import React, { useState, useEffect } from "react";



// --- (Your other existing imports) ---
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


// --- 3. THIS IS THE ONLY COMPONENT THAT CHANGES ---
const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    // We add the <Elements> provider here, at the top of your
    // provider stack, which fixes the error everywhere.
      <UserDataProvider>
        <CreditsProvider>
          <ChatProvider>
            <CartProvider>
              <IAPProvider>
                <PHProvider>
                  <AppLayoutContent>{children}</AppLayoutContent>
                </PHProvider>
              </IAPProvider>
            </CartProvider>
          </ChatProvider>
        </CreditsProvider>
      </UserDataProvider>
  );
};

// --- This component is unchanged ---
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