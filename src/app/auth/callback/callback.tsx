'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
export default function AuthCallbackPage() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp(); // Get the mobile state

  useEffect(() => {
    const handleRedirect = () => {
      const redirectPath = isMobileApp ? '/smart_groceries' : '/dashboard';
      router.replace(redirectPath);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        handleRedirect();
      }
    });

    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        handleRedirect();
      }
    };

    checkSession();

    return () => {
      subscription.unsubscribe();
    };
  }, [router, isMobileApp]); // Add isMobileApp to the dependency array

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-lg font-medium">Finalizing sign-in, please wait...</p>
    </div>
  );
}
