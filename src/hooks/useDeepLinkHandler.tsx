'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { useIsMobileApp } from '../hooks/useIsMobileApp';
import type { PluginListenerHandle } from '@capacitor/core';
import { Browser } from '@capacitor/browser'; // 👈 1. IMPORT THE BROWSER PLUGIN

// These variables are stored at the module level (outside the hook) 
// to persist their state across renders and hook calls.

// 1. Debouncing mechanism for 'appUrlOpen' events
let lastProcessedUrl: string | null = null;
let lastProcessedTimestamp: number = 0;

// 2. State for the initial 'App.getLaunchUrl()' check
let hasProcessedLaunchUrl: boolean = false; 

/**
 * Processes the incoming deep link URL to exchange code or set session tokens with Supabase.
 * @param url The deep link URL received.
 * @param router The Next.js router instance for redirection.
 */
const processAuthUrl = async (url: URL, router: any) => {
 
  const now = Date.now();
  // Debouncing: If the exact same URL was processed in the last 3 seconds, skip it.
  if (url.href === lastProcessedUrl && (now - lastProcessedTimestamp) < 3000) { 
    console.log(`[DEBUG] Debouncing duplicate URL received: ${url.href}. SKIPPING.`);
    return;
  }
  lastProcessedUrl = url.href;
  lastProcessedTimestamp = now;

  console.log('[DEBUG] processAuthUrl: Received URL ->', url.toString());

  const searchParams = url.searchParams;
  // Supabase often puts tokens in the hash (#) part of the URL
  const hashParams = new URLSearchParams(url.hash.substring(1));

  const code = searchParams.get('code');
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');

  const type = hashParams.get('type');
  console.log('[DEBUG] processAuthUrl: Parsed type from hash ->', type);
  console.log('[DEBUG] processAuthUrl: Parsed Code ->', code);
  console.log('[DEBUG] processAuthUrl: Parsed Access Token ->', accessToken);

  let sessionData = null;
  let sessionError = null;

  if (code) {
    console.log('[DEBUG] processAuthUrl: Found OAuth code. Exchanging for session...');
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    sessionData = data;
    sessionError = error;
    console.log('[DEBUG] processAuthUrl: exchangeCodeForSession DATA ->', JSON.stringify(data, null, 2));
    console.log('[DEBUG] processAuthUrl: exchangeCodeForSession ERROR ->', JSON.stringify(error, null, 2));
  } else if (accessToken && refreshToken) {
    console.log('[DEBUG] processAuthUrl: Found magic link tokens. Setting session...');
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    sessionData = data;
    sessionError = error;
  } else {
    console.warn('[DEBUG] processAuthUrl: No usable code or tokens found in the URL. Returning to login.');
    // Optional: Redirect to login if auth failed
    router.replace('/auth/login?error=no_tokens');
    return;
  }

  if (sessionError) {
    console.error('[DEBUG] processAuthUrl: Error establishing session.', sessionError);
    router.replace('/auth/login?error=auth_failed');
    return;
  }

  if (sessionData && sessionData.session) {
    // --- Successful Login/Signup/Invite ---
    if (type === 'invite') {
      console.log('[DEBUG] processAuthUrl: Invite flow detected. Redirecting to complete-profile.');
      router.replace('/auth/complete-profile');
    } else {
      console.log('[DEBUG] processAuthUrl: Standard flow. Redirecting to dashboard.');
      // ❗️ NOTE: You are redirecting to '/dashboard' here.
      // Make sure this is correct. Your /auth/callback page has logic
      // to redirect to '/grocery-onboarding' or '/smart_groceries'.
      // You may want to redirect to '/auth/callback' instead to reuse that logic.
      // e.g., router.replace('/auth/callback' + url.search + url.hash);
      // For now, I will leave your original '/dashboard' redirect.
      router.replace('/dashboard');
    }
  } else {
    console.warn('[DEBUG] processAuthUrl: Auth process completed, but no session was returned.');
    router.replace('/auth/login?error=no_session');
  }
};

/**
 * Hook to listen for deep link events in a Capacitor mobile app.
 */
export const useDeepLinkHandler = () => {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();

  useEffect(() => {
    console.log('[DEBUG] useDeepLinkHandler: Hook is mounting. isMobileApp ->', isMobileApp);
    let listener: PluginListenerHandle | null = null;

    const setupMobileListeners = async () => {
      console.log('[DEBUG] useDeepLinkHandler: Setting up mobile listeners.');
      // Dynamically import Capacitor's App plugin, which is only available in a native context
      const { App } = await import('@capacitor/app');

      // 1. Setup listener for subsequent deep links (app is already running)
      listener = await App.addListener('appUrlOpen', async (event) => {
        console.log('[DEBUG] useDeepLinkHandler: appUrlOpen event fired!');
        const url = new URL(event.url);
        await processAuthUrl(url, router);

        await Browser.close(); // 👈 2. ADD THIS TO CLOSE THE BROWSER
      });
 
      // 2. Check for the URL that launched the app initially
      const launchUrl = await App.getLaunchUrl();

      // Only process the launch URL if it exists AND we haven't processed it yet
      if (launchUrl && launchUrl.url && !hasProcessedLaunchUrl) {
        // Mark as processed immediately to prevent re-runs
        hasProcessedLaunchUrl = true; 
        
        console.log('[DEBUG] useDeepLinkHandler: App was launched with a URL. PROCESSING...');
        const url = new URL(launchUrl.url);
        await processAuthUrl(url, router);

        await Browser.close(); // 👈 3. ADD THIS TO CLOSE THE BROWSER
      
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
      // Clean up the listener when the component unmounts
      if (listener) {
        listener.remove();
        console.log('[DEBUG] useDeepLinkHandler: Listener cleaned up.');
      }
    };
    
  }, [router, isMobileApp]);
};