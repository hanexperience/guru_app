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
    if (isMobileApp) {
      console.log("[IAP RC] isMobileApp is true. Initializing RevenueCat...");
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

  return (
    <IAPContext.Provider value={{ isIAPReady }}>
      {children}
    </IAPContext.Provider>
  );
};