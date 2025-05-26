import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import type { Session } from '@supabase/supabase-js'

export default function useSupabaseSession(
  redirectTo = '/auth/login'
) {
  const router  = useRouter()
  const [session, setSession]   = useState<Session | null>(null)
  const [userId, setUserId]     = useState<string | null>(null)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const sess = data.session
      if (!sess) {
        router.replace(redirectTo)
      } else {
        setSession(sess)
        setUserId(sess.user.id)
      }
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, sess) => {
        setSession(sess)
        setUserId(sess?.user?.id ?? null)
        if (!sess) router.replace(redirectTo)
      }
    )
    return () => listener.subscription.unsubscribe()
  }, [router, redirectTo])

  return { session, userId, loading }
}
