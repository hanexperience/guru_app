// src/app/components/SessionListener.tsx
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation' // 1. Import the router
import { supabase } from '@/lib/supabaseClient'

export default function SessionListener() {
  const router = useRouter(); // 2. Get the router instance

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

    // This part is fine, it handles the initial session check on page load.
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
          upsertUser(session.user);
          // --- 3. ADD NAVIGATION LOGIC ---
          // When the user signs in, redirect them to the dashboard.
          console.log('[SessionListener] User signed in. Redirecting to /dashboard.');
          router.replace('/dashboard');
        }

        if (event === 'SIGNED_OUT') {
          // When the user signs out, redirect them to the login page.
          console.log('[SessionListener] User signed out. Redirecting to /auth/login.');
          router.replace('/auth/login');
        }
      }
    )

    return () => {
      console.log('[SessionListener] unsubscribing')
      subscription?.unsubscribe()
    }
  }, [router]) // 4. Add router to the dependency array

  return null
}