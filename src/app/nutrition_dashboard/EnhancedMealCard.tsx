import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, X, Flame, Heart, Clock, Utensils, ChefHat, ThumbsUp, ThumbsDown, Trash2, Pizza, Repeat, Sparkles, Zap, Star, Camera } from 'lucide-react';
import { API_URL } from '@/lib/config';
import toast from 'react-hot-toast';
import ImageUploadButton from './ImageUploadButton';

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
  instructions?: string[] | string;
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
  onGenerate: (mode: 'pantry' | 'preference') => void;
  onDelete: () => void;
  onUpdateMealStatus: (status: 'eaten_out') => void;
  onOpenLeftoversModal: () => void;
  onOpenCookingModal: (meal: Meal) => void;
  onMealImageUpdate: (mealId: string, newImageUrl: string) => void;

}

export default function EnhancedMealCard({ 
  meal, 
  mealType, 
  userId, 
  session, 
  mealRatings, 
  setMealRatings, 
  onGenerate, 
  onDelete, 
  onUpdateMealStatus, 
  onOpenLeftoversModal,
  onOpenCookingModal, 
  onMealImageUpdate
}: Props) {

  console.log(`ENHANCED MEAL CARD (${mealType}) - Received meal prop:`, meal);

  const [isLoadingCard, setIsLoadingCard] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSwapOptions, setShowSwapOptions] = useState(false);
  const swapOptionsRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (swapOptionsRef.current && !swapOptionsRef.current.contains(event.target as Node)) {
        setShowSwapOptions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [swapOptionsRef]);

  const handleRateMeal = async (rating: 'liked' | 'disliked') => {
    if (!meal || !session || !meal.id) {
      toast.error("This meal must be saved before it can be rated.");
      return;
    }

    const currentRating = mealRatings[meal.id];
    const newRating = currentRating === rating ? null : rating;

    setMealRatings(prev => ({
      ...prev,
      [meal.id]: newRating,
    }));

    try {
      const res = await fetch(`${API_URL}/rate_meal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          meal_id: meal.id,
          meal_name: meal.name,
          rating: newRating
        })
      });

      if (!res.ok) {
        setMealRatings(prev => ({ ...prev, [meal.id]: currentRating }));
        toast.error('Could not save feedback.');
      } else {
        toast.success('Feedback saved!');
      }
    } catch (error) {
      setMealRatings(prev => ({ ...prev, [meal.id]: currentRating }));
      toast.error('Could not save feedback.');
      console.error(error);
    }
  };

  const getGradient = () => {
    if (meal?.status === 'EATEN_OUT') {
      return 'from-slate-400 via-slate-500 to-slate-600';
    }
    switch (mealType.toLowerCase()) {
      case 'breakfast': return 'from-amber-300 via-orange-300 to-pink-300';
      case 'lunch': return 'from-emerald-300 via-teal-300 to-cyan-300';
      case 'dinner': return 'from-violet-300 via-purple-300 to-fuchsia-300';
      case 'snacks': return 'from-lime-300 via-green-300 to-emerald-300';
      default: return 'from-gray-300 via-gray-400 to-gray-500';
    }
  };

  const getMealIcon = () => {
    if (meal?.status === 'EATEN_OUT') {
      return <Pizza size={20} className="text-white drop-shadow-sm" />;
    }
    switch (mealType.toLowerCase()) {
      case 'breakfast': return <ChefHat size={20} className="text-white drop-shadow-sm" />;
      case 'lunch': return <Utensils size={20} className="text-white drop-shadow-sm" />;
      case 'dinner': return <Star size={20} className="text-white drop-shadow-sm" />;
      case 'snacks': return <Clock size={20} className="text-white drop-shadow-sm" />;
      default: return <Utensils size={20} className="text-white drop-shadow-sm" />;
    }
  };
  
  const handleSwapMeal = async () => {
    if (!meal) return;
    setIsLoadingCard(true);
    onGenerate('preference');
    setIsLoadingCard(false);
  };
  
  const handleImageUploadSuccess = (newImageUrl) => {
    if (meal?.id) {
      onMealImageUpdate(meal.id, newImageUrl);
    } else {
      console.error("Meal ID is missing, cannot update image.");
    }
  };

  // --- RENDER LOGIC ---
  if (!meal || !meal.name) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="group bg-gradient-to-br from-white to-gray-50/50 backdrop-blur-sm border border-gray-200/60 rounded-3xl shadow-lg hover:shadow-xl transition-all duration-500 overflow-hidden h-full relative"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 to-purple-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        
        <div className={`h-44 bg-gradient-to-br ${getGradient()} relative overflow-hidden`}>
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-xl" />
          <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-white/10 rounded-full blur-lg" />
          
          <div className="relative z-10 h-full flex items-center justify-center">
            <div className="text-center">
              <div className="mb-3 p-4 bg-white/20 backdrop-blur-sm rounded-full inline-block border border-white/30">
                {getMealIcon()}
              </div>
              <h3 className="font-semibold text-white text-lg drop-shadow-sm">{mealType}</h3>
              <p className="text-white/80 text-sm mt-1 drop-shadow-sm">Ready to plan?</p>
            </div>
          </div>
        </div>

        <div className="p-6 flex-grow flex flex-col justify-center">
          <div className="text-center mb-6">
            <h4 className="text-gray-600 font-medium mb-2">This slot is waiting for you</h4>
            <p className="text-gray-500 text-sm">Choose how you'd like to fill it</p>
          </div>
          
          <div className="space-y-3">
            <button
              className="w-full flex items-center justify-center gap-3 px-5 py-4 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 group"
              onClick={() => onGenerate('pantry')}
            >
              <Zap size={18} className="group-hover:rotate-12 transition-transform duration-300" />
              <span className="font-medium">Use From Pantry</span>
            </button>
            
            <button
              className="w-full flex items-center justify-center gap-3 px-5 py-4 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 text-white rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 group"
              onClick={() => onGenerate('preference')}
            >
              <Sparkles size={18} className="group-hover:rotate-12 transition-transform duration-300" />
              <span className="font-medium">Generate Ideal Meal</span>
            </button>
            
            <button
              className="w-full flex items-center justify-center gap-3 px-5 py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-gray-800 rounded-2xl border-2 border-gray-200 hover:border-gray-300 transition-all duration-300 group"
              onClick={() => onUpdateMealStatus('eaten_out')}
            >
              <Pizza size={18} className="group-hover:rotate-12 transition-transform duration-300" />
              <span className="font-medium">Set as Dining Out</span>
            </button>
          </div>
        </div>
      </motion.div>
    );
  }
  const hasImage = !!meal.image;

  const unusedCount = meal?.ingredients?.filter(i => i.unused).length || 0;
  const rating = meal ? mealRatings[meal.id] : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onOpenCookingModal(meal)}
      className="cursor-pointer group bg-white/80 backdrop-blur-sm border border-gray-200/60 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden h-full relative"
    >
      {isLoadingCard && (
        <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex items-center justify-center z-50 rounded-3xl">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-gray-700 font-medium">Creating magic...</p>
          </div>
        </div>
      )}

      <div className="relative h-52 overflow-hidden">
        {hasImage && meal.status !== 'EATEN_OUT' ? (
          <>
            <img
              src={meal.image}
              alt={meal.name}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
          </>
        ) : (
          <>
            <div className={`w-full h-full bg-gradient-to-br ${getGradient()} relative`}>
              <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-xl" />
              <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-white/10 rounded-full blur-lg" />
            </div>
          </>
        )}
        
        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start z-20">
          <div className="flex items-center gap-2 px-3 py-2 bg-white/20 backdrop-blur-md rounded-full border border-white/30 mr-1">
            {getMealIcon()}
            <span className="font-medium text-white text-sm">{mealType}</span>
          </div>
          
          <div className="flex items-center gap-2" ref={swapOptionsRef} onClick={(e) => e.stopPropagation()}>
            {meal.id && meal.plan_item_id && (
              <ImageUploadButton 
                mealId={meal.id} 
                onUploadSuccess={(newImageUrl) => onMealImageUpdate(meal.id, newImageUrl)} // Call the new handler
                isLoading={isLoadingCard} 
                setIsLoading={setIsLoadingCard}
              />
            )}
              <div className="relative">
              <button
                onClick={() => setShowSwapOptions(prev => !prev)}
                className="p-3 bg-white/20 backdrop-blur-md rounded-full text-white border border-white/30 hover:bg-white/30 transition-all duration-300 transform hover:scale-110"
                title="Regenerate"
              >
                <RefreshCw size={16} />
              </button>
              
              {showSwapOptions && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute top-full right-0 mt-3 w-56 bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-gray-200/60 z-30 overflow-hidden"
                >
                  <button 
                    onClick={() => { onGenerate('pantry'); setShowSwapOptions(false); }} 
                    className="w-full text-left flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors border-b border-gray-100/50"
                  >
                    <div className="p-2 bg-teal-100 rounded-lg">
                      <Zap size={14} className="text-teal-600" />
                    </div>
                    <span className="font-medium text-gray-700">Use From Pantry</span>
                  </button>
                  <button 
                    onClick={() => { onGenerate('preference'); setShowSwapOptions(false); }} 
                    className="w-full text-left flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Sparkles size={14} className="text-purple-600" />
                    </div>
                    <span className="font-medium text-gray-700">Generate Ideal Meal</span>
                  </button>
                </motion.div>
              )}
            </div>
            
            <button
              onClick={onDelete}
              disabled={!meal.plan_item_id}
              className="p-3 bg-red-500/80 backdrop-blur-md rounded-full text-white border border-red-400/30 hover:bg-red-500 transition-all duration-300 transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed"
              title={meal.plan_item_id ? "Delete Meal" : "Cannot delete an unsaved meal"}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
        
        {meal.status === 'LEFTOVER' && (
          <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-blue-500/90 backdrop-blur-md rounded-full border border-blue-400/30">
            <div className="flex items-center gap-2">
              <Repeat size={14} className="text-white" />
              <span className="text-white text-sm font-medium">Leftover</span>
            </div>
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h1 className="text-white font-bold text-2xl leading-tight drop-shadow-lg mb-1">
            {meal.name}
          </h1>
        </div>
      </div>
      
      <div className="p-6">
        {meal.status === 'EATEN_OUT' ? (
          <div className="text-center text-gray-500 py-8">
            <div className="p-4 bg-gray-100 rounded-2xl inline-block mb-3">
              <Pizza size={32} className="text-gray-400" />
            </div>
            <p className="font-medium">Dining Out</p>
            <p className="text-sm text-gray-400 mt-1">Enjoy your meal!</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-4">
              <div className="flex items-center gap-2 bg-gradient-to-r from-orange-100 to-red-100 border border-orange-200 px-3 py-2 rounded-xl">
                <Flame size={14} className="text-orange-500" />
                <span className="text-gray-700 font-medium text-sm">{meal.calories} kcal</span>
              </div>
              <div className="flex items-center gap-2 bg-gradient-to-r from-red-100 to-pink-100 border border-red-200 px-3 py-2 rounded-xl">
                <Heart size={14} className="text-red-500" />
                <span className="text-gray-700 font-medium text-sm">{meal.protein}g protein</span>
              </div>
              {meal.carbs && (
                <div className="flex items-center gap-2 bg-gradient-to-r from-yellow-100 to-amber-100 border border-yellow-200 px-3 py-2 rounded-xl">
                  <span className="text-gray-700 font-medium text-sm">{meal.carbs}g carbs</span>
                </div>
              )}
              {meal.fats && (
                <div className="flex items-center gap-2 bg-gradient-to-r from-purple-100 to-blue-100 border border-purple-200 px-3 py-2 rounded-xl">
                  <span className="text-gray-700 font-medium text-sm">{meal.fats}g fats</span>
                </div>
              )}
              {meal.status === 'LEFTOVER' && (
                <div className="flex items-center gap-2 bg-blue-100 border border-blue-200 px-3 py-2 rounded-xl text-blue-700">
                  <Repeat size={14} />
                  <span className="font-medium text-sm">Leftover</span>
                </div>
              )}
            </div>

            <div className="mb-4">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Fresh Ingredients:</h4>
              <div className="flex flex-wrap gap-2">
                {Array.isArray(meal.ingredients) && meal.ingredients
                  .filter(i => !i.unused)
                 .map((i, index) => (
                    <div
                      key={`${i.name}-${index}`}
                      className="flex items-center bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 rounded-full px-3 py-1.5"
                    >
                      <span className="text-sm text-gray-700 font-medium">{i.name}</span>
                    </div>
                  ))}
              </div>
            </div>

            {unusedCount > 0 && (
              <div className="mb-4 p-4 bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200 rounded-2xl">
                <p className="text-yellow-800 text-sm font-medium">
                  {unusedCount} ingredient{unusedCount > 1 ? 's' : ''} removed.
                  <button
                    onClick={handleSwapMeal}
                    className="ml-2 text-yellow-700 underline hover:text-yellow-600 font-semibold transition-colors"
                  >
                    Regenerate meal
                  </button>
                </p>
              </div>
            )}

            <div className="border-t border-gray-100 pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="text-sm font-medium text-teal-600 hover:text-teal-500 transition-colors px-3 py-2 rounded-lg hover:bg-teal-50"
                >
                  {isExpanded ? 'Hide' : 'View'} cooking instructions
                </button>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onOpenLeftoversModal}
                    disabled={!meal.plan_item_id}
                    className="p-2.5 rounded-xl text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    title={meal.plan_item_id ? "Use as Leftovers" : "Cannot use an unsaved meal as leftovers"}
                  >
                    <Repeat size={18} />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleRateMeal('liked')}
                    disabled={!session}
                    className={`p-2.5 rounded-xl transition-all duration-300 ${
                      rating === 'liked' 
                        ? 'bg-green-100 text-green-600' 
                        : 'text-gray-400 hover:text-green-500 hover:bg-green-50'
                    } ${!session ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title="I love this!"
                  >
                    <ThumbsUp size={18} className={rating === 'liked' ? 'fill-current' : ''} />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleRateMeal('disliked')}
                    disabled={!session}
                    className={`p-2.5 rounded-xl transition-all duration-300 ${
                      rating === 'disliked' 
                        ? 'bg-red-100 text-red-600' 
                        : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                    } ${!session ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title="Not for me"
                  >
                    <ThumbsDown size={18} className={rating === 'disliked' ? 'fill-current' : ''} />
                  </motion.button>
                </div>
              </div>
              
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-2xl border border-gray-200"
                >
                  <h5 className="font-semibold text-gray-700 mb-2 text-sm">Cooking Instructions:</h5>
                   {meal.instructions && Array.isArray(meal.instructions) ? (
                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700 leading-relaxed">
                      {meal.instructions.map((step, index) => (
                        <li key={index}>{step}</li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {meal.instructions || 'No instructions available.'}
                    </p>
                  )}
                </motion.div>
              )}
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}