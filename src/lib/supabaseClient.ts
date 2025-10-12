// src/lib/supabaseClient.ts

import { createBrowserClient } from '@supabase/ssr'
import { SupabaseClientOptions } from '@supabase/supabase-js'

console.log('DEBUG: supabaseClient.ts module is being evaluated.');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const authOptions: SupabaseClientOptions<"public">["auth"] = {
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: true, 
};

if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform()) {
  console.log('DEBUG: Platform is Capacitor. Adding CapacitorStorageAdapter.');
  try {
    const { CapacitorStorageAdapter } = require('./CapacitorStorageAdapter');
    authOptions.storage = CapacitorStorageAdapter;

    authOptions.detectSessionInUrl = false;
  } catch (e) {
    console.error('DEBUG: FAILED to load CapacitorStorageAdapter.', e);
  }
} else {
    if (typeof window !== 'undefined') {
      console.log('DEBUG: Platform is Web. Using default cookie storage.');
    }
}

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