// /app/auth/callback/page.tsx

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
  
  // Hook to read URL parameters
  const searchParams = useSearchParams();

  // State to capture auth type from the hash
  const [authType, setAuthType] = useState<string | null>(null);
  const [hasCheckedHash, setHasCheckedHash] = useState(false);

  // Runs ONCE to capture the hash (for 'invite' links)
  useEffect(() => {
    if (typeof window !== 'undefined' && !hasCheckedHash) {
      if (window.location.hash.includes('type=invite')) {
        console.log('CallbackPage: Hash contains type=invite');
        setAuthType('invite');
      }
      setHasCheckedHash(true);
    }
  }, [hasCheckedHash]); 

  // --- Core Instagram Handling ---
  useEffect(() => {
    // Read 'code' from searchParams hook
    const authCode = searchParams.get('code');
    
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
  }, [supabase, isMobileApp, session, instagramProcessing, router, searchParams]); 

  // --- Deep Link Handler (No changes) ---
  useDeepLinkHandler(); 

  // --- Session-Based Redirect Logic (REVISED) ---
  useEffect(() => {
    if (isMobileApp === null || instagramProcessing || !session || !supabase || hasRedirected.current || !hasCheckedHash) {
      if (!hasCheckedHash) console.log('CallbackPage: Waiting for hash check...');
      if (!session) console.log('CallbackPage: Waiting for session...');
      return; 
    }

    hasRedirected.current = true;
    console.log('CallbackPage: Session and hash check are ready. Deciding redirect...');

    const checkAuthAndRedirect = async () => {
      try {
        // --- NEW: Check for 'source' parameter from Creator Social Login ---
        const source = searchParams.get('source');

        if (source === 'creator') {
          console.log("CallbackPage: Social login from 'creator' source. Checking/creating creator profile.");
          
          const { data: creatorData, error } = await supabase
            .from('creators')
            .select('user_id')
            .eq('user_id', session.user.id)
            .single();
          
          // If no creator record exists, create one
          if (error && error.code === 'PGRST116') {
            console.log("CallbackPage: No creator record, creating one.");
            const { error: insertError } = await supabase.from('creators').insert({
              user_id: session.user.id,
              application_status: 'pending_profile',
              is_verified: false
            });
            if (insertError) throw insertError; // Throw to be caught by catch block
          }
          
          console.log("CallbackPage: Redirecting to creator page.");
          router.replace('/creator'); // Send them to the creator page
          return; // <-- CRITICAL: Stop here
        }
        // --- END OF NEW CREATOR LOGIC ---


        // --- Existing 'invite' logic (UNCHANGED) ---
        if (authType === 'invite') {
          console.log("CallbackPage: Auth type is 'invite'. Redirecting to complete profile.");
          router.replace('/auth/complete-profile');
          return; 
        }
        // --- END OF 'invite' LOGIC ---

        console.log("CallbackPage: Auth type is not 'invite' or 'creator'. Checking regular user status...");

        // --- Existing default/normal user logic (UNCHANGED) ---
        
        // 1. Check if they are a verified creator (e.g., an admin)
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
        
        // 2. Not a creator, check regular onboarding
        console.log("CallbackPage: User is not a verified creator. Checking regular onboarding.");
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

  }, [session, supabase, router, isMobileApp, instagramProcessing, hasRedirected, authType, hasCheckedHash, searchParams]); // <-- Added searchParams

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