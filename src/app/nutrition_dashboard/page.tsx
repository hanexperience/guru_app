"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HealthNutritionDashboard() {
  const router = useRouter();
  const [mealPlan, setMealPlan] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMealPlan() {
      try {
        const response = await fetch("http://127.0.0.1:5000/get_meal_plan?user_id=beets");
        
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
  
        const data = await response.json();
        console.log("[DEBUG] Meal Plan Data:", data); // Debugging
  
        setMealPlan(data.meals || []);
      } catch (error) {
        console.error("[ERROR] Fetching Meal Plan:", error);
      } finally {
        setLoading(false);
      }
    }
  
    fetchMealPlan();
  }, []);
  
  const handleMealSwap = async (mealIndex) => {
    const response = await fetch("http://127.0.0.1:5000/swap_meal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: "beets", meal_index: mealIndex })
    });
    if (response.ok) {
      const updatedData = await response.json();
      setMealPlan(updatedData.meals);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white">
      <h1 className="text-4xl font-bold text-center mb-6">Health & Nutrition</h1>
      
      {loading ? (
        <p>Loading meal plan...</p>
      ) : (
        <div className="w-full max-w-4xl p-6 glass-card rounded-lg">
          <h2 className="text-2xl font-semibold mb-4">Your Personalized Meal Plan</h2>
          {mealPlan.length > 0 ? (
            <ul>
              {mealPlan.map((meal, index) => (
                <li key={index} className="flex justify-between items-center p-4 border-b border-gray-700">
                  <div>
                    <p className="text-xl font-medium">{meal.name}</p>
                    <p className="text-sm text-gray-300">{meal.calories} kcal | Protein: {meal.protein}g | Carbs: {meal.carbs}g | Fats: {meal.fats}g</p>
                  </div>
                  <button 
                    onClick={() => handleMealSwap(index)}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
                  >
                    Swap Meal
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>No meal plan available. Please complete onboarding.</p>
          )}
        </div>
      )}
    </div>
  );
}
