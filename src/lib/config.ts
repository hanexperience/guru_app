import { Capacitor } from '@capacitor/core';

console.log(`[Config] React process.env.NODE_ENV is: "${process.env.NODE_ENV}"`);

// URL for your Supabase Functions
const SUPABASE_FUNCTIONS_URL = process.env.NEXT_PUBLIC_API_URL;

// --- FIX STARTS HERE ---
// Get the Railway URL from environment variables
// Use NEXT_PUBLIC_RAILWAY_API_URL to ensure it's available on the client-side
let railwayApiUrl = process.env.NEXT_PUBLIC_RAILWAY_API_URL || '';

// Safeguard: Automatically add the https:// protocol if it's missing.
// This prevents the browser from treating it as a relative path.
if (railwayApiUrl && !railwayApiUrl.startsWith('http')) {
  console.warn(`[Config] NEXT_PUBLIC_RAILWAY_API_URL is missing a protocol. Prepending "https://".`);
  railwayApiUrl = `https://${railwayApiUrl}`;
}
// --- FIX ENDS HERE ---


// We will use the live Supabase Functions for both development and production.
export const API_URL = SUPABASE_FUNCTIONS_URL;

// Export the corrected Railway URL for specific fetch calls
export const RAILWAY_URL = railwayApiUrl;

console.log(`[Config] Supabase API URL is set to: "${API_URL}"`);
console.log(`[Config] Railway API URL is set to: "${RAILWAY_URL}"`);