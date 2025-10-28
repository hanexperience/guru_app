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

  // Known In-App Browser identifiers for iOS
  const inAppIdentifiers = ['GSA/', 'FBAN/', 'FBAV/', 'Instagram', 'Twitter']; // Add more as needed (e.g., Outlook)

  // Check if UA contains any known in-app identifiers
  if (inAppIdentifiers.some(id => ua.includes(id))) {
    console.log("Detected known in-app identifier.");
    return true;
  }

  // Check for generic iOS WebViews (looks like Safari but lacks the Safari/ token,
  // OR might identify as Chrome on iOS 'CriOS' which is also often a webview wrapper, especially if GSA is present)
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isSafari = /Safari\//.test(ua);
  const isCriOS = /CriOS\//.test(ua); // Chrome on iOS

  // If it's iOS AND (it's NOT Safari OR it IS CriOS), it's likely a webview
  if (isIOS && (!isSafari || isCriOS)) {
     // Exception: Treat regular Chrome on iOS (CriOS without GSA) as a normal browser for PKCE
     if (isCriOS && !ua.includes('GSA/')) {
        console.log("Detected CriOS but not GSA, treating as regular browser.");
       return false;
     }
    console.log("Detected generic iOS webview pattern.");
    return true;
  }

  console.log("Did not detect iOS in-app browser pattern.");
  return false;
}


export default function CallbackPage() {
  const router = useRouter();
  const { session } = useSupabase();
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();
  const [pkceError, setPkceError] = useState<string | null>(null);

  // --- Preemptive In-App Browser Check ---
  useEffect(() => {
    // Log the UA for debugging purposes (optional, remove after testing)
    console.log("User Agent:", window.navigator.userAgent);

    if (isIOSInAppBrowser()) {
      setPkceError(
        'It looks like you opened this in an in-app browser. Please copy the link from your email and paste it into your main browser (like Safari or Chrome) to complete your sign-in, or simply log in using your email and password.'
      );
    }
  }, []); // Run only once on mount

  // --- Deep Link Handler (for native mobile app) ---
  useDeepLinkHandler();

  // --- Session-Based Redirect Logic ---
  useEffect(() => {
    // Wait until platform check is done AND error state is clear
    if (isMobileApp === null || pkceError) return;

    // --- DESKTOP/WEB BROWSER FLOW ---
    // This runs ONLY if it wasn't detected as an in-app browser AND session becomes available
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("Callback: Session found on web, redirecting...");
      // Redirect to onboarding (login page should handle onboarding checks after this)
      router.replace('/grocery-onboarding');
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
  }, [session, router, isMobileApp, pkceError]);

  // --- RENDER LOGIC ---

  // Render PKCE error page if the in-app browser was detected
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