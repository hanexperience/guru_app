import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.covered.app',
  appName: 'Covered',
  webDir: 'out',

ios: {
    // This was correct in your original file
    contentInset: 'always', 

    // This block contains the settings for the underlying web view
    preferences: { 
      'AllowInlineMediaPlayback': true,
      'mediaTypesRequiringUserActionForPlayback': 'none'
    }
  },

  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    SplashScreen: {
      launchShowDuration: 2500,
      launchAutoHide: true,
      backgroundColor: "#10B981",
      showSpinner: false,
    },
    CapacitorCookies: {
      enabled: true,
    },
  },

  android: {
    overrideUserAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36',
    appendUserAgent: 'CoveredApp',
    excludePlugins: ['@revenuecat/purchases-capacitor']
  }
};

export default config;