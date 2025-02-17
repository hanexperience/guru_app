"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

type Meal = {
  name: string;
  ingredients: string[];
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  image?: string;
};


export default function HealthNutritionDashboard() {
  const router = useRouter();
  const [mealPlan, setMealPlan] = useState(null);
  const [loadingStep, setLoadingStep] = useState("Analyzing Grocery Needs");
  const [userId, setUserId] = useState<string | null>(null); // ✅ Added userId state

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

  useEffect(() => {
    async function fetchMealPlan() {
      if (!userId) return; // ✅ Prevents fetching before userId is set
  
      try {
        setLoadingStep("Analyzing Grocery Needs...");
        await new Promise((resolve) => setTimeout(resolve, 1500));
  
        setLoadingStep("Analyzing Grocery List...");
        await new Promise((resolve) => setTimeout(resolve, 1500));
  
        setLoadingStep("Creating Meal Plan...");
        await new Promise((resolve) => setTimeout(resolve, 2000));
  
        const response = await fetch(`${API_URL}/get_meal_plan?user_id=${userId}`);
  
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
  
        const data = await response.json();
        console.log("[DEBUG] Meal Plan Data:", data);
        setMealPlan(data.meals || {});
      } catch (error) {
        console.error("[ERROR] Fetching Meal Plan:", error);
      }
    }
  
    fetchMealPlan();
  }, [userId]); // ✅ Ensure this runs when `userId` changes
  

  const handleMealSwap = async (mealCategory: string, mealIndex: number) => {
    try {
      const selectedMeal: Meal | undefined = mealPlan?.[mealCategory]?.[mealIndex];
  
      if (!selectedMeal) {
        console.error("[ERROR] Selected meal is undefined. Cannot swap.");
        return;
      }
  
      const ingredients = selectedMeal.ingredients || [];
  
      if (!ingredients.length) {
        console.error("[ERROR] No ingredients found for the meal swap.");
        return;
      }
  
      console.log("[DEBUG] Sending ingredients for swap:", ingredients);
  
      const response = await fetch(`${API_URL}/swap_meal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId, // ✅ Ensure `userId` is set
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
  
      // ✅ Update the meal plan with the swapped meal
      setMealPlan((prevMealPlan) => {
        if (!prevMealPlan) return prevMealPlan; // ✅ Ensure mealPlan exists before modifying
        return {
          ...prevMealPlan,
          [mealCategory]: prevMealPlan[mealCategory].map((meal, index) =>
            index === mealIndex ? data.alternative_meal : meal
          ),
        };
      });
    } catch (error) {
      console.error("[ERROR] Swapping Meal:", error);
    }
  };
  
  

  return (
        <>
        {/* Navigation Icons fixed at the top of the viewport */}
        <div className="fixed top-0 left-0 w-full z-50">
          <div className="relative w-full max-w-7xl mx-auto p-4">
            <div className="flex items-center justify-end space-x-4">
              <motion.div 
                whileHover={{ scale: 1.1 }}
                className="backdrop-blur-md bg-white/10 p-2 rounded-xl cursor-pointer"
                onClick={() => router.push("/dashboard")}
              >
                <Image 
                  src="/dashboard-icon.png" 
                  alt="Dashboard" 
                  width={40} 
                  height={40} 
                  className="rounded-lg"
                />
              </motion.div>
              <motion.div 
                whileHover={{ scale: 1.1 }}
                className="backdrop-blur-md bg-white/10 p-2 rounded-xl cursor-pointer"
                onClick={() => router.push("/profile")}
              >
                <Image 
                  src="/profile-icon.png" 
                  alt="Profile" 
                  width={40} 
                  height={40} 
                  className="rounded-lg"
                />
              </motion.div>
            </div>
          </div>
        </div>


    <div className="relative flex flex-col items-center justify-center min-h-screen text-white">
  
      <motion.div
        animate={{ opacity: [0.2, 1, 0.2] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute w-24 h-24 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl"
      />

      <h1 className="text-6xl font-bold text-center mb-8 bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-orange-400 mt-20">
        Health &amp; Nutrition
      </h1>

      {mealPlan ? (
        <div className="w-full max-w-7xl p-8 rounded-2xl backdrop-blur-lg bg-white/10 border border-white/10 shadow-2xl">
        <h2 className="text-3xl font-bold mb-8 text-center bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-teal-400">
          Here&apos;s some meal recommendations based on your current grocery list
        </h2>


          {/* ✅ Fully Centered Grid */}
          <div className="flex flex-col items-center w-full">
            {Object.entries(mealPlan).map(([mealType, meals]) => (
              <div key={mealType} className="w-full mb-12">
                <h3 className="text-2xl font-semibold mb-6 capitalize flex items-center gap-2">
                  <span className="bg-gradient-to-r from-pink-500 to-purple-500 p-2 rounded-full">
                    {mealType === "breakfast" ? "🍳" : mealType === "lunch" ? "🍱" : "🍲"}
                  </span>
                  {mealType}
                </h3>

                <div className="centered-grid">
  {meals.map((meal, index) => (
    <div key={index} className="glass-card max-w-sm w-full">
      <h4 className="text-xl font-bold text-center mb-4">{meal.name}</h4>
      {meal.image && (
        <Image
        src={meal.image}
        alt={meal.name}
        width={312} // ✅ Add width & height props
        height={231}
        className="object-cover rounded-lg mx-auto mb-4"
      />
      )}
      <p className="text-sm text-gray-300">
        <strong>Calories:</strong> {meal.calories} kcal | 
        <strong> Protein:</strong> {meal.protein}g | 
        <strong> Carbs:</strong> {meal.carbs}g | 
        <strong> Fats:</strong> {meal.fats}g
      </p>
      <p className="text-sm text-gray-400 mt-2">
        <strong>Ingredients:</strong> {meal.ingredients.join(", ")}
      </p>
      <button 
        onClick={() => handleMealSwap(mealType, index)}
        className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-lg hover:from-blue-600 hover:to-purple-600 transition-all duration-300 mt-4"
      >
        Swap Meal
      </button>
    </div>
  ))}
</div>

           </div>
            ))}
          </div>
        </div>
      ) : (
        // Loading Steps UI
        <div className="flex flex-col items-center">
          <p className="text-lg text-gray-300 animate-pulse">{loadingStep}</p>
          <div className="mt-6 w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
    </div>
    </>
  );
}
