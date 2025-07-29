import { createBrowserClient } from '@supabase/ssr'
// 1. Ensure the import is a named import (with curly braces)
import { CapacitorStorageAdapter } from './CapacitorStorageAdapter'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createBrowserClient(
  supabaseUrl, 
  supabaseAnonKey, 
  {
    auth: {
      // 2. Use the imported object directly, WITHOUT the "new" keyword.
      storage: CapacitorStorageAdapter, 
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
)


if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).supabase = supabase;
}
