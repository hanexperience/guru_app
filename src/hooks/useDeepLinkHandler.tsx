'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { App } from '@capacitor/app';
import { supabase } from '@/lib/supabaseClient';

export const useDeepLinkHandler = () => {
  const router = useRouter();

  useEffect(() => {
    // Listen for the appUrlOpen event
    const listener = App.addListener('appUrlOpen', async (event) => {
      // The event.url will be your deep link: com.covered.app://auth/callback#...
      // We need to parse the URL to extract the session information.
      const url = new URL(event.url);
      const hash = url.hash.substring(1); // Remove the leading '#'

      if (hash) {
        const params = new URLSearchParams(hash);
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');

        if (accessToken && refreshToken) {
          // Set the session in the Supabase client
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (!error) {
            // Redirect to the dashboard or desired page within the app
            router.replace('/dashboard');
          } else {
            // Handle error, maybe redirect to login with an error message
            router.replace('/auth/login?error=deep_link_failed');
          }
        }
      }
    });

    // Clean up the listener when the component unmounts
    return () => {
      listener.remove();
    };
  }, [router]);
};
