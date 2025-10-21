"use client";

import moment from "moment";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { useRouter, usePathname } from "next/navigation"; 
// Import your components
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";
import NavBar from "../components/Header";
import PantryAndMealPlanner from './PantryAndMealPlanner';
import GoalsAndPreferencesModal from '../components/GoalsAndPreferencesModal';
import { useUserData } from "@/contexts/UserDataContext";
import { CreditsProvider } from "@/contexts/CreditsContext";
import CustomLoader from '../components/CustomLoader';
import { useCredits } from "@/contexts/CreditsContext";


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
  const { isLoading: areCreditsLoading } = useCredits(); // <-- ADD THIS LINE
  const pathname = usePathname();
  // State for the dashboard ONLY
  const [mealPlan, setMealPlan] = useState({});
  const [isPlanLoading, setIsPlanLoading] = useState(true);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [pantryItems, setPantryItems] = useState([]);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [isCreator, setIsCreator] = useState(false); // ✅ ADDED: State to check for creator status
  const router = useRouter();
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;

  const refreshMealPlan = useCallback(async () => {
    if (!userId || !session?.access_token) return;

    setIsPlanLoading(true);
    try {
      const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/get_meal_plan`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` },
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('Failed to refresh meal plan');
      const data = await response.json();
      setMealPlan(data.meals || {});
    } catch (error) {
      console.error("Error refreshing meal plan:", error);
      toast.error("Could not refresh your meal plan.");
    } finally {
      setIsPlanLoading(false);
    }
  }, [userId, session]);

  useEffect(() => {
    if (sessionLoading || !userId) {
      return; // Wait for session to be ready
    }

    // This function now only fetches data that doesn't change often
    const loadCoreData = async () => {
      try {
        const [profileRes, pantryRes, ratingsRes] = await Promise.all([
            supabase.from('users').select('*').eq('user_id', userId).single(),
            supabase.from('predicted_groceries').select('name:item_name').eq('user_id', userId),
            supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId)
        ]);
        
        // Process results...
        if (profileRes.data) {
          setUserProfile(profileRes.data);
          // If onboarding is complete, trigger the initial meal plan fetch
          if (profileRes.data.nutrition_onboarding_complete) {
            refreshMealPlan(); // <-- CALL THE NEW REFRESH FUNCTION HERE
          } else {
            setIsGoalsModalOpen(true);
            setIsPlanLoading(false); // Make sure to stop loading if we don't fetch a plan
          }
        }
        if (pantryRes.data) setPantryItems(pantryRes.data);
        if (ratingsRes.data) {
          const ratingsMap = ratingsRes.data.reduce((acc, rating) => {
              acc[rating.meal_id] = rating.rating;
              return acc;
          }, {});
          setMealRatings(ratingsMap);
        }
      } catch (err) {
        toast.error("Could not load your dashboard data.");
      }
    };

    loadCoreData();
  }, [userId, sessionLoading, refreshMealPlan]);
  
  const handleOnboardingComplete = (updatedProfile) => {
      setUserProfile(updatedProfile);
      setIsGoalsModalOpen(false);
  };

  useEffect(() => {
    // This effect determines if the user is a creator to show the correct nav items
    const checkCreatorStatus = async () => {
      if (userId) {
        const { data } = await supabase
          .from('creators')
          .select('is_verified')
          .eq('user_id', userId)
          .single();
        setIsCreator(data?.is_verified || false);
      }
    };
    checkCreatorStatus();
  }, [userId]);

  useEffect(() => {
    // This effect finds the current page title from the nav items
    const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
    const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
    setPageTitle(currentPage ? currentPage.label : 'Dashboard');
  }, [pathname, isCreator]);


useEffect(() => {
    if (sessionLoading || isUserDataLoading) {
      return; // Wait for data
    }

    if (!onboardingComplete) {
      router.replace('/grocery-onboarding'); // or '/dashboard'
      return;
    }

    if (onboardingComplete && !isSubscriptionActive) {
      toast.error("Your subscription is inactive.", { id: "sub-toast" });
      router.replace('/dashboard');
    }
  }, [onboardingComplete, isSubscriptionActive, sessionLoading, isUserDataLoading, router]);

  // ✅ --- UPDATE LOADER ---
  if (sessionLoading || isUserDataLoading || areCreditsLoading || !onboardingComplete || !isSubscriptionActive) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }
  
 return (
    // ✅ --- CHANGE IS HERE --- ✅
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen safe-area-padding`}>
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      {/* NOTE: Since NavBar is a fixed element, you must ALSO add 'safe-area-padding' 
        to the root nav element inside your Header.tsx component for this to work correctly.
      */}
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
          {(isPlanLoading || isUserDataLoading || areCreditsLoading) && userProfile?.nutrition_onboarding_complete && (
            <div className="absolute inset-0 bg-gray-50/80 backdrop-blur-sm flex items-center justify-center z-10">
                <div className="text-center">
                    <CustomLoader className="mr-3" size={48} speed="fast" />
                    <p className="mt-4 font-semibold text-gray-700">
                        {isPlanLoading ? "Generating your meal plan..." : "Loading your profile..."}
                    </p>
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