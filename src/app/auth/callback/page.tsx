// app/auth/callback/page.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp'; // Reverted to useIsMobileApp for simplicity here
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
import AnimatedLogo from '@/components/AnimatedLogo';
import GradientText from '../../components/GradientText'; // Ensure path is correct

export default function CallbackPage() {
  const router = useRouter();
  const { supabase, session } = useSupabase(); // Get supabase instance AND session
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp(); // Use the simpler hook for native vs web check
  const [pkceError, setPkceError] = useState<string | null>(null);
  const hasAttemptedExchange = useRef(false); // Flag to ensure exchange runs only once per load

  // --- Attempt PKCE Exchange if Code is Present (for Browsers) ---
  useEffect(() => {
    // Check if running in a browser context (isMobileApp === false)
    // Check if supabase client is available
    // Check if exchange hasn't been attempted yet on this render cycle
    // Check if pkceError isn't already set (important)
    if (
      typeof window !== 'undefined' &&
      supabase &&
      isMobileApp === false && // Only run for web browsers
      !hasAttemptedExchange.current &&
      !pkceError // Don't run if an error is already set
    ) {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code'); // Check specifically for the PKCE code

      // Only proceed if a 'code' parameter exists
      if (code) {
        hasAttemptedExchange.current = true; // Mark that we are attempting the exchange
        console.log("CallbackPage: PKCE code found in URL. Attempting manual exchange...");

        const attemptExchange = async () => {
          try {
            // Attempt the exchange. This is expected to FAIL in in-app browsers
            // and SUCCEED (or be harmlessly redundant) in normal/desktop browsers.
            const { error } = await supabase.auth.exchangeCodeForSession(window.location.href);

            if (error) {
              // If ANY error occurs during exchange, assume it's a PKCE problem (like in-app browser)
              console.error("CallbackPage: Manual exchange failed:", error.message);
              throw error; // Throw to be caught below and trigger the error UI
            }

            // If successful, the SupabaseProvider's listener OR this exchange
            // will eventually update the session state. We don't need to do anything else here.
            console.log("CallbackPage: Manual exchange successful (or was already handled). Waiting for session update via Provider.");

          } catch (error: any) {
            console.error('CallbackPage: Setting PKCE error state due to exchange failure.');
            // Show user-friendly error for ANY exchange failure
            setPkceError(
              'Verification failed. This can happen in some email app browsers. Please try logging in directly using your email and password.'
            );
          }
        };
        attemptExchange();
      } else {
        console.log("CallbackPage: No PKCE code found in URL. Likely OAuth, Magic Link, or deeplink.");
      }
    } else {
       // Log why the attempt was skipped
       if (!pkceError) { // Avoid logging if already in error state
           console.log("CallbackPage: Skipping manual exchange attempt.", {
               isBrowser: typeof window !== 'undefined',
               supabaseAvailable: !!supabase,
               isWebApp: isMobileApp === false,
               alreadyAttempted: hasAttemptedExchange.current,
               noCodeInUrl: typeof window !== 'undefined' && !new URL(window.location.href).searchParams.has('code')
           });
       }
    }
    // Intentionally omitting pkceError from deps to prevent re-running exchange if error is set
  }, [supabase, isMobileApp]);

  // --- Deep Link Handler (for native mobile app) ---
  useDeepLinkHandler(); // Keep this for Capacitor integration

  // --- Session-Based Redirect Logic ---
  useEffect(() => {
    // Wait until platform check is done AND no PKCE error has been set
    if (isMobileApp === null || pkceError) {
        return; // Don't redirect if error is set or platform unknown
    }

    // --- DESKTOP / NORMAL MOBILE BROWSER FLOW ---
    // Redirects if session becomes available AND it's not the native app
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("CallbackPage: Session detected, redirecting web user...");
      router.replace('/grocery-onboarding'); // Or your desired destination after login/signup
    }

    // --- NATIVE MOBILE APP FLOW ---
    // Redirects if session becomes available AND it IS the native app
    if (isMobileApp === true && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("CallbackPage: Session found on native mobile app (Deep Link Handler should manage).");
      // Fallback redirect for native app if needed
      if (window.location.hash || window.location.search) {
           const timeout = setTimeout(() => {
                console.log("CallbackPage: Fallback redirecting native app.");
                router.replace('/dashboard'); // Adjust native app destination if needed
            }, 150);
            return () => clearTimeout(timeout);
      }
    }
  }, [session, router, isMobileApp, pkceError]); // Run when session, platform, or error state changes

  // --- RENDER LOGIC ---

  // Render PKCE error page if the exchange failed
  if (pkceError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#ff332b] to-[#f1b341] flex flex-col">
        <div className="flex flex-col items-center justify-center px-6 pt-10 pb-6">
           <div className="w-40 h-40 mb-4"><AnimatedLogo /></div>
           <h1 className="text-3xl font-bold text-white mb-2">Get <span className="text-[#10b981]"><GradientText> Covered</GradientText></span></h1>
           <p className="text-[#e6f8f2] text-center text-lg">Save money to enrich your life.</p>
        </div>
        <div className="bg-white rounded-t-3xl px-6 py-8 flex-1 flex flex-col justify-center text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Action Needed</h2>
          <div className="bg-blue-50 text-blue-800 border border-blue-200 text-base p-4 rounded-xl mb-6">
            <p>{pkceError}</p>
          </div>
          <a
            href="/auth/login"
            className="w-full py-4 bg-[#10b981] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-semibold text-base mt-2"
          >
            Go to Login Page
          </a>
        </div>
      </div>
    );
  }

  // Default loading indicator (shown while waiting for exchange/session OR if no code was in URL)
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely complete your login...</p>
    </div>
  );
}