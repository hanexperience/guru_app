'use client';

import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export const useIsMobileApp = () => {
  // Initialize as false. This ensures the server (SSR) and initial client render match.
  const [isMobileApp, setIsMobileApp] = useState(false);

  useEffect(() => {
    // Only update this on the client side
    if (Capacitor.isNativePlatform()) {
      setIsMobileApp(true);
    }
  }, []);

  return isMobileApp;
};