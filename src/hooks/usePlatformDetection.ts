'use client';

import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export const usePlatformDetection = () => {
  const [platform, setPlatform] = useState({
    isNativeApp: false,
    isMobileBrowser: false,
    isDesktop: true, // Default to desktop
  });

  useEffect(() => {
    // This check only runs on the client side
    if (Capacitor.isNativePlatform()) {
      setPlatform({ isNativeApp: true, isMobileBrowser: false, isDesktop: false });
    } else {
      // Use the navigator user agent to detect mobile browsers
      const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile) {
        setPlatform({ isNativeApp: false, isMobileBrowser: true, isDesktop: false });
      } else {
        setPlatform({ isNativeApp: false, isMobileBrowser: false, isDesktop: true });
      }
    }
  }, []); // The empty array ensures this runs only once

  return platform;
};
