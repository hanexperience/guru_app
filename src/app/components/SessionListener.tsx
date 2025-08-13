// src/app/components/SessionListener.tsx
'use client'

import { useEffect } from 'react'
// 1. Change the import to use your single, shared browser client
import { supabase } from '@/lib/supabaseClient'

export default function SessionListener() {
  // 2. REMOVED: No need to create the client here, we import it directly.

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
  }, []) // 3. The dependency array is now empty because the imported `supabase` object will never change.

  return null
}