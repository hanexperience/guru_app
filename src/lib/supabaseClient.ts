// src/lib/supabaseClient.ts

import { createBrowserClient } from '@supabase/ssr'
import { Capacitor } from '@capacitor/core'
import { CapacitorStorageAdapter } from './CapacitorStorageAdapter'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// This helper function checks the platform and returns the correct storage option.
const getStorage = () => {
  if (Capacitor.isNativePlatform()) {
    console.log('Using Capacitor storage for mobile app.')
    return CapacitorStorageAdapter
  }
  
  console.log('Using default cookie storage for web.')
  return undefined // Use default browser cookie storage for the website
}

// Create the Supabase client
export const supabase = createBrowserClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      storage: getStorage(),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
)

// This part is fine for debugging and can be kept.
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).supabase = supabase
}