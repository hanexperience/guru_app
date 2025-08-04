// src/lib/supabase/client.ts

import { createBrowserClient } from '@supabase/ssr'

// Define a function to create a client-side Supabase client
export const createSupabaseBrowserClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )