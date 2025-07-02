'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function AuthCallbackPage() {
  const router = useRouter()

  useEffect(() => {
    // This function will be called to redirect the user
    const handleRedirect = () => {
      // Use replace so the callback page isn't in the browser history
      router.replace('/dashboard');
    };

    // 1. Set up the listener for when the auth state changes.
    // This handles the standard case where the user signs in on this page.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        handleRedirect();
      }
    });

    // 2. Proactively check if a session already exists.
    // This handles the race condition where the session is ready before the listener.
    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        handleRedirect();
      }
    };

    checkSession();

    // When the component is unmounted, unsubscribe from the listener
    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-lg font-medium">Finalizing sign-in, please wait...</p>
    </div>
  );
}