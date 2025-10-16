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

    // This function runs when Capacitor signals that the native side is ready.
    const onDeviceReady = () => {
      console.log("Device is ready. Initializing IAP plugin...");
      initializeIAP();
      setIsIAPReady(true);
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