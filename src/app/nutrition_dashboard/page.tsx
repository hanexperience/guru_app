"use client";

import moment from "moment";
import React, { useState, useEffect, useRef, useCallback } from "react"; // ✅ No change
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
import GuidedTour, { type TourStep } from "../components/GuidedTour"; // ✅ ADD THIS IMPORT

// ✅ DEFINE YOUR TOUR STEPS
const nutritionTourSteps: TourStep[] = [
  { emoji: "👋", title: "Welcome to Prep & Plate!", description: "Let's walk through your new nutrition dashboard." },
  { emoji: "📅", title: "Your Meal Plan", description: "This is the main 'Meal Plan' tab. You can generate meals here for the week.", targetId: "tour-target-meal-plan" },
  { emoji: "🛒", title: "Meal Ingredients", description: "For every meal plan you generate we will recommend the ingredients needed.", targetId: "tour-target-shopping" },
  { emoji: "🧑‍🍳", title: "Pantry Manager", description: "Manage your pantry items here. The meal planner uses this to create recipes from ingredients you already have!", targetId: "tour-target-pantry" },
{ 
    emoji: "⚡", 
    title: "Use Your Pantry", 
    description: "This is the magic! Click here to generate a meal using only the ingredients you already have in your pantry.", 
    targetId: "tour-target-pantry-btn" 
  },
  { 
    emoji: "✨", 
    title: "Generate Ideal Meal", 
    description: "Don't have much in the pantry? Use this to generate your perfect meal based on your goals and preferences.", 
    targetId: "tour-target-ideal-btn" 
  },
  { 
    emoji: "📖", 
    title: "View Recipe & Cookbook", 
    description: "Once a meal is generated, a 'View Recipe' button appears on the card. Click it for cooking steps, and 'Like' a meal to save it to your cookbook!" 
    // No targetId, this is informational
  },
  { 
    emoji: "🎉", 
    title: "You're All Set!", 
    description: "The last step is to set your nutrition goals, and then you're ready to start planning!" 
  }
  // ✅ --- END OF REVISED STEPS ---
];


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
  const { isLoading: areCreditsLoading } = useCredits();
  const pathname = usePathname();
  // State for the dashboard ONLY
  const [mealPlan, setMealPlan] = useState({});
  const [isPlanLoading, setIsPlanLoading] = useState(true);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null); // ✅ Set type to <any> to allow for new column
  const [pantryItems, setPantryItems] = useState([]);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [isCreator, setIsCreator] = useState(false);
  const router = useRouter();
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const [showNutritionTour, setShowNutritionTour] = useState(false); // ✅ ADD THIS STATE
  const [hasSeenTour, setHasSeenTour] = useState(false); // ✅ ADD THIS STATE

  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;

  const refreshMealPlan = useCallback(async () => {
    // ... (This function is unchanged)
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

    const loadCoreData = async () => {
      try {
        const [profileRes, pantryRes, ratingsRes] = await Promise.all([
            // ✅ UPDATED: Select all columns AND the new tour flag
            supabase.from('users').select('*, has_seen_nutrition_tour').eq('user_id', userId).single(),
            supabase.from('predicted_groceries').select('name:item_name').eq('user_id', userId),
            supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId)
        ]);
        
        // Process results...
        if (profileRes.data) {
          setUserProfile(profileRes.data);
          setHasSeenTour(profileRes.data.has_seen_nutrition_tour || false); // ✅ Set tour state
          
          const onboardingDone = profileRes.data.nutrition_onboarding_complete;
          const tourSeen = profileRes.data.has_seen_nutrition_tour;

          // ✅ --- START NEW LOGIC ---
          // This logic checks the tour first, then onboarding.
          if (!tourSeen) {
            // 1. If tour hasn't been seen, show it.
            setShowNutritionTour(true);
            setIsPlanLoading(false); // Stop loading, we're waiting on the tour
          } else if (!onboardingDone) {
            // 2. If tour HAS been seen, but onboarding is incomplete, show goals.
            setIsGoalsModalOpen(true);
            setIsPlanLoading(false); // Stop loading, we're waiting on the modal
          } else {
            // 3. If both are done, refresh the meal plan.
            refreshMealPlan();
          }
          // ✅ --- END NEW LOGIC ---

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
  
  // ✅ ADD THIS FUNCTION
  const handleTourComplete = useCallback(async () => {
    setShowNutritionTour(false);
    setHasSeenTour(true);
    
    // 1. Save to database
    if (userId) {
      try {
        await supabase.from('users').update({ has_seen_nutrition_tour: true }).eq('user_id', userId);
      } catch (error) {
        console.error('Failed to save tour completion status:', error);
      }
    }
    
    // 2. Check if we need to open the goals modal *after* the tour
    if (userProfile && !userProfile.nutrition_onboarding_complete) {
      setIsGoalsModalOpen(true);
    }
  }, [userId, userProfile]); // Added userProfile dependency

  const handleOnboardingComplete = (updatedProfile) => {
      setUserProfile(updatedProfile);
      setIsGoalsModalOpen(false);
      // ✅ ADDED: Refresh meal plan after onboarding is *finally* done
      refreshMealPlan();
  };

  useEffect(() => {
    // ... (This effect for creator status is unchanged)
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
    // ... (This effect for page title is unchanged)
    const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
    const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
    setPageTitle(currentPage ? currentPage.label : 'Dashboard');
  }, [pathname, isCreator]);


useEffect(() => {
  if (sessionLoading || isUserDataLoading) {
    return; // Wait for data
  }

  // --- ADD THIS BLOCK ---
  if (!userId) {
    router.replace('/auth/login');
    return;
  }
  // --- END FIX ---

  if (!onboardingComplete) {
    router.replace('/grocery-onboarding'); 
    return;
  }

  if (onboardingComplete && !isSubscriptionActive) {
    toast.error("Your subscription is inactive.", { id: "sub-toast" });
    router.replace('/dashboard');
  }
}, [
  sessionLoading, 
  isUserDataLoading, 
  userId, // Add userId
  onboardingComplete, 
  isSubscriptionActive, 
  router
]);

  // ✅ --- UPDATE LOADER ---
  // Added !hasSeenTour to the loading condition to wait for the tour check
  if (sessionLoading || isUserDataLoading || areCreditsLoading || !onboardingComplete || !isSubscriptionActive || (!hasSeenTour && !showNutritionTour)) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }
  
 return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen safe-area-padding`}>
      {/* ✅ ADD THE GUIDED TOUR COMPONENT HERE */}
      <GuidedTour
        steps={nutritionTourSteps}
        isOpen={showNutritionTour}
        onClose={handleTourComplete}
        onComplete={handleTourComplete}
      />
    
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      {/* ... (rest of the file is unchanged) ... */}
      <div className="flex h-screen pt-12">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        <main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto relative">
          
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
            onShowHistory={() => {}} // ✅ ADDED: Pass a dummy prop for onShowHistory
          />
          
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
            // ✅ MODIFIED: Only close if onboarding is complete or was just completed
            if (userProfile && userProfile.nutrition_onboarding_complete) {
                setIsGoalsModalOpen(false);
            } else if (userProfile) {
                // If they close modal without finishing, treat it as complete for now
                // to prevent getting stuck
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