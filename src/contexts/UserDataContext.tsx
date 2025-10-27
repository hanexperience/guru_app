"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import toast from 'react-hot-toast';
import { usePathname } from 'next/navigation';

// Define the shape of the data your context will provide
interface UserDataContextType {
  // Use the name `isLoading` externally for consistency
  isLoading: boolean;
  userNickname: string;
  onboardingComplete: boolean;
  subscriptionStatus: string | null;
  trialEndsAt: string | null;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

// Create the context
const UserDataContext = createContext<UserDataContextType | undefined>(undefined);

// Create the Provider component
export const UserDataProvider = ({ children }: { children: React.ReactNode }) => {
  const { session, loading: sessionLoading } = useSupabaseSession();
  const pathname = usePathname(); // Get the current URL path

  // Internal loading state for clarity
  const [isContextLoading, setIsContextLoading] = useState(true);
  const [hasInitialDataLoaded, setHasInitialDataLoaded] = useState(false);
  const [userNickname, setUserNickname] = useState('');
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const pollerRef = useRef<NodeJS.Timeout | null>(null);

  // Set initial theme from localStorage on mount
  useEffect(() => {
    const savedTheme = (localStorage.getItem("theme") as 'light' | 'dark') || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  }, []); // Runs once on mount

  // --- 1. MODIFIED: loadUserData now accepts a fallback email and has no dependencies ---
  const loadUserData = useCallback(async (
    currentUserId: string, 
    fallbackEmail?: string | null // <-- Accept fallback email
  ): Promise<string | null> => {
    // We expect setIsContextLoading(true) to be called before this function
    const { data, error } = await supabase
      .from('users')
      .select('user_nickname, onboarding_complete, subscription_status, trial_ends_at')
      .eq('user_id', currentUserId)
      .single();

    if (data) {
      console.log('UserDataContext: Fetched user data:', data);
      setUserNickname(data.user_nickname || fallbackEmail || 'User'); // <-- Use fallback email
      setOnboardingComplete(data.onboarding_complete);
      setSubscriptionStatus(data.subscription_status);
      setTrialEndsAt(data.trial_ends_at);
      setIsContextLoading(false); // Set loading false here
      return data.subscription_status; // Return the status
    } else {
      // Handle error or no data found case
      if (error) {
        console.error("UserDataContext: Error fetching user data:", error.message);
      } else {
        console.warn("UserDataContext: No user data found for ID:", currentUserId);
      }
      setIsContextLoading(false); // Set loading false here
      return null; // Return null on failure
    }
  }, []); // <-- MODIFIED: Removed [session] dependency

  // Main effect to orchestrate loading based on session
useEffect(() => {
    console.log(`UserDataContext Effect | Path: ${pathname} | SessionLoading: ${sessionLoading}, UserID: ${session?.user?.id}, HasInitialLoad: ${hasInitialDataLoaded}, IsContextLoading: ${isContextLoading}`);

    // 1. If Supabase session is loading, wait.
    if (sessionLoading) {
      console.log("UserDataContext: Session is loading, waiting...");
      if (!isContextLoading) setIsContextLoading(true); 
      if (hasInitialDataLoaded) setHasInitialDataLoaded(false); // Reset flag if session changes
      return;
    }

    // 2. Session is loaded. Check for user ID.
    const currentUserId = session?.user?.id;
    if (!currentUserId) {
      // ... (existing logged-out state logic)
      if (isContextLoading) setIsContextLoading(false); 
      if (!hasInitialDataLoaded) setHasInitialDataLoaded(true); 
      setUserNickname('');
      setOnboardingComplete(false); 
      setSubscriptionStatus(null);
      setTrialEndsAt(null);
      return;
    }

if (!hasInitialDataLoaded) {
      console.log("UserDataContext: Session loaded. Loading user data for the first time or after navigation.");
      if (!isContextLoading) setIsContextLoading(true); 
      
      // --- 2. MODIFIED: Pass the fallback email ---
      loadUserData(currentUserId, session?.user?.email).finally(() => {
        setHasInitialDataLoaded(true);
      });
    } else {
      console.log("UserDataContext: Session loaded, initial data already processed.");
      if (isContextLoading) setIsContextLoading(false);
    }

    // --- Capacitor App Resume Listener ---
    let listener: any = null; // Define listener variable
    if (Capacitor.isNativePlatform()) {
      listener = App.addListener('appStateChange', async ({ isActive }) => {
        if (isActive) {
          console.log('App resumed.');
          // Stop any previous payment pollers
          if (pollerRef.current) {
            clearInterval(pollerRef.current);
          }

          const isCheckingPayment = localStorage.getItem('isCheckingPayment');

          if (isCheckingPayment === 'true') {
            localStorage.removeItem('isCheckingPayment');
            toast.loading('Verifying your subscription...');
            let pollCount = 0;
            const maxPolls = 10; // Poll for 60 seconds (10 * 6s)

            pollerRef.current = setInterval(async () => {
              console.log(`Polling for payment... Attempt ${pollCount + 1}`);
              
              const sessionData = await supabase.auth.getSession();
              const resumedUserId = sessionData?.data.session?.user?.id;
              // --- 3. MODIFIED: Get fresh email ---
              const resumedUserEmail = sessionData?.data.session?.user?.email;

              if (resumedUserId) {
                
                // --- 4. MODIFIED: Pass fresh email ---
                const newStatus = await loadUserData(resumedUserId, resumedUserEmail); // Re-fetch and get status

                // Check the status right here
                if (newStatus === 'active') {
                  console.log('Poll successful: Subscription is active. Stopping poller.');
                  if (pollerRef.current) clearInterval(pollerRef.current);
                  pollerRef.current = null;
                  toast.dismiss(); // Dismiss loading toast
                  toast.success('Subscription is now active!');
                  return; // Stop this interval's execution
                }

              } else {
                 console.warn("App resumed payment check but user session lost.");
                 if (pollerRef.current) clearInterval(pollerRef.current);
                 toast.dismiss();
                 toast.error("Session expired, please log in again.");
                 return; // Stop this interval's execution
              }

              pollCount++;
              if (pollCount >= maxPolls) {
                if (pollerRef.current) clearInterval(pollerRef.current);
                pollerRef.current = null; // Clear ref
                toast.dismiss();
                toast.error('Having trouble verifying. Please check again in a moment.');
              }
            }, 6000); // Poll every 6 seconds

          } else {
             // Normal resume: Re-fetch data
             const sessionData = await supabase.auth.getSession();
             const resumedUserId = sessionData?.data.session?.user?.id;
             // --- 5. MODIFIED: Get fresh email ---
             const resumedUserEmail = sessionData?.data.session?.user?.email;
             
             if (resumedUserId) {
                console.log("App resumed, re-fetching user data.");
                // --- 6. MODIFIED: Pass fresh email ---
                await loadUserData(resumedUserId, resumedUserEmail);
             } else {
                console.warn("App resumed but user session lost.");
                // Update context to logged-out state?
                setIsContextLoading(false);
                setHasInitialDataLoaded(true);
                setUserNickname('');
                setOnboardingComplete(false);
                setSubscriptionStatus(null);
                setTrialEndsAt(null);
             }
          }
        }
      });
    }
    // Cleanup function
    return () => {
        if (listener) {
          listener.remove();
        }
        if (pollerRef.current) {
          clearInterval(pollerRef.current);
        }
    };
  // Dependencies: React to changes in session state and loading flags.
}, [session, sessionLoading, loadUserData, hasInitialDataLoaded, isContextLoading, pathname]);
 
useEffect(() => {
    // We set it to false, so the *next* time the main effect runs (which it will, because pathname changed),
    // the condition '!hasInitialDataLoaded' will be true, forcing a data reload.
    setHasInitialDataLoaded(false);
  }, [pathname]); 

/*
useEffect(() => {
    // Check specifically if the poller is active (checking payment)
    const isCheckingPayment = !!pollerRef.current;
    if (isCheckingPayment && subscriptionStatus === 'active') {
      console.log('Subscription became active during payment poll, stopping poller.');
      clearInterval(pollerRef.current);
      pollerRef.current = null;
      toast.dismiss(); // Dismiss loading toast
      toast.success('Subscription is now active!');
    }
  }, [subscriptionStatus]); // Only depends on subscriptionStatus
*/

  // Function to toggle the theme
  const toggleTheme = useCallback(() => {
    setTheme(prevTheme => {
      const newTheme = prevTheme === 'light' ? 'dark' : 'light';
      localStorage.setItem("theme", newTheme);
      document.documentElement.classList.toggle("dark", newTheme === "dark");
      return newTheme;
    });
  }, []);

  // Memoize the context value to provide
const value = useMemo(() => ({
    // Provide the internal loading state as `isLoading`
    isLoading: isContextLoading,
    userNickname,
    onboardingComplete,
    subscriptionStatus,
    trialEndsAt,
    theme,
    toggleTheme,
}), [isContextLoading, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt, theme, toggleTheme]);

  // --- FIX: Re-indented with NORMAL spaces ---
  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  );
};

// Custom hook to use the context
export const useUserData = () => {
  const context = useContext(UserDataContext);
  if (context === undefined) {
    throw new Error('useUserData must be used within a UserDataProvider');
  }
  return context;
};