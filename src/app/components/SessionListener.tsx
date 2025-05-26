'use client'

import { useEffect } from 'react'
import { supabase } from '@/lib/supabaseClient'

export default function SessionListener() {
  useEffect(() => {
    console.log('[SessionListener] mounted')

    // 1️⃣ On initial load, check for an existing session
    supabase.auth.getSession().then(({ data }) => {
      console.log('[SessionListener] getSession →', data)
      if (data.session?.user) {
        upsertUser(data.session.user)
      }
    })

    // 2️⃣ Subscribe to EVERY auth‐state change
    const { data: sub } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('[SessionListener] onAuthStateChange →', event, session)
        if (event === 'SIGNED_IN' && session?.user) {
          upsertUser(session.user)
        }
      }
    )

    return () => {
      console.log('[SessionListener] unsubscribing')
      sub?.unsubscribe()
    }
  }, [])

  async function upsertUser(u: { id: string; email: string | null }) {
    console.log('[SessionListener] upsertUser start →', u.id, u.email)
    const { data, error } = await supabase
    .from('users')
    .upsert(
      { user_id: u.id, email: u.email },
      { onConflict: 'user_id' }
    )
    console.log('[SessionListener] upsertUser result →', { data, error })
  }

  return null
}
