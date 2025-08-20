// /app/layout.tsx
"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
      <CreditsProvider> {/* <-- Add it here */}
        <ChatProvider>
          <CartProvider>
            <AppShell>
              <SessionListener />
              {children}
            </AppShell>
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
    const router = useRouter();
    const isMobileApp = useIsMobileApp();
    const [isLoading, setIsLoading] = useState(true);
    const [isRedirecting, setIsRedirecting] = useState(false);

    useEffect(() => {
        if (isMobileApp === true) {
            const performAuthCheckAndRedirect = async () => {
                const { data: { session } } = await supabase.auth.getSession();
                if (session) {
                    const { data: userProfile } = await supabase
                        .from('users')
                        .select('onboarding_complete')
                        .eq('user_id', session.user.id)
                        .single();
                    
                    setIsRedirecting(true);
                    if (userProfile?.onboarding_complete) {
                        router.replace('/smart_groceries');
                    } else {
                        router.replace('/dashboard');
                    }
                }
            };
            const minimumDisplayPromise = new Promise(resolve => setTimeout(resolve, 2500));
            Promise.all([performAuthCheckAndRedirect(), minimumDisplayPromise]).finally(() => {
                if (!isRedirecting) {
                    setIsLoading(false);
                }
            });
        } else if (isMobileApp === false) {
            setIsLoading(false);
        }
    }, [isMobileApp, router, isRedirecting]);

    return (
        <html lang="en">
            <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
                {(isLoading && isMobileApp) ? (
                    <SplashScreen />
                ) : (
                    <AppLayout>{children}</AppLayout>
                )}
                <Toaster position="top-right" />
                {/* --- ADD THIS DIV FOR THE MODAL PORTAL --- */}
                <div id="modal-root"></div>
            </body>
        </html>
    );
}