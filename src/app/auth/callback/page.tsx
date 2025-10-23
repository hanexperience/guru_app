// callback.tsx
'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import CustomLoader from '../../components/CustomLoader';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
// Import the deep link handler for a high-level component
import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler'; // Assuming hook path

export default function CallbackPage() {
  const router = useRouter();
  const { session } = useSupabase();
  const hasRedirected = useRef(false);
  const isMobileApp = useIsMobileApp();
  
  // 💥 NEW: Use the deep link handler here. This should be in a layout or root component
  // but placing it here ensures it runs on the callback page for mobile.
  useDeepLinkHandler();

  useEffect(() => {
    // Check if the platform is confirmed (not null)
    if (isMobileApp === null) return;
    
    // *** THE FIX: Only execute this block if we are confirmed to be on DESKTOP (isMobileApp === false) ***
    // Mobile deep links are handled by useDeepLinkHandler()
    if (isMobileApp === false && session && !hasRedirected.current) {
      hasRedirected.current = true;

      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const type = hashParams.get('type');

      if (type === 'invite') {
        router.replace('/auth/complete-profile');
      } else {
        router.replace('/grocery-onboarding');
      }
    }
    
    // 💥 NEW: Handle the mobile scenario *after* the deep link handler has run, 
    // and the session should be available if successful.
    // If we're on mobile and the session is set, it means the deep link handler worked.
    if (isMobileApp === true && session && !hasRedirected.current) {
        hasRedirected.current = true;
        // The deep link handler should have already redirected the user 
        // using the URL that was passed to it. 
        // We'll add a final redirect here as a safety net if we somehow landed here.
        // For a mobile deep link, the session is established *before* the component mounts fully.
        // It's best to let the deep link handler manage the entire flow, but this is a cleanup.
        // Since we cannot reliably read hash params in Capacitor/iOS in this file, 
        // rely on the handler, and redirect if the handler failed to move the user.
        
        // This is a safety measure if the deep link listener failed to redirect fast enough.
        // Check if there are any hash/search params that indicate an ongoing auth flow.
        if (window.location.hash || window.location.search) {
            // Wait for a moment to let the deep link handler finish.
            const timeout = setTimeout(() => {
                // Final fallback if the handler didn't redirect.
                router.replace('/dashboard'); 
            }, 100);
            return () => clearTimeout(timeout);
        }
    }
  }, [session, router, isMobileApp]);
  
  // *** NEW: Conditional rendering for mobile vs desktop ***
  if (isMobileApp === true) {
      // On mobile, rely completely on the deep link handler to process and redirect. 
      // This page is just a loading screen until the app's deep link listener takes over.
      return (
        <div className="min-h-screen flex flex-col items-center justify-center">
            <CustomLoader size={48} />
            <p className="mt-4">Please wait while we securely log you in to the app...</p>
        </div>
      );
  }

  // Desktop/Undetermined rendering
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <CustomLoader size={48} />
      <p className="mt-4">Please wait while we securely log you in...</p>
    </div>
  );
}