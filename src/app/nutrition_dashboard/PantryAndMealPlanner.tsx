"use client";
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PantryManager from '../components/PantryManager';
import EnhancedMealCard from './EnhancedMealCard';
import { useRouter } from 'next/navigation';
import { RefreshCw, ChevronLeft, ChevronRight, Calendar, ShoppingBag, Utensils } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
const tabs = ['Pantry Manager', 'Meal Plan'];

export default function PantryAndMealPlanner() {
  const [activeTab, setActiveTab] = useState('Pantry Manager');
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch(`${API_URL}/check_session`, {
      credentials: 'include'
    })
    .then(async res => {
      if (!res.ok) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setUserId(data.user_id);
      setLoading(false);
    })
    .catch(() => router.push('/login'));
  }, [router]);

  if (loading || !userId) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 px-4 py-6 max-w-6xl mx-auto">
      <div className="flex gap-3 justify-center mb-8">
        {tabs.map(tab => (
          <motion.button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeTab === tab
              ? 'bg-gradient-to-r from-green-400 to-teal-400 text-white shadow'
              : 'bg-white text-gray-700 border border-gray-200 hover:shadow-sm'
              }`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {tab === 'Pantry Manager' ? <ShoppingBag size={16} /> : <Calendar size={16} />}
            {tab}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'Pantry Manager' && (
          <motion.div
            key="pantry"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3 }}
          >
            <PantryManager userId={userId} />
          </motion.div>
        )}

        {activeTab === 'Meal Plan' && (
          <MealPlanTab userId={userId} />
        )}
      </AnimatePresence>
    </div>
  );
}

function MealPlanTab({ userId }) {
  const mealTypes = ['Breakfast','Lunch','Dinner','Snacks'];
  const [unusedIngredients, setUnusedIngredients] = useState([]);
  const [currentDay, setCurrentDay] = useState(0); // 0 = today, 1 = tomorrow, etc.
  const dayNames = ["Today", "Tomorrow", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"];
  const [mealPlan, setMealPlan] = useState(
    () => mealTypes.reduce((acc, t) => ({ ...acc, [t]: null }), {})
    );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);


  const handleIngredientRemove = (ingredient) => {
    setUnusedIngredients(prev => [...prev, ingredient]);
  };

  const regenerateAllMeals = () => {
    setLoading(true);
    fetch(`${API_URL}/regenerate_meal_plan`, {
      method: 'POST',
      credentials: 'include',
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId })
    })
      .then(async res => {
        if (!res.ok) {
          throw new Error(`API Error: ${res.status}`);
        }
        const data = await res.json();
        setMealPlan(data.meals);
        setUnusedIngredients([]);
      })
      .catch(err => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    // after mount, turn off loading
    setLoading(false);
  }, []);
  async function handleGenerate(mealType) {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/generate_meal`, {
        method: 'POST',
        credentials: 'include',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({user_id: userId, meal_type: mealType})
      });
      const json = await res.json();
      if (!res.ok) {
        // show the server’s error message
        throw new Error(json.error || `Status ${res.status}`);
      }
      const { meal } = json;
      setMealPlan(prev => ({ ...prev, [mealType]: [meal] }));
    } catch (err) {
      console.error("Generate error:", err);
      alert(`Could not generate meal:\n${err.message}`);
    } finally {
      setLoading(false);
    }
  }
  
  

  const handleNextDay = () => {
    if (currentDay < dayNames.length - 1) {
      setCurrentDay(currentDay + 1);
    }
  };

  const handlePrevDay = () => {
    if (currentDay > 0) {
      setCurrentDay(currentDay - 1);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-500/50 rounded-xl p-6 text-center">
        <p className="text-red-400">Error: {error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-red-500/30 hover:bg-red-500/50 rounded-lg transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }


  return (
    <motion.div
      key="meals"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.3 }}
    >
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent flex items-center">
            <Utensils className="mr-2" />
            Your Meal Plan
          </h2>
          <button 
            onClick={regenerateAllMeals}
            className="bg-gradient-to-r from-blue-500 to-purple-500 px-4 py-2 rounded-lg flex items-center gap-2"
          >
            <RefreshCw size={16} />
            Regenerate All
          </button>
        </div>

        <div className="flex justify-between items-center mb-4">
          <button 
            onClick={handlePrevDay}
            disabled={currentDay === 0}
            className={`flex items-center gap-1 ${currentDay === 0 ? 'text-gray-600 cursor-not-allowed' : 'text-blue-400 hover:text-blue-300'}`}
          >
            <ChevronLeft size={20} />
            Previous
          </button>
          
          <div className="px-4 py-2 bg-black/30 rounded-xl border border-white/10">
            <h3 className="text-lg text-center">{dayNames[currentDay]}</h3>
          </div>
          
          <button 
            onClick={handleNextDay}
            disabled={currentDay === dayNames.length - 1}
            className={`flex items-center gap-1 ${currentDay === dayNames.length - 1 ? 'text-gray-600 cursor-not-allowed' : 'text-blue-400 hover:text-blue-300'}`}
          >
            Next
            <ChevronRight size={20} />
          </button>
        </div>

        {unusedIngredients.length > 0 && (
          <div className="mb-6 p-4 bg-yellow-900/20 border border-yellow-500/30 rounded-xl">
            <h3 className="text-yellow-400 font-medium mb-2">Unused Ingredients:</h3>
            <div className="flex flex-wrap gap-2">
              {unusedIngredients.map((ingredient, index) => (
                <span 
                  key={`${ingredient.name}-${index}`}
                  className="bg-black/30 border border-white/10 rounded-full px-3 py-1 text-sm text-gray-300"
                >
                  {ingredient.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {mealTypes.map(type => (
            <EnhancedMealCard
              key={type}
              meal={mealPlan?.[type]?.[currentDay]}
              mealType={type}
              userId={userId}
              onGenerate={handleGenerate}             // ← NEW
              onIngredientRemove={handleIngredientRemove}
            />
          ))}      </div>
      
    </motion.div>
  );
}
