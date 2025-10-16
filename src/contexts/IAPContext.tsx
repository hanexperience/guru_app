"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
import { initializeIAP } from '@/services/iapService';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useSession } from "@supabase/auth-helpers-react"; 
import { Purchases } from '@revenuecat/purchases-capacitor';
const IAPContext = createContext({ isIAPReady: false });

export const useIAP = () => useContext(IAPContext);

export const IAPProvider = ({ children }: { children: React.ReactNode }) => {
  const [isIAPReady, setIsIAPReady] = useState(false);
  const isMobileApp = useIsMobileApp();
  const session = useSession();
useEffect(() => {
    if (isMobileApp) {
      console.log("[IAP RC] isMobileApp is true. Initializing RevenueCat...");
      initializeIAP()
        .then(async () => { // Make this async
          console.log("[IAP RC] ✅ RevenueCat initialized successfully.");
          // ✅ IF A USER IS LOGGED IN, IDENTIFY THEM TO REVENUECAT
          if (session?.user?.id) {
            await Purchases.logIn({ appUserID: session.user.id });
            console.log(`[IAP RC] Logged in user ${session.user.id} to RevenueCat.`);
          }
          setIsIAPReady(true);
        })
        .catch(err => {
          console.error("[IAP RC] ❌ RevenueCat failed to initialize:", err);
        });
    }
  }, [isMobileApp, session]);

  return (
    <IAPContext.Provider value={{ isIAPReady }}>
      {children}
    </IAPContext.Provider>
  );
};