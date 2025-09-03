'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { useIsMobileApp } from '../hooks/useIsMobileApp';
// Note: We are no longer importing { App } from '@capacitor/app' here.
import type { PluginListenerHandle } from '@capacitor/core';

/**
 * This helper function manually parses the incoming URL and uses the appropriate
 * Supabase method to establish a session.
 */
const processAuthUrl = async (url: URL, router: any) => {
  console.log('DEEP LINK HANDLER: Starting to process URL:', url.toString());

  const searchParams = url.searchParams;
  const hashParams = new URLSearchParams(url.hash.substring(1));

  const code = searchParams.get('code');
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');

  let sessionData = null;
  let sessionError = null;

  if (code) {
    console.log('DEEP LINK HANDLER: Found OAuth code. Exchanging for session...');
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    sessionData = data;
    sessionError = error;
  } else if (accessToken && refreshToken) {
    console.log('DEEP LINK HANDLER: Found magic link tokens. Setting session...');
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    sessionData = data;
    sessionError = error;
  } else {
    console.warn('DEEP LINK HANDLER: No usable code or tokens found in the URL.');
    return;
  }

  if (sessionError) {
    console.error('DEEP LINK HANDLER: Error establishing session.', sessionError);
    router.replace('/auth/login?error=auth_failed');
    return;
  }

  if (sessionData && sessionData.session) {
    console.log('DEEP LINK HANDLER: Session successfully established! Redirecting to dashboard.');
    router.replace('/dashboard');
  } else {
    console.warn('DEEP LINK HANDLER: Auth process completed, but no session was returned.');
  }
};


export const useDeepLinkHandler = () => {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();

  useEffect(() => {
    let listener: PluginListenerHandle | null = null;

    // This function now contains all mobile-specific logic and imports
    const setupMobileListeners = async () => {
      console.log('DEEP LINK HANDLER: Hook is active on mobile.');
      
      // --- FIX: DYNAMICALLY IMPORT CAPACITOR PLUGINS ---
      const { App } = await import('@capacitor/app');

      listener = await App.addListener('appUrlOpen', async (event) => {
        console.log('DEEP LINK HANDLER: appUrlOpen event fired for running app.');
        const url = new URL(event.url);
        await processAuthUrl(url, router);
      });
  
      const launchUrl = await App.getLaunchUrl();
      if (launchUrl && launchUrl.url) {
        console.log('DEEP LINK HANDLER: App was launched with a URL.');
        const url = new URL(launchUrl.url);
        await processAuthUrl(url, router);
      } else {
        console.log('DEEP LINK HANDLER: App was not launched with a URL.');
      }
    };

    // Only run the mobile setup if we are in the mobile app environment.
    if (isMobileApp) {
      setupMobileListeners();
    }

    // The cleanup function will run when the component unmounts.
    return () => {
      if (listener) {
        console.log('DEEP LINK HANDLER: Cleaning up listener.');
        listener.remove();
      }
    };
    
  }, [router, isMobileApp]);
};

