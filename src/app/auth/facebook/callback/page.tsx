// /app/auth/facebook/callback/page.tsx

'use client';

// 1. Import Suspense
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import { Loader2 } from 'lucide-react';

// 2. Rename your original component
function FacebookCallbackLogic() {
  const router = useRouter();
  const searchParams = useSearchParams(); // This hook causes suspension
  const { supabase } = useSupabase();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get('code');
    const errorMsg = searchParams.get('error_description');

    if (errorMsg) {
      setError(errorMsg);
      return;
    }

    if (code && supabase) {
      const exchangeToken = async () => {
        try {
          // Call the edge function we just made
          const { error: funcError } = await supabase.functions.invoke(
            'exchange-facebook-token',
            { body: { code } }
          );

          if (funcError) {
            throw new Error(funcError.message);
          }

          // Success! Send them back to the creator page.
          // The `checkUserAndCreatorStatus` function will re-run
          // and see `instagram_connected = true`.
          router.replace('/creator');
        } catch (e: any) {
          setError(e.message || 'An unknown error occurred.');
        }
      };

      exchangeToken();
    }
  }, [searchParams, supabase, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      {error ? (
        <div className="text-center p-8 bg-white shadow-lg rounded-lg">
          <h2 className="text-2xl font-bold text-red-600 mb-4">
            Connection Failed
          </h2>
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
            Connecting your account... Please wait.
          </p>
        </div>
      )}
    </div>
  );
}

// 3. Create a new default export that wraps your component in Suspense
export default function FacebookCallbackPage() {
  return (
    <Suspense
      // 4. Use your existing loader as the fallback
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
          <div className="flex flex-col items-center">
            <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
            <p className="mt-4 text-lg text-gray-700">
              Connecting your account... Please wait.
            </p>
          </div>
        </div>
      }
    >
      <FacebookCallbackLogic />
    </Suspense>
  );
}