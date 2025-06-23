// lib/supabaseClient.ts

import { createBrowserClient } from '@supabase/ssr'
import { CapacitorStorageAdapter } from './CapacitorStorageAdapter'; // 1. Import the adapter


const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// This creates a client specifically for use in browser components.
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey)