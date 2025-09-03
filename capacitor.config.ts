import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.covered.app',
  appName: 'Covered',
  webDir: 'out',

  plugins: {
    SplashScreen: {
      launchShowDuration: 2500,
      launchAutoHide: true,
      backgroundColor: "#10B981",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER", 
      showSpinner: false,
    },
    // --- FIX STARTS HERE ---
    // Added CapacitorCookies to handle sessions correctly.
    CapacitorCookies: {
      enabled: true,
    },
    // Added DeepLinking to capture the auth callback URL.
    DeepLinking: {
      scheme: 'com.covered.app',
    },
    // --- FIX ENDS HERE ---
  },

  android: {
    overrideUserAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36',
    appendUserAgent: 'CoveredApp'
  }
};

export default config;

