// /app/layout.tsx
"use client";
import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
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
import SessionListener from "./components/SessionListener";
import AppInitializer from "./components/AppInitializer"; // --- 1. IMPORT a a a a a

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <UserDataProvider>
      <CreditsProvider>
        <ChatProvider>
          <CartProvider>
            {/* --- 2. WRAP AppShell with the Initializer --- */}
            <AppInitializer>
              <AppShell>
                <SessionListener />
                {children}
              </AppShell>
            </AppInitializer>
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
    // This is the correct place to keep the state for the splash screen
    const isMobileApp = useIsMobileApp();
    const [isLoading, setIsLoading] = useState(true);

    // This useEffect hook will now ONLY handle the splash screen
    // It does not contain any redirect logic.
    useEffect(() => {
        // We only show the splash screen on the mobile app
        if (isMobileApp === true) {
            // Simulate a loading time for the splash screen
            const minimumDisplayPromise = new Promise(resolve => setTimeout(resolve, 2500));
            minimumDisplayPromise.finally(() => {
                setIsLoading(false);
            });
        } else {
            // For webs, we don't need a splash screen, so we stop loading immediately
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

