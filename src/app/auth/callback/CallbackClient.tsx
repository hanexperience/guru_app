'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

// A helper hook to check if running in a mobile app context
const useIsMobileApp = () => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    // This hook is designed to work in a browser environment,
    // where `window` is available.
    if (typeof window !== 'undefined') {
      const checkDevice = () => setIsMobile(window.innerWidth < 768);
      checkDevice();
      window.addEventListener('resize', checkDevice);
      return () => window.removeEventListener('resize', checkDevice);
    }
  }, []);

  return isMobile;
};

export default function CallbackClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMobileApp = useIsMobileApp();
  const supabase = createSupabaseBrowserClient();

  useEffect(() => {
    const handleAuthCallback = async () => {
      const code = searchParams.get('code');
      const redirectPath = isMobileApp ? '/smart_groceries' : '/dashboard';

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error) {
            router.replace(redirectPath);
          } else {
            console.error('Error exchanging code:', error);
            // OLD LINE:
            // router.replace('/auth/login?error=Failed to sign in.');
            
            // NEW LINE:
            router.replace(`/auth/login?error=${encodeURIComponent(error.message)}`);
          }
        } else {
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