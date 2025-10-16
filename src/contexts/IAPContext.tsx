"use client";
import React, a{ createContext, useContext, useState, useEffect } from 'react';
import { initializeIAP } from '@/services/iapService';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';

const IAPContext = createContext({ isIAPReady: false });

export const useIAP = () => useContext(IAPContext);

export const IAPProvider = ({ children }: { children: React.ReactNode }) => {
  const [isIAPReady, setIsIAPReady] = useState(false);
  const isMobileApp = useIsMobileApp();

  useEffect(() => {
    if (!isMobileApp) return;

    const onDeviceReady = () => {
      console.log("Device is ready. Now waiting for IAP plugin to be available...");

      // Poll for the CdvPurchase object to ensure it's loaded.
      const maxRetries = 50; // 5 seconds timeout (50 * 100ms)
      let retries = 0;
      const interval = setInterval(() => {
        if (window.CdvPurchase?.store) {
          console.log("IAP plugin found! Initializing...");
          clearInterval(interval);
          initializeIAP();
          setIsIAPReady(true);
        } else if (retries >= maxRetries) {
          console.error("IAP plugin failed to load after 5 seconds.");
          clearInterval(interval);
        } else {
          retries++;
        }
      }, 100);
    };

    // Listen for the 'deviceready' event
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