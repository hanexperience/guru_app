// /app/layout.tsx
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
import { ChatProvider } from "@/contexts/ChatContext";
import { UserDataProvider } from '@/contexts/UserDataContext';
import AppShell from "./AppShell";
import SessionListener from "./components/SessionListener"; // Correct path to your listener
import dynamic from "next/dynamic";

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

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const isMobileApp = useIsMobileApp();

  // The 'pathname' and 'isAuthPage' checks have been removed as they are no longer needed
  // for the SessionListener.

  return (
    <UserDataProvider>
      <CreditsProvider>
        <ChatProvider>
          <CartProvider>
            {/* --- CHANGE --- */}
            {/* The SessionListener is now here, ensuring it runs on every page */}
            {/* to handle auth events like SIGNED_IN and SIGNED_OUT globally. */}
            <SessionListener />

            {isMobileApp ? (
              <AppInitializer>
                <AppShell>
                  {children}
                </AppShell>
              </AppInitializer>
            ) : (
              <AppShell>
                {children}
              </AppShell>
            )}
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
        <html lang="en">
            <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
                {(isLoading && isMobileApp) ? (
                    <SplashScreen />
                ) : (
                    <AppLayout>{children}</AppLayout>
                )}
                <Toaster position="top-right" />
                <div id="modal-root"></div>
            </body>
        </html>
    );
}