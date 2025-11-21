'use client';

import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export const usePlatformDetection = () => {
  const [platformInfo, setPlatformInfo] = useState({
    // STRICT NATIVE CHECKS (Keep these for your logic that needs native plugins)
    isNativeApp: false,
    isIOS: false,     // True ONLY if running as a Native iOS App
    isAndroid: false, // True ONLY if running as a Native Android App
    
    // DEVICE CHECKS (Safe for UI logic, like showing download buttons)
    isOnIOSDevice: false,     // True on iPhone/iPad (App OR Browser)
    isOnAndroidDevice: false, // True on Android (App OR Browser)
    
    isDesktop: true,
    isMobileBrowser: false,
  });

  useEffect(() => {
    const platform = Capacitor.getPlatform();
    const isNative = platform !== 'web';
    
    // User Agent Checks
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
    const isAndroidUA = /android/i.test(userAgent);
    // Detect iOS (iPad, iPhone, iPod) and exclude Windows Phone edge cases
    const isIOSUA = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;

    const isMobileUA = isAndroidUA || isIOSUA;

    setPlatformInfo({
      // 1. Existing Strict Logic (Preserves your app stability)
      isNativeApp: isNative,
      isIOS: platform === 'ios',
      isAndroid: platform === 'android',

      // 2. New UI Logic (For Marketing Page)
      isOnIOSDevice: platform === 'ios' || isIOSUA,
      isOnAndroidDevice: platform === 'android' || isAndroidUA,

      isDesktop: !isNative && !isMobileUA,
      isMobileBrowser: !isNative && isMobileUA,
    });
  }, []);

  return platformInfo;
};