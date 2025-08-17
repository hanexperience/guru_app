"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import Image from "next/image";
import EnhancedMealCard from "./EnhancedMealCard";
import {
  Award, ShoppingBasket, CookingPot, Loader, Zap
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";
import PantryManager from "../components/PantryManager";
import PantryAndMealPlanner from './PantryAndMealPlanner';
import { supabase } from '@/lib/supabaseClient'
import useSupabaseSession from '@/lib/useSupabaseSession'
import moment from "moment";
import { API_URL } from '@/lib/config';
import toast from 'react-hot-toast';
import GoalsAndPreferencesModal from '../components/GoalsAndPreferencesModal'; // Import the new modal
import { useUserData } from "@/contexts/UserDataContext";

type UserGoals = {
  target_calories: number | null;
  target_protein: number | null;
  target_carbs: number | null;
  target_fats: number | null;
};


type Meal = {
  name: string;
  ingredients: { name: string }[];
};

// Main component
export default function HealthNutritionDashboard() {
  const router = useRouter();
  const { session, userId, loading: sessionLoading } = useSupabaseSession('/auth/login');

  const { 
    isLoading: isUserDataLoading,
    userNickname,
    onboardingComplete,
    subscriptionStatus,
    trialEndsAt,
    theme,
    toggleTheme,
    // We can also get the full user profile if the context provides it
    // For now, we'll manage the nutrition-specific parts here
  } = useUserData();

  const [mealPlan, setMealPlan] = useState(null);
  const [isPlanLoading, setIsPlanLoading] = useState(true);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  
  const [isReadyForPlan, setIsReadyForPlan] = useState(false);
  
  // Other states remain the same...
  const [pantryItems, setPantryItems] = useState([]);
  const [recentlyGeneratedMeals, setRecentlyGeneratedMeals] = useState<Meal[]>([]);
  const [days, setDays] = useState<number>(1);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [nutritionStats, setNutritionStats] = useState({
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0
  });
  const [userGoals, setUserGoals] = useState<UserGoals>({
    target_calories: null,
    target_protein: null,
    target_carbs: null,
    target_fats: null,
  });
  const hasFetched = useRef(false);

  // Effect to fetch the user's full profile and check onboarding status
  useEffect(() => {
    if (!userId) return;

    const fetchNutritionProfile = async () => {
        try {
            const { data, error } = await supabase
                .from('users')
                .select('target_calories, target_protein, target_carbs, target_fats, nutrition_onboarding_complete, meal_preferences, food_allergies, cooking_time')
                .eq('user_id', userId)
                .single();

            if (error) throw error;

            if (data) {
                setUserProfile(data);
                if (!data.nutrition_onboarding_complete) {
                    setIsGoalsModalOpen(true);
                } else {
                    setIsReadyForPlan(true);
                }
            }
        } catch (err) {
            console.error("Could not fetch user nutrition profile:", err);
            setIsReadyForPlan(true); // Allow proceeding even if profile fetch fails
        }
    };

    fetchNutritionProfile();
  }, [userId]);

  // Effect to fetch pantry items
  useEffect(() => {
    if (!userId) return;
    const fetchPantryItems = async () => {
        try {
            const { data, error } = await supabase
                .from('predicted_groceries') 
                .select('name:item_name')
                .eq('user_id', userId);
            if (error) throw error;
            if (data) setPantryItems(data);
        } catch (err) {
            console.error("Could not fetch pantry items:", err);
            toast.error("Could not load your pantry items.");
        }
    };
    fetchPantryItems();
  }, [userId]);

  // Effect to fetch/generate meal plan, now depends on isReadyForPlan
  useEffect(() => {
    if (!isReadyForPlan || hasFetched.current) return;
    if (!session || !session.access_token || !userId) {
      if (!sessionLoading) setIsPlanLoading(false);
      return;
    }

    const generateDraftPlan = async () => {
        toast.loading('Creating a draft plan for your week...', { id: 'draft-toast' });
        try {
            const res = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/generate_custom_plan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ 
                    meal_types: ['Breakfast', 'Lunch', 'Dinner'], 
                    days: [0, 1, 2, 3, 4, 5, 6], 
                    mode: 'preference'
                })
            });
            if (!res.ok) throw new Error('Failed to generate draft plan.');
            const data = await res.json();
            setMealPlan(standardizeMealData(data.meals));
            toast.success('Your draft plan is ready!', { id: 'draft-toast' });
        } catch (error) {
            toast.error('Could not create draft plan.', { id: 'draft-toast' });
            console.error("Error generating draft plan:", error);
            setMealPlan({ Breakfast: [], Lunch: [], Dinner: [], Snacks: [] });
        }
    };

    const fetchMealPlan = async () => {
      setIsPlanLoading(true);
      try {
        const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/get_meal_plan`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        
        if (!response.ok) {
            throw new Error(`Failed to fetch meal plan, status: ${response.status}`);
        }
        
        const data = await response.json();
        const mealsExist = data.meals && Object.values(data.meals).some(day => Array.isArray(day) && day.some(meal => meal !== null));

        if (mealsExist) {
          setMealPlan(standardizeMealData(data.meals));
        } else {
          await generateDraftPlan();
        }
      } catch (error) {
        console.error("Error fetching saved meal plan, attempting to generate a new one:", error);
        await generateDraftPlan();
      } finally {
        setIsPlanLoading(false);
      }
    };

    fetchMealPlan();
    hasFetched.current = true;
  }, [session, userId, sessionLoading, isReadyForPlan]);
  
  
  useEffect(() => {
    if (!userId || !session || !session.access_token) return;
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/get_all_meal_ratings`, {
      headers: { 'Authorization': `Bearer ${session.access_token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data.ratings) {
          setMealRatings(data.ratings);
        }
      })
      .catch(err => console.error("Could not fetch meal ratings:", err));
  }, [userId, session]);


  const handleGenerateRagMeal = async (mealType, dayIndex, mode) => {
    const toastId = toast.loading(`✨ Finding a new ${mealType.toLowerCase()}...`);
    try {
      // Ensure the user's session and profile are loaded before making the call
      if (!session || !userProfile) {
        throw new Error("User data is not available yet. Please wait a moment.");
      }

      const relevantPantryItems = mode === 'pantry' ? pantryItems.map(p => p.name) : [];
      
      // Get the Railway URL from your environment variables
      // Make sure you have a .env.local file with NEXT_PUBLIC_RAILWAY_APP_URL
      const railwayAppUrl = process.env.NEXT_PUBLIC_RAILWAY_APP_URL;

      const response = await fetch(`${railwayAppUrl}/generate-rag-meal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userPreferences: {
            diet: userProfile.dietary_needs?.join(', '),
            calories: userGoals.target_calories,
            protein: userGoals.target_protein,
          },
          pantryItems: relevantPantryItems,
          mealType: mealType,
        }),
      });

      const newMeal = await response.json();
      if (!response.ok) {
        throw new Error(newMeal.error || 'Failed to generate a new meal.');
      }
      
      // Update the meal plan state with the newly generated meal
      setMealPlan(currentPlan => {
        const newPlan = JSON.parse(JSON.stringify(currentPlan));
        
        // Ensure the meal type array exists
        if (!newPlan[mealType]) {
            newPlan[mealType] = new Array(7).fill(null);
        }
        
        newPlan[mealType][dayIndex] = newMeal;
        return newPlan;
      });
      
      toast.success('Generated a new meal!', { id: toastId });

    } catch (error) {
      console.error('Failed to generate RAG meal:', error);
      toast.error(error.message || 'Could not generate a new meal.', { id: toastId });
    }
  };

  useEffect(() => {
    if (mealPlan) {
      let calories = 0, protein = 0, carbs = 0, fats = 0;

      Object.values(mealPlan).forEach((mealGroup: any) => {
        if (mealGroup && Array.isArray(mealGroup)) {
          mealGroup.forEach(meal => {
            calories += meal?.calories || 0;
            protein += meal?.protein || 0;
            carbs += meal?.carbs || 0;
            fats += meal?.fats || 0;
          });
        }
      });

      setNutritionStats({
        totalCalories: calories,
        totalProtein: protein,
        totalCarbs: carbs,
        totalFat: fats
      });
    }
  }, [mealPlan]);

    const standardizeMealData = (meals) => {
        if (!meals) return null;
        const standardized = {};
        Object.entries(meals).forEach(([category, mealList]) => {
            if (!Array.isArray(mealList)) {
                standardized[category] = [];
                return;
            }
            standardized[category] = mealList.map(meal => {
                if (!meal) return null;
                const mealId = meal.id ? meal.id : `meal-${Math.random().toString(36).substr(2, 9)}`;
                let ingredients = [];
                if (meal.ingredients) {
                    ingredients = meal.ingredients.map(ing => (typeof ing === 'object' && ing !== null && 'name' in ing) ? ing : { name: ing, unused: false });
                }
                return { ...meal, id: mealId, ingredients: ingredients };
            });
        });
        return standardized;
    };

    const handleMealDelete = async (planItemId, mealType, dayIndex) => {
        if (!planItemId) {
            toast.error("Cannot delete this meal, data is missing.");
            return;
        }
        const toastId = toast.loading(`Deleting ${mealType}...`);
        try {
            const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/delete_meal_plan_item`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ plan_item_id: planItemId })
            });
            if (!response.ok) throw new Error("Failed to delete the meal from the database.");
            setMealPlan(currentPlan => {
                const newPlan = { ...currentPlan };
                if (newPlan[mealType] && newPlan[mealType][dayIndex]) {
                    newPlan[mealType][dayIndex] = null;
                }
                return newPlan;
            });
            toast.dismiss(toastId);
            toast.success("Meal deleted.");
        } catch (error) {
            console.error(error);
            toast.dismiss(toastId);
            toast.error("Could not delete the meal.");
        }
    };
    
    const handleGenerateOrSwapMeal = async (originalMeal, mealType, dayIndex, mode: 'pantry' | 'preference') => {
        const toastId = toast.loading(`Generating a new ${mealType}...`);
        try {
            // This block handles creating a meal in an EMPTY slot
            if (!originalMeal) {
                const createResponse = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/create_meal_item`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                    body: JSON.stringify({ 
                        meal_type: mealType, 
                        day_index: dayIndex, 
                        // FIX: Send only the names of recent meals, not the full objects.
                        recently_generated_meals: recentlyGeneratedMeals.map(m => m.name),
                        mode: mode 
                    })
                });
                if (!createResponse.ok) throw new Error("Failed to create the new meal.");
                const data = await createResponse.json();
                const newMeal = data.meal;
                setMealPlan(currentPlan => {
                    const newPlan = { ...currentPlan };
                    newPlan[mealType][dayIndex] = newMeal;
                    return newPlan;
                });
                if (newMeal?.name) setRecentlyGeneratedMeals(prev => [...prev, newMeal]);
                toast.success(`${mealType} created!`, { id: toastId });
                return;
            }

            // This block handles SWAPPING an existing meal
            const newMealSuggestion = await generateSingleMeal(mealType, recentlyGeneratedMeals, mode);
            if (!newMealSuggestion) throw new Error(`Failed to generate a replacement ${mealType}.`);
            
            const updateResponse = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/update_meal_plan_item`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ plan_item_id: originalMeal.plan_item_id, new_meal_data: newMealSuggestion })
            });

            if (!updateResponse.ok) throw new Error("Failed to save the updated meal.");
            
            const updatedMeal = { ...newMealSuggestion, plan_item_id: originalMeal.plan_item_id };
            setMealPlan(currentPlan => {
                const newPlan = { ...currentPlan };
                newPlan[mealType][dayIndex] = updatedMeal;
                return newPlan;
            });
            if (updatedMeal?.name) setRecentlyGeneratedMeals(prev => [...prev, updatedMeal]);
            toast.success(`${mealType} updated!`, { id: toastId });
        } catch (error) {
            console.error("Error in handleGenerateOrSwapMeal:", error);
            toast.error(error.message || `Could not process ${mealType}.`, { id: toastId });
        }
    };
    
    const generateSingleMeal = async (mealType: string, recentMeals: any[]) => {
        try {
            const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/generate_meal`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ user_id: userId, meal_type: mealType, mode: 'preference', recently_generated_meals: recentMeals.map(m => m.name) })
            });
            if (!response.ok) throw new Error("AI failed to generate a meal.");
            const data = await response.json();
            return data.meal;
        } catch (error) {
            console.error("Error generating single meal:", error);
            return null;
        }
    };

    const handleOnboardingComplete = (updatedProfile) => {
        setUserProfile(updatedProfile);
        setUserGoals({
            target_calories: updatedProfile.target_calories,
            target_protein: updatedProfile.target_protein,
            target_carbs: updatedProfile.target_carbs,
            target_fats: updatedProfile.target_fats,
        });
        setIsGoalsModalOpen(false);
        setIsReadyForPlan(true);
    };

  // FIX: Updated loading condition to wait for session and user profile.
  if (sessionLoading || isUserDataLoading || !userProfile) {
    return <div className="flex items-center justify-center h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <NavBar
        theme={theme}
        toggleTheme={toggleTheme}
        subscriptionStatus={subscriptionStatus}
        trialEndsAt={trialEndsAt}
      />
      <div className="flex h-screen pt-16">
        <div className="hidden lg:block">
          <Sidebar
            theme={theme}
            userName={userNickname}
            onboardingComplete={onboardingComplete}
            stats={{ totalItems: 0, totalPrice: 0, predictedSavings: 0 }} // This can be updated if needed
            subscriptionStatus={subscriptionStatus}
            trialEndsAt={trialEndsAt}
          />
        </div>
        <main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto">
          {isPlanLoading && isReadyForPlan ? (
             <div className="flex items-center justify-center h-full"><p>Generating your meal plan...</p></div>
          ) : (
            <PantryAndMealPlanner
              userId={userId}
              session={session}
              userGoals={{
                  target_calories: userProfile.target_calories,
                  target_protein: userProfile.target_protein,
                  target_carbs: userProfile.target_carbs,
                  target_fats: userProfile.target_fats,
              }}
              setUserGoals={() => {}} // This can be handled within the modal or context now
              mealPlan={mealPlan}
              pantryItems={pantryItems} 
              setMealPlan={setMealPlan}
              mealRatings={mealRatings}
              setMealRatings={setMealRatings}
              onGenerateRagMeal={handleGenerateRagMeal} 
              onMealSwap={handleGenerateOrSwapMeal} 
              onMealDelete={handleMealDelete}
              isGoalsModalOpen={isGoalsModalOpen}
              setIsGoalsModalOpen={setIsGoalsModalOpen}
            />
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
