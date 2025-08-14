"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';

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

  // Fetch all user-related data in one place
  useEffect(() => {
    // Set initial theme from localStorage
    const savedTheme = (localStorage.getItem("theme") as 'light' | 'dark') || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");

    if (sessionLoading) return;
    if (!session?.user?.id) {
      setIsLoading(false);
      return;
    }

    const fetchAllUserData = async () => {
      const { data, error } = await supabase
        .from('users')
        .select('user_nickname, onboarding_complete, subscription_status, trial_ends_at')
        .eq('user_id', session.user.id)
        .single();

      if (data) {
        setUserNickname(data.user_nickname || session.user.email || 'User');
        setOnboardingComplete(data.onboarding_complete);
        setSubscriptionStatus(data.subscription_status);
        setTrialEndsAt(data.trial_ends_at);
      }
      setIsLoading(false);
    };

    fetchAllUserData();
  }, [session, sessionLoading]);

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