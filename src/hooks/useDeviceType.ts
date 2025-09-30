import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export const useDeviceType = () => {
  const [deviceType, setDeviceType] = useState({
    isNativeApp: false,
    isMobileBrowser: false,
    isDesktop: false,
  });

  useEffect(() => {
    const isNative = Capacitor.isNativePlatform();
    
    // Regex to check for common mobile user agents
    const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );

    setDeviceType({
      isNativeApp: isNative,
      isMobileBrowser: !isNative && isMobileUa,
      isDesktop: !isNative && !isMobileUa,
    });
  }, []);

  return deviceType;
};