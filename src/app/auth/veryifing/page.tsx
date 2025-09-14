'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';

export default function VerifyingPage() {
  const router = useRouter();

  useEffect(() => {
    // This page's only job is to listen for the SIGNED_IN event
    // that happens when the token in the URL is processed.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        // As soon as the user is signed in, we immediately redirect them
        // to the page where they can set their password.
        router.replace('/auth/complete-profile');
      }
    });

    // Cleanup the listener when the component unmounts
    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p>Verifying your invitation, please wait...</p>
    </div>
  );
}