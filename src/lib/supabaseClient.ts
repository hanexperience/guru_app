// src/lib/supabaseClient.ts

import { createBrowserClient } from '@supabase/ssr'
import { SupabaseClientOptions } from '@supabase/supabase-js'

console.log('DEBUG: supabaseClient.ts module is being evaluated.');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// 1. Create a base options object
const authOptions: SupabaseClientOptions<"public">["auth"] = {
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: true,
};

// 2. Conditionally add the mobile-only storage option
// This code will only run in the browser.
if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform()) {
  console.log('DEBUG: Platform is Capacitor. Adding CapacitorStorageAdapter.');
  try {
    const { CapacitorStorageAdapter } = require('./CapacitorStorageAdapter');
    authOptions.storage = CapacitorStorageAdapter;
  } catch (e) {
    console.error('DEBUG: FAILED to load CapacitorStorageAdapter.', e);
  }
} else {
    // For web, we do nothing, allowing the client to use its default (cookies).
    if (typeof window !== 'undefined') {
      console.log('DEBUG: Platform is Web. Using default cookie storage.');
    }
}

// 3. Create the client with the final options
export const supabase = createBrowserClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: authOptions,
  }
)

console.log('DEBUG: Supabase client has been created.');

if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).supabase = supabase
}

