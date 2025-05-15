import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, X, Flame, Heart, Clock, Utensils, ChefHat } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';

interface Ingredient {
  name: string;
  unused?: boolean;
}

interface Meal {
  id: string;
  name: string;
  image?: string;
  calories: number;
  protein: number;
  carbs?: number;
  fats?: number;
  instructions?: string;
  ingredients: Ingredient[];
}

interface Props {
  meal: Meal | null;
  mealType: string;
  userId: string;
  onGenerate: (mealType: string) => void;
  onIngredientRemove: (ing: Ingredient) => void;
}

export default function EnhancedMealCard({
  meal,
  mealType,
  userId,
  onGenerate,
  onIngredientRemove
}: Props) {
  const [currentMeal, setCurrentMeal] = useState<Meal | null>(meal);
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    setCurrentMeal(meal);
  }, [meal]);

  // Pastel gradients
  const getGradient = () => {
    switch (mealType.toLowerCase()) {
      case 'breakfast': return 'from-yellow-200 to-pink-200';
      case 'lunch':     return 'from-blue-200 to-green-200';
      case 'dinner':    return 'from-purple-200 to-pink-200';
      case 'snacks':    return 'from-green-200 to-yellow-200';
      default:          return 'from-gray-200 to-gray-300';
    }
  };

  const getMealIcon = () => {
    switch (mealType.toLowerCase()) {
      case 'breakfast': return <ChefHat size={20} className="text-yellow-500" />;
      case 'lunch':     return <Utensils size={20} className="text-blue-500" />;
      case 'dinner':    return <Utensils size={20} className="text-purple-500" />;
      case 'snacks':    return <Clock size={20} className="text-green-500" />;
      default:          return <Utensils size={20} className="text-gray-500" />;
    }
  };

  const handleSwapMeal = async () => {
    if (!currentMeal) return;
    const unused = currentMeal.ingredients
      .filter(i => i.unused)
      .map(i => i.name);

    setIsLoading(true);
    if (unused.length === 0) {
      onGenerate(mealType);
    } else {
      try {
        const res = await fetch(`${API_URL}/revise_meal_plan`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userId,
            meal_id: currentMeal.id,
            unused_ingredients: unused
          })
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `Status ${res.status}`);
        setCurrentMeal(json);
      } catch (e) {
        console.error('Revise failed:', e);
        alert(`Could not revise meal: ${e}`);
      }
    }
    setIsLoading(false);
  };

  const removeIngredient = (ing: Ingredient) => {
    onIngredientRemove(ing);
  };

  // 1) If we haven’t generated a meal, render a full skeleton-card:
  if (!currentMeal) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full relative"
      >
        {/* Gradient header with icon */}
        <div className={`h-48 bg-gradient-to-r ${getGradient()} flex items-center justify-center`}>
          <div className="flex flex-col items-center gap-2 text-white/90">
            {getMealIcon()}
            <span className="font-medium">{mealType}</span>
          </div>
        </div>

        {/* Body with placeholder text & Generate button */}
        <div className="p-4 flex-grow flex flex-col justify-center items-center text-gray-500">
          <p className="mb-4">No {mealType} meal available.</p>
          <button
            className="px-4 py-2 bg-gradient-to-r from-blue-300 to-purple-300 text-white rounded-lg shadow"
            onClick={() => onGenerate(mealType)}
          >
            Generate {mealType}
          </button>
        </div>
      </motion.div>
    );
  }

  // 2) Otherwise render the real meal card:
  const unusedCount = currentMeal.ingredients.filter(i => i.unused).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full relative"
    >
      {isLoading && (
        <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mb-2"></div>
            <p className="text-gray-700">Updating…</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className={`h-48 bg-gradient-to-r ${getGradient()} relative`}>
        {currentMeal.image && (
          <img
            src={currentMeal.image}
            alt={currentMeal.name}
            className="object-cover w-full h-full"
          />
        )}
        <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center">
          <div className="flex items-center gap-2 text-white">
            {getMealIcon()}
            <span className="font-medium">{mealType}</span>
          </div>
          <button
            onClick={handleSwapMeal}
            className="bg-white/80 p-2 rounded-full text-gray-700 shadow hover:bg-white transition"
            title="Regenerate"
          >
            <RefreshCw size={16} />
          </button>
        </div>
        <div className="absolute bottom-0 left-0 w-full p-4 bg-white/60">
          <h3 className="font-semibold text-lg text-gray-800 line-clamp-2">
            {currentMeal.name}
          </h3>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-grow flex flex-col">
        <div className="flex items-center gap-3 mb-2 text-sm">
          <span className="flex items-center gap-1 bg-gray-100 border border-gray-200 px-2 py-1 rounded-lg">
            <Flame size={14} className="text-orange-400" />
            <span className="text-gray-600">{currentMeal.calories} kcal</span>
          </span>
          <span className="flex items-center gap-1 bg-gray-100 border border-gray-200 px-2 py-1 rounded-lg">
            <Heart size={14} className="text-red-400" />
            <span className="text-gray-600">{currentMeal.protein}g protein</span>
          </span>
        </div>

        <div className="mt-3">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Ingredients:</h4>
          <div className="flex flex-wrap gap-2 mb-4">
            {currentMeal.ingredients
              .filter(i => !i.unused)
              .map(i => (
                <div
                  key={i.name}
                  className="flex items-center bg-gray-100 border border-gray-200 rounded-full pl-3 pr-1 py-1"
                >
                  <span className="text-xs text-gray-700 mr-1">{i.name}</span>
                  <button
                    onClick={() => removeIngredient(i)}
                    className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center hover:bg-red-200 transition"
                  >
                    <X size={12} className="text-red-500" />
                  </button>
                </div>
              ))}
          </div>
        </div>

        <div className="mt-auto">
          {unusedCount > 0 && (
            <div className="mb-3 p-2 bg-yellow-100 border border-yellow-200 rounded-lg text-xs text-yellow-800">
              {unusedCount} ingredient{unusedCount > 1 ? 's' : ''} removed.
              <button
                onClick={handleSwapMeal}
                className="ml-1 underline hover:text-yellow-600 transition"
              >
                Regenerate meal
              </button>
            </div>
          )}

          <div className="border-t border-gray-200 pt-3">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-sm text-teal-600 hover:text-teal-500 transition"
            >
              {isExpanded ? 'Hide' : 'Show'} cooking instructions
            </button>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-2 text-sm text-gray-700 bg-gray-50 p-3 rounded-lg"
              >
                {currentMeal.instructions || 'No instructions available.'}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
