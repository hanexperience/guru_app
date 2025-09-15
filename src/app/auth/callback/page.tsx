// /app/auth/callback/page.tsx (Final Hybrid Version)

'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';

export default function CallbackPage() {
  const router = useRouter();
  const { session, supabase } = useSupabase();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // This effect runs for both link types.
    if (hasProcessed.current) return;

    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const type = hashParams.get('type');

    // --- LOGIC SWITCH BASED ON LINK TYPE ---

    if (type === 'invite') {
      // PATH 1: INVITE LINK -> Use the manual workaround
      hasProcessed.current = true; // Process only once
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');

      if (accessToken && refreshToken) {
        supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        }).then(({ error }) => {
          if (error) {
            console.error("Error setting invite session:", error);
            router.replace('/auth/login?error=invite_failed');
          } else {
            // Success, now redirect to complete the profile.
            router.replace('/auth/complete-profile');
          }
        });
      }
    } else {
      // PATH 2: MAGIC LINK -> Use the automatic provider method
      // We just wait for the session object to become available.
      if (session) {
        hasProcessed.current = true; // Process only once
        router.replace('/dashboard');
      }
    }

  }, [session, supabase, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p>Please wait while we securely log you in...</p>
    </div>
  );
}