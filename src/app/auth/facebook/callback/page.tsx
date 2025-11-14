// /app/auth/facebook/callback/page.tsx

'use client';

import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import { Loader2 } from 'lucide-react';

export default function FacebookCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get session AND isLoading state from the hook
  const { supabase, session, isLoading: isSessionLoading } = useSupabase(); 
  
  const [error, setError] = useState<string | null>(null);
  
  // Use a ref to prevent double-invoking
  const hasInvoked = useRef(false);

  useEffect(() => {
    // Get the code from the URL
    const code = searchParams.get('code');
    const errorMsg = searchParams.get('error_description');

    if (errorMsg) {
      setError(errorMsg);
      return;
    }

    // === THIS IS THE FIX ===
    // We wait for three things:
    // 1. The Supabase client is ready (supabase)
    // 2. The Supabase session is loaded (session)
    // 3. The loading state is false (!isSessionLoading)
    // 4. We have a 'code' from Facebook
    // 5. We haven't already tried this (hasInvoked.current)
    if (supabase && session && !isSessionLoading && code && !hasInvoked.current) {
      
      // Mark that we are starting the function call
      hasInvoked.current = true; 

      const exchangeToken = async () => {
        try {
          // Now, this invoke call will automatically have the
          // correct 'Authorization' header attached.
          const { error: funcError } = await supabase.functions.invoke(
            'exchange-facebook-token',
            { body: { code } }
          );

          if (funcError) {
            throw new Error(funcError.message);
          }
          
          // Success! Send them back to the creator page.
          router.replace('/creator');

        } catch (e: any) {
          setError(e.message || 'An unknown error occurred.');
        }
      };

      exchangeToken();
    }
    
    // Handle case where session loading finishes but there is no session
    if (!isSessionLoading && !session) {
        setError("User session not found. Please log in to your creator account and try again.");
    }
    
  }, [searchParams, supabase, session, isSessionLoading, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      {error ? (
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
      ) : (
        <div className="flex flex-col items-center">
          <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
          <p className="mt-4 text-lg text-gray-700">
            {isSessionLoading ? "Loading your session..." : "Connecting your account..."}
          </p>
        </div>
      )}
    </div>
  );
}