'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { useIsMobileApp } from '../hooks/useIsMobileApp';
import type { PluginListenerHandle } from '@capacitor/core';

let lastProcessedUrl: string | null = null;
let lastProcessedTimestamp: number = 0;

const processAuthUrl = async (url: URL, router: any) => {
 
  const now = Date.now();
  if (url.href === lastProcessedUrl && (now - lastProcessedTimestamp) < 3000) { // 3 second cooldown
    console.log(`[DEBUG] Debouncing duplicate URL received: ${url.href}. SKIPPING.`);
    return; // Exit immediately
  }
  lastProcessedUrl = url.href;
  lastProcessedTimestamp = now;

  console.log('[DEBUG] processAuthUrl: Received URL ->', url.toString());

  const searchParams = url.searchParams;
  const hashParams = new URLSearchParams(url.hash.substring(1));

  const code = searchParams.get('code');
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');

  const type = hashParams.get('type');
  console.log('[DEBUG] processAuthUrl: Parsed type from hash ->', type);
  console.log('[DEBUG] processAuthUrl: Parsed Code ->', code);
  console.log('[DEBUG] processAuthUrl: Parsed Access Token ->', accessToken);
  // --- END LOGS ---

  let sessionData = null;
  let sessionError = null;

  if (code) {
    console.log('[DEBUG] processAuthUrl: Found OAuth code. Exchanging for session...');
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    sessionData = data;
    sessionError = error;
    // --- ADDED LOGS ---
    console.log('[DEBUG] processAuthUrl: exchangeCodeForSession DATA ->', JSON.stringify(data, null, 2));
    console.log('[DEBUG] processAuthUrl: exchangeCodeForSession ERROR ->', JSON.stringify(error, null, 2));
    // --- END LOGS ---
  } else if (accessToken && refreshToken) {
    console.log('[DEBUG] processAuthUrl: Found magic link tokens. Setting session...');
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    sessionData = data;
    sessionError = error;
  } else {
    console.warn('[DEBUG] processAuthUrl: No usable code or tokens found in the URL.');
    return;
  }

  if (sessionError) {
    console.error('[DEBUG] processAuthUrl: Error establishing session.', sessionError);
    router.replace('/auth/login?error=auth_failed');
    return;
  }

 if (sessionData && sessionData.session) {

    if (type === 'invite') {
      console.log('[DEBUG] processAuthUrl: Invite flow detected. Redirecting to complete-profile.');
      router.replace('/auth/complete-profile');
    } else {
      console.log('[DEBUG] processAuthUrl: Standard flow. Redirecting to dashboard.');
      router.replace('/dashboard');
    }
    // --- END UPDATE ---
  } else {
    console.warn('[DEBUG] processAuthUrl: Auth process completed, but no session was returned.');
  }
};

export const useDeepLinkHandler = () => {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  // 3. REMOVE the useRef declaration from inside the hook.
  // const hasProcessedLaunchUrl = useRef(false); // <-- DELETE THIS LINE

  useEffect(() => {
    console.log('[DEBUG] useDeepLinkHandler: Hook is mounting. isMobileApp ->', isMobileApp);
    let listener: PluginListenerHandle | null = null;

    const setupMobileListeners = async () => {
      console.log('[DEBUG] useDeepLinkHandler: Setting up mobile listeners.');
      const { App } = await import('@capacitor/app');

      listener = await App.addListener('appUrlOpen', async (event) => {
        console.log('[DEBUG] useDeepLinkHandler: appUrlOpen event fired!');
        const url = new URL(event.url);
        await processAuthUrl(url, router);
      });
  
      const launchUrl = await App.getLaunchUrl();

      // 4. Update the condition to use the module-level variable.
      if (launchUrl && launchUrl.url && !hasProcessedLaunchUrl) {
        // Mark as processed immediately.
        hasProcessedLaunchUrl = true; 
        
        console.log('[DEBUG] useDeepLinkHandler: App was launched with a URL. PROCESSING...');
        const url = new URL(launchUrl.url);
        await processAuthUrl(url, router);
      } else if (launchUrl && launchUrl.url && hasProcessedLaunchUrl) {
        console.log('[DEBUG] useDeepLinkHandler: App launch URL already processed. SKIPPING.');
      } else {
        console.log('[DEBUG] useDeepLinkHandler: App was not launched with a URL.');
      }
    };

    if (isMobileApp) {
      setupMobileListeners();
    }

    return () => {
      if (listener) {
        listener.remove();
      }
    };
    
  }, [router, isMobileApp]);
};