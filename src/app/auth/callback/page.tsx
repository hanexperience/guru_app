'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
import AnimatedLogo from '@/components/AnimatedLogo';
import GradientText from '../../components/GradientText';
import toast from 'react-hot-toast'; 

export default function CallbackPage() {
  const router = useRouter();
  const { supabase, session } = useSupabase(); 
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();
  // We no longer need pkceError or hasAttemptedExchange
  const [instagramProcessing, setInstagramProcessing] = useState(false); 

  // --- Core Instagram Handling ---
  useEffect(() => {
    if (typeof window === 'undefined' || !supabase) {
        return;
    }

    const url = new URL(window.location.href);
    const authCode = url.searchParams.get('code');
    
    // --- 1. Handle Instagram OAuth Code Exchange ---
    // This logic is correct and remains. It's for a different flow
    // (connecting Instagram when *already* logged in).
    if (authCode && session && !instagramProcessing) {
        setInstagramProcessing(true); 

        const handleTokenExchange = async () => {
            try {
                const { error } = await supabase.functions.invoke('exchange-instagram-code', {
                    body: { authCode: authCode },
                });

                if (error) throw error;
                
                toast.success('Instagram connected successfully! Sync ready.');
                // Handle your redirect for Instagram
                router.replace('/creatortest'); // Or wherever they need to go

            } catch (err: any) {
                console.error('Instagram Token Exchange Failed:', err);
                setInstagramProcessing(false); 
                toast.error('Instagram connection failed. Please try again from the Sync tab.');
                router.replace('/creatortest');
            }
        };
        
        handleTokenExchange();
        return; 
    }
    

    
  }, [supabase, isMobileApp, session, instagramProcessing, router]); 

  // --- Deep Link Handler (for native mobile app) ---
  useDeepLinkHandler(); 

// --- Session-Based Redirect Logic (REVISED) ---
useEffect(() => {
    // Wait until platform check is done, not processing Instagram, 
    // we HAVE a session, and haven't already redirected.
    if (isMobileApp === null || instagramProcessing || !session || hasRedirected.current) {
      return; 
    }

    // Prevent this from running multiple times
    hasRedirected.current = true;

    const checkOnboardingAndRedirect = async () => {
      console.log("CallbackPage: Session found. Checking onboarding status...");
      
      const { data, error } = await supabase
        .from('users')
        .select('onboarding_complete, pillar_choice')
        .eq('user_id', session.user.id)
        .single();

      if (error || !data) {
        console.error("CallbackPage: Error fetching user or no profile. Sending to onboarding.", error);
        router.replace('/grocery-onboarding');
        return;
      }

      if (data.onboarding_complete) {
        console.log("CallbackPage: User is fully onboarded. Redirecting to dashboard.");
        
        let redirectPath = '/smart_groceries'; // Default "Save"
        if (data.pillar_choice === 'Cook') {
          redirectPath = '/nutrition_dashboard';
        } else if (data.pillar_choice === 'Share') {
          redirectPath = '/cookbook';
        }
        router.replace(redirectPath);

      } else {
        console.log("CallbackPage: User is not onboarded. Sending to onboarding.");
        router.replace('/grocery-onboarding');
      }
    };

    if (isMobileApp) {
      setTimeout(checkOnboardingAndRedirect, 150);
    } else {
      checkOnboardingAndRedirect();
    }

  }, [session, router, isMobileApp, instagramProcessing, hasRedirected]); // Removed pkceError

  // --- RENDER LOGIC ---

  // 1. If we are actively processing the Instagram token exchange
  if (instagramProcessing) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center">
            <CustomLoader size={48} />
            <p className="mt-4 text-emerald-600 font-semibold">Securing Instagram Connection...</p>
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