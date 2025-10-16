"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
import { initializeIAP } from '@/services/iapService';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';

const IAPContext = createContext({ isIAPReady: false });

export const useIAP = () => useContext(IAPContext);

export const IAPProvider = ({ children }: { children: React.ReactNode }) => {
  const [isIAPReady, setIsIAPReady] = useState(false);
  const isMobileApp = useIsMobileApp();

  useEffect(() => {
    if (!isMobileApp) return;

    // --- DEBUG LOG: Check if this effect is even running ---
    console.log('[IAP DEBUG] IAPProvider effect has started because isMobileApp is true.');

    const onDeviceReady = () => {
      // --- DEBUG LOG: Confirm that the crucial deviceready event has fired ---
      console.log('%c[IAP DEBUG] ✅ deviceready event FIRED!', 'color: green; font-weight: bold;');

      const maxRetries = 100; // Extend timeout to 10 seconds for safety
      let retries = 0;
      const interval = setInterval(() => {
        // --- DEBUG LOG: Show every single check ---
        console.log(`[IAP DEBUG] Polling attempt #${retries + 1}... Does window.CdvPurchase exist? ->`, !!window.CdvPurchase);

        if (window.CdvPurchase?.store) {
          console.log('%c[IAP DEBUG] ✅ Plugin FOUND! Initializing IAP service...', 'color: green; font-weight: bold;');
          clearInterval(interval);
          initializeIAP();
          setIsIAPReady(true);
        } else if (retries >= maxRetries) {
          console.error('%c[IAP DEBUG] ❌ Plugin FAILED to load after 10 seconds.', 'color: red; font-weight: bold;');
          clearInterval(interval);
        } else {
          retries++;
        }
      }, 100);
    };

    document.addEventListener('deviceready', onDeviceReady, false);

    return () => {
      document.removeEventListener('deviceready', onDeviceReady, false);
    };
  }, [isMobileApp]);

  return (
    <IAPContext.Provider value={{ isIAPReady }}>
      {children}
    </IAPContext.Provider>
  );
};