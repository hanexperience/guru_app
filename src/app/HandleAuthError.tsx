'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function HandleAuthError() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // This runs once on the client when the component loads
    const hash = window.location.hash;

    // Check if the URL hash has the error from Supabase
    if (hash.includes('error_description=Email+link+is+invalid')) {
      // 1. We found the error from a used/invalid link.
      // 2. Redirect to the login page with a clean query param we can read.
      router.replace('/auth/login?error=invalid_link');
    }
    
    // Also check if the URL *already* has the error (e.g. on page refresh)
    const error = searchParams.get('error');
    if (error === 'invalid_link' && window.location.hash) {
      // Clean up the URL hash if it's still there
      router.replace('/auth/login?error=invalid_link');
    }

  }, [router, searchParams]);

  return null; // This component renders nothing
}