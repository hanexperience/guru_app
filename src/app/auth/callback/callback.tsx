'use client'

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMobileApp = useIsMobileApp();

  useEffect(() => {
    const handleAuthCallback = async () => {
      const code = searchParams.get('code');
      const next = searchParams.get('next');
      const redirectPath = isMobileApp ? '/smart_groceries' : '/dashboard';

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          router.replace(redirectPath);
        } else {
          // You might want to handle errors more gracefully here
          console.error("Error exchanging code:", error);
          router.replace('/auth/login?error=Failed to sign in.');
        }
      } else {
        // If no code is present, it's a normal login.
        // We'll still check for a session to be safe.
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          router.replace(redirectPath);
        }
      }
    };
    
    handleAuthCallback();

  }, [searchParams, router, isMobileApp]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-lg font-medium">Finalizing sign-in, please wait...</p>
    </div>
  );
}