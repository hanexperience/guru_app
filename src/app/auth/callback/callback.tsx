'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function Callback() {
  const router = useRouter()

  useEffect(() => {
    supabase.auth
      .getSessionFromUrl({ storeSession: true })
      .then(({ error }) => {
        if (error) {
          console.error('Auth callback error', error)
          router.replace('/auth/login')
        } else {
          // ← on success, go straight to dashboard
          router.replace('/dashboard')
        }
      })
  }, [router])

  return <p className="p-4">Logging you in…</p>
}
