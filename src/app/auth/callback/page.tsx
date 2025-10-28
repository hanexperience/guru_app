// app/auth/callback/page.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
import AnimatedLogo from '@/components/AnimatedLogo';
import GradientText from '../../components/GradientText'; // Ensure path is correct

// Helper function to detect problematic iOS in-app browsers
function isIOSInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const inAppIdentifiers = ['GSA/', 'FBAN/', 'FBAV/', 'Instagram', 'Twitter'];
  if (inAppIdentifiers.some(id => ua.includes(id))) return true;
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isSafari = /Safari\//.test(ua);
  const isCriOS = /CriOS\//.test(ua);
  if (isIOS && (!isSafari || (isCriOS && ua.includes('GSA/')))) { // Refined CriOS check specifically for GSA overlap
      return true;
  }
  return false;
}

export default function CallbackPage() {
  const router = useRouter();
  const { supabase, session } = useSupabase(); // Get supabase instance AND session
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();
  const [pkceError, setPkceError] = useState<string | null>(null);
  const hasAttemptedInAppExchange = useRef(false); // Flag to prevent multiple attempts

  // --- Conditional Manual Exchange for In-App Browsers ONLY ---
  useEffect(() => {
    // Only run if we have supabase, it's NOT the native app, we detect an in-app browser,
    // and we haven't tried this already.
    if (supabase && isMobileApp === false && !hasAttemptedInAppExchange.current && isIOSInAppBrowser()) {
      hasAttemptedInAppExchange.current = true; // Mark as attempted
      console.log("Detected iOS In-App Browser - Attempting manual PKCE exchange (expected to fail)...");

      const attemptExchange = async () => {
        try {
          // Manually try to exchange - we EXPECT this to fail in the in-app browser
          const { error } = await supabase.auth.exchangeCodeForSession(window.location.href);

          // If it somehow *doesn't* error (unlikely), still treat it as needing manual login
          // because the session might be transient in the webview.
          if (error) throw error; // Re-throw to be caught below
          console.warn("Manual PKCE exchange in webview succeeded unexpectedly. Setting error state anyway.");
          setPkceError(
            'Verification seems complete, but please log in manually using your email and password to ensure you are properly signed in to your main browser.'
          );

        } catch (error: any) {
          console.error('Manual PKCE Exchange Error (Expected in In-App Browser):', error.message);
          // Set the user-friendly error message
          setPkceError(
            'It looks like you opened this in an in-app browser. Please copy the link from your email and paste it into your main browser (like Safari or Chrome), or simply log in using your email and password.'
          );
        }
      };
      attemptExchange();
    }
  }, [supabase, isMobileApp]); // Dependencies: only run when supabase/isMobileApp are ready

  // --- Deep Link Handler (for native mobile app) ---
  useDeepLinkHandler();

  // --- Session-Based Redirect Logic (For Non-In-App Browsers / Native App) ---
  useEffect(() => {
    // Wait until platform check is done AND no PKCE error has been set
    if (isMobileApp === null || pkceError) return;

    // --- DESKTOP/NORMAL MOBILE BROWSER FLOW ---
    // This runs if it's NOT an in-app browser AND the SupabaseProvider successfully sets the session
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("Callback: Session found via Provider on web, redirecting...");
      router.replace('/grocery-onboarding'); // Or your desired destination
    }

    // --- NATIVE MOBILE APP FLOW ---
    if (isMobileApp === true && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("Callback: Session found on mobile app, should have been handled by deep link.");
      if (window.location.hash || window.location.search) {
           const timeout = setTimeout(() => {
                console.log("Callback: Fallback redirecting mobile app to dashboard.");
                router.replace('/dashboard');
            }, 150);
            return () => clearTimeout(timeout);
      }
    }
  }, [session, router, isMobileApp, pkceError]); // Add pkceError dependency

  // --- RENDER LOGIC ---

  // Render PKCE error page if detected (or if manual exchange failed)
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
            href="/auth/login" // Use relative path
            className="w-full py-4 bg-[#10b981] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-semibold text-base mt-2"
          >
            Go to Login Page
          </a>
        </div>
      </div>
    );
  }

  // Default loading indicator (shown if not an error and no session yet)
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely complete your login...</p>
    </div>
  );
}