// lib/supabaseClient.ts
import { createClient, SupabaseClientOptions } from '@supabase/supabase-js'
// 👉 If you have a generated DB type, uncomment the line below:
// import type { Database } from './database.types'

const SUPABASE_URL    = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// These options will:
// 1) persist the session in localStorage
// 2) detect & store the session when Supabase redirects back with an access_token in the URL
const options: SupabaseClientOptions = {
  auth: {
    persistSession: true,
    detectSessionInUrl: true,
  }
}

// If you have a Database type, pass it in as a generic:
// export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, options)
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, options)
