// capacitor.config.ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.covered.app',
  appName: 'Covered',
  webDir: 'out',

  /*
   * The 'server' property should be removed or commented out for production builds.
   * It's used for live-reload during development and points your app to a dev server.
   */
  // server: {
  //   url: process.env.CAP_SERVER_URL || 'http://10.0.2.2:3000',
  //   cleartext: true,
  // },

  android: {
    overrideUserAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36',
    appendUserAgent: 'CoveredApp'
  }
};

export default config;
