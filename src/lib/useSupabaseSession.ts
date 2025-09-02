// Corrected useSupabaseSession hook
import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import type { Session } from '@supabase/supabase-js'

export default function useSupabaseSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const handleInitialSession = async () => {
      const { data: { session: sess } } = await supabase.auth.getSession();
      setSession(sess);
      setUserId(sess?.user?.id ?? null);
      setLoading(false);
    };

    handleInitialSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, sess) => {
        setSession(sess);
        setUserId(sess?.user?.id ?? null);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []); // Empty dependency array to run only once

  return { session, userId, loading };
}