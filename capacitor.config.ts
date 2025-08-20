import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.covered.app',
  appName: 'Covered',
  webDir: 'out',

  // UPDATE THIS SERVER BLOCK
  server: {
    url: "http://192.168.99.104:3000", // <-- ADD THIS LINE
    androidScheme: 'http',
    cleartext: true
  },


  plugins: {
    SplashScreen: {
      launchShowDuration: 2500,
      launchAutoHide: true,
      backgroundColor: "#10B981",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    }
  },

  android: {
    overrideUserAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36',
    appendUserAgent: 'CoveredApp'
  }
};

export default config;