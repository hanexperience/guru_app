// app/auth/callback/page.tsx or pages/auth/callback.tsx
'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '../../../lib/supabaseClient'

export default function Callback() {
  const router = useRouter()
  const params = useSearchParams()

  useEffect(() => {
    const url = window.location.href
    supabase.auth
      .getSessionFromUrl({ storeSession: true })
      .then(({ error }) => {
        if (error) {
          console.error('Auth callback error', error)
          router.push('/auth/login')
        } else {
          router.push('/dashboard')
        }
      })
  }, [router])

  return <p className="p-4">Logging you in…</p>
}
