// /app/auth/facebook/callback/page.tsx

'use client';

import { useEffect, useState, useRef, Suspense } from 'react'; // Import Suspense
import { useSearchParams, useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import { Loader2 } from 'lucide-react';

// 1. Create a simple loader component to be the Suspense fallback.
// This component CANNOT use any hooks like useSearchParams.
const CallbackLoader = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
      <p className="mt-4 text-lg text-gray-700">
        Loading...
      </p>
    </div>
  );
};

// 2. Move ALL of your original page logic into this new component.
// This is the part that uses useSearchParams() and will be loaded
// on the client side.
const CallbackLogic = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { supabase, session, isLoading: isSessionLoading } = useSupabase(); 
  const [error, setError] = useState<string | null>(null);
  const hasInvoked = useRef(false);

  useEffect(() => {
    const code = searchParams.get('code');
    const errorMsg = searchParams.get('error_description');

    if (errorMsg) {
      setError(errorMsg);
      return;
    }

    // Wait for session, code, and supabase client
    if (supabase && session && !isSessionLoading && code && !hasInvoked.current) {
      hasInvoked.current = true; // Prevent double-invoking

      const exchangeToken = async () => {
        try {
          // This call now includes the user's auth token
          const { error: funcError } = await supabase.functions.invoke(
            'exchange-facebook-token',
            { body: { code } }
          );
          if (funcError) {
            throw new Error(funcError.message);
          }
          // Success! Send them back
          router.replace('/creator');
        } catch (e: any) {
          setError(e.message || 'An unknown error occurred.');
        }
      };
      exchangeToken();
    }
    
    // Handle cases where the session isn't loaded
    if (!isSessionLoading && !session) {
        setError("User session not found. Please log in to your creator account and try again.");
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
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
      <p className="mt-4 text-lg text-gray-700">
        {isSessionLoading ? "Loading your session..." : "Connecting your account..."}
      </p>
    </div>
  );
};

// 3. Your default exported page now wraps the logic in <Suspense>
//    and provides the simple loader as a fallback.
export default function FacebookCallbackPage() {
  return (
    <Suspense fallback={<CallbackLoader />}>
      <CallbackLogic />
    </Suspense>
  );
}