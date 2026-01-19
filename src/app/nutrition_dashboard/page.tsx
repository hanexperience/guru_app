"use client";

import moment from "moment";
import React, { useState, useEffect, useRef, useCallback } from "react"; 
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { useRouter, usePathname } from "next/navigation"; 
// Import your components
import NavBar from "../components/Header";
import PantryAndMealPlanner from './PantryAndMealPlanner';
import GoalsAndPreferencesModal from '../components/GoalsAndPreferencesModal';
import { useUserData } from "@/contexts/UserDataContext";
import { CreditsProvider } from "@/contexts/CreditsContext";
import CustomLoader from '../components/CustomLoader';
import { useCredits } from "@/contexts/CreditsContext";
import GuidedTour, { type TourStep } from "../components/GuidedTour"; 
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";

// --- TOUR STEPS UPDATED ---
const nutritionTourSteps: TourStep[] = [
  { emoji: "👋", title: "Cook", description: "In this section you can generate meals, and manage your pantry" },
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
    title: "Add Prompt", 
    description: "Use this to generate a meal by typing a specific request, like 'high protein chicken' or 'quick salmon dish'.", 
    targetId: "tour-target-ideal-btn" 
  },
  { 
    emoji: "📖", 
    title: "View Recipe & Cookbook", 
    description: "Once a meal is generated, a 'View Recipe' button appears on the card. Click it for cooking steps, and 'Like' a meal to save it to your cookbook!" 
  },
  { 
    emoji: "🎉", 
    title: "You're All Set!", 
    description: "The last step is to set your nutrition goals, and then you're ready to start planning!" 
  }
];

// Keep types that are relevant to this page
type UserGoals = {
  target_calories: number | null;
  target_protein: number | null;
  target_carbs: number | null;
  target_fats: number | null;
};

