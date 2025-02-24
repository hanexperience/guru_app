"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { Bell, MessageCircle, Settings, Home, User, ChevronRight, ArrowRight, RefreshCw } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import ChatWindow from "@/components/ChatWindow";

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
  const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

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
    async function checkProfileAndInvoices() {
        try {
            const response = await fetch(`${API_URL}/check_session`, {
                method: "GET",
                credentials: "include",
            });

            if (response.ok) {
                const userData = await response.json();
                console.log("[DEBUG] Session Data:", userData);

                // ✅ Check for onboarding and invoices from session data
                const onboardingComplete = userData.onboarding_complete;
                const hasInvoices = userData.has_invoices;

                // ✅ Update state based on the fetched data
                setShowOnboardingReminder(!onboardingComplete);
                setShowInvoiceReminder(!hasInvoices);

                // ✅ Set notification count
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
  
  const LoadingSpinner = () => (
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

  const MealCard = ({ meal, onSwap, mealType }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className="bg-black/30 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden"
    >
      <motion.div 
        className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 opacity-0 hover:opacity-100 transition-opacity duration-300"
      />
      
      {meal.image && (
        <div className="relative h-48 mb-4 rounded-xl overflow-hidden">
          <img
            src={meal.image}
            alt={meal.name}
            className="object-cover w-full h-full"
          />
        </div>
      )}
      
      <h3 className="text-xl font-semibold mb-3 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
        {meal.name}
      </h3>
      
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white/5 p-3 rounded-lg">
          <p className="text-sm text-gray-400">Calories</p>
          <p className="text-lg font-semibold">{meal.calories} kcal</p>
        </div>
        <div className="bg-white/5 p-3 rounded-lg">
          <p className="text-sm text-gray-400">Protein</p>
          <p className="text-lg font-semibold">{meal.protein}g</p>
        </div>
        <div className="bg-white/5 p-3 rounded-lg">
          <p className="text-sm text-gray-400">Carbs</p>
          <p className="text-lg font-semibold">{meal.carbs}g</p>
        </div>
        <div className="bg-white/5 p-3 rounded-lg">
          <p className="text-sm text-gray-400">Fats</p>
          <p className="text-lg font-semibold">{meal.fats}g</p>
        </div>
      </div>
      
      <div className="space-y-2">
        <p className="text-sm text-gray-400">Ingredients:</p>
        <p className="text-sm text-gray-300">{meal.ingredients.join(", ")}</p>
      </div>
      
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onSwap}
        className="w-full mt-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-3 rounded-xl flex items-center justify-center space-x-2 hover:from-blue-600 hover:to-purple-600 transition-all duration-300"
      >
        <RefreshCw size={18} />
        <span>Swap Meal</span>
      </motion.button>
    </motion.div>
  );

     // Chat submission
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
      {/* Animated Background Gradients */}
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
              Profile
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
                onClick={() => router.push("")}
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

      
      {showOnboardingReminder && (
    <div className="mb-4 p-4 bg-yellow-500/80 text-white rounded-lg z-10">
        🌟 Complete your onboarding to unlock personalized insights!
        <button
            className="ml-4 underline"
            onClick={() => router.push("/grocery-onboarding")}
        >
            Complete Now →
        </button>
    </div>
)}

{showInvoiceReminder && (
    <div className="mb-4 p-4 bg-blue-500/80 text-white rounded-lg z-10">
        🛒 You haven't uploaded any invoices yet!
        <button
            className="ml-4 underline"
            onClick={() => router.push("/upload_invoice")}
        >
            Upload Now →
        </button>
    </div>
)}


      <main className="pt-24 px-4 pb-12 max-w-7xl mx-auto">
        {mealPlan ? (
          <div className="space-y-12">
            {Object.entries(mealPlan).map(([mealType, meals]) => (
              <section key={mealType} className="space-y-6">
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
                    <MealCard
                      key={index}
                      meal={meal}
                      mealType={mealType}
                      onSwap={() => handleMealSwap(mealType, index)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <LoadingSpinner />
        )}
      </main>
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