// /app/auth/callback/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider'; // 1. Import the hook

export default function CallbackPage() {
  const router = useRouter();
  const { session } = useSupabase(); // 2. Get the session state from the global provider

  useEffect(() => {
    // 3. This effect runs whenever the session changes.
    // When the magic link is processed, the session will no longer be null.
    if (session) {
      // 4. As soon as we have a session, redirect to the dashboard.
      router.replace('/dashboard');
    }
  }, [session, router]);

  // The component still just renders a loading state while waiting for the redirect.
  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-lg font-medium">Please wait while we securely log you in...</p>
    </div>
  );
}