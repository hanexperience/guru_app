'use client';

import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export const useIsMobileApp = () => {
  const [isMobileApp, setIsMobileApp] = useState(false);

  useEffect(() => {
    // This check runs only on the client side after the component mounts
    // and correctly determines if the app is running in a native Capacitor container.
    // It will be `true` on your emulator, and `false` in a desktop browser.
    setIsMobileApp(Capacitor.isNativePlatform());
  }, []); // The empty dependency array ensures this runs only once.

  return isMobileApp;
};