// /app/auth/facebook/callback/page.tsx

'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import { Loader2 } from 'lucide-react';

// Your CallbackLoader component is correct
const CallbackLoader = () => (
  <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
    <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
    <p className="mt-4 text-lg text-gray-700">Loading...</p>
  </div>
);

// This component has the updated logic
const CallbackLogic = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { supabase, session, isLoading: isSessionLoading } = useSupabase(); 
  const [error, setError] = useState<string | null>(null);
  const hasInvoked = useRef(false);

  useEffect(() => {
    const code = searchParams.get('code');
    const errorMsg = searchParams.get('error_description');

    // 1. Immediately handle a Facebook error.
    if (errorMsg) {
      setError(errorMsg);
      return; // Stop
    }

    // 2. We must have a code to do anything.
    if (!code) {
      // Only show this error if we're not loading the session.
      if (!isSessionLoading) { 
        setError("Invalid callback: No authorization code provided.");
      }
      return; // Stop
    }

    // 3. We have a code.
    //    If we are loading, or have no session, just wait.
    //    Don't do anything.
    if (isSessionLoading || !session || !supabase) {
      return; // Wait for the session to be ready
    }

    // 4. At this point:
    //    - isSessionLoading is false.
    //    - session EXISTS.
    //    - supabase EXISTS.
    //    - code EXISTS.
    //    - We have no errorMsg.
    //    - Now we can run, but only once.

    if (!hasInvoked.current) {
      hasInvoked.current = true;
      const exchangeToken = async () => {
        try {
          const { error: funcError } = await supabase.functions.invoke(
            'exchange-facebook-token',
            { body: { code } }
          );
          if (funcError) throw new Error(funcError.message);
          router.replace('/creator');
        } catch (e: any) {
          setError(e.message || 'An unknown error occurred.');
        }
      };
      exchangeToken();
    }

  }, [searchParams, supabase, session, isSessionLoading, router]);

  // Render the error UI if something went wrong
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center p-8 bg-white shadow-lg rounded-lg">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Connection Failed</h2>
          <p className="text-gray-700 mb-6">{error}</p>
          <button
            onClick={() => router.replace('/creator')}
            className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700"
          >
            Back to Creator Hub
          </button>
        </div>
      </div>
    );
  }

  // Render the loading UI while we are working
  // This will now "wait" until the session is loaded
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
      <p className="mt-4 text-lg text-gray-700">
        {isSessionLoading ? "Loading your session..." : "Connecting your account..."}
      </p>
    </div>
  );
};


// Your default export is correct
export default function FacebookCallbackPage() {
  return (
    <Suspense fallback={<CallbackLoader />}>
      <CallbackLogic />
    </Suspense>
  );
}