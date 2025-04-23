'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function SessionListener() {
  const router = useRouter()

  useEffect(() => {
    const hash = window.location.hash
    if (hash.includes('access_token')) {
      const params = new URLSearchParams(hash.slice(1))  // remove leading '#'
      const access_token  = params.get('access_token')
      const refresh_token = params.get('refresh_token')

      if (access_token && refresh_token) {
        supabase.auth
          .setSession({ access_token, refresh_token })
          .then(({ error }) => {
            if (error) {
              console.error('Session set error:', error.message)
            } else {
              // remove the hash so you don’t keep parsing it on reload
              window.history.replaceState(null, '', window.location.pathname)
              router.replace('/dashboard')
            }
          })
      }
    }
  }, [router])

  return null
}
