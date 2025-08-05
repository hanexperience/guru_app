// src/app/components/SessionListener.tsx
'use client'

import { useEffect } from 'react'
// 1. Import the function to create the client
import { createSupabaseBrowserClient } from '@/lib/supabase/client'

// 2. Make sure it uses a default export
export default function SessionListener() {
  // 3. Call the function here to create the client instance
  const supabase = createSupabaseBrowserClient();

  useEffect(() => {
    console.log('[SessionListener] mounted')

    const upsertUser = async (u: { id: string; email?: string | null }) => {
        console.log('[SessionListener] upsertUser start →', u.id, u.email)
        await supabase
          .from('users')
          .upsert(
            { user_id: u.id, email: u.email },
            { onConflict: 'user_id' }
          )
    }

    supabase.auth.getSession().then(({ data }) => {
      console.log('[SessionListener] getSession →', data)
      if (data.session?.user) {
        upsertUser(data.session.user)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('[SessionListener] onAuthStateChange →', event, session)
        if (event === 'SIGNED_IN' && session?.user) {
          upsertUser(session.user)
        }
      }
    )

    return () => {
      console.log('[SessionListener] unsubscribing')
      subscription?.unsubscribe()
    }
  }, [supabase]) // Add supabase to dependency array

  return null
}