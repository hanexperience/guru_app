// /contexts/CreditsContext.tsx
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useUserData } from './UserDataContext';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';

type CreditsContextType = {
  mealPlannerCredits: number | 'unlimited';
  recommendationCredits: number | 'unlimited';
  fetchCredits: () => void;
  decrementMealCredits: (amount: number) => Promise<boolean>;
  decrementRecommendationCredits: (amount: number) => Promise<boolean>;
  isTrialUser: boolean;
};

const CreditsContext = createContext<CreditsContextType | undefined>(undefined);

// Get the Supabase URL from environment variables
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

export const CreditsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useSupabaseSession();
  const { subscriptionStatus } = useUserData();
  const [mealPlannerCredits, setMealPlannerCredits] = useState<number | 'unlimited'>(0);
  const [recommendationCredits, setRecommendationCredits] = useState<number | 'unlimited'>(0);

  const isTrialUser = subscriptionStatus === 'trialing';

  const fetchCredits = useCallback(async () => {
    if (!session || !isTrialUser) {
        if(subscriptionStatus && subscriptionStatus !== 'trialing'){
            setMealPlannerCredits('unlimited');
            setRecommendationCredits('unlimited');
        }
      return;
    }

    try {
      // Use the direct Supabase function URL
      const response = await fetch(`${SUPABASE_URL}/functions/v1/manage-user-credits`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch credits');
      const data = await response.json();
      setMealPlannerCredits(data.meal_planner_credits);
      setRecommendationCredits(data.recommendation_credits);
    } catch (error) {
      console.error("Error fetching credits:", error);
    }
  }, [session, isTrialUser, subscriptionStatus]);

  useEffect(() => {
    fetchCredits();
  }, [fetchCredits]);

  const decrementCredits = async (type: 'meal_planner' | 'recommendation', amount: number) => {
    if (!session || !isTrialUser) return true; // Don't block premium users

    try {
        // Use the direct Supabase function URL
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

        // Update local state immediately for better UX
        if (type === 'meal_planner') {
            setMealPlannerCredits(data.newMealCredits);
        } else {
            setRecommendationCredits(data.newRecoCredits);
        }
        return true;
    } catch (error: any) {
        toast.error(error.message);
        console.error(`Error decrementing ${type} credits:`, error);
        // Refetch to ensure state is correct after an error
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
        isTrialUser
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
