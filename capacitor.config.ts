// capacitor.config.ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.covered.app',
  appName: 'Covered',
  webDir: 'out',

  server: {
    // This now dynamically gets the URL.
    url: process.env.CAP_SERVER_URL || 'http://10.0.2.2:3000',

    // If you need HTTP in Android you must allow cleartext:
    cleartext: true,
  },

  android: {
    overrideUserAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36',
    appendUserAgent: 'CoveredApp'
  }
};

export default config;