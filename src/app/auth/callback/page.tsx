'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
import toast from 'react-hot-toast'; 

export default function CallbackPage() {
  const router = useRouter();
  const { supabase, session } = useSupabase(); 
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();
  const [instagramProcessing, setInstagramProcessing] = useState(false); 

  // --- THIS IS THE FIX ---
  // We use state to capture the auth type from the hash.
  const [authType, setAuthType] = useState<string | null>(null);
  const [hasCheckedHash, setHasCheckedHash] = useState(false);

  // This useEffect runs ONCE on client mount to capture the hash
  // before the Supabase client strips it.
  useEffect(() => {
    if (typeof window !== 'undefined' && !hasCheckedHash) {
      if (window.location.hash.includes('type=invite')) {
        console.log('CallbackPage: Hash contains type=invite');
        setAuthType('invite');
      }
      // Mark as checked so we only run this logic once
      setHasCheckedHash(true);
    }
  }, [hasCheckedHash]); // Runs once on client mount
  // --- END OF FIX ---

  // --- Core Instagram Handling (No changes) ---
  useEffect(() => {
    if (typeof window === 'undefined' || !supabase) return;
    const url = new URL(window.location.href);
    const authCode = url.searchParams.get('code');
    
    if (authCode && session && !instagramProcessing) {
        setInstagramProcessing(true); 
        const handleTokenExchange = async () => {
            try {
                const { error } = await supabase.functions.invoke('exchange-instagram-code', {
                    body: { authCode: authCode },
                });
                if (error) throw error;
                toast.success('Instagram connected successfully! Sync ready.');
                router.replace('/creatortest'); 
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

  // --- Deep Link Handler (No changes) ---
  useDeepLinkHandler(); 

  // --- Session-Based Redirect Logic (REVISED) ---
  useEffect(() => {
    // Wait for session, supabase, AND our one-time hash check
    if (isMobileApp === null || instagramProcessing || !session || !supabase || hasRedirected.current || !hasCheckedHash) {
      if (!hasCheckedHash) console.log('CallbackPage: Waiting for hash check...');
      if (!session) console.log('CallbackPage: Waiting for session...');
      return; 
    }

    hasRedirected.current = true;
    console.log('CallbackPage: Session and hash check are ready. Deciding redirect...');

    const checkAuthAndRedirect = async () => {
      try {
        // --- USE THE STATEFUL HASH VALUE ---
        // Now this check will work.
        if (authType === 'invite') {
          console.log("CallbackPage: Auth type is 'invite'. Redirecting to complete profile.");
          router.replace('/auth/complete-profile');
          return; // <-- CRITICAL: Stop here
        }
        // --- END OF FIX ---

        console.log("CallbackPage: Auth type is not 'invite'. Checking creator and onboarding status...");

        const { data: creatorData, error: creatorError } = await supabase
          .from('creators')
          .select('is_verified')
          .eq('user_id', session.user.id)
          .single();

        if (creatorError && creatorError.code !== 'PGRST116') {
          console.error("CallbackPage: Error fetching creator status.", creatorError);
        }

        if (creatorData?.is_verified) {
          console.log("CallbackPage: User is a verified creator. Redirecting to app.");
          router.replace('/smart_groceries');
          return; 
        }
        
        // --- This is the flow for normal, non-creator users ---
        console.log("CallbackPage: User is not a creator. Checking regular onboarding.");
        const { data, error } = await supabase
          .from('users')
          .select('onboarding_complete, pillar_choice')
          .eq('user_id', session.user.id)
          .single(); // <-- SYNTAX FIX HERE
        
        if (error || !data) {
          console.error("CallbackPage: Error fetching user or no profile. Sending to onboarding.", error);
          router.replace('/grocery-onboarding');
          return;
        }

        if (data.onboarding_complete) {
          console.log("CallbackPage: User is fully onboarded. Redirecting to pillar choice.");
          let redirectPath = '/smart_groceries';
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
      } catch (e: any) {
        console.error("CallbackPage: CRITICAL ERROR in checkOnboardingAndRedirect.", e);
        toast.error(`Login failed: ${e.message}. Redirecting...`);
        router.replace('/auth/login'); // Fallback to safety
      }
    };

    checkAuthAndRedirect();

  }, [session, supabase, router, isMobileApp, instagramProcessing, hasRedirected, authType, hasCheckedHash]); // <-- Add state dependencies

  // --- RENDER LOGIC (No changes) ---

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