function HealthNutritionDashboard() {
  const { session, userId, loading: sessionLoading } = useSupabaseSession(); // Removed redirect argument
  const { isLoading: isUserDataLoading, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt, theme, toggleTheme } = useUserData();
  const { isLoading: areCreditsLoading } = useCredits();
  const pathname = usePathname();
  
  // --- GUEST LOGIC ---
  const isGuest = !sessionLoading && !userId;

  // State for the dashboard ONLY
  const [mealPlan, setMealPlan] = useState({});
  const [isPlanLoading, setIsPlanLoading] = useState(false);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null); 
  const [pantryItems, setPantryItems] = useState([]);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [isCreator, setIsCreator] = useState(false);
  const router = useRouter();
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const [showNutritionTour, setShowNutritionTour] = useState(false); 
  const [hasSeenTour, setHasSeenTour] = useState(false); 
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;
  const accessToken = session?.access_token;

  const refreshMealPlan = useCallback(async () => {
    // Skip if guest (guests manage local state only)
    if (isGuest) {
        setIsPlanLoading(false);
        return;
    }

    if (!userId || !accessToken) return;

    setIsPlanLoading(true);
    try {
      const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/get_meal_plan`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }, 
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
  }, [userId, accessToken, isGuest]);

  useEffect(() => {
    if (sessionLoading) return;

    // GUEST INITIALIZATION
    if (isGuest) {
        setIsInitialLoading(false);
        // Set default empty profile/pantry for guest so UI doesn't crash
        setUserProfile({ dietary_needs: [], meal_preferences: [], food_allergies: [] });
        
        // 🟢 NEW: Check if guest has seen the tour in LocalStorage
        const hasSeenGuestTour = localStorage.getItem('has_seen_nutrition_guest_tour');
        if (!hasSeenGuestTour) {
            setShowNutritionTour(true);
        }
        
        return;
    }

    if (!userId) return;

    const loadCoreData = async () => {
      try {
        const [profileRes, pantryRes, ratingsRes] = await Promise.all([
            supabase.from('users').select('*, has_seen_nutrition_tour').eq('user_id', userId).single(),
            supabase.from('predicted_groceries').select('name:item_name').eq('user_id', userId),
            supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId)
        ]);
        
        let ratingsMap: Record<string, 'liked' | 'disliked'> = {};
        if (ratingsRes.data) {
            ratingsMap = ratingsRes.data.reduce((acc, rating) => {
                acc[rating.meal_id] = rating.rating;
                return acc;
            }, {});
            setMealRatings(ratingsMap); 
        }
        if (pantryRes.data) setPantryItems(pantryRes.data);


        if (profileRes.data) {
          setUserProfile(profileRes.data);
          setHasSeenTour(profileRes.data.has_seen_nutrition_tour || false); 
          
          const onboardingDone = profileRes.data.nutrition_onboarding_complete;
          const tourSeen = profileRes.data.has_seen_nutrition_tour;

          if (!tourSeen) {
            setShowNutritionTour(true);
            setIsInitialLoading(false); 
          } else if (!onboardingDone) {
            setIsGoalsModalOpen(true);
            setIsInitialLoading(false); 
          } else {
            setIsInitialLoading(false); 
            await refreshMealPlan(); 
          }
        } else {
            setIsInitialLoading(false);
        }
        
      } catch (err) {
        toast.error("Could not load your dashboard data.");
        setIsInitialLoading(false); 
      }
    };

    loadCoreData();
  }, [userId, sessionLoading, refreshMealPlan, isGuest]);
  
  
  const handleTourComplete = useCallback(async () => {
    setShowNutritionTour(false);
    setHasSeenTour(true);
    
    // 🟢 NEW: Handle Guest Tour Completion (Save to Cache)
    if (isGuest) {
        localStorage.setItem('has_seen_nutrition_guest_tour', 'true');
        return;
    }
    
    // 1. Save to database if user
    if (userId) {
      try {
        await supabase.from('users').update({ has_seen_nutrition_tour: true }).eq('user_id', userId);
      } catch (error) {
        console.error('Failed to save tour completion status:', error);
      }
    }
    
    // 2. Check if we need to open the goals modal *after* the tour
    if (userProfile && !userProfile.nutrition_onboarding_complete && !isGuest) {
      setIsGoalsModalOpen(true);
    }
  }, [userId, userProfile, isGuest]); 

  const handleOnboardingComplete = (updatedProfile: any) => {
      setUserProfile(updatedProfile);
      setIsGoalsModalOpen(false);
      refreshMealPlan();
  };

  useEffect(() => {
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
    const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
    const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
    setPageTitle(currentPage ? currentPage.label : 'Dashboard');
  }, [pathname, isCreator]);


  useEffect(() => {
    if (sessionLoading || isUserDataLoading || isGuest) {
        return; 
    }

    if (!userId) {
        // Redundant check given isGuest logic, but keeps typescript happy
        return;
    }

    if (!onboardingComplete) {
        router.replace('/grocery-onboarding'); 
        return;
    }

    if (onboardingComplete && !isSubscriptionActive) {
        // Optional: toast.error("Your subscription is inactive.", { id: "sub-toast" });
        // router.replace('/dashboard'); 
    }
  }, [sessionLoading, isUserDataLoading, userId, onboardingComplete, isSubscriptionActive, router, isGuest]);

  if (isInitialLoading) {
      return (
        <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
          <CustomLoader className="mr-3" size={48} speed="fast" />
        </div>
      );
  }
  
 return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen safe-area-padding`}>
      <GuidedTour
        steps={nutritionTourSteps}
        isOpen={showNutritionTour}
        onClose={handleTourComplete}
        onComplete={handleTourComplete}
      />
    
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      <div className="flex h-screen">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        <main className="flex-1 overflow-y-auto px-4 max-w-7xl mx-auto relative main-content-padding">
          
          <PantryAndMealPlanner
                      userId={userId as string}
                      session={session}
                      userProfile={userProfile}
                      mealPlan={mealPlan}
                      setMealPlan={setMealPlan} 
                      pantryItems={pantryItems}
                      mealRatings={mealRatings}
                      setMealRatings={setMealRatings}
                      onPlanUpdate={refreshMealPlan}
                      onOpenGoalsModal={() => setIsGoalsModalOpen(true)}
                      onShowHistory={() => {}} 
                      isGuest={isGuest} // <--- PASS GUEST STATE
                    />
                    
                    {(isPlanLoading && isInitialLoading) && (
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
            if (userProfile && userProfile.nutrition_onboarding_complete) {
                setIsGoalsModalOpen(false);
            } else if (userProfile && !isGuest) {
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