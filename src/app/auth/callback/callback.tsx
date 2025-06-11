'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function AuthCallbackPage() {
  const router = useRouter()
  const [msg, setMsg] = useState('Finalizing sign-in…')

  useEffect(() => {
    // Attempt to get the session from the URL, which happens after a magic link click.
    supabase.auth.getSessionFromUrl({ storeSession: true })
      .then(({ data, error }) => {
        if (error) {
          // If an error occurs (e.g., invalid link), display the error message.
          console.error('Auth callback error', error);
          setMsg(error.message);
          // Optionally, redirect to the login page immediately if there's an error.
          // router.replace('/auth/login'); 
        } else {
          // If the session is successfully retrieved, indicate success and redirect to the dashboard.
          setMsg('Success! Redirecting…');
          // Use setTimeout to allow the user to see the success message before redirection.
          setTimeout(() => router.replace('/dashboard'), 1000);
        }
      });
  }, [router]); // Depend on 'router' to re-run effect if router instance changes (though unlikely for this use case).

  return (
    // Display the current message to the user while processing.
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 text-gray-800 text-lg font-medium">
      {msg}
    </div>
  );
}
