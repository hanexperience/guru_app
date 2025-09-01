import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import type { Session } from '@supabase/supabase-js'

export default function useSupabaseSession(
  redirectTo = '/auth/login'
) {
  const router  = useRouter()
  const pathname = usePathname()
  const [session, setSession]   = useState<Session | null>(null)
  const [userId, setUserId]     = useState<string | null>(null)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    const handleSession = async () => {
        const { data: { session: sess } } = await supabase.auth.getSession();
        
        // Scenario 1: User is signed in
        if (sess) {
            setSession(sess);
            setUserId(sess.user.id);
            setLoading(false);
            
            // New logic: If signed in on the home page, redirect to smart_groceries
            if (pathname === '/') {
                router.replace('/smart_groceries');
            }
        } 
        // Scenario 2: User is not signed in
        else {
            setSession(null);
            setUserId(null);
            setLoading(false);

            // If not on the home page, redirect to login
            if (pathname !== '/') {
                router.replace(redirectTo);
            }
        }
    };
    
    handleSession();
    
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, sess) => {
        setSession(sess)
        setUserId(sess?.user?.id ?? null)
        
        // This listener ensures that a sign-out event also redirects to login
        if (!sess && pathname !== '/') router.replace(redirectTo)
        
        // New logic for a signed-in event on the home page
        if (sess && pathname === '/') router.replace('/smart_groceries')
      }
    )
    return () => listener.subscription.unsubscribe()
  }, [router, redirectTo, pathname])

  return { session, userId, loading }
}