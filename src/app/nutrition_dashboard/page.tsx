"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Loader } from "lucide-react";
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';

// Import your components
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";
import PantryAndMealPlanner from './PantryAndMealPlanner';
import GoalsAndPreferencesModal from '../components/GoalsAndPreferencesModal';
import { useUserData } from "@/contexts/UserDataContext";
import { CreditsProvider } from "@/contexts/CreditsContext";

// Keep types that are relevant to this page
type UserGoals = {
  target_calories: number | null;
  target_protein: number | null;
  target_carbs: number | null;
  target_fats: number | null;
};

function HealthNutritionDashboard() {
  const { session, userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { isLoading: isUserDataLoading, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt, theme, toggleTheme } = useUserData();

  // State for the dashboard ONLY
  const [mealPlan, setMealPlan] = useState({});
  const [isPlanLoading, setIsPlanLoading] = useState(true);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [pantryItems, setPantryItems] = useState([]);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  
  const hasFetchedPlan = useRef(false);

  // --- Stable Data Fetching Functions ---
  const fetchDashboardData = useCallback(async () => {
    if (!userId) return;

    try {
        const [profileRes, pantryRes, ratingsRes] = await Promise.all([
            supabase.from('users').select('*').eq('user_id', userId).single(),
            supabase.from('predicted_groceries').select('name:item_name').eq('user_id', userId),
            supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId)
        ]);
        
        if (profileRes.error) throw profileRes.error;
        if (profileRes.data) {
            setUserProfile(profileRes.data);
            if (!profileRes.data.nutrition_onboarding_complete) {
                setIsGoalsModalOpen(true);
            }
        }

        if (pantryRes.error) throw pantryRes.error;
        if (pantryRes.data) setPantryItems(pantryRes.data);
        
        if (ratingsRes.error) throw ratingsRes.error;
        if (ratingsRes.data) {
            const ratingsMap = ratingsRes.data.reduce((acc, rating) => {
                acc[rating.meal_id] = rating.rating;
                return acc;
            }, {});
            setMealRatings(ratingsMap);
        }

    } catch (err) {
        console.error("Could not fetch dashboard data:", err);
        toast.error("Could not load your profile and pantry.");
    }
  }, [userId]);

  const fetchMealPlan = useCallback(async () => {
    if (!userId || !session?.access_token || hasFetchedPlan.current) return;
    
    setIsPlanLoading(true);
    hasFetchedPlan.current = true;

    try {
      const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/get_meal_plan`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch meal plan');
      const data = await response.json();
      setMealPlan(data.meals || {});
    } catch (error) {
      console.error("Error fetching meal plan:", error);
      toast.error("Could not load your meal plan.");
    } finally {
      setIsPlanLoading(false);
    }
  }, [userId, session]);

  // --- useEffect Hooks ---
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    // Fetch meal plan only after the profile is loaded and onboarding is complete
    if (userProfile?.nutrition_onboarding_complete) {
      fetchMealPlan();
    }
  }, [userProfile, fetchMealPlan]);
  
  const handleOnboardingComplete = (updatedProfile) => {
      setUserProfile(updatedProfile);
      setIsGoalsModalOpen(false);
  };
  
  // A function to refresh the meal plan after an update
  const refreshMealPlan = () => {
      hasFetchedPlan.current = false; // Allow refetching
      fetchMealPlan();
  };

  if (sessionLoading || isUserDataLoading || !userProfile) {
    return <div className="flex items-center justify-center h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

 return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
      <div className="flex h-screen pt-16">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        <main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto relative">
          
          {/* Always render the planner to preserve its state */}
          <PantryAndMealPlanner
            userId={userId}
            session={session}
            userProfile={userProfile}
            mealPlan={mealPlan}
            setMealPlan={setMealPlan} 
            pantryItems={pantryItems}
            mealRatings={mealRatings}
            setMealRatings={setMealRatings}
            onPlanUpdate={refreshMealPlan}
            onOpenGoalsModal={() => setIsGoalsModalOpen(true)}
          />
          
          {/* Show a loading overlay on top if the plan is generating */}
          {isPlanLoading && userProfile.nutrition_onboarding_complete && (
            <div className="absolute inset-0 bg-gray-50/80 backdrop-blur-sm flex items-center justify-center z-10">
                <div className="text-center">
                    <Loader size={40} className="animate-spin text-emerald-500 mx-auto" />
                    <p className="mt-4 font-semibold text-gray-700">Generating your meal plan...</p>
                </div>
            </div>
          )}        
          </main>
      </div>
      
      <GoalsAndPreferencesModal
        isOpen={isGoalsModalOpen}
        onClose={() => {
            if (userProfile && !userProfile.nutrition_onboarding_complete) {
                handleOnboardingComplete({ ...userProfile, nutrition_onboarding_complete: true });
            } else {
                setIsGoalsModalOpen(false);
            }
        }}
        session={session}
        currentUserProfile={userProfile}
        onSave={handleOnboardingComplete}
      />
    </div>
  );
}

export default function HealthNutritionDashboardPage() {
  return (
    <CreditsProvider>
      <HealthNutritionDashboard />
    </CreditsProvider>
  );
}