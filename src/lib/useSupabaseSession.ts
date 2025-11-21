// Corrected useSupabaseSession hook
import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation' 
import { supabase } from '@/lib/supabaseClient'
import type { Session, AuthSubscription } from '@supabase/supabase-js' // 👈 Import AuthSubscription

// Accept redirectPath argument
export default function useSupabaseSession(redirectPath?: string) { 
  const router = useRouter(); 
  const pathname = usePathname(); 
  
  const [session, setSession] = useState<Session | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    
    // 1. DEFINE LISTENER IN THE OUTER SCOPE
    let authListener: { data: AuthSubscription } | null = null; 

    const handleInitialSession = async () => {
      const { data: { session: sess } } = await supabase.auth.getSession();
      
      if (!sess && redirectPath && pathname !== redirectPath) {
        router.push(redirectPath);
        setLoading(false); 
        return; 
      }

      setSession(sess);
      setUserId(sess?.user?.id ?? null);
      setLoading(false);
    };

    handleInitialSession();

    // 2. ASSIGN TO THE NEW VARIABLE
    authListener = supabase.auth.onAuthStateChange(
      (_event, sess) => {
        setSession(sess);
        setUserId(sess?.user?.id ?? null);
      }
    ) as unknown as { data: AuthSubscription }; // Cast to handle the promise-like structure

    return () => {
      // 3. USE THE NEW VARIABLE IN CLEANUP
      if (authListener) {
        authListener.data.subscription.unsubscribe();
      }
    };
  }, [redirectPath, router, pathname]);

  return { session, userId, loading };
}