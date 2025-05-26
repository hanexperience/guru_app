import { createClient, SupabaseClientOptions } from '@supabase/supabase-js'

const SUPABASE_URL       = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_ANON_KEY  = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const options: SupabaseClientOptions = {
  auth: {
    persistSession:   true,
    detectSessionInUrl: true,
  }
}

// ← named export supabase
export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  options
)
