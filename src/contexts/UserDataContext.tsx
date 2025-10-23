"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import toast from 'react-hot-toast'; // Import toast for feedback

// Define the shape of the data your context will provide
interface UserDataContextType {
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
  
  const [isLoading, setIsLoading] = useState(true);
  const [userNickname, setUserNickname] = useState('');
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  
  // Add a ref to hold the poller
  const pollerRef = useRef<NodeJS.Timeout | null>(null);

  // Set initial theme from localStorage on mount
  useEffect(() => {
    const savedTheme = (localStorage.getItem("theme") as 'light' | 'dark') || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  }, []); // Runs once on mount

  // 1. Memoized data-loading function
  const loadUserData = useCallback(async () => {
    if (sessionLoading) {
      setIsLoading(true);
      return;
    }
    const currentUserId = session?.user?.id;
    if (!currentUserId) {
      setIsLoading(false);
      setUserNickname('');
      setOnboardingComplete(false);
      setSubscriptionStatus(null);
      setTrialEndsAt(null);
      return;
    }

    setIsLoading(true);
    const { data, error } = await supabase
      .from('users')
      .select('user_nickname, onboarding_complete, subscription_status, trial_ends_at')
      .eq('user_id', currentUserId)
      .single();

    if (data) {
      console.log('Fetched user data:', data);
      setUserNickname(data.user_nickname || session.user.email || 'User');
      setOnboardingComplete(data.onboarding_complete);
      setSubscriptionStatus(data.subscription_status); // This state will be updated
      setTrialEndsAt(data.trial_ends_at);
    } else if (error) {
      console.error("Error fetching user data:", error.message);
    }
    setIsLoading(false);
  }, [session, sessionLoading]);


  // 2. useEffect for data fetching and app resume listener
  useEffect(() => {
    loadUserData(); // Initial load

    // Add listener only for native platforms
    if (Capacitor.isNativePlatform()) {
      const listener = App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          console.log('App resumed.');

          // Stop any previous poller just in case
          if (pollerRef.current) {
            clearInterval(pollerRef.current);
          }

          const isCheckingPayment = localStorage.getItem('isCheckingPayment');
          
          if (isCheckingPayment === 'true') {
            localStorage.removeItem('isCheckingPayment'); // Clear the flag
            
            toast.loading('Verifying your subscription...');
            let pollCount = 0;
            const maxPolls = 10; // Poll for 30 seconds (10 * 3s)

            pollerRef.current = setInterval(async () => {
              console.log(`Polling for payment... Attempt ${pollCount + 1}`);
              await loadUserData(); // This function will fetch and update state
              
              pollCount++;
              if (pollCount >= maxPolls) {
                if (pollerRef.current) clearInterval(pollerRef.current);
                toast.dismiss();
                toast.error('Having trouble verifying. Please check again in a moment.');
              }
            }, 6000); // Poll every 3 seconds

          } else {
            // Not checking payment, just do a normal resume fetch
            loadUserData();
          }
        }
      });

      // Clean up the listener
      return () => {
        listener.remove();
        if (pollerRef.current) {
          clearInterval(pollerRef.current);
        }
      };
    }
  }, [loadUserData]); // Dependency is the memoized function

  // 3. New effect to STOP the poller on success
  useEffect(() => {
    // If we are polling (pollerRef.current is not null)
    // AND the subscription becomes active
    if (pollerRef.current && subscriptionStatus === 'active') {
      console.log('Subscription became active, stopping poller.');
      clearInterval(pollerRef.current);
      pollerRef.current = null;
      toast.dismiss();
      toast.success('Subscription is now active!');
    }
  }, [subscriptionStatus]); // This effect runs whenever subscriptionStatus changes

  // Function to toggle the theme
  const toggleTheme = useCallback(() => {
    setTheme(prevTheme => {
      const newTheme = prevTheme === 'light' ? 'dark' : 'light';
      localStorage.setItem("theme", newTheme);
      document.documentElement.classList.toggle("dark", newTheme === "dark");
      return newTheme;
    });
  }, []);

  // Memoize the context value to prevent unnecessary re-renders
  const value = useMemo(() => ({
    isLoading,
    userNickname,
    onboardingComplete,
    subscriptionStatus,
    trialEndsAt,
    theme,
    toggleTheme,
  }), [isLoading, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt, theme, toggleTheme]);

  // This is the corrected 'return' statement
  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  );
};

// Create a custom hook for easy access to the context
export const useUserData = () => {
  const context = useContext(UserDataContext);
  if (context === undefined) {
    throw new Error('useUserData must be used within a UserDataProvider');
  }
  return context;
};