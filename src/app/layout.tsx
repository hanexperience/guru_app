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
import dynamic from "next/dynamic";

console.log('DEBUG: layout.tsx module is being executed.');

// Dynamically import the AppInitializer. This is still a good practice.
const AppInitializer = dynamic(() => {
    console.log('DEBUG: Dynamically importing AppInitializer module...');
    return import("./components/AppInitializer");
}, {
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
  console.log('DEBUG: AppLayout component is rendering.');
  const isMobileApp = useIsMobileApp();
  console.log('DEBUG: AppLayout hook value for isMobileApp:', isMobileApp);

  return (
    <UserDataProvider>
      <CreditsProvider>
        <ChatProvider>
          <CartProvider>
            {isMobileApp ? (
              <>
                {console.log('DEBUG: AppLayout is rendering the MOBILE path (with AppInitializer).')}
                <AppInitializer>
                  <AppShell>
                    <SessionListener />
                    {children}
                  </AppShell>
                </AppInitializer>
              </>
            ) : (
              <>
                {console.log('DEBUG: AppLayout is rendering the DESKTOP path (without AppInitializer).')}
                <AppShell>
                  <SessionListener />
                  {children}
                </AppShell>
              </>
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
    console.log('DEBUG: RootLayout component is rendering.');
    const isMobileApp = useIsMobileApp();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        console.log('DEBUG: RootLayout useEffect is running.');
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
                {console.log('DEBUG: RootLayout is returning JSX. isLoading:', isLoading, 'isMobileApp:', isMobileApp)}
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

