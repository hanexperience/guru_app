// capacitor.config.ts
import type { CapacitorConfig } from '@capacitor/cli';

// Check if the build is for development or production
const isDevelopment = process.env.NODE_ENV === 'development';

// Define the server block only for development
const server = isDevelopment ? {
  url: 'http://10.0.2.2:3000',
  cleartext: true,
} : undefined;


const config: CapacitorConfig = {
  appId: 'com.covered.app',
  appName: 'Covered',
  // For production, Capacitor bundles the web assets from the 'out' or '.next' directory.
  // For development, it connects to the live server URL below.
  webDir: 'out', // Use 'out' if you run `next export`, or '.next' if you just run `next build`
  
  // Conditionally add the server block
  // This is the key part: the 'server' property will only exist during development.
  ...(server && { server }),

  android: {
    overrideUserAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36',
    appendUserAgent: 'CoveredApp'
  }
};

export default config;