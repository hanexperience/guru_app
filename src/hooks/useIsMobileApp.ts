'use client';
import { useState, useEffect } from 'react';

/**
 * A custom hook to determine if the app is running in a mobile-like environment.
 * NOTE: This implementation checks screen width as a proxy for a mobile device.
 * In your actual Capacitor project, your version using `Capacitor.isNativePlatform()`
 * is the correct and more reliable approach. This version is used here to avoid
 * dependency issues in this specific environment.
 *
 * @returns {boolean} - Returns true if the screen width is less than 768px, false otherwise.
 */
export const useIsMobileApp = () => {
  const [isMobileApp, setIsMobileApp] = useState(false);

  useEffect(() => {
    // This effect only runs on the client-side.
    const checkDevice = () => {
      setIsMobileApp(window.innerWidth < 768);
    };

    // Check on mount and on window resize.
    checkDevice();
    window.addEventListener('resize', checkDevice);

    // Cleanup the event listener on component unmount.
    return () => {
      window.removeEventListener('resize', checkDevice);
    };
  }, []); // Empty dependency array ensures this effect runs only once on mount.

  return isMobileApp;
};
