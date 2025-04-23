'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function AuthCallbackPage() {
  const router = useRouter()
  const [msg, setMsg] = useState('Finalizing sign-in…')

  useEffect(() => {
    supabase.auth.getSessionFromUrl({ storeSession: true })
      .then(({ data, error }) => {
        if (error) {
          setMsg(error.message)
        } else {
          setMsg('Success! Redirecting…')
          setTimeout(() => router.replace('/dashboard'), 1000)
        }
      })
  }, [router])

  return <div className="min-h-screen flex items-center justify-center">{msg}</div>
}
