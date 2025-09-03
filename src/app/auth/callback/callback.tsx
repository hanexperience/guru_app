'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

export default function CallbackPage() {
  console.log('DEBUG: CallbackPage component has started rendering.');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    console.log('DEBUG: useEffect in CallbackPage has started.');

    const exchangeCodeForSession = async (code: string) => {
      console.log('DEBUG: exchangeCodeForSession function called with code:', code);
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      
      if (error) {
        console.error('DEBUG: Supabase code exchange error:', error);
        router.replace('/auth/login?error=Authentication%20failed');
        return;
      }

      if (data.session) {
        console.log('DEBUG: Session successfully exchanged! Redirecting to dashboard.');
        router.replace('/dashboard');
      } else {
        console.warn('DEBUG: Code exchange was successful, but no session was returned.');
        router.replace('/auth/login?error=Authentication%20failed');
      }
    };

    const code = searchParams.get('code');
    console.log('DEBUG: Retrieved code from URL params:', code);

    if (code) {
      exchangeCodeForSession(code);
    } else {
      // This might happen if the page is loaded without a code.
      // We also check for magic link tokens here as a fallback.
      const hash = window.location.hash;
      if (hash.includes('access_token')) {
         console.log('DEBUG: Magic link hash detected. Supabase will handle it automatically.');
         // For magic links, Supabase JS client handles the session from the hash.
         // A short delay allows it to process, then we check the session.
         setTimeout(() => {
            supabase.auth.getSession().then(({ data }) => {
                if (data.session) {
                    console.log('DEBUG: Magic link session found! Redirecting.');
                    router.replace('/dashboard');
                } else {
                    console.warn('DEBUG: Magic link processed, but no session found.');
                    router.replace('/auth/login?error=Invalid%20magic%20link');
                }
            });
         }, 500);
      } else {
        console.warn('DEBUG: No code or magic link hash found. Redirecting to login.');
        router.replace('/auth/login?error=Invalid%20callback');
      }
    }

  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-lg font-medium">Please wait while we securely log you in...</p>
    </div>
  );
}

