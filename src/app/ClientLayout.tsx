"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useIsMobileApp } from "../hooks/useIsMobileApp";
import SplashScreen from "../components/SplashScreen";
import "./globals.css";
import { Toaster } from 'react-hot-toast';
import { CreditsProvider } from '@/contexts/CreditsContext';
import { CartProvider } from "@/contexts/CartContext";
import { ChatProvider, useChat } from "@/contexts/ChatContext";
import { UserDataProvider } from '@/contexts/UserDataContext';
import AppShell from "./AppShell";
import dynamic from "next/dynamic";
import { PHProvider } from './providers'
import { useDeepLinkHandler } from '../hooks/useDeepLinkHandler';
import { useSession } from "@supabase/auth-helpers-react";
import CookingModal from "./components/CookingModal";


const AppInitializer = dynamic(() => import("./components/AppInitializer"), {
  ssr: false,
});

const AppLayoutContent = ({ children }: { children: React.ReactNode }) => {
  const isMobileApp = useIsMobileApp();
  const { isCookingModalOpen, cookingModalMeal, closeCookingModal } = useChat();
  const session = useSession();
  useDeepLinkHandler();

  const handleMealImageUpdate = (mealId: string, newImageUrl: string) => {
    console.log(`Meal ${mealId} image updated to ${newImageUrl}`);
  };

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


// UPDATED: This component now only sets up the providers
const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <UserDataProvider>
      <CreditsProvider>
        <ChatProvider>
          <CartProvider>
            <AppLayoutContent>{children}</AppLayoutContent>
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
    if (isMobileApp) {
      setTimeout(() => setIsLoading(false), 2500);
    } else {
      setIsLoading(false);
    }
  }, [isMobileApp]);

  return (
    <>
      {(isLoading && isMobileApp) ? (
        <SplashScreen />
      ) : (
        <PHProvider>
          <AppLayout>{children}</AppLayout>
        </PHProvider>
      )}
      <Toaster position="top-right" />
      <div id="modal-root"></div>
    </>
  );
}