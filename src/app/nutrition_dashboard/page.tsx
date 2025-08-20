"use client";

import React, { useState, useEffect, useRef,useCallback } from "react";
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
import { CreditsProvider } from "@/contexts/CreditsContext"; // Import CreditsProvider
import PriceHistoryModal, { PriceHistoryEntry } from "../components/PriceHistoryModal";

type UserGoals = {
  target_calories: number | null;
  target_protein: number | null;

  target_carbs: number | null;
  target_fats: number | null;
};


type Meal = {
  id: string;
  name: string;
  image?: string;
  calories: number;
  protein: number;
  carbs?: number;
  fats?: number;
  instructions?: string[]; // Instructions should be an array of strings
  ingredients: { name: string }[];
  plan_item_id?: string;
};

// Main component
function HealthNutritionDashboard() {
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
  } = useUserData();

  const [mealPlan, setMealPlan] = useState({});
  const [isPlanLoading, setIsPlanLoading] = useState(true);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [isReadyForPlan, setIsReadyForPlan] = useState(false);
  const [communityMeals, setCommunityMeals] = useState<Meal[]>([]);

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyData, setHistoryData] = useState<PriceHistoryEntry[]>([]);
  const [selectedProductForHistory, setSelectedProductForHistory] = useState<{ id: number; name: string } | null>(null);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  // Other states remain the same...
  const [pantryItems, setPantryItems] = useState([]);
  const [recentlyGeneratedMeals, setRecentlyGeneratedMeals] = useState<string[]>([]);
  const [days, setDays] = useState<number>(1);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [cookbookMeals, setCookbookMeals] = useState<Meal[]>([]); // State for cookbook meals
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
                // --- FIX: Update the userGoals state with the fetched data ---
                setUserGoals({
                    target_calories: data.target_calories,
                    target_protein: data.target_protein,
                    target_carbs: data.target_carbs,
                    target_fats: data.target_fats,
                });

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
        
        // The backend `get_meal_plan` function already creates the perfect 7-day,
        // Monday-Sunday structure. We just need to use it directly.
        if (data && data.meals) {
          setMealPlan(data.meals);
        } else {
          setMealPlan({}); // Set an empty plan if no meals are returned
        }

      } catch (error) {
        console.error("Error fetching saved meal plan:", error);
        toast.error("Could not load your meal plan.");
        setMealPlan({});
      } finally {
        setIsPlanLoading(false);
      }
    };

    fetchMealPlan();
    hasFetched.current = true;
  }, [session, userId, sessionLoading, isReadyForPlan]);  

useEffect(() => {
    if (!userId) return;

    const fetchCookbookMeals = async () => {
        try {
            const { data: feedbackData, error: feedbackError } = await supabase
                .from('user_meal_feedback')
                .select('meal_id')
                .eq('user_id', userId)
                .eq('rating', 'liked');

            if (feedbackError) throw feedbackError;

            const likedMealIds = feedbackData.map(item => item.meal_id);

            if (likedMealIds.length === 0) {
                setCookbookMeals([]);
                return;
            }

            const { data: mealsData, error: mealsError } = await supabase
                .from('meals')
                .select('id, name, image, calories, protein, carbs, fats, instructions, ingredients, tags')
                .in('id', likedMealIds);

            if (mealsError) throw mealsError;

            if (mealsData) {
                const formattedMeals = mealsData.map(meal => {
                    let parsedInstructions = [];
                    let parsedIngredients = [];

                    try {
                        if (meal.instructions) {
                            const instructionsArray = typeof meal.instructions === 'string'
                                ? JSON.parse(meal.instructions)
                                : meal.instructions;
                            if (Array.isArray(instructionsArray)) {
                                parsedInstructions = instructionsArray;
                            }
                        }
                    } catch (e) {
                        console.error(`Failed to parse instructions for meal ID ${meal.id}:`, e);
                        parsedInstructions = ['Instructions could not be loaded.'];
                    }

                    try {
                        if (meal.ingredients) {
                            parsedIngredients = typeof meal.ingredients === 'string'
                                ? JSON.parse(meal.ingredients)
                                : meal.ingredients;
                        }
                    } catch (e) {
                        console.error(`Failed to parse ingredients for meal ID ${meal.id}:`, e);
                    }

                    return {
                        id: meal.id,
                        name: meal.name,
                        image: meal.image,
                        calories: meal.calories,
                        protein: meal.protein,
                        carbs: meal.carbs,
                        fats: meal.fats,
                        instructions: parsedInstructions,
                        ingredients: Array.isArray(parsedIngredients) ? parsedIngredients : [],
                        tags: meal.tags
                    };
                });
                setCookbookMeals(formattedMeals);
            }
        } catch (err) {
            console.error("Could not fetch cookbook meals:", err);
            toast.error("Could not load your Cook Book.");
        }
    };

    fetchCookbookMeals();
}, [userId]);
  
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

useEffect(() => {
    if (!userId) return;

    const fetchCommunityMeals = async () => {
      try {
        // Correct Supabase query using a count and a join
        const { data, error } = await supabase
          .from('meals')
          .select('*, liked_count:user_meal_feedback(count)')
          .filter('user_meal_feedback.rating', 'eq', 'liked');

        if (error) throw error;
        
        console.log("RAW community data from Supabase (before filtering):", data);

        if (data) {
          const formattedMeals = data
            .map(meal => {
                let parsedInstructions: string[] = [];
                let parsedIngredients = [];
        
                try {
                  if (meal.instructions) {
                    const instructionsArray = typeof meal.instructions === 'string' 
                      ? JSON.parse(meal.instructions) 
                      : meal.instructions;

                    if (Array.isArray(instructionsArray)) {
                      parsedInstructions = instructionsArray;
                    }
                  }
                } catch (e) {
                  console.error(`Failed to parse instructions for meal ID ${meal.id}:`, e);
                  parsedInstructions = ['Instructions could not be loaded.'];
                }
        
                try {
                  if (meal.ingredients) {
                     parsedIngredients = typeof meal.ingredients === 'string'
                      ? JSON.parse(meal.ingredients)
                      : meal.ingredients;
                  }
                } catch (e) {
                  console.error(`Failed to parse ingredients for meal ID ${meal.id}:`, e);
                }

                return {
                    id: meal.id,
                    name: meal.name,
                    image: meal.image,
                    calories: meal.calories,
                    protein: meal.protein,
                    carbs: meal.carbs,
                    fats: meal.fats,
                    instructions: parsedInstructions,
                    ingredients: Array.isArray(parsedIngredients) ? parsedIngredients : [],
                };
          });
          setCommunityMeals(formattedMeals);
        }
      } catch (err) {
        console.error("Could not fetch community meals:", err);
      }
    };

    fetchCommunityMeals();
}, [userId]);


const handleMealImageUpdate = (mealId, newImageUrl) => {
    setMealPlan(currentPlan => {
        const newPlan = { ...currentPlan };
        // We'll have to iterate through the nested structure to find the right meal
        for (const mealType in newPlan) {
            if (newPlan[mealType] && Array.isArray(newPlan[mealType])) {
                const updatedMeals = newPlan[mealType].map(meal => {
                    if (meal?.id === mealId) {
                        // Return a new object with the image property updated
                        return { ...meal, image: newImageUrl };
                    }
                    return meal;
                });
                newPlan[mealType] = updatedMeals;
            }
        }
        // Log the new plan to verify the image is there
        console.log("Updated mealPlan with new image:", newPlan);
        return newPlan;
    });

    // We keep these updates to ensure the cookbook and community pages are also in sync
    setCookbookMeals(currentMeals => currentMeals.map(meal => {
        if (meal.id === mealId) {
            return { ...meal, image: newImageUrl };
        }
        return meal;
    }));

    setCommunityMeals(currentMeals => currentMeals.map(meal => {
        if (meal.id === mealId) {
            return { ...meal, image: newImageUrl };
        }
        return meal;
    }));
};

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
      console.log("Attempting to fetch from:", railwayAppUrl); // Add this line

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

  const handleShowPriceHistory = useCallback(async (productId: number, productName: string) => {
    setSelectedProductForHistory({ id: productId, name: productName });
    setIsHistoryModalOpen(true);
    setIsHistoryLoading(true);
    setHistoryData([]);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/get-price-history`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ productId }),
      });
      if (!response.ok) throw new Error("Failed to fetch price history");
      const data = await response.json();
      setHistoryData(data.history || []);
    } catch (error) {
      console.error("Error fetching price history:", error);
    } finally {
      setIsHistoryLoading(false);
    }
  }, []);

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
    
const handleGenerateOrSwapMeal = async (originalMeal, mealType, date, dayIndex, mode: 'pantry' | 'preference') => {
      const toastId = toast.loading(`✨ Finding your ideal ${mealType}...`);
      try {
            // Step 1: Generate the new meal data using the RAG service
            if (!session || !userProfile) throw new Error("User data is not available yet.");
            
            const relevantPantryItems = mode === 'pantry' ? pantryItems.map(p => p.name) : [];
            const railwayAppUrl = process.env.NEXT_PUBLIC_RAILWAY_APP_URL;

            const response = await fetch(`${railwayAppUrl}/generate-rag-meal`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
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

            const newMealData = await response.json();
            if (!response.ok) throw new Error(newMealData.error || 'Failed to generate a new meal.');

            // Step 2: Call the backend to "upsert" the new meal data
            const upsertResponse = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/create-meal-item-with-data`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ 
                    meal_type: mealType, 
                    date: date,
                    meal_data: newMealData
                })
            });

            if (!upsertResponse.ok) throw new Error("Failed to save the new meal to the database.");

            const data = await upsertResponse.json();
            const newSavedMeal = data.meal;

            // --- FIX: This block is updated for a proper immutable state update ---
            setMealPlan(currentPlan => {
                const newPlan = { ...currentPlan };
                
                // 1. Create a *new* array for the specific meal type we are updating
                const newMealsForType = [...(currentPlan[mealType] || new Array(7).fill(null))];
                
                // 2. Update the meal at the correct index in the new array
                newMealsForType[dayIndex] = newSavedMeal;
                
                // 3. Assign the new array back to our new plan object
                newPlan[mealType] = newMealsForType;
                
                return newPlan;
            });

            if (newSavedMeal?.name) setRecentlyGeneratedMeals(prev => [...prev, newSavedMeal]);
            toast.success(`${mealType} updated!`, { id: toastId });
            return true; // Indicate success
            
        } catch (error) {
            console.error("Error in handleGenerateOrSwapMeal:", error);
            toast.error(error.message || `Could not process ${mealType}.`, { id: toastId });
            return false; // Indicate failure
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
              setUserGoals={() => {}}
              mealPlan={mealPlan}
              pantryItems={pantryItems} 
              setMealPlan={setMealPlan}
              mealRatings={mealRatings}
              setMealRatings={setMealRatings}
              onMealSwap={handleGenerateOrSwapMeal} 
              onMealDelete={handleMealDelete}
              isGoalsModalOpen={isGoalsModalOpen}
              setIsGoalsModalOpen={setIsGoalsModalOpen}
              cookbookMeals={cookbookMeals}
              communityMeals={communityMeals}
              nutritionStats={nutritionStats} 
              onShowHistory={handleShowPriceHistory}
              onMealImageUpdate={(mealId, newImageUrl) => {
                handleMealImageUpdate(mealId, newImageUrl);
              }}
              
            />
          )}
        </main>
              <PriceHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        productName={selectedProductForHistory?.name || ''}
        history={historyData}
        isLoading={isHistoryLoading}
        theme={theme as 'light' | 'dark'}
      />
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

// Wrap the export with the CreditsProvider
export default function HealthNutritionDashboardPage() {
  return (
    <CreditsProvider>
      <HealthNutritionDashboard />
    </CreditsProvider>
  );
}
