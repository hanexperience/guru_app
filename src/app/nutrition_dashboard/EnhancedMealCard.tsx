import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, X, Flame, Heart, Clock, Utensils, ChefHat, ThumbsUp, ThumbsDown, Trash2, Pizza, Repeat, Sparkles, Zap } from 'lucide-react';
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
  plan_item_id?: string;
  status?: 'EATEN_OUT' | 'LEFTOVER';
}

interface Props {
  meal: Meal | null;
  mealType: string;
  userId: string;
  session: any;
  mealRatings: Record<string, 'liked' | 'disliked'>;
  setMealRatings: React.Dispatch<React.SetStateAction<Record<string, 'liked' | 'disliked'>>>;
  // This prop is updated to accept a 'mode'
  onGenerate: (mode: 'pantry' | 'preference') => void;
  onIngredientRemove: (ing: Ingredient) => void;
  onDelete: () => void;
  onUpdateMealStatus: (status: 'eaten_out') => void;
  onOpenLeftoversModal: () => void;
}

export default function EnhancedMealCard({ meal, mealType, userId, session, mealRatings, setMealRatings, onGenerate, onIngredientRemove, onDelete, onUpdateMealStatus, onOpenLeftoversModal }: Props) {

  const [currentMeal, setCurrentMeal] = useState<Meal | null>(meal);
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  
  const [showSwapOptions, setShowSwapOptions] = useState(false);
  const swapOptionsRef = useRef(null);

  useEffect(() => {
    setCurrentMeal(meal);
  }, [meal]);

  // Closes the swap options popover if clicked outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (swapOptionsRef.current && !swapOptionsRef.current.contains(event.target)) {
        setShowSwapOptions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [swapOptionsRef]);

  const handleRateMeal = async (rating: 'liked' | 'disliked') => {
    if (!currentMeal || !session) return;

    const currentRating = mealRatings[currentMeal.id];
    const newRating = currentRating === rating ? null : rating;

    setMealRatings(prev => ({
      ...prev,
      [currentMeal.id]: newRating,
    }));

    try {
      const res = await fetch(`${API_URL}/rate_meal`, { // Assuming API_URL is configured
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          meal_id: currentMeal.id,
          meal_name: currentMeal.name,
          rating: newRating
        })
      });

      if (!res.ok) {
        setMealRatings(prev => ({ ...prev, [currentMeal.id]: currentRating }));
        toast.error('Could not save feedback.');
      } else {
        toast.success('Feedback saved!');
      }
    } catch (error) {
      setMealRatings(prev => ({ ...prev, [currentMeal.id]: currentRating }));
      toast.error('Could not save feedback.');
      console.error(error);
    }
  };

  const getGradient = () => {
    if (currentMeal?.status === 'EATEN_OUT') {
        return 'from-gray-300 to-gray-400';
    }
    switch (mealType.toLowerCase()) {
      case 'breakfast': return 'from-yellow-200 to-pink-200';
      case 'lunch':     return 'from-blue-200 to-green-200';
      case 'dinner':    return 'from-purple-200 to-pink-200';
      case 'snacks':    return 'from-green-200 to-yellow-200';
      default:          return 'from-gray-200 to-gray-300';
    }
  };

  const getMealIcon = () => {
    if (currentMeal?.status === 'EATEN_OUT') {
        return <Pizza size={20} className="text-white" />;
    }
    switch (mealType.toLowerCase()) {
      case 'breakfast': return <ChefHat size={20} className="text-yellow-500" />;
      case 'lunch':     return <Utensils size={20} className="text-blue-500" />;
      case 'dinner':    return <Utensils size={20} className="text-purple-500" />;
      case 'snacks':    return <Clock size={20} className="text-green-500" />;
      default:          return <Utensils size={20} className="text-gray-500" />;
    }
  };
  
  const handleSwapMeal = async () => {
    // This function's logic seems to be for a different feature ("revise meal")
    // The main onGenerate prop is now used for regeneration.
    // Keeping this function as is from your provided file.
    if (!currentMeal) return;
    setIsLoading(true);
    onGenerate('preference'); // Defaulting to 'preference' for this specific button
    setIsLoading(false);
  };

  const removeIngredient = (ing: Ingredient) => {
    console.log("Removing ingredient (not fully implemented):", ing);
  };


  // --- RENDER LOGIC ---

  // 1. Empty Slot Card
  if (!currentMeal || !currentMeal.name) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full relative"
      >
        <div className={`h-48 bg-gradient-to-r ${getGradient()} flex items-center justify-center`}>
          <div className="flex flex-col items-center gap-2 text-gray-600">
            {getMealIcon()}
            <span className="font-medium">{mealType}</span>
          </div>
        </div>
        <div className="p-4 flex-grow flex flex-col justify-center items-center text-center text-gray-500">
            <p className="mb-4">This slot is empty.</p>
            <div className="flex flex-col gap-2 w-full max-w-xs">
                <button
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-400 to-cyan-400 text-white rounded-lg shadow hover:shadow-md transition-shadow"
                    onClick={() => onGenerate('pantry')}
                >
                    <Zap size={16} /> Use From Pantry
                </button>
                 <button
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-400 to-purple-400 text-white rounded-lg shadow hover:shadow-md transition-shadow"
                    onClick={() => onGenerate('preference')}
                >
                    <Sparkles size={16} /> Generate Ideal Meal
                </button>
                <button
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                    onClick={() => onUpdateMealStatus('eaten_out')}
                >
                    Set as Dining Out
                </button>
            </div>
        </div>
        </motion.div>
  );
}

  // --- Standard Meal Card ---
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
        {currentMeal.image && currentMeal.status !== 'EATEN_OUT' && (
          <img
            src={currentMeal.image}
            alt={currentMeal.name}
            className="object-cover w-full h-full"
          />
        )}
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center z-10">
          <div className="flex items-center gap-2 text-white">
            {getMealIcon()}
            <span className="font-medium">{mealType}</span>
          </div>
          <div className="flex items-center gap-2 relative" ref={swapOptionsRef}>
            <button
              onClick={() => setShowSwapOptions(prev => !prev)}
              className="bg-white/80 p-2 rounded-full text-gray-700 shadow hover:bg-white transition"
              title="Regenerate"
            >
              <RefreshCw size={16} />
            </button>
            {showSwapOptions && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute top-full right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border z-20"
              >
                <button onClick={() => { onGenerate('pantry'); setShowSwapOptions(false); }} className="w-full text-left flex items-center gap-2 p-3 hover:bg-gray-50 text-sm">
                  <Zap size={14} /> Use From Pantry
                </button>
                <button onClick={() => { onGenerate('preference'); setShowSwapOptions(false); }} className="w-full text-left flex items-center gap-2 p-3 hover:bg-gray-50 text-sm">
                  <Sparkles size={14} /> Generate Ideal Meal
                </button>
              </motion.div>
            )}
            <button
              onClick={onDelete}
              className="bg-red-500/80 p-2 rounded-full text-white shadow hover:bg-red-500 transition"
              title="Delete Meal"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
      
      <div className="p-4 flex-grow flex flex-col">
        <h3 className="font-bold text-gray-800 mb-2 text-lg">{currentMeal.name}</h3>
        
        {currentMeal.status === 'EATEN_OUT' ? (
            <div className="text-center text-gray-500 my-auto">
                <Pizza size={32} className="mx-auto mb-2" />
                <p>You've marked this meal as 'Dining Out'.</p>
            </div>
        ) : (
        <>
            <div className="flex items-center gap-3 mb-2 text-sm">
              <span className="flex items-center gap-1 bg-gray-100 border border-gray-200 px-2 py-1 rounded-lg">
                <Flame size={14} className="text-orange-400" />
                <span className="text-gray-600">{currentMeal.calories} kcal</span>
              </span>
              <span className="flex items-center gap-1 bg-gray-100 border border-gray-200 px-2 py-1 rounded-lg">
                <Heart size={14} className="text-red-400" />
                <span className="text-gray-600">{currentMeal.protein}g protein</span>
              </span>
              {currentMeal.status === 'LEFTOVER' && (
                  <span className="flex items-center gap-1 bg-blue-100 border border-blue-200 px-2 py-1 rounded-lg text-blue-700">
                    <Repeat size={14} />
                    <span>Leftover</span>
                  </span>
              )}
            </div>

            <div className="mt-3">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">Ingredients:</h4>
              <div className="flex flex-wrap gap-2 mb-4">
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

              <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="text-sm text-teal-600 hover:text-teal-500 transition"
                >
                  {isExpanded ? 'Hide' : 'Show'} details
                </button>

               <div className="flex items-center gap-2">
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onOpenLeftoversModal}
                    className="p-2 rounded-full text-gray-400 hover:text-blue-500 hover:bg-blue-100 transition-colors"
                    title="Use as Leftovers"
                  >
                    <Repeat size={16} />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleRateMeal('liked')}
                    disabled={!session}
                    className={`p-2 rounded-full transition-colors ${
                      rating === 'liked' ? 'bg-green-100 text-green-600' : 'text-gray-400 hover:text-green-500 hover:bg-green-100'
                    } ${!session ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title="I like this"
                  >
                    <ThumbsUp size={16} className={rating === 'liked' ? 'fill-current' : ''} />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleRateMeal('disliked')}
                    disabled={!session}
                    className={`p-2 rounded-full transition-colors ${
                      rating === 'disliked' ? 'bg-red-100 text-red-600' : 'text-gray-400 hover:text-red-500 hover:bg-red-100'
                    } ${!session ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title="I dislike this"
                  >
                    <ThumbsDown size={16} className={rating === 'disliked' ? 'fill-current' : ''} />
                  </motion.button>            
                </div>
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
        </>
        )}
      </div>
    </motion.div>
  );
}