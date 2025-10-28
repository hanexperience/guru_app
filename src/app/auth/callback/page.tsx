// app/auth/callback/page.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { usePlatformDetection } from '@/hooks/usePlatformDetection'; // Adjust path if needed
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
import AnimatedLogo from '@/components/AnimatedLogo';
import GradientText from '../../components/GradientText'; // Ensure path is correct

// Helper function to detect problematic iOS in-app browsers (Keep this)
function isIOSInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const inAppIdentifiers = ['GSA/', 'FBAN/', 'FBAV/', 'Instagram', 'Twitter'];
  if (inAppIdentifiers.some(id => ua.includes(id))) return true;
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isSafari = /Safari\//.test(ua);
  const isCriOS = /CriOS\//.test(ua);
  // Refined check: Treat as in-app if iOS AND (Not Safari OR (Chrome on iOS AND Google Search App))
  if (isIOS && (!isSafari || (isCriOS && ua.includes('GSA/')))) {
      return true;
  }
  return false;
}

export default function CallbackPage() {
  const router = useRouter();
  const { supabase, session } = useSupabase();
  // 👈 2. USE your new hook
  const platformInfo = usePlatformDetection();
  const hasRedirected = useRef(false);
  const [pkceError, setPkceError] = useState<string | null>(null);
  const hasAttemptedExchange = useRef(false);

  // --- Conditional Manual Exchange for PROBLEMATIC Mobile Browsers ONLY ---
  useEffect(() => {
    // Conditions:
    // - supabase client ready?
    // - Is it specifically a mobile browser (not native, not desktop)?
    // - Have we NOT already tried the exchange?
    // - Is it detected as a problematic in-app browser?
    if (
      supabase &&
      platformInfo.isMobileBrowser && // Check if it's a mobile browser
      !hasAttemptedExchange.current &&
      !pkceError &&
      isIOSInAppBrowser() // Check if it's a *problematic* one
    ) {
      hasAttemptedExchange.current = true;
      console.log("CallbackPage: Detected problematic Mobile Browser - Attempting manual PKCE exchange (expected to fail)...");

      const attemptExchange = async () => {
        try {
          const { error } = await supabase.auth.exchangeCodeForSession(window.location.href);
          if (error) throw error; // Re-throw normal errors

          // Handle unlikely success in webview
          console.warn("Manual PKCE exchange in webview succeeded unexpectedly. Setting error state anyway.");
          setPkceError(
            'Verification seems complete, but please log in manually using your email and password to ensure you are properly signed in.'
          );

        } catch (error: any) {
          console.error('Manual PKCE Exchange Error (Expected in In-App Browser):', error.message);
          setPkceError(
            'It looks like you opened this in an in-app browser. Please copy the link into your main browser (like Safari or Chrome), or simply log in using your email and password.'
          );
        }
      };
      attemptExchange();
    } else if (!hasAttemptedExchange.current && platformInfo.isMobileBrowser) {
        // Log if it's a mobile browser but NOT detected as in-app (for debugging)
        console.log("CallbackPage: Detected Mobile Browser, but NOT flagged as problematic in-app. Letting SupabaseProvider handle PKCE.");
    } else if (!hasAttemptedExchange.current && platformInfo.isDesktop) {
        // Log for desktop (for debugging)
        console.log("CallbackPage: Detected Desktop Browser. Letting SupabaseProvider handle PKCE.");
    }

  }, [supabase, platformInfo.isMobileBrowser, platformInfo.isDesktop, pkceError]); // Add platformInfo states

  // --- Deep Link Handler (for native mobile app) ---
  useDeepLinkHandler(); // Keep this unchanged

  // --- Session-Based Redirect Logic ---
  useEffect(() => {
    // Wait until platform detection is potentially updated client-side and no PKCE error
    // (platformInfo might initially be default server values)
    if (pkceError) return;

    // --- NATIVE MOBILE APP FLOW ---
    // 👈 3. Use platformInfo.isNativeApp
    if (platformInfo.isNativeApp && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("CallbackPage: Session found on Native app (Deep Link Handler should manage redirect).");
      // Fallback redirect
      if (window.location.hash || window.location.search) {
           const timeout = setTimeout(() => {
                console.log("CallbackPage: Fallback redirecting native app.");
                router.replace('/dashboard'); // Adjust as needed
            }, 150);
            return () => clearTimeout(timeout);
      }
    }
    // --- WEB BROWSER FLOW (Desktop OR Mobile where PKCE expected to work via Provider) ---
    // 👈 4. Use !platformInfo.isNativeApp
    else if (!platformInfo.isNativeApp && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("CallbackPage: Session detected via Provider on Web (Mobile/Desktop), redirecting...");
      router.replace('/grocery-onboarding'); // Or your desired destination
    }

  }, [session, router, platformInfo.isNativeApp, pkceError]); // Update dependencies


  // --- RENDER LOGIC (Remains the same) ---

  // Render PKCE error page if the exchange failed
  if (pkceError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#ff332b] to-[#f1b341] flex flex-col">
        {/* ... (Error page structure) ... */}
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

  // Default loading indicator (shown while waiting for exchange/session)
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely complete your login...</p>
    </div>
  );
}