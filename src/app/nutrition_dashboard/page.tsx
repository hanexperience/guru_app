"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import Image from "next/image";
import EnhancedMealCard from "./EnhancedMealCard";
import AnimatedLogo from "@/components/AnimatedLogo2";
import {
  Home,
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Calendar,
  Bell,
  User,
  MessageCircle,
  Send,
  Loader,
  X,
  MoreHorizontal,
  RefreshCw,
  Heart,
  Settings,
  Flame,
  AlertCircle,
  Utensils,
  Info,
  Sun,
  Moon,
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


type UserGoals = {
  target_calories: number | null;
  target_protein: number | null;
  target_carbs: number | null;
  target_fats: number | null;
};


type Meal = {
  name: string;
  ingredients: { name: string }[];
  // ... other meal properties
};

// Chat window component
const ChatWindow = ({ isOpen, onClose, chatInput, setChatInput, chatResponse, chatLoading, handleChatSubmit }) => {
  const chatBoxRef = React.useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleChatSubmit();
  };




  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.9 }}
          className="fixed bottom-4 right-4 w-96 bg-gray-900 rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-50"
        >
          <div className="bg-black/30 p-4 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <h3 className="text-lg font-semibold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                AI Assistant
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>


        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Meal card component with enhanced design
const MealCard = ({ meal, mealType, onSwap }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className="bg-black/30 border border-white/10 backdrop-blur-md rounded-xl overflow-hidden"
    >
      <div className="h-32 bg-gradient-to-r from-blue-900/20 to-purple-900/20 relative">
        {meal.image ? (
        <img
          src={meal.image}
          className="object-contain mx-auto h-full mix-blend-screen opacity-40"
          alt={meal.name}
     />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center opacity-20">
            <Utensils size={48} />
          </div>
        )}
        <div className="absolute top-3 right-3 bg-black/40 rounded-full p-1.5">
          <motion.button
            whileHover={{ rotate: 180 }}
            whileTap={{ scale: 0.9 }}
            onClick={onSwap}
            className="text-white/70 hover:text-white transition-colors"
          >
            <RefreshCw size={16} />
          </motion.button>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-lg mb-1">{meal.name}</h3>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center text-sm text-gray-400">
            <Flame size={14} className="mr-1" />
            <span>{meal.calories} cal</span>
          </div>
          <div className="flex items-center text-sm text-gray-400">
            <Heart size={14} className="mr-1" />
            <span>{meal.protein}g protein</span>
          </div>
        </div>
        <div className="text-xs text-black-400 line-clamp-2">
        {meal.ingredients ? meal.ingredients.map(ing => ing.name).join(", ") : "No ingredients listed"}
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          {meal.tags && meal.tags.map((tag, idx) => (
            <span
              key={idx}
              className="text-xs px-2 py-1 rounded-full bg-white/10 text-white/70"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

// Loading spinner component with animation
const LoadingSpinner = ({ loadingStep }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <motion.div
        animate={{
          opacity: [0.3, 0.6, 0.3],
          scale: [1, 1.2, 1],
          rotate: [0, 360, 0]
        }}
        transition={{ duration: 3, repeat: Infinity }}
        className="w-32 h-32 rounded-full border-4 border-t-transparent border-blue-500"
      />
      <motion.p
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="mt-6 text-xl text-gray-300 font-medium"
      >
        {loadingStep}
      </motion.p>
    </div>
  );
};

// Main component
export default function HealthNutritionDashboard() {
  const router = useRouter();
  const { session, userId, loading, sessionLoading } = useSupabaseSession('/auth/login')
  const [mealPlan, setMealPlan] = useState(null);
  const [loadingStep, setLoadingStep] = useState("Analyzing Your Data");
  const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
  const [userName, setUserName] = useState("Your Username");
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light")
  const [chatLoading, setChatLoading] = useState(false);
  const [recentlyGeneratedMeals, setRecentlyGeneratedMeals] = useState<Meal[]>([]);
  const [days, setDays] = useState<number>(1);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [isPlanLoading, setIsPlanLoading] = useState(true);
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

  // FIX: Add a ref to prevent the useEffect from running multiple times
  const hasFetched = useRef(false);


useEffect(() => {
    if (!userId || !session || !session.access_token) return;
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/get_user_goals`, {
      headers: { 'Authorization': `Bearer ${session.access_token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data.goals) {
          setUserGoals(data.goals);
        }
      })
      .catch(err => console.error("Could not fetch user goals:", err));
  }, [userId, session]);


  // Effect to fetch the meal plan and proactively generate one if it's empty
  useEffect(() => {
    // FIX: Check the ref to see if we've already run this effect
    if (hasFetched.current) {
        console.log('[DEBUG] Meal plan effect already run. Skipping.');
        return;
    }
    
    console.log('[DEBUG] Meal plan effect triggered.', {
        hasSession: !!session,
        hasToken: !!session?.access_token,
        hasUserId: !!userId,
        isSessionLoading: sessionLoading
    });

    if (!session || !session.access_token || !userId) {
      if (!sessionLoading) setIsPlanLoading(false);
      console.log('[DEBUG] Exiting meal plan effect early due to missing session, token, or userId.');
      return;
    }

    const generateDraftPlan = async () => {
        console.log('[DEBUG] Attempting to generate a draft plan.');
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
            console.log('[DEBUG] Draft plan generated successfully.');
        } catch (error) {
            toast.error('Could not create draft plan.', { id: 'draft-toast' });
            console.error("Error generating draft plan:", error);
            setMealPlan({ Breakfast: [], Lunch: [], Dinner: [], Snacks: [] });
        }
    };

    const fetchMealPlan = async () => {
      setIsPlanLoading(true);
      console.log('[DEBUG] Starting to fetch meal plan.');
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
          console.log('[DEBUG] Found existing meal plan.');
          setMealPlan(standardizeMealData(data.meals));
        } else {
          console.log("[DEBUG] No saved meal plan found. Generating a draft plan.");
          await generateDraftPlan();
        }
      } catch (error) {
        console.error("[DEBUG] Error fetching saved meal plan, attempting to generate a new one:", error);
        await generateDraftPlan();
      } finally {
        setIsPlanLoading(false);
        console.log('[DEBUG] Finished fetching/generating meal plan.');
      }
    };

    console.log('[DEBUG] Conditions met, calling fetchMealPlan.');
    fetchMealPlan();
    // FIX: Set the ref to true after the logic has run for the first time
    hasFetched.current = true;
  }, [session, userId, sessionLoading]);
  
  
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

    const [unusedIngredients, setUnusedIngredients] = useState<{name: string, category: string}[]>([]);

    const [isUnusedPanelOpen, setIsUnusedPanelOpen] = useState(false);


    const toggleTheme = () => {
      setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    };



  const collectAllIngredients = (mealPlanData) => {
    if (!mealPlanData) return;

    const allIngredients = [];

    Object.values(mealPlanData).forEach((mealGroup) => {
      mealGroup.forEach((meal) => {
        if (meal.ingredients && Array.isArray(meal.ingredients)) {
          meal.ingredients.forEach(ingredient => {
            const ingName = typeof ingredient === 'string' ? ingredient : ingredient.name;
            if (!allIngredients.includes(ingName)) {
              allIngredients.push(ingName);
            }
          });
        }
      });
    });

    setUnusedIngredients(allIngredients);
  };



  const calculateNutritionTotals = (meals) => {
    if (!meals) return;

    let calories = 0, protein = 0, carbs = 0, fats = 0;

    Object.values(meals).forEach((mealGroup) => {
      mealGroup.forEach(meal => {
        calories += meal.calories || 0;
        protein += meal.protein || 0;
        carbs += meal.carbs || 0;
        fats += meal.fats || 0;
      });
    });

    setNutritionStats({
      totalCalories: calories,
      totalProtein: protein,
      totalCarbs: carbs,
      totalFat: fats
    });
  };

  const fetchUnusedIngredients = async () => {
    try {
      const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/get_unused_ingredients`);
      if (response.ok) {
        const data = await response.json();
        console.log("[DEBUG] Fetched unused ingredients:", data);
        setUnusedIngredients(data.unusedIngredients || []);
        if (data.unusedIngredients && data.unusedIngredients.length > 0) {
          setIsUnusedPanelOpen(true);
        }
      } else {
        console.error("Failed to fetch unused ingredients, status:", response.status);
      }
    } catch (error) {
      console.error("Error fetching unused ingredients:", error);
    }
  };

  const updateUnusedIngredients = (newUnused) => {
    console.log("[DEBUG] Updating unused ingredients:", newUnused);
    setUnusedIngredients(newUnused);
    if (newUnused.length > 0) {
      setIsUnusedPanelOpen(true);
    }
  };

const generateSingleMeal = async (mealType: string, recentMeals: string[]) => {
  try {
    const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/generate_meal`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        user_id: userId,
        meal_type: mealType,
        mode: 'preference',
        recently_generated_meals: recentMeals
      })
    });

      if (!response.ok) {
        throw new Error("AI failed to generate a meal.");
      }
      const data = await response.json();
      return data.meal;
    } catch (error) {
      console.error("Error generating single meal:", error);
      return null;
    }
  };

const handleGenerateOrSwapMeal = async (originalMeal, mealType, dayIndex) => {
    const toastId = toast.loading(`Generating a new ${mealType}...`);

    try {
        if (!originalMeal) {
            const createResponse = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/create_meal_item`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({
                    meal_type: mealType,
                    day_index: dayIndex,
                    recently_generated_meals: recentlyGeneratedMeals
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

          if (newMeal?.name) {
            setRecentlyGeneratedMeals(prev => [...prev, newMeal]);
          }
            toast.success(`${mealType} created!`, { id: toastId });
            return;
        }

        const newMealSuggestion = await generateSingleMeal(mealType, recentlyGeneratedMeals);
        if (!newMealSuggestion) {
            throw new Error(`Failed to generate a replacement ${mealType}.`);
        }
        
        const updateResponse = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/update_meal_plan_item`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({
                plan_item_id: originalMeal.plan_item_id,
                new_meal_data: newMealSuggestion
            })
        });

        if (!updateResponse.ok) throw new Error("Failed to save the updated meal.");

        const updatedMeal = { ...newMealSuggestion, plan_item_id: originalMeal.plan_item_id };
        setMealPlan(currentPlan => {
            const newPlan = { ...currentPlan };
            newPlan[mealType][dayIndex] = updatedMeal;
            return newPlan;
        });

      if (updatedMeal?.name) {
        setRecentlyGeneratedMeals(prev => [...prev, updatedMeal]);
      }

        toast.success(`${mealType} updated!`, { id: toastId });

    } catch (error) {
        console.error("Error in handleGenerateOrSwapMeal:", error);
        toast.error(error.message || `Could not process ${mealType}.`, { id: toastId });
    }
};

const standardizeMealData = (meals) => {
  if (!meals) return null;

  const standardized = {};
  Object.entries(meals).forEach(([category, mealList]) => {
    if (!Array.isArray(mealList)) {
        standardized[category] = [];
        return;
    }
    
    standardized[category] = mealList.map(meal => {
      if (!meal) {
        return null;
      }

      const mealId = meal.id ? meal.id : `meal-${Math.random().toString(36).substr(2, 9)}`;
      let ingredients = [];
      if (meal.ingredients) {
        ingredients = meal.ingredients.map(ing => {
          if (typeof ing === 'object' && ing !== null && 'name' in ing) {
            return ing;
          }
          return { name: ing, unused: false };
        });
      }
      return {
        ...meal,
        id: mealId,
        ingredients: ingredients
      };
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
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ plan_item_id: planItemId })
      });

      if (!response.ok) {
        throw new Error("Failed to delete the meal from the database.");
      }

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

  const updateMealPlanInDB = async (newMealPlan) => {
    try {
      const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/update_meal_plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ meal_plan: newMealPlan })
      });
      if (!response.ok) {
        console.error("Failed to update meal plan in database");
      }
    } catch (error) {
      console.error("Error updating meal plan in database", error);
    }
  };

  const refetchMealPlan = async () => {
    try {
      const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/generate_meal`);
      if (response.ok) {
        const data = await response.json();
        console.log("[DEBUG] Refetched Meal Plan Data:", data);
        setMealPlan(data.meals || {});
        fetchUnusedIngredients();
      } else {
        console.error("Failed to refetch meal plan");
      }
    } catch (error) {
      console.error("Error refetching meal plan:", error);
    }
  };


  const handleRemoveIngredient = (mealCategory, meal, ingredientToRemove) => {
    console.log("[DEBUG] Removing ingredient:", ingredientToRemove);

    if (!mealPlan) {
      return <LoadingSpinner loadingStep={loadingStep} />;
    }

    const updatedMealPlan = { ...mealPlan };
    const mealIndex = updatedMealPlan[mealCategory].findIndex(m => m.id === meal.id);

    if (mealIndex === -1) {
      console.error("[ERROR] Meal not found for ingredient removal");
      return;
    }

    const ingredientName = ingredientToRemove.name;

    updatedMealPlan[mealCategory][mealIndex] = {
      ...updatedMealPlan[mealCategory][mealIndex],
      ingredients: updatedMealPlan[mealCategory][mealIndex].ingredients.filter(ing => {
        const currentIngName = typeof ing === 'string' ? ing : ing.name;
        return currentIngName !== ingredientName;
      })
    };

    setMealPlan(standardizeMealData(updatedMealPlan));
    setUnusedIngredients(prev => {
      if (!prev.includes(ingredientName)) {
        return [...prev, ingredientName];
      }
      return prev;
    });

    if (!isUnusedPanelOpen) {
      setIsUnusedPanelOpen(true);
    }

    calculateNutritionTotals(updatedMealPlan);
  };

 const handleRegenerateWithUnused = async (mealCategory, mealId, newMeal = null) => {
  if (newMeal) {
    return;
  }

  let currentUserId = localStorage.getItem("user_id");
  if (!currentUserId) {
  }

  if (!unusedIngredients || unusedIngredients.length === 0) {
    console.warn("[WARNING] No unused ingredients available for regeneration.");
    alert("No unused ingredients available for regeneration.");
    return;
  }


  console.log("[DEBUG] Sending revise request with mealId:", mealId, "category:", mealCategory);

  try {
    const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/revise_meal_plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        user_id: currentUserId,
        unused_ingredients: unusedIngredients,
        meal_id: mealId,
        meal_category: mealCategory
      })
    });

    if (!response.ok) {
      throw new Error(`Failed to regenerate meal. Status: ${response.status}`);
    }

    const newMealData = await response.json();
    console.log("[DEBUG] New meal generated from agent:", newMealData);
  } catch (error) {
    console.error("[ERROR] Failed to regenerate meal:", error);
    alert("Failed to regenerate the meal. Please try again.");
  }
};

  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    setChatLoading(true);

    try {
      const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/ai_assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: chatInput }),
        credentials: "include",
      });

      const data = await response.json();
      if (response.ok) {
        setChatResponse(data.reply);
      } else {
        setChatResponse("⚠️ Failed to get a response. Please try again.");
      }
    } catch (error) {
      setChatResponse("⚠️ Network error. Please try again.");
    } finally {
      setChatLoading(false);
      setChatInput("");
    }
  };

  if ((sessionLoading || isPlanLoading) && !mealPlan) {
    return <LoadingSpinner loadingStep="Loading your dashboard..." />;
  }

  if (!session || !userId) {
     return (
        <div className="flex items-center justify-center h-screen">
          <p>Please log in to view your dashboard.</p>
        </div>
     );
  }


  return (
  <div
    className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"
      } relative z-0 min-h-screen overflow-hidden`}
  >
    <motion.div
      animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
      transition={{ duration: 10, repeat: Infinity }}
      className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(to right, #7dd3fc, #a78bfa)"
            : "linear-gradient(to right, #d1fae5, #cffafe)",
      }}
    />
    <motion.div
      animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
      transition={{ duration: 8, repeat: Infinity }}
      className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(to right, #60a5fa, #8b5cf6)"
            : "linear-gradient(to right, #e0f2fe, #c7d2fe)",
      }}
    />

    <NavBar
      theme={theme}
      toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
    />

      <div className="flex h-screen pt-16">
       <div className="hidden lg:block">
        <Sidebar
          theme={theme}
        />
       </div>

        <main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto">
          {showOnboardingReminder && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-4 bg-yellow-500/80 text-white rounded-lg z-10"
            >
              🌟 Complete your nutrition profile to unlock personalized meal plans!
              <button
                className="ml-4 underline"
                onClick={() => router.push("/grocery-onboarding")}
              >
                Complete Now →
              </button>
            </motion.div>
          )}

          {showInvoiceReminder && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-4 bg-blue-500/80 text-white rounded-lg z-10"
            >
              🛒 You haven't uploaded any food receipts yet!
              <button
                className="ml-4 underline"
                onClick={() => router.push("/upload_invoice")}
              >
                Upload Now →
              </button>
            </motion.div>
          )}

        <PantryAndMealPlanner
          userId={userId}
          session={session}
          userGoals={userGoals}
          setUserGoals={setUserGoals}
          mealPlan={mealPlan}
          setMealPlan={setMealPlan}
          mealRatings={mealRatings}
          setMealRatings={setMealRatings}
          onMealSwap={handleGenerateOrSwapMeal} 
          onMealDelete={handleMealDelete}
        />

        </main>
      </div>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
      >
        <MessageCircle size={24} />
      </motion.button>

      <ChatWindow
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        chatInput={chatInput}
        setChatInput={setChatInput}
        chatResponse={chatResponse}
        chatLoading={chatLoading}
        handleChatSubmit={handleChatSubmit}
      />
    </div>
  );
}
