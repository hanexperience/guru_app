'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
import AnimatedLogo from '@/components/AnimatedLogo';
import GradientText from '../../components/GradientText';
import toast from 'react-hot-toast'; // Ensure toast is imported for notifications

export default function CallbackPage() {
  const router = useRouter();
  // We assume useSupabase provides the Supabase client and the current session
  const { supabase, session } = useSupabase(); 
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();
  const [pkceError, setPkceError] = useState<string | null>(null);
  const [instagramProcessing, setInstagramProcessing] = useState(false); // NEW STATE
  const hasAttemptedExchange = useRef(false); 

  // --- Core PKCE/Magic Link/Instagram Handling ---
  useEffect(() => {
    // Only proceed in the browser environment when the client is ready
    if (typeof window === 'undefined' || !supabase) {
        return;
    }

    const url = new URL(window.location.href);
    const authCode = url.searchParams.get('code');
    const isPkceFlow = url.searchParams.has('code'); // PKCE flow uses 'code' in URL
    
    // --- 1. Handle Instagram OAuth Code Exchange ---
    // This runs only if a code is present, a session is active (user is logged in), 
    // and we haven't started processing yet.
    if (authCode && session && !instagramProcessing) {
        // We assume that the user is logged in (session is active) and the external
        // Facebook redirect (FACEBOOK_REDIRECT_URI) has brought them here with the 'code'.
        
        setInstagramProcessing(true); // Flag to show loading UI and prevent conflicts

        const handleTokenExchange = async () => {
            try {
                // Call the secure Edge Function to exchange the code for the long-lived token
                const { error } = await supabase.functions.invoke('exchange-instagram-code', {
                    // Pass the temporary code received from Facebook/Instagram
                    body: { authCode: authCode },
                });

                if (error) throw error;
                
                // Success: Token saved and creator profile updated
                toast.success('Instagram connected successfully! Sync ready.');
                // Redirect immediately to the Creator Hub Sync tab
                router.replace('/creator?tab=sync'); 

            } catch (err: any) {
                console.error('Instagram Token Exchange Failed:', err);
                setInstagramProcessing(false); 
                toast.error('Instagram connection failed. Please try again from the Sync tab.');
                router.replace('/creator?tab=sync');
            }
        };
        
        handleTokenExchange();
        return; 
    }
    
    // --- 2. Handle Standard Supabase PKCE Exchange (Existing Logic) ---
    // Only run PKCE logic if the session is NOT active yet, and we have a code, 
    // and we haven't already tried to exchange it.
    if (
      isPkceFlow &&
      !session && // Crucial: Only run if session is NOT yet active (standard login)
      isMobileApp === false && // Only run for web browsers
      !hasAttemptedExchange.current &&
      !pkceError
    ) {
        hasAttemptedExchange.current = true; 
        console.log("CallbackPage: PKCE code found. Attempting manual exchange...");

        const attemptExchange = async () => {
          try {
            const { error } = await supabase.auth.exchangeCodeForSession(window.location.href);
            if (error) throw error;
            console.log("CallbackPage: Manual exchange successful. Waiting for session update.");
          } catch (error: any) {
            console.error('CallbackPage: Setting PKCE error state due to exchange failure.');
            setPkceError(
              'Verification failed. Please try logging in directly using your email and password.'
            );
          }
        };
        attemptExchange();
    }
    
  // Dependencies must include session to trigger the Instagram check after login
  }, [supabase, isMobileApp, session, pkceError, instagramProcessing, router]); 

  // --- Deep Link Handler (for native mobile app) ---
  useDeepLinkHandler(); 

  // --- Session-Based Redirect Logic ---
  useEffect(() => {
    // Wait until platform check is done, no PKCE error, and we aren't processing Instagram
    if (isMobileApp === null || pkceError || instagramProcessing) {
        return; 
    }

    // --- DESKTOP / NORMAL MOBILE BROWSER FLOW (Generic Login Redirect) ---
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("CallbackPage: Session detected, redirecting web user...");
      // Existing generic redirect for standard login/signup
      router.replace('/grocery-onboarding'); 
    }

    // --- NATIVE MOBILE APP FLOW ---
    if (isMobileApp === true && session && !hasRedirected.current) {
      hasRedirected.current = true;
      console.log("CallbackPage: Session found on native mobile app.");
      // Fallback redirect for native app
      if (window.location.hash || window.location.search) {
           const timeout = setTimeout(() => {
                console.log("CallbackPage: Fallback redirecting native app.");
                router.replace('/dashboard'); 
            }, 150);
            return () => clearTimeout(timeout);
      }
    }
  }, [session, router, isMobileApp, pkceError, instagramProcessing]); 

  // --- RENDER LOGIC ---

  // 1. If we are actively processing the Instagram token exchange
  if (instagramProcessing) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center">
            <CustomLoader size={48} />
            <p className="mt-4 text-emerald-600 font-semibold">Securing Instagram Connection and Webhooks...</p>
        </div>
      );
  }

  // 2. Render PKCE error page if the exchange failed
  if (pkceError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#ff332b] to-[#f1b341] flex flex-col">
        <div className="flex flex-col items-center justify-center px-6 pt-10 pb-6">
           <div className="w-40 h-40 mb-4"><AnimatedLogo /></div>
           <h1 className="text-3xl font-bold text-white mb-2">Get <span className="text-[#10b981]"><GradientText> Covered</GradientText></span></h1>
           <p className="text-[#e6f8f2] text-center text-lg">SAVE • COOK • SHARE
</p>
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

  // 3. Default loading indicator (for standard login/signup flows)
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely complete your login...</p>
    </div>
  );
}