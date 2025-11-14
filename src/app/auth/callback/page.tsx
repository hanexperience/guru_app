// /app/auth/callback/page.tsx

'use client';

// 1. Import Suspense
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
import toast from 'react-hot-toast';

// 2. Rename your main component
// This component contains all the hooks that cause suspension
function CallbackLogic() {
  const router = useRouter();
  const { supabase, session } = useSupabase();
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();

  // This hook causes the suspension
  const searchParams = useSearchParams();
  const [authType, setAuthType] = useState<string | null>(null);
  const [hasCheckedHash, setHasCheckedHash] = useState(false);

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
    if (
      isMobileApp === null ||
      !session ||
      !supabase ||
      hasRedirected.current ||
      !hasCheckedHash
    ) {
      return;
    }

    hasRedirected.current = true;
    console.log(
      'CallbackPage: Session and hash check are ready. Deciding redirect...'
    );

    const checkAuthAndRedirect = async () => {
      try {
        // --- 1. Handle Creator Social Login ---
        const source = searchParams.get('source');
        if (source === 'creator') {
          console.log("CallbackPage: Social login from 'creator' source.");

          // --- ROBUSTNESS FIX ---
          const { data: creatorData, error } = await supabase
            .from('creators')
            .select('user_id')
            .eq('user_id', session.user.id)
            .limit(1)
            .maybeSingle(); // <-- This is the fix

          if (error) throw error;

          if (!creatorData) {
            console.log('CallbackPage: No creator record, creating one.');
            const { error: insertError } = await supabase
              .from('creators')
              .insert({
                user_id: session.user.id,
                application_status: 'pending_profile',
                is_verified: false,
                public_name: '',
                bio: '',
                instagram_handle: ''
              });
            if (insertError) throw insertError;
          }

          console.log('CallbackPage: Redirecting to creator page.');
          router.replace('/creator');
          return;
        }

        // --- 2. Handle Invite Links ---
        if (authType === 'invite') {
          console.log(
            "CallbackPage: Auth type is 'invite'. Redirecting to complete profile."
          );
          router.replace('/auth/complete-profile');
          return;
        }

        // --- 3. Handle ALL OTHER Logins ---
        console.log('CallbackPage: Checking for existing creator status...');

        // --- THIS IS THE FIX FOR THE 406 ERROR ---
        const { data: creatorData, error: creatorError } = await supabase
          .from('creators')
          .select('user_id, is_verified')
          .eq('user_id', session.user.id)
          .limit(1) // <-- Grab only the first one
          .maybeSingle(); // <-- Return that one, or null. DO NOT ERROR.

        if (creatorError) {
          console.error(
            'CallbackPage: Error selecting creator status.',
            creatorError
          );
          throw creatorError;
        }

        if (creatorData) {
          // A record was found!
          console.log(
            'CallbackPage: User has a creator record. Redirecting to /creator.'
          );
          router.replace('/creator');
          return;
        }

        // --- 4. Handle Normal Users (No creator record) ---
        console.log(
          'CallbackPage: User has no creator record. Checking regular onboarding.'
        );

        const { data, error } = await supabase
          .from('users')
          .select('onboarding_complete, pillar_choice')
          .eq('user_id', session.user.id)
          .single(); // .single() is fine here

        if (error || !data) {
          console.error(
            'CallbackPage: Error fetching user or no profile. Sending to onboarding.',
            error
          );
          router.replace('/grocery-onboarding');
          return;
        }

        if (data.onboarding_complete) {
          console.log(
            'CallbackPage: User is fully onboarded. Redirecting to pillar choice.'
          );
          let redirectPath = '/smart_groceries';
          if (data.pillar_choice === 'Cook') {
            redirectPath = '/nutrition_dashboard';
          } else if (data.pillar_choice === 'Share') {
            redirectPath = '/cookbook';
          }
          router.replace(redirectPath);
        } else {
          console.log(
            'CallbackPage: User is not onboarded. Sending to onboarding.'
          );
          router.replace('/grocery-onboarding');
        }
      } catch (e: any) {
        console.error(
          'CallbackPage: CRITICAL ERROR in checkOnboardingAndRedirect.',
          e
        );
        toast.error(`Login failed: ${e.message}. Redirecting...`);
        router.replace('/auth/login');
      }
    };

    checkAuthAndRedirect();
  }, [
    session,
    supabase,
    router,
    isMobileApp,
    hasRedirected,
    authType,
    hasCheckedHash,
    searchParams
  ]);

  // --- RENDER LOGIC ---
  // This UI is shown by the component *after* it loads,
  // while it performs its redirect logic.
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely complete your login...</p>
    </div>
  );
}

// 3. Create a new default export that wraps your component in Suspense
export default function CallbackPage() {
  // This component is the Suspense Boundary.
  // The fallback UI will be shown *while* React waits for
  // the CallbackLogic component (and its useSearchParams hook) to be ready.
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center">
          <CustomLoader size={48} />
          <p className="mt-4">
            Please wait while we securely complete your login...
          </p>
        </div>
      }
    >
      <CallbackLogic />
    </Suspense>
  );
}