import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.covered.app',
  appName: 'Covered',
  webDir: 'out',

  plugins: {
    SplashScreen: {
      launchShowDuration: 2500,
      launchAutoHide: true,
      backgroundColor: "#10B981", // You can keep this for the background color if your images have transparency
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER", 
      showSpinner: false,
    }
  },

  android: {
    overrideUserAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36',
    appendUserAgent: 'CoveredApp'
  }
};

export default config;