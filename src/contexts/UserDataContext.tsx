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
  // --- [NEW] 1. Add new field to the context type ---
  referredByCreatorId: string | null;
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
  // --- [NEW] 2. Add state for the new field ---
  const [referredByCreatorId, setReferredByCreatorId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const pollerRef = useRef<NodeJS.Timeout | null>(null);

  // Set initial theme from localStorage on mount
  useEffect(() => {
    const savedTheme = (localStorage.getItem("theme") as 'light' | 'dark') || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  }, []); // Runs once on mount

  const loadUserData = useCallback(async (
    currentUserId: string, 
    fallbackEmail?: string | null
  ): Promise<string | null> => {
    // We expect setIsContextLoading(true) to be called before this function
    const { data, error } = await supabase
      .from('users')
      // --- [NEW] 3. Select the referral field from the database ---
      .select('user_nickname, onboarding_complete, subscription_status, trial_ends_at, referred_by_creator_id')
      .eq('user_id', currentUserId)
      .single();

    if (data) {
      console.log('UserDataContext: Fetched user data:', data);
      setUserNickname(data.user_nickname || fallbackEmail || 'User');
      setOnboardingComplete(data.onboarding_complete);
      setSubscriptionStatus(data.subscription_status);
      setTrialEndsAt(data.trial_ends_at);
      // --- [NEW] 4. Set the new state field ---
      setReferredByCreatorId(data.referred_by_creator_id);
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
  }, []); // loadUserData's dependency array is empty, which is correct.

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
      // --- [NEW] 5. Clear the new field on logout ---
      setReferredByCreatorId(null);
      return;
    }

    if (!hasInitialDataLoaded) {
      console.log("UserDataContext: Session loaded. Loading user data for the first time or after navigation.");
      if (!isContextLoading) setIsContextLoading(true); 
      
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
          // ... (Your entire app resume and payment polling logic remains unchanged) ...
          // ...
          // (Inside the 'else' for normal resume)
             const resumedUserId = sessionData?.data.session?.user?.id;
             const resumedUserEmail = sessionData?.data.session?.user?.email;
             
             if (resumedUserId) {
                console.log("App resumed, re-fetching user data.");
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
                // --- [NEW] 6. Clear the new field on session loss ---
                setReferredByCreatorId(null);
             }
          // ...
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

  // --- [NEW] 7. Add the referral link logic in its own effect ---
  useEffect(() => {
    // This effect handles linking a referral code after social login.
    // It runs when data is loaded (isContextLoading === false) and we have a session.
    
    // Don't run if data is still loading or if we're logged out
    if (isContextLoading || !session?.user?.id) {
      return;
    }

    // Check localStorage for a code.
    const refCode = localStorage.getItem('referral_code');

    if (refCode) {
      // We have a user and a ref code.
      
      // Check if they've already been linked.
      // `referredByCreatorId` state is now populated from loadUserData.
      if (referredByCreatorId === null) {
        
        console.log(`UserDataContext: Linking social login user ${session.user.id} with ref code ${refCode}`);
        
        const linkReferral = async () => {
          const { error: linkError } = await supabase.rpc('link_user_on_signup', {
            user_id_to_link: session.user.id,
            referral_code_to_check: refCode
          });

          if (linkError) {
            console.error('Failed to link referral post-social login:', linkError.message);
          } else {
            // Successfully linked! Update state to prevent re-running.
            // (We don't know the ID, but 'linked' is not null)
            setReferredByCreatorId('linked'); 
          }
          
          // Whether it succeeded or failed, remove the code
          // to prevent this from running ever again.
          localStorage.removeItem('referral_code');
        };

        linkReferral();

      } else {
        // User is already linked, just remove the code.
        console.log("UserDataContext: User already has a referral link, removing code.");
        localStorage.removeItem('referral_code');
      }
    }
  }, [session, isContextLoading, referredByCreatorId, supabase]); // Dependencies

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
      // --- [NEW] 8. Provide the new value ---
      referredByCreatorId,
      theme,
      toggleTheme,
  }), [isContextLoading, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt, referredByCreatorId, theme, toggleTheme]); // <-- Add to dependencies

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