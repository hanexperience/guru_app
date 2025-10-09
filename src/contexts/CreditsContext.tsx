"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useUserData } from './UserDataContext';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';

type CreditsContextType = {
  mealPlannerCredits: number | 'unlimited';
  recommendationCredits: number | 'unlimited';
  fetchCredits: () => void;
  decrementMealCredits: (amount: number) => Promise<boolean>;
  decrementRecommendationCredits: (amount: number) => Promise<boolean>;
  isTrialUser: boolean;
  isLoading: boolean;
};

const CreditsContext = createContext<CreditsContextType | undefined>(undefined);

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

export const CreditsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useSupabaseSession();
  const { subscriptionStatus, isLoading: isUserDataLoading } = useUserData();
  const [mealPlannerCredits, setMealPlannerCredits] = useState<number | 'unlimited'>(0);
  const [recommendationCredits, setRecommendationCredits] = useState<number | 'unlimited'>(0);
  // --- FIX 1: Add a dedicated loading state for fetching credits ---
  const [isFetchingCredits, setIsFetchingCredits] = useState(true);

  const isTrialUser = subscriptionStatus === 'trialing';

  const fetchCredits = useCallback(async () => {
    // Wait until the main user data has finished loading before proceeding.
    if (isUserDataLoading) {
      return;
    }

    // --- FIX 2: Set loading to true before starting the async work ---
    setIsFetchingCredits(true);

    // Handle paying subscribers or other non-trial statuses.
    if (subscriptionStatus && subscriptionStatus !== 'trialing') {
      setMealPlannerCredits('unlimited');
      setRecommendationCredits('unlimited');
      setIsFetchingCredits(false); // <-- Make sure to set loading false here
      return;
    }

    // Handle trial users. This will only run if isTrialUser is true.
    if (session && isTrialUser) {
        try {
            const response = await fetch(`${SUPABASE_URL}/functions/v1/manage-user-credits`, {
                headers: { 'Authorization': `Bearer ${session.access_token}` }
            });
            if (!response.ok) throw new Error('Failed to fetch credits');
            const data = await response.json();
            setMealPlannerCredits(data.meal_planner_credits);
            setRecommendationCredits(data.recommendation_credits);
        } catch (error) {
            console.error("Error fetching credits:", error);
            // Set credits to 0 if the fetch fails for a trial user
            setMealPlannerCredits(0);
            setRecommendationCredits(0);
        } finally {
            setIsFetchingCredits(false); // <-- Set loading false after completion
        }
    } else {
        // Handle the case where the user is logged out or has no status yet
        setMealPlannerCredits(0);
        setRecommendationCredits(0);
        setIsFetchingCredits(false); // <-- Set loading false here too
    }
  }, [session, isTrialUser, subscriptionStatus, isUserDataLoading]);

  useEffect(() => {
    fetchCredits();
  }, [fetchCredits]);

  const decrementCredits = async (type: 'meal_planner' | 'recommendation', amount: number) => {
    if (!session || !isTrialUser) return true; // Don't block premium users

    try {
        const response = await fetch(`${SUPABASE_URL}/functions/v1/decrement-credits`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ type, amount }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to decrement credits');
        }

        const data = await response.json();

        if (type === 'meal_planner') {
            setMealPlannerCredits(data.newMealCredits);
        } else {
            setRecommendationCredits(data.newRecoCredits);
        }
        return true;
    } catch (error: any) {
        toast.error(error.message);
        console.error(`Error decrementing ${type} credits:`, error);
        fetchCredits();
        return false;
    }
  };

  const decrementMealCredits = (amount: number) => decrementCredits('meal_planner', amount);
  const decrementRecommendationCredits = (amount: number) => decrementCredits('recommendation', amount);

  return (
    <CreditsContext.Provider value={{
        mealPlannerCredits,
        recommendationCredits,
        fetchCredits,
        decrementMealCredits,
        decrementRecommendationCredits,
        isTrialUser,
        // --- FIX 3: Combine both loading states for an accurate status ---
        isLoading: isUserDataLoading || isFetchingCredits
    }}>
      {children}
    </CreditsContext.Provider>
  );
};

export const useCredits = () => {
  const context = useContext(CreditsContext);
  if (context === undefined) {
    throw new Error('useCredits must be used within a CreditsProvider');
  }
  return context;
};