"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import Image from "next/image";
import EnhancedMealCard from "./EnhancedMealCard";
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
  Flame,
  AlertCircle,
  Utensils, 
  Info
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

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

          <div className="h-96 overflow-y-auto p-4 space-y-4" ref={chatBoxRef}>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-blue-500/10 rounded-lg p-4"
            >
              <p className="text-gray-300">
                👋 Hi! I'm your AI assistant. I can help you with meal planning, nutrition advice, and more. What would you like to know?
              </p>
            </motion.div>

            {chatResponse && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-purple-500/10 rounded-lg p-4"
              >
                <p className="text-gray-300">{chatResponse}</p>
              </motion.div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-4 border-t border-white/10">
            <div className="flex space-x-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask me anything..."
                className="flex-1 bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-4 py-2 transition-colors flex items-center justify-center w-12"
              >
                {chatLoading ? (
                  <Loader className="animate-spin" size={18} />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>
          </form>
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
      <div className="h-36 bg-gradient-to-r from-blue-900/30 to-purple-900/30 relative">
        {meal.image ? (
          <img
            src={meal.image}
            alt={meal.name}
            className="object-cover w-full h-full mix-blend-overlay opacity-60"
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
        <div className="text-xs text-gray-400 line-clamp-2">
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
  const [mealPlan, setMealPlan] = useState(null);
  const [loadingStep, setLoadingStep] = useState("Analyzing Your Data");
  const [userId, setUserId] = useState(null);
  const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [nutritionStats, setNutritionStats] = useState({
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0
  });

    // NEW STATE: For tracking unused ingredients
    const [unusedIngredients, setUnusedIngredients] = useState<{name: string, category: string}[]>([]);

    const [isUnusedPanelOpen, setIsUnusedPanelOpen] = useState(false);

  // Fetch user session
  useEffect(() => {
    async function fetchUserId() {
      try {
        console.log("[DEBUG] Fetching user ID...");
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] User Logged In:", data.user_id);
          setUserId(data.user_id);
        } else {
          console.warn("[WARNING] No active session, redirecting to login...");
          router.push("/login");
        }
      } catch (error) {
        console.error("[ERROR] Fetching User ID:", error);
      }
    }

    fetchUserId();
  }, [router]);

  // Check onboarding status and invoices
  useEffect(() => {
    async function checkProfileAndInvoices() {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });

        if (response.ok) {
          const userData = await response.json();
          console.log("[DEBUG] Session Data:", userData);

          // Check for onboarding and invoices from session data
          const onboardingComplete = userData.onboarding_complete;
          const hasInvoices = userData.has_invoices;

          // Update state based on the fetched data
          setShowOnboardingReminder(!onboardingComplete);
          setShowInvoiceReminder(!hasInvoices);

          // Set notification count
          setNotificationCount(
            (!onboardingComplete ? 1 : 0) + (!hasInvoices ? 1 : 0)
          );
        } else {
          console.error("[ERROR] Failed to fetch session");
        }
      } catch (error) {
        console.error("[ERROR] Failed to check profile or invoices:", error);
      }
    }

    checkProfileAndInvoices();
  }, []);

   // Fetch meal plan from API
   useEffect(() => {
    async function fetchMealPlan() {
      if (!userId) return;
  
      try {
        setLoadingStep("Analyzing Grocery Needs...");
        await new Promise((resolve) => setTimeout(resolve, 1000));
  
        setLoadingStep("Creating Personalized Meal Plan...");
        await new Promise((resolve) => setTimeout(resolve, 1500));
  
        const response = await fetch(`${API_URL}/get_meal_plan?user_id=${userId}`);
  
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
  
        const data = await response.json();
        console.log("[DEBUG] Meal Plan Data:", data);
        
        // Set meal plan with the fetched data
        setMealPlan(data.meals || {});
        
        // Calculate nutrition totals from the received meal plan
        calculateNutritionTotals(data.meals);
        
        // NEW: Initialize the list of all available ingredients
        collectAllIngredients(data.meals);
      } catch (error) {
        console.error("[ERROR] Fetching Meal Plan:", error);
      }
    }
  
    fetchMealPlan();
  }, [userId]);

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
  
  // Handle meal swap functionality (modified)
  const handleMealSwap = async (mealCategory, mealIndex) => {
    console.log("handleMealSwap exists:", typeof handleMealSwap);
    try {
      const selectedMeal = mealPlan?.[mealCategory]?.[mealIndex];
  
      if (!selectedMeal) {
        console.error("[ERROR] Selected meal is undefined. Cannot swap.");
        return;
      }
  
      const ingredients = selectedMeal.ingredients || [];
  
      if (!ingredients.length) {
        console.error("[ERROR] No ingredients found for the meal swap.");
        return;
      }
      
      // Create a temporary "loading" state for the swapped meal
      const updatedMealPlan = { ...mealPlan };
      updatedMealPlan[mealCategory][mealIndex] = { 
        ...selectedMeal, 
        name: "Finding alternative...",
        isLoading: true 
      };
      setMealPlan(updatedMealPlan);
  
      console.log("[DEBUG] Sending ingredients for swap:", ingredients);
  
      const response = await fetch(`${API_URL}/swap_meal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          meal_index: mealIndex,
          meal_category: mealCategory,
          ingredients,
        }),
      });
  
      if (!response.ok) {
        const errorData = await response.json();
        console.error("[ERROR] Swapping Meal:", errorData);
        throw new Error("Failed to swap meal");
      }
  
      const data = await response.json();
      console.log("[DEBUG] Swapped Meal Data:", data);
  
      // Update the meal plan with the swapped meal
      setMealPlan((prevMealPlan) => {
        if (!prevMealPlan) return prevMealPlan;
        return {
          ...prevMealPlan,
          [mealCategory]: prevMealPlan[mealCategory].map((meal, index) =>
            index === mealIndex ? data.alternative_meal : meal
          ),
        };
      });
      
      // Update nutrition stats with the new meal plan
      setTimeout(() => {
        calculateNutritionTotals(updatedMealPlan);
      }, 100);
    } catch (error) {
      console.error("[ERROR] Swapping Meal:", error);
    }
  };



const standardizeMealData = (meals) => {
  if (!meals) return null;
  
  const standardized = {};
  Object.entries(meals).forEach(([category, mealList]) => {
    standardized[category] = mealList.map(meal => {
      // If meal already has an id, use it. Otherwise, generate one.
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
      const response = await fetch(`${API_URL}/get_meal_plan?user_id=${userId}`);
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
      console.error("[ERROR] mealPlan state is not defined.");
      return;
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

  
  return (
    <div className="min-h-screen bg-gray-900 text-white relative overflow-hidden">
      {/* Animated Background Gradients (remains unchanged) */}
      <motion.div
        animate={{ 
          opacity: [0.3, 0.6, 0.3],
          scale: [1, 1.2, 1],
          rotate: [0, 45, 0]
        }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ 
          opacity: [0.2, 0.5, 0.2],
          scale: [1.2, 1, 1.2],
          rotate: [0, -45, 0]
        }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl"
      />
  
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent"
            >
              Nutrition
            </motion.div>
            <div className="flex items-center space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                onClick={() => router.push("/dashboard")}
              >
                <Home size={20} />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                onClick={() => router.push("/notifications")}
              >
                <Bell size={20} />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                onClick={() => router.push("/profile")}
              >
                <User size={20} />
              </motion.button>
            </div>
          </div>
        </div>
      </nav>
  
      {/* Main Layout: Sidebar + Main Content */}
      <div className="flex h-screen pt-16">
        {/* Sidebar */}
        <motion.div 
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="hidden lg:block w-64 h-full bg-black/20 backdrop-blur-md border-r border-white/10"
        >
          <div className="p-4">
            <div className="flex items-center space-x-3 mb-8 p-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                <User size={24} />
              </div>
              <div>
                <p className="font-medium">{userId}</p>
                <p className="text-xs text-gray-400">Premium Member</p>
              </div>
            </div>
            
            <nav className="space-y-1">
              {[
                { icon: <LayoutDashboard size={18} />, label: "Dashboard", active: false, href: "/dashboard" },
                { icon: <ShoppingCart size={18} />, label: "Groceries", href: "/smart_groceries" },
                { icon: <Heart size={18} />, label: "Health", active: false, href: "/nutrition_dashboard" },
                { icon: <Receipt size={18} />, label: "Invoices", active: true,  href: "/invoices" },
                // { icon: <BarChart2 size={18} />, label: "Analytics", href: "/analytics" },
                { icon: <Calendar size={18} />, label: "Calendar", href: "/calendar" },
              ].map((item, index) => (
                <motion.a
                  key={index}
                  whileHover={{ x: 5 }}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    item.active ? "bg-white/10 text-white" : "text-gray-300 hover:bg-white/5"
                  }`}
                  href={item.href}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.active && (
                    <motion.div 
                      layoutId="activeTab"
                      className="w-1 h-6 bg-gradient-to-b from-blue-400 to-purple-400 rounded-full ml-auto" 
                    />
                  )}
                </motion.a>
              ))}
            </nav>
          </div>
        </motion.div>
  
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
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
            >
              {[
                { label: "Total Calories", value: nutritionStats.totalCalories, unit: "cal", icon: <Flame size={18} />, color: "from-orange-500 to-red-400" },
                { label: "Protein", value: nutritionStats.totalProtein, unit: "g", icon: <Utensils size={18} />, color: "from-blue-500 to-cyan-400" },
                { label: "Carbohydrates", value: nutritionStats.totalCarbs, unit: "g", icon: <Utensils size={18} />, color: "from-green-500 to-emerald-400" },
                { label: "Fat", value: nutritionStats.totalFat, unit: "g", icon: <Utensils size={18} />, color: "from-amber-500 to-yellow-400" },
              ].map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-black/30 border border-white/10 backdrop-blur-md rounded-xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                      {stat.icon}
                    </div>
                    <motion.div 
                      whileHover={{ rotate: 15 }}
                      className="text-gray-400 cursor-pointer"
                    >
                      <MoreHorizontal size={16} />
                    </motion.div>
                  </div>
                  <p className="text-gray-400 text-sm">{stat.label}</p>
                  <p className="text-2xl font-bold">
                    {stat.value}
                    <span className="text-sm text-gray-400 ml-1">{stat.unit}</span>
                  </p>
                </motion.div>
              ))}
            </motion.div>
          )}
  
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
  
          {/* Meal Plan (updated to use new EnhancedMealCard) */}
          {mealPlan ? (
            <div className="space-y-12">
              {Object.entries(mealPlan).map(([mealType, meals]) => (
                <motion.section 
                  key={mealType}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">
                      {mealType === "breakfast" ? "🍳" : mealType === "lunch" ? "🍱" : "🍲"}
                    </span>
                    <h2 className="text-2xl font-semibold capitalize">
                      {mealType}
                    </h2>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {meals.map((meal, index) => (
                      <EnhancedMealCard
                        key={meal.id || `meal-${index}`}
                        meal={meal}
                        mealType={mealType}
                        userId={userId}
                        onSwap={handleMealSwap}
                        onRemoveIngredient={handleRemoveIngredient}
                        onRegenerateWithUnused={handleRegenerateWithUnused}
                        unusedIngredients={unusedIngredients}
                        updateUnusedIngredients={updateUnusedIngredients}
                        onMealUpdate={refetchMealPlan}
                      />
                    ))}
                  </div>
                </motion.section>
              ))}
            </div>
          ) : (
            <LoadingSpinner loadingStep={loadingStep} />
          )}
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
