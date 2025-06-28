"use client";

import React, { useState, useEffect } from "react";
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
  const { session, userId, loading } = useSupabaseSession('/auth/login')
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


    useEffect(() => {
    if (!userId || !session || !session.access_token) return;
    fetch(`${API_URL}/get_user_goals`, {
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


  useEffect(() => {
    // This check ensures we don't try to fetch data before the session is ready.
    if (!session || !session.access_token || !userId) {
      return;
    }

    const fetchMealPlan = async () => {
      try {
        setLoadingStep("Loading your plan...");
        // ✅ FIX: Add the Authorization header to the fetch request.
        const response = await fetch(`${API_URL}/get_meal_plan?user_id=${userId}&days=7`, {
          headers: {
            'Authorization': `Bearer ${session.access_token}`
          }
        });
        if (!response.ok) {
          throw new Error("Failed to fetch meal plan.");
        }
        const data = await response.json();
        if (data.meals && Object.keys(data.meals).length > 0) {
            setMealPlan(standardizeMealData(data.meals));
        } else {
            console.log("No saved meal plan found for this week.");
        }
      } catch (error) {
        console.error("Error fetching saved meal plan:", error);
      } finally {
        setLoadingStep("");
      }
    };

    fetchMealPlan();
  }, [session, userId]); 

  
  // ✅ NEW: Fetch all existing meal ratings when the page loads
  useEffect(() => {
    if (!userId || !session || !session.access_token) return;
    fetch(`${API_URL}/get_all_meal_ratings`, {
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
    console.log("%c[page.tsx] Meal Plan state changed:", "color: #ff79c6", mealPlan);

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
  }, [mealPlan]); // This hook depends on the mealPlan state

    // NEW STATE: For tracking unused ingredients
    const [unusedIngredients, setUnusedIngredients] = useState<{name: string, category: string}[]>([]);

    const [isUnusedPanelOpen, setIsUnusedPanelOpen] = useState(false);


    const toggleTheme = () => {
      setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    };



  const collectAllIngredients = (mealPlanData) => {
    if (!mealPlanData) return;

    const allIngredients = [];

    // Collect all ingredients from all meals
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

    // Set unused ingredients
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
      const response = await fetch(`${API_URL}/get_unused_ingredients?user_id=${userId}`);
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

    const generateSingleMeal = async (mealType: string) => {
    try {
      const response = await fetch(`${API_URL}/generate_meal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          user_id: userId,
          meal_type: mealType,
          mode: 'preference' // Or whatever mode is appropriate
        })
      });

      if (!response.ok) {
        throw new Error("AI failed to generate a meal.");
      }
      const data = await response.json();
      return data.meal; // Returns the new meal object
    } catch (error) {
      console.error("Error generating single meal:", error);
      return null;
    }
  };

  // Handle meal swap functionality (modified)
  const handleMealSwap = async (originalMeal, mealType, dayIndex) => {
    if (!originalMeal?.plan_item_id) {
      console.error("Cannot swap meal: Original meal is missing its 'plan_item_id'.");
      toast.error("Cannot update this meal, data is missing.");
      return;
    }

    toast.loading(`Finding a new ${mealType}...`);

    // 1. Generate a new meal from the AI
    const newMeal = await generateSingleMeal(mealType);

    if (!newMeal) {
      toast.dismiss();
      toast.error(`Failed to generate a replacement ${mealType}.`);
      return;
    }

    // 2. Call the backend to update the item in the database
    try {
      const updateResponse = await fetch(`${API_URL}/update_meal_plan_item`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          plan_item_id: originalMeal.plan_item_id, // The ID of the item to replace
          new_meal_data: newMeal                 // The new meal object from the AI
        })
      });

      if (!updateResponse.ok) {
        throw new Error("Failed to save the updated meal to the database.");
      }

      // 3. On success, update the local state for an instant UI change
      setMealPlan(currentPlan => {
        const newPlan = { ...currentPlan };
        // Make sure to carry over the plan_item_id to the new meal object in the state
        newPlan[mealType][dayIndex] = { ...newMeal, plan_item_id: originalMeal.plan_item_id };
        return newPlan;
      });

      toast.dismiss();
      toast.success(`${mealType} updated!`);

    } catch (error) {
      console.error(error);
      toast.dismiss();
      toast.error("Could not save the updated meal.");
    }
  };

const standardizeMealData = (meals) => {
  if (!meals) return null;

  const standardized = {};
  Object.entries(meals).forEach(([category, mealList]) => {
    // Ensure mealList is an array before mapping
    if (!Array.isArray(mealList)) {
        standardized[category] = [];
        return;
    }
    
    standardized[category] = mealList.map(meal => {
      // ✅ FIX: Check if the meal object is null or undefined. 
      // If it is, return null immediately for that meal slot.
      if (!meal) {
        return null;
      }

      // If the meal exists, proceed with standardization.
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


  const updateMealPlanInDB = async (newMealPlan) => {
    try {
      const response = await fetch(`${API_URL}/update_meal_plan`, {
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
      const response = await fetch(`${API_URL}/generate_meal?user_id=${userId}`);
      if (response.ok) {
        const data = await response.json();
        console.log("[DEBUG] Refetched Meal Plan Data:", data);
        setMealPlan(data.meals || {});
        // Recalculate nutrition totals here if needed...
        // And update unused ingredients by calling the new endpoint.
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

    // Update local state only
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

    // Recalculate nutrition totals locally
    calculateNutritionTotals(updatedMealPlan);
  };

 const handleRegenerateWithUnused = async (mealCategory, mealId, newMeal = null) => {
  // If newMeal is provided (from a previous API call), update state and DB.
  if (newMeal) {
    // Existing code remains the same
    return;
  }

  // Get user ID
  let currentUserId = localStorage.getItem("user_id");
  if (!currentUserId) {
    // Your existing code for fetching user ID
  }

  // Check for unused ingredients
  if (!unusedIngredients || unusedIngredients.length === 0) {
    console.warn("[WARNING] No unused ingredients available for regeneration.");
    alert("No unused ingredients available for regeneration.");
    return;
  }


  // Modified: Use POST with request body instead of URL parameters
  console.log("[DEBUG] Sending revise request with mealId:", mealId, "category:", mealCategory);

  try {
    const response = await fetch(`${API_URL}/revise_meal_plan`, {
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
    // Rest of your existing handling code
  } catch (error) {
    console.error("[ERROR] Failed to regenerate meal:", error);
    alert("Failed to regenerate the meal. Please try again.");
  }
};

  // Chat submission handler
  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    setChatLoading(true);

    try {
      const response = await fetch(`${API_URL}/ai_assistant`, {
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

  if (loading) return null;

  return (
  <div
    className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"
      } relative z-0 min-h-screen overflow-hidden`}
  >
    {/* Background Effects (non‑interactive, behind everything) */}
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

  {/* Plan-horizon selector */}
<div className="flex space-x-2 mb-4 px-4">
  {[1, 3, 7].map((n) => (
    <button
      key={n}
      onClick={() => setDays(n)}
      className={`px-3 py-1 rounded ${
        days === n
          ? "bg-green-600 text-white"
          : "bg-gray-200 text-gray-800"
      }`}
    >
      {n === 1 ? "Today" : `${n}-Day`}
    </button>
  ))}
</div>

    <NavBar
  theme={theme}
  toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
/>

      {/* Main Layout: Sidebar + Main Content */}
      <div className="flex h-screen pt-16">
       <div className="hidden lg:block">
       {/* Sidebar */}
        <Sidebar
          theme={theme}
        />
       </div>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto">
          {/* Notification Banners */}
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



          {/* Nutrition Stats Cards */}
{mealPlan && (
  <motion.div
    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
  >
    {[
      { label: "Total Calories", value: nutritionStats.totalCalories, unit: "kcal", icon: <Flame size={18} />, color: "from-orange-500 to-red-400", target: userGoals.target_calories },
      { label: "Protein", value: nutritionStats.totalProtein, unit: "g", icon: <Heart size={18} />, color: "from-blue-500 to-cyan-400", target: userGoals.target_protein },
      { label: "Carbohydrates", value: nutritionStats.totalCarbs, unit: "g", icon: <Utensils size={18} />, color: "from-green-500 to-emerald-400", target: userGoals.target_carbs },
      { label: "Fat", value: nutritionStats.totalFat, unit: "g", icon: <Utensils size={18} />, color: "from-amber-500 to-yellow-400", target: userGoals.target_fats },
    ].map((stat, index) => {
      const progress = stat.target ? (stat.value / stat.target) * 100 : 0;
      return (
        <motion.div
          key={index}
          className="bg-gradient-to-br from-emerald-500/20 border border-white/10 backdrop-blur-md rounded-xl p-4 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                {stat.icon}
              </div>
            </div>
            <p className="text-gray-400 text-sm">{stat.label}</p>
            <p className="text-2xl font-bold">
              {stat.value}
              {/* This part adds the "/ 2000g" text */}
              {stat.target && <span className="text-base text-gray-400 font-normal"> / {stat.target}{stat.unit === 'kcal' ? '' : 'g'}</span>}
              {!stat.target && <span className="text-sm text-gray-400 ml-1">{stat.unit}</span>}
            </p>
          </div>
          {/* This part renders the progress bar, only if a target is set */}
          {stat.target && (
            <div className="w-full bg-black/20 rounded-full h-1.5 mt-3">
              <motion.div
                className={`h-1.5 rounded-full bg-gradient-to-r ${stat.color}`}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(progress, 100)}%` }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
              />
            </div>
          )}
        </motion.div>
      )}
    )}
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
          onMealSwap={handleMealSwap}
        />

          {/* NEW: Unused Ingredients Panel */}
          <AnimatePresence>
            {isUnusedPanelOpen && unusedIngredients.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-blue-500/20 rounded-lg p-4 mb-8"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <AlertCircle size={18} className="text-blue-400" />
                    <h3 className="text-lg font-medium text-blue-300">
                      Unused Ingredients ({unusedIngredients.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => setIsUnusedPanelOpen(false)}
                    className="text-gray-400 hover:text-white"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {unusedIngredients.map((ingredient, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="px-3 py-1.5 bg-blue-800/30 text-blue-300 rounded-full text-sm"
                    >
                      {ingredient}
                    </motion.div>
                  ))}
                </div>

                <div className="mt-4 text-sm text-blue-300">
                  <p>
                    <Info size={14} className="inline mr-1" />
                    Use these ingredients by clicking "Regenerate with unused ingredients" on any meal.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </main>
      </div>

      {/* Chat Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
      >
        <MessageCircle size={24} />
      </motion.button>

      {/* Chat Window */}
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
