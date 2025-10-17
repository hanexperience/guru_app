"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
// ✅ This import now works because iapService.ts will handle the logic
import { initializeIAP } from '@/services/iapService';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useSessionContext } from "@supabase/auth-helpers-react"; 

const IAPContext = createContext({ isIAPReady: false });

export const useIAP = () => useContext(IAPContext);

export const IAPProvider = ({ children }: { children: React.ReactNode }) => {
  const [isIAPReady, setIsIAPReady] = useState(false);
  const isMobileApp = useIsMobileApp();
  const { isLoading: isSessionLoading, session } = useSessionContext();

  useEffect(() => {
    // ❌ THE SWITCHING LOGIC HAS BEEN REMOVED FROM HERE
    if (!isMobileApp || isSessionLoading) {
      return;
    }

    const appUserID = session?.user?.id || null;

    initializeIAP(appUserID)
      .then(() => {
        if (appUserID) {
          console.log(`[IAP FINAL] ✅ RevenueCat initialized for user ${appUserID}.`);
        } else {
          console.log("[IAP FINAL] ✅ RevenueCat initialized for anonymous user.");
        }
        setIsIAPReady(true);
      })
      .catch(err => {
        console.error("[IAP FINAL] ❌ RevenueCat failed to initialize:", err);
      });

  }, [isMobileApp, isSessionLoading, session]);

  return (
    <IAPContext.Provider value={{ isIAPReady }}>
      {children}
    </IAPContext.Provider>
  );
};