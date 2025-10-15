import type { Metadata } from 'next';

export const metadata: Metadata = {
  viewport: {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover', // This is the magic property
  },
};

"use client";
import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useIsMobileApp } from "../hooks/useIsMobileApp";
import SplashScreen from "../components/SplashScreen";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from 'react-hot-toast';
import { CreditsProvider } from '@/contexts/CreditsContext';
import { CartProvider } from "@/contexts/CartContext";
import { ChatProvider, useChat } from "@/contexts/ChatContext"; // Keep useChat import here
import { UserDataProvider } from '@/contexts/UserDataContext';
import AppShell from "./AppShell";
import dynamic from "next/dynamic";
import SupabaseProvider from './supabase-provider';
import CookingModal from "./components/CookingModal"; 
import { useSession } from "@supabase/auth-helpers-react"; 
import { PHProvider } from './providers'
import { useDeepLinkHandler } from '../hooks/useDeepLinkHandler'; 


const AppInitializer = dynamic(() => import("./components/AppInitializer"), {
  ssr: false,
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// NEW: Create an inner component for the layout content
const AppLayoutContent = ({ children }: { children: React.ReactNode }) => {
  const isMobileApp = useIsMobileApp();
  
  // This is now safe because this component is inside ChatProvider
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
            {/* The component that uses the hook is now inside the provider */}
            <AppLayoutContent>{children}</AppLayoutContent>
          </CartProvider>
        </ChatProvider>
      </CreditsProvider>
    </UserDataProvider>
  );
};


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
    <html lang="en" suppressHydrationWarning={true}>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SupabaseProvider>
          {(isLoading && isMobileApp) ? (
            <SplashScreen />
          ) : (
            // --- CHANGE HERE ---
            // Wrap your AppLayout with the PHProvider
            <PHProvider>
              <AppLayout>{children}</AppLayout>
            </PHProvider>
          )}
          <Toaster position="top-right" />
          <div id="modal-root"></div>
        </SupabaseProvider>
      </body>
    </html>
  );
}