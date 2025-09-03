'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { App } from '@capacitor/app';
import { supabase } from '@/lib/supabaseClient';

/**
 * This helper function tells the Supabase client to re-evaluate the session.
 * When the app is opened via a deep link, the URL might contain session information
 * (either from a magic link or an OAuth redirect). By calling getSession(), we
 * trigger the client to process the URL and establish a session if valid tokens
 * or codes are present.
 */
const processAuthRedirect = async (router: any) => {
  console.log('DEEP LINK HANDLER: Auth redirect detected. Forcing session refresh.');

  // A small delay gives the Supabase client time to initialize and process the redirect URL.
  await new Promise(resolve => setTimeout(resolve, 100));

  const { data: { session }, error } = await supabase.auth.getSession();

  if (error) {
    console.error('DEEP LINK HANDLER: Error refreshing session from deep link.', error);
    router.replace('/auth/login?error=session_refresh_failed');
    return;
  }

  if (session) {
    console.log('DEEP LINK HANDLER: Session successfully established from deep link! Redirecting to dashboard.');
    router.replace('/dashboard');
  } else {
    console.warn('DEEP LINK HANDLER: Deep link processed, but no session was found.');
    // We don't redirect here, as the user might already be on a valid page.
  }
};


export const useDeepLinkHandler = () => {
  const router = useRouter();

  useEffect(() => {
    console.log('DEEP LINK HANDLER: Hook is now active.');

    // 1. Handle deep links that are received while the app is already running
    const listener = App.addListener('appUrlOpen', async (event) => {
      console.log('DEEP LINK HANDLER: appUrlOpen event fired for running app.', event.url);
      await processAuthRedirect(router);
    });

    // 2. Check if the app was opened from a cold start with a deep link
    const checkLaunchUrl = async () => {
      const launchUrl = await App.getLaunchUrl();
      if (launchUrl && launchUrl.url) {
        console.log('DEEP LINK HANDLER: App was launched with a URL.', launchUrl.url);
        await processAuthRedirect(router);
      } else {
        console.log('DEEP LINK HANDLER: App was not launched with a URL.');
      }
    };

    checkLaunchUrl();

    return () => {
      console.log('DEEP LINK HANDLER: Cleaning up listener.');
      listener.remove();
    };
  }, [router]);
};

