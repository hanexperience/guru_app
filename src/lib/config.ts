/ lib/config.ts
import { Capacitor } from '@capacitor/core';

console.log(`[Config] React process.env.NODE_ENV is: "${process.env.NODE_ENV}"`);

// URL for your Supabase Functions
const SUPABASE_FUNCTIONS_URL = process.env.NEXT_PUBLIC_API_URL;

// FIX: Add a new variable for your Railway backend URL
const RAILWAY_API_URL = process.env.NEXT_PUBLIC_RAILWAY_API_URL;

// We will use the live Supabase Functions for both development and production.
export const API_URL = SUPABASE_FUNCTIONS_URL;

// FIX: Export the Railway URL so you can use it for specific fetch calls
export const RAILWAY_URL = RAILWAY_API_URL;

console.log(`[Config] Supabase API URL is set to: "${API_URL}"`);
console.log(`[Config] Railway API URL is set to: "${RAILWAY_URL}"`);