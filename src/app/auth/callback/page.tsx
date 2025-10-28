// app/auth/callback/page.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
// We still need useSupabase to get the session state updated by the provider
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
// Import branding components for the error page
import AnimatedLogo from '@/components/AnimatedLogo';
import GradientText from '../../components/GradientText';

// Helper function to detect problematic iOS in-app browsers
function isIOSInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  // Gmail App check
  if (ua.includes('GSA/')) return true;
  // Generic iOS WebView check (looks like Safari but lacks the Safari/ token)
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isSafari = /Safari\//.test(ua);
  if (isIOS && !isSafari) return true;
  return false;
}

export default function CallbackPage() {
  const router = useRouter();
  // Get session state - this will be updated by SupabaseProvider after successful login/verification
  const { session } = useSupabase();
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();
  const [pkceError, setPkceError] = useState<string | null>(null);

  // --- Preemptive In-App Browser Check ---
  // This runs immediately on load, *before* SupabaseProvider might handle the code
  useEffect(() => {
    if (isIOSInAppBrowser()) {
      // If detected, show the error immediately and don't proceed
      setPkceError(
        'It looks like you opened this in an in-app browser. Please copy the link from your email and paste it into your main browser (like Safari or Chrome) to complete your sign-in, or simply log in using your email and password.'
      );
    }
  }, []); // Run only once on mount



  // --- Deep Link Handler (for native mobile app) ---
  useDeepLinkHandler(); // Keep this for Capacitor integration


  useEffect(() => {

    if (isMobileApp === null || pkceError) return;

    // --- DESKTOP/WEB BROWSER FLOW ---
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("Callback: Session found on web, determining redirect...");

      router.replace('/grocery-onboarding'); // Or check onboarding status first
    }

    if (isMobileApp === true && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("Callback: Session found on mobile app, should have been handled by deep link.");
      // Fallback redirect if deep link handler didn't navigate
      if (window.location.hash || window.location.search) { // Check if URL still has auth params
           const timeout = setTimeout(() => {
                console.log("Callback: Fallback redirecting mobile app to dashboard.");
                router.replace('/dashboard'); // Fallback destination
            }, 150); // Slightly longer timeout
            return () => clearTimeout(timeout);
      }
    }
  }, [session, router, isMobileApp, pkceError]); 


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
            href="/auth/login" // Changed href to relative path
            className="w-full py-4 bg-[#10b981] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-semibold text-base mt-2"
          >
            Go to Login Page
          </a>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely complete your login...</p>
    </div>
  );
}