// callback.tsx
'use client';

// 💥 NEW: Import useState for error handling
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

// 💥 MODIFIED: Get the full 'supabase' client, not just 'session'
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
// Import the deep link handler for a high-level component
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler'; // Assuming hook path

export default function CallbackPage() {
  const router = useRouter();

  // 💥 MODIFIED: Get the full supabase client instance
  const { supabase, session } = useSupabase();

  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();

  // 💥 NEW: Ref to prevent duplicate PKCE exchange
  const hasExchanged = useRef(false);

  // 💥 NEW: State to handle PKCE errors
  const [pkceError, setPkceError] = useState<string | null>(null);

  // 💥 NEW: Run the PKCE code exchange
  // This runs immediately on page load to handle email verification.
  useEffect(() => {
    // Only run this logic if we have the supabase client and are in a browser context
    if (supabase && isMobileApp === false && !hasExchanged.current) {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');

      if (code) {
        // Mark as "processing" to prevent re-runs
        hasExchanged.current = true;

        const exchangeCode = async () => {
          const { error } = await supabase.auth.exchangeCodeForSession(
            window.location.href
          );

          if (error) {
            console.error('PKCE Exchange Error:', error.message);
            // 💥 NEW: This is the "in-app browser" error you found.
            if (error.message.includes('PKCE code verifier not found')) {
              setPkceError(
                'It looks like you opened this in an in-app browser. Please open this link in your main browser (like Chrome or Safari) to complete your sign-in.'
              );
            } else {
              setPkceError(
                `An error occurred: ${error.message}. Please try logging in again.`
              );
            }
          }
          // If successful, the 'session' will be updated by the Supabase provider.
          // The *other* useEffect (which depends on 'session') will then fire
          // and handle the redirect.
        };

        exchangeCode();
      }
    }
  }, [supabase, isMobileApp]);

  // Use the deep link handler here (for mobile app)
  useDeepLinkHandler();

  // This effect now serves as the *post-login* redirect handler
  // for both PKCE success (session gets set) and OAuth success.
  useEffect(() => {
    if (isMobileApp === null) return;

    // --- DESKTOP/WEB FLOW ---
    // This runs after OAuth (Google/FB) or after *successful* PKCE exchange
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;

      // Check for OAuth hash params (e.g., from Google/Facebook)
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const oauthType = hashParams.get('type');

      // Check for PKCE search params (from email verification)
      const searchParams = new URLSearchParams(window.location.search);
      const pkceType = searchParams.get('type');

      if (oauthType === 'invite' || pkceType === 'invite') {
        router.replace('/auth/complete-profile');
      } else {
        // This will now catch successful passwordless, email, and social logins
        router.replace('/grocery-onboarding');
      }
    }

    // --- MOBILE APP FLOW ---
    if (isMobileApp === true && session && !hasRedirected.current) {
      hasRedirected.current = true;

      // Safety measure if the deep link listener failed to redirect
      if (window.location.hash || window.location.search) {
        const timeout = setTimeout(() => {
          router.replace('/dashboard');
        }, 100);
        return () => clearTimeout(timeout);
      }
    }
  }, [session, router, isMobileApp]);

  // *** 💥 NEW: Conditional rendering for PKCE error ***
  if (pkceError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-2xl font-bold text-red-600 mb-4">
          Verification Error
        </h1>
        <p className="text-lg mb-6">{pkceError}</p>
        {/* This button attempts to open the app's login page in the system browser */}
        <a
          href="https://enjoycovered.com/auth/login"
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700"
        >
          Open in Browser and Log In
        </a>
        <p className="mt-4 text-sm text-gray-600">
          Alternatively, please copy the link from your email and paste it
          directly into your main browser.
        </p>
      </div>
    );
  }

  // Mobile rendering (no change)
  if (isMobileApp === true) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <CustomLoader size={48} />
        <p className="mt-4">
          Please wait while we securely log you in to the app...
        </p>
      </div>
    );
  }

  // Default Desktop/Undetermined loading (no change)
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely log you in...</p>
    </div>
  );
}