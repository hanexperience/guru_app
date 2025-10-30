"use client";

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import CustomLoader from '../components/CustomLoader'; // Make sure this path is correct
import toast from 'react-hot-toast';

export default function VerifyingSetup() {
  const router = useRouter();
  const { session, loading: sessionLoading } = useSupabaseSession();
  const pollerRef = useRef<NodeJS.Timeout | null>(null);

useEffect(() => {
    // 1. Wait for the session to load
    if (sessionLoading) {
      return; // Do nothing until we know who the user is
    }

    const userId = session?.user?.id;

    // 2. If no user, something is wrong. Send to login.
    if (!userId) {
      toast.error("Session not found. Please log in.");
      router.replace('/auth/login');
      return;
    }

    // 3. Start polling
    let attempts = 0;
    const maxAttempts = 10; // 10 attempts * 1.5s = 15s timeout

    const poll = async () => {
      attempts++;
      console.log(`Verification poll attempt ${attempts}`);

      const { data, error } = await supabase
        .from('users')
        .select('onboarding_complete, pillar_choice') // <-- MODIFIED
        .eq('user_id', userId)
        .single();

      // SUCCESS: Onboarding is complete!
      if (data && data.onboarding_complete === true) {
        console.log("Verification success. Redirecting...");
        if (pollerRef.current) clearInterval(pollerRef.current);
        
          // --- NEW REDIRECT LOGIC ---
          let redirectPath = '/smart_groceries'; // Default to "Save"
          if (data.pillar_choice === 'Cook') {
            redirectPath = '/nutrition_dashboard';
          } else if (data.pillar_choice === 'Share') {
            redirectPath = '/cookbook';
          }
          // --- END NEW LOGIC ---

        router.replace(redirectPath); // <-- MODIFIED
        return;
      }

      // FAILED: Timeout
      if (attempts >= maxAttempts) {
        // If we timed out, it means onboarding_complete was never true.
        console.warn("Verification poll timed out. Onboarding is not complete.");
        if (pollerRef.current) clearInterval(pollerRef.current);
        toast.error("Please complete your profile setup to continue.");
        router.replace('/grocery-onboarding'); // Send them to onboarding
        return;
      }

      // If there was a DB error, log it but keep polling
      if (error) {
        console.error("Verification poll error:", error.message);
      }
    };

    // Start the poller
    pollerRef.current = setInterval(poll, 1500); // Check every 1.5 seconds

    // Cleanup function
    return () => {
      if (pollerRef.current) {
        clearInterval(pollerRef.current);
      }
    };

  }, [session, sessionLoading, router]);


  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
      <CustomLoader size={48} speed="fast" />
      <h2 className="mt-4 text-xl font-semibold text-gray-700 dark:text-gray-200">
        Finalizing your setup...
      </h2>
      <p className="mt-1 text-gray-500 dark:text-gray-400">
        This won't take long!
      </p>
    </div>
  );
}