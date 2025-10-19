'use client';

import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export const usePlatformDetection = () => {
  const [platformInfo, setPlatformInfo] = useState({
    isNativeApp: false,
    isIOS: false,
    isAndroid: false,
    isDesktop: true, // Default to desktop for server-side rendering
    isMobileBrowser: false,
  });

  useEffect(() => {
    // This logic runs client-side after the component mounts
    const platform = Capacitor.getPlatform(); // This is the key change

    const isNative = platform !== 'web';
    const isIOSPlatform = platform === 'ios';
    const isAndroidPlatform = platform === 'android';
    
    // Fallback for web browsers
    const userAgent = navigator.userAgent;
    const isMobileUA = /Mobi|Android|iPhone|iPad|iPod/i.test(userAgent);
    const isDesktopUA = !isMobileUA;

    setPlatformInfo({
      isNativeApp: isNative,
      isIOS: isIOSPlatform,
      isAndroid: isAndroidPlatform,
      isDesktop: !isNative && isDesktopUA,
      isMobileBrowser: !isNative && isMobileUA,
    });
  }, []); // Empty array ensures this runs only once on the client

  return platformInfo;
};