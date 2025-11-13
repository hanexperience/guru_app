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
  
  const searchParams = useSearchParams();
  const [authType, setAuthType] = useState<string | null>(null);
  const [hasCheckedHash, setHasCheckedHash] = new useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && !hasCheckedHash) {
      if (window.location.hash.includes('type=invite')) {
        console.log('CallbackPage: Hash contains type=invite');
        setAuthType('invite');
      }
      setHasCheckedHash(true);
    }
  }, [hasCheckedHash]); 

  useDeepLinkHandler(); 

  useEffect(() => {
    if (isMobileApp === null || !session || !supabase || hasRedirected.current || !hasCheckedHash) {
      return; 
    }

    hasRedirected.current = true;
    console.log('CallbackPage: Session and hash check are ready. Deciding redirect...');

    const checkAuthAndRedirect = async () => {
      try {
        // --- 1. Handle Creator Social Login ---
        const source = searchParams.get('source');
        if (source === 'creator') {
          console.log("CallbackPage: Social login from 'creator' source.");
          
          const { data: creatorData, error } = await supabase
            .from('creators')
            .select('user_id')
            .eq('user_id', session.user.id)
            .limit(1) // <-- Robustness fix
            .maybeSingle(); // <-- Robustness fix
          
          if (error) throw error; // Throw any real DB errors

          if (!creatorData) {
            console.log("CallbackPage: No creator record, creating one.");
            const { error: insertError } = await supabase.from('creators').insert({
              user_id: session.user.id,
              application_status: 'pending_profile',
              is_verified: false,
              public_name: '',
              bio: '',
              instagram_handle: ''
            });
            if (insertError) throw insertError;
          }
          
          console.log("CallbackPage: Redirecting to creator page.");
          router.replace('/creator');
          return; 
        }

        // --- 2. Handle Invite Links ---
        if (authType === 'invite') {
          console.log("CallbackPage: Auth type is 'invite'. Redirecting to complete profile.");
          router.replace('/auth/complete-profile');
          return; 
        }

        // --- 3. Handle ALL OTHER Logins ---
        console.log("CallbackPage: Checking for existing creator status...");

        // --- THIS IS THE KEY FIX ---
        // We change .single() to .limit(1).maybeSingle()
        const { data: creatorData, error: creatorError } = await supabase
          .from('creators')
          .select('user_id, is_verified')
          .eq('user_id', session.user.id)
          .limit(1) // <-- Grab only the first one, if many exist
          .maybeSingle(); // <-- Return that one, or null. DO NOT ERROR.

        if (creatorError) {
          // This will now only catch real database errors, not 406s
          console.error("CallbackPage: Error selecting creator status.", creatorError);
          throw creatorError;
        }

        if (creatorData) {
          // A record was found!
          console.log("CallbackPage: User has a creator record. Redirecting to /creator.");
          router.replace('/creator');
          return;
        }

        // --- 4. Handle Normal Users (No creator record) ---
        console.log("CallbackPage: User has no creator record. Checking regular onboarding.");
        
        const { data, error } = await supabase
          .from('users')
          .select('onboarding_complete, pillar_choice')
          .eq('user_id', session.user.id)
          .single(); // .single() is fine here, users table should be clean
        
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
        router.replace('/auth/login'); 
      }
    };

    checkAuthAndRedirect();

  }, [session, supabase, router, isMobileApp, hasRedirected, authType, hasCheckedHash, searchParams]);

  // --- RENDER LOGIC ---
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely complete your login...</p>
    </div>
  );
}