// callback.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';

// 🎨 NEW: Import branding components for the error page
import AnimatedLogo from '@/components/AnimatedLogo';
import GradientText from '../../components/GradientText'; 

// --- HELPER FUNCTION (No changes) ---
function isIOSInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  if (ua.includes('GSA/')) {
    return true;
  }
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isSafari = /Safari\//.test(ua);
  if (isIOS && !isSafari) {
    return true;
  }
  return false;
}
// --- END HELPER FUNCTION ---


export default function CallbackPage() {
  const router = useRouter();
  const { supabase, session } = useSupabase();
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();
  const hasExchanged = useRef(false);
  const [pkceError, setPkceError] = useState<string | null>(null);

  // --- TOP useEffect (No changes) ---
  useEffect(() => {
    if (isIOSInAppBrowser()) {
      setPkceError(
        'It looks like you opened this in an in-app browser. Please copy the link from your email and paste it into your main browser (like Safari or Chrome) to complete your sign-in.'
      );
      return; 
    }

    if (supabase && isMobileApp === false && !hasExchanged.current) {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');

      if (code) {
        hasExchanged.current = true;

        const exchangeCode = async () => {
          try {
            const { error } = await supabase.auth.exchangeCodeForSession(
              window.location.href
            );
            if (error) throw error;
            
          } catch (error: any) {
            console.error('PKCE Exchange Error:', error.message);
            
            const isPkceError = 
              error.message.includes('PKCE code verifier not found') || 
              error.message.includes('both auth code and code verifier should be non-empty');

            if (isPkceError) {
              setPkceError(
                'Verification failed. This link may only be used on the same device and in the same browser you used to sign up.'
              );
            } else {
              setPkceError(
                `An error occurred: ${error.message}. Please try logging in again.`
              );
            }
          }
        };
        exchangeCode();
      }
    }
  }, [supabase, isMobileApp]);
  // --- END TOP useEffect ---

  
  useDeepLinkHandler();

  
  // --- REDIRECT useEffect (No changes) ---
  useEffect(() => {
    if (isMobileApp === null) return;

    // DESKTOP/WEB FLOW
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;
      const hashParams = new URL(window.location.href).hash.substring(1);
      const params = new URLSearchParams(hashParams);
      const oauthType = params.get('type');
      
      const searchParams = new URL(window.location.href).searchParams;
      const pkceType = searchParams.get('type');

      if (oauthType === 'invite' || pkceType === 'invite') {
        router.replace('/auth/complete-profile');
      } else {
        router.replace('/grocery-onboarding');
      }
    }

    // MOBILE APP FLOW
    if (isMobileApp === true && session && !hasRedirected.current) {
      hasRedirected.current = true;
      if (window.location.hash || window.location.search) {
        const timeout = setTimeout(() => {
          router.replace('/dashboard');
        }, 100);
        return () => clearTimeout(timeout);
      }
    }
  }, [session, router, isMobileApp]);
  // --- END REDIRECT useEffect ---


  // --- 🎨 RENDER LOGIC (UPDATED) 🎨 ---

  // Render PKCE error (if it exists)
if (pkceError) {
    // This layout mimics your signup/login pages for a seamless brand experience
    return (
      <div 
        // Gradient background
        className="min-h-screen bg-gradient-to-br from-[#ff332b] to-[#f1b341] flex flex-col"
      >
        {/* Top section with logo and branding */}
        <div className="flex flex-col items-center justify-center px-6 pt-10 pb-6">
           <div className="w-40 h-40 mb-4">
            <AnimatedLogo />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Get 
            <span className="text-[#10b981]"> <GradientText> Covered</GradientText></span>
          </h1>
          <p className="text-[#e6f8f2] text-center text-lg">
            Save money to enrich your life.
          </p>
        </div>

        {/* Bottom error section */}
        <div className="bg-white rounded-t-3xl px-6 py-8 min-h-[60vh] flex flex-col justify-center text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Almost There!
          </h2>
          
          {/* --- 🎨 NEW FRIENDLIER MESSAGE 🎨 ---
            This message is less scary and gives a clear, simple action.
          */}
          <div className="bg-blue-50 text-blue-800 border border-blue-200 text-base p-4 rounded-xl mb-6">
            <p>
              This link doesn't work in in-app browsers.
            </p>
            <p className="font-medium mt-2">
              The easiest way to continue is to simply log in with the email and password you just created.
            </p>
          </div>

          <a
            href="https://enjoycovered.com/auth/login"
            target="_blank" // Keep this to help them open a new browser
            rel="noopener noreferrer"
            // Branded button style from signup.tsx
            className="w-full py-4 bg-[#10b981] text-white rounded-xl hover:bg-[#0e9c6f] transition shadow-lg font-semibold text-base mt-2"
          >
            Go to Login Page
          </a>
        </div>
      </div>
    );
  }

  
  // Render Mobile App loader (no change)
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

  // Render Default loader (no change)
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely log you in...</p>
    </div>
  );
}