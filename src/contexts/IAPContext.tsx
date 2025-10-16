"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
import { initializeIAP } from '@/services/iapService';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useSession } from "@supabase/auth-helpers-react"; 

const IAPContext = createContext({ isIAPReady: false });

export const useIAP = () => useContext(IAPContext);

export const IAPProvider = ({ children }: { children: React.ReactNode }) => {
  const [isIAPReady, setIsIAPReady] = useState(false);
  const isMobileApp = useIsMobileApp();
  const session = useSession();

  // This single, robust effect handles initialization and user identification together.
  useEffect(() => {
    if (!isMobileApp) return;

    // Get the user ID from the session, which can be null if not logged in.
    const appUserID = session?.user?.id || null;

    initializeIAP(appUserID)
      .then(() => {
        if (appUserID) {
          console.log(`[IAP RC] ✅ RevenueCat initialized for user ${appUserID}.`);
        } else {
          console.log("[IAP RC] ✅ RevenueCat initialized for anonymous user.");
        }
        setIsIAPReady(true);
      })
      .catch(err => {
        console.error("[IAP RC] ❌ RevenueCat failed to initialize:", err);
      });

  }, [isMobileApp, session]); // Re-runs if the user logs in/out

  return (
    <IAPContext.Provider value={{ isIAPReady }}>
      {children}
    </IAPContext.Provider>
  );
};