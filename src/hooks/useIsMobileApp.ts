'use client';

import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export const useIsMobileApp = () => {
  // Use null as the initial state to mean "undetermined"
  const [isMobileApp, setIsMobileApp] = useState<boolean | null>(null);

  useEffect(() => {
    setIsMobileApp(Capacitor.isNativePlatform());
  }, []);

  return isMobileApp;
};