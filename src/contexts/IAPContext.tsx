"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
import { initializeIAP } from '@/services/iapService';
import { supabase } from '@/lib/supabaseClient'; 
// --- CHANGE START ---
// We will use the more specific platform detection hook
import { usePlatformDetection } from '@/hooks/usePlatformDetection';
// --- CHANGE END ---

const IAPContext = createContext({ 
    isIAPReady: false,
    isUserIdentified: false 
});

export const useIAP = () => useContext(IAPContext);

export const IAPProvider = ({ children }: { children: React.ReactNode }) => {
  const [isIAPReady, setIsIAPReady] = useState(false);
  // --- CHANGE START ---
  // Use the new hook to specifically check for iOS
  const { isIOS } = usePlatformDetection();
  const [isUserIdentified, setIsUserIdentified] = useState(false);
  // --- CHANGE END ---

  useEffect(() => {
    // --- CHANGE START ---
    // Only run RevenueCat initialization logic on iOS devices
    if (!isIOS) {
      console.log('[IAP] Not an iOS device, skipping RevenueCat initialization.');
      return;
    }
    // --- CHANGE END ---

    console.log('[IAP] iOS device detected. Subscribing to auth state changes for RevenueCat...');

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`[IAP] Auth state changed. Event: ${event}`);

      const appUserID = session?.user?.id || null;
      
      initializeIAP(appUserID)
        .then(() => {
          if (appUserID) {
            console.log(`[IAP] ✅ RevenueCat initialized for user ${appUserID}.`);
            setIsUserIdentified(true);
          } else {
            console.log("[IAP] ✅ RevenueCat initialized for anonymous user.");
            setIsUserIdentified(false); // User is not identified if they are anonymous
          }
          setIsIAPReady(true);
        })
        .catch(err => {
          console.error("[IAP] ❌ RevenueCat failed to initialize:", err);
        });
    });

    return () => {
      console.log('[IAP] Unsubscribing from auth state changes.');
      subscription.unsubscribe();
    };
  }, [isIOS]); // Depend on isIOS to re-evaluate if the platform detection changes

  return (
    <IAPContext.Provider value={{ isIAPReady, isUserIdentified }}>
      {children}
    </IAPContext.Provider>
  );
};
