"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
import { initializeIAP } from '@/services/iapService';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { supabase } from '@/lib/supabaseClient'; 

const IAPContext = createContext({ isIAPReady: false });

export const useIAP = () => useContext(IAPContext);

export const IAPProvider = ({ children }: { children: React.ReactNode }) => {
  const [isIAPReady, setIsIAPReady] = useState(false);
  const isMobileApp = useIsMobileApp();

  useEffect(() => {
    // Only run this logic if we are in a native mobile app.
    if (!isMobileApp) {
      return;
    }

    console.log('[IAP] Subscribing to auth state changes...');

    // Subscribe directly to Supabase auth changes to get the user ID.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`[IAP] Auth state changed. Event: ${event}`);

      const appUserID = session?.user?.id || null;
      
      initializeIAP(appUserID)
        .then(() => {
          if (appUserID) {
            console.log(`[IAP] ✅ RevenueCat initialized for user ${appUserID}.`);
          } else {
            console.log("[IAP] ✅ RevenueCat initialized for anonymous user.");
          }
          setIsIAPReady(true);
        })
        .catch(err => {
          console.error("[IAP] ❌ RevenueCat failed to initialize:", err);
        });
    });

    // Cleanup function to unsubscribe when the component unmounts.
    return () => {
      console.log('[IAP] Unsubscribing from auth state changes.');
      subscription.unsubscribe();
    };
  }, [isMobileApp]);

  return (
    <IAPContext.Provider value={{ isIAPReady }}>
      {children}
    </IAPContext.Provider>
  );
};