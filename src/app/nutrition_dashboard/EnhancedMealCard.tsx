import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, X, Flame, Heart, Clock, Utensils, ChefHat, ThumbsUp, ThumbsDown } from 'lucide-react';
import { API_URL } from '@/lib/config';
import toast from 'react-hot-toast';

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
  session: any;
  mealRatings: Record<string, 'liked' | 'disliked'>;
  setMealRatings: React.Dispatch<React.SetStateAction<Record<string, 'liked' | 'disliked'>>>;
  onGenerate: (mealType: string) => void;
  onIngredientRemove: (ing: Ingredient) => void;
}

export default function EnhancedMealCard({ meal, mealType, userId, session, mealRatings, setMealRatings, onGenerate, onIngredientRemove }: Props) {

  const [currentMeal, setCurrentMeal] = useState<Meal | null>(meal);
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    setCurrentMeal(meal);
  }, [meal]);

  const handleRateMeal = async (rating: 'liked' | 'disliked') => {
    if (!currentMeal || !session) return;

    const currentRating = mealRatings[currentMeal.id];
    const newRating = currentRating === rating ? null : rating;

    setMealRatings(prev => ({
      ...prev,
      [currentMeal.id]: newRating,
    }));

    try {
      // ✅ FIX: Add the Authorization header to this POST request.
      const res = await fetch(`${API_URL}/rate_meal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}` // Pass the token
        },
        body: JSON.stringify({
          meal_id: currentMeal.id,
          meal_name: currentMeal.name,
          rating: newRating
        })
      });

      if (!res.ok) {
        // Revert the UI change if the API call fails
        setMealRatings(prev => ({ ...prev, [currentMeal.id]: currentRating }));
        toast.error('Could not save feedback.');
      } else {
        toast.success('Feedback saved!');
      }
    } catch (error) {
      // Also revert on network error
      setMealRatings(prev => ({ ...prev, [currentMeal.id]: currentRating }));
      toast.error('Could not save feedback.');
      console.error(error);
    }
  };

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
if (!currentMeal || !currentMeal.name) {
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
        <div className="p-4 flex-grow flex flex-col justify-center items-center text-center text-gray-500">
          {/* Give a more specific message if the data was invalid vs. just missing */}
          {currentMeal ? (
            <p className="mb-4">Invalid meal data from AI.<br/>Please try again.</p>
          ) : (
            <p className="mb-4">No {mealType} meal available.</p>
          )}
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
  const unusedCount = currentMeal?.ingredients?.filter(i => i.unused).length || 0;
  const rating = currentMeal ? mealRatings[currentMeal.id] : null;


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
            {/* ✅ FIX: Check if ingredients is an array before trying to render it */}
            {Array.isArray(currentMeal.ingredients) && currentMeal.ingredients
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

           <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => handleRateMeal('liked')}
                // ✅ FIX: Disable the button if the session hasn't loaded yet.
                disabled={!session}
                className={`p-2 rounded-full transition-colors ${
                  rating === 'liked' ? 'bg-green-100 text-green-600' : 'text-gray-400 hover:text-green-500 hover:bg-green-100'
                } ${!session ? 'opacity-50 cursor-not-allowed' : ''}`} // Style for disabled state
                title="I like this"
              >
                <ThumbsUp size={16} className={rating === 'liked' ? 'fill-current' : ''} />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => handleRateMeal('disliked')}
                // ✅ FIX: Disable the button if the session hasn't loaded yet.
                disabled={!session}
                className={`p-2 rounded-full transition-colors ${
                  rating === 'disliked' ? 'bg-red-100 text-red-600' : 'text-gray-400 hover:text-red-500 hover:bg-red-100'
                } ${!session ? 'opacity-50 cursor-not-allowed' : ''}`} // Style for disabled state
                title="I dislike this"
              >
                <ThumbsDown size={16} className={rating === 'disliked' ? 'fill-current' : ''} />
              </motion.button>            
            </div>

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
