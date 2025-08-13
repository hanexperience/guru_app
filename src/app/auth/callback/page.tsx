// src/app/auth/callback/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

export default function CallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const getSessionAndRedirect = async () => {
      // The Supabase client automatically handles the session from the URL hash.
      // We just need to wait for it to be set and then retrieve it.
      // A small delay gives the client time to process the URL.
      await new Promise(resolve => setTimeout(resolve, 100));

      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        // If a session is found, the user is logged in.
        // Redirect them to the dashboard.
        router.replace('/dashboard');
      } else {
        // If no session is found, something went wrong.
        router.replace('/auth/login?error=Authentication%20failed');
      }
    };

    getSessionAndRedirect();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-lg font-medium">Please wait while we securely log you in...</p>
    </div>
  );
}