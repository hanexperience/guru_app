"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
import { initializeIAP } from '@/services/iapService';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useSession } from "@supabase/auth-helpers-react"; 
import { Purchases } from '@revenuecat/purchases-capacitor';

// ✅ STEP 1: Update the context to track user identification status
const IAPContext = createContext({ isIAPReady: false, isUserIdentified: false });

export const useIAP = () => useContext(IAPContext);

export const IAPProvider = ({ children }: { children: React.ReactNode }) => {
  const [isIAPReady, setIsIAPReady] = useState(false);
  const [isUserIdentified, setIsUserIdentified] = useState(false); // ✅ New state
  const isMobileApp = useIsMobileApp();
  const session = useSession();

  // This effect handles both initialization and login.
  useEffect(() => {
    if (!isMobileApp) return;

    const setupRevenueCat = async () => {
      try {
        await initializeIAP();
        console.log("[IAP RC] ✅ RevenueCat initialized.");
        setIsIAPReady(true); // SDK is configured
        
        if (session?.user?.id) {
          await Purchases.logIn({ appUserID: session.user.id });
          console.log(`[IAP RC] ✅ User ${session.user.id} identified.`);
          setIsUserIdentified(true); // ✅ User is now known to RevenueCat
        } else {
          // If there's no session, we're not identified.
          setIsUserIdentified(false);
        }
      } catch (err) {
        console.error("[IAP RC] ❌ RevenueCat setup failed:", err);
      }
    };

    setupRevenueCat();

  }, [isMobileApp, session]); // Re-runs if the user logs in/out

  return (
    // ✅ STEP 2: Provide the new state through the context
    <IAPContext.Provider value={{ isIAPReady, isUserIdentified }}>
      {children}
    </IAPContext.Provider>
  );
};