// lib/config.ts
import { Capacitor } from '@capacitor/core';

// Determine the platform and environment
const isMobileApp = Capacitor.isNativePlatform();
const isProduction = process.env.NODE_ENV === 'production';

// --- Define the different URLs ---

// Your live production API URL. This should be set in your hosting environment (e.g., Vercel, Netlify).
// Make sure this starts with https://
const PRODUCTION_API_URL = process.env.NEXT_PUBLIC_API_URL; 

// The local URL for web development (your computer's browser).
const LOCAL_API_URL_WEB = 'http://127.0.0.1:5000';

// The special local URL for mobile emulators to connect to your computer.
const LOCAL_API_URL_MOBILE = 'http://10.0.2.2:5000';

let determinedApiUrl: string | undefined;

if (isProduction) {
  // If this is a production build, ALWAYS use the online production URL.
  // This is the most important part of the fix.
  determinedApiUrl = PRODUCTION_API_URL;
} else {
  // If this is a development build, switch based on whether it's the mobile app or web.
  determinedApiUrl = isMobileApp ? LOCAL_API_URL_MOBILE : LOCAL_API_URL_WEB;
}

// Final check to ensure the URL is not undefined in production.
if (!determinedApiUrl) {
  console.error("FATAL: API_URL could not be determined. Make sure NEXT_PUBLIC_API_URL is set in your environment variables for production builds.");
  // Fallback to a local URL to prevent the app from crashing, but log an error.
  determinedApiUrl = LOCAL_API_URL_WEB; 
}


// Export the correctly determined URL.
export const API_URL = determinedApiUrl;
