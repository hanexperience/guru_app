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

  // Effect to initialize RevenueCat
  useEffect(() => {
    if (isMobileApp) {
      initializeIAP()
        .then(() => {
          console.log("[IAP RC] ✅ RevenueCat initialized successfully.");
          setIsIAPReady(true);
        })
        .catch(err => {
          console.error("[IAP RC] ❌ RevenueCat failed to initialize:", err);
        });
    }
  }, [isMobileApp]);

  // ✅ NEW EFFECT: This effect is dedicated to identifying the user.
  useEffect(() => {
    // Only run if the SDK is ready and we have a user session.
    if (isIAPReady && session?.user?.id) {
      const identifyUser = async () => {
        try {
          await Purchases.logIn({ appUserID: session.user.id });
          console.log(`[IAP RC] Successfully identified user ${session.user.id} to RevenueCat.`);
        } catch (error) {
          console.error("[IAP RC] ❌ Error logging user into RevenueCat:", error);
        }
      };
      identifyUser();
    }
  }, [isIAPReady, session]); // Runs whenever the SDK is ready or the session changes.

  return (
    <IAPContext.Provider value={{ isIAPReady }}>
      {children}
    </IAPContext.Provider>
  );
};