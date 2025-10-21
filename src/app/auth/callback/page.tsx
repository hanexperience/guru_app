'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';

export default function CallbackPage() {
  const router = useRouter();
  const { session } = useSupabase();
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp(); // This will be null initially

  useEffect(() => {
    // *** THIS IS THE FINAL FIX ***
    // Only execute if we are CONFIRMED to be on desktop (isMobileApp === false).
    // This will not run when isMobileApp is null (undetermined) or true (mobile).
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;

      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const type = hashParams.get('type');

      if (type === 'invite') {
        router.replace('/auth/complete-profile');
      } else {
        router.replace('/grocery-onboarding');
      }
    }
  }, [session, router, isMobileApp]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely log you in...</p>
    </div>
  );
}