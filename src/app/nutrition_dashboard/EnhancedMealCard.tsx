import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  RefreshCw, 
  Flame, 
  Heart, 
  Utensils, 
  X,
  AlertCircle,
  CheckCircle
} from 'lucide-react';

// Enhanced Meal Card component with ingredient management
const EnhancedMealCard = ({ meal, mealType, userId, onSwap, onRemoveIngredient, onRegenerateWithUnused }) => {
  const [showIngredients, setShowIngredients] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Function to handle ingredient removal
  const handleRemoveIngredient = (ingredient) => {
    onRemoveIngredient(mealType, meal, ingredient);
  };

  const handleRegenerateRequest = () => {
    if (!userId) {
        console.error("[ERROR] User ID not found. Ensure user is logged in.");
        return;
    }

    setIsRegenerating(true);

    const unusedIngredients = meal.ingredients
        .filter(ingredient => ingredient.unused)
        .map(ingredient => ingredient.name);

    if (unusedIngredients.length === 0) {
        console.warn("No unused ingredients found.");
        setIsRegenerating(false);
        return;
    }

    console.log("[DEBUG] Unused Ingredients:", unusedIngredients);

    fetch(`/revise_meal_plan?user_id=${userId}&unused_ingredients=${encodeURIComponent(JSON.stringify(unusedIngredients))}`)
        .then(response => response.json())
        .then((newMeal) => {
            console.log("[DEBUG] New Meal Plan:", newMeal);
            onRegenerateWithUnused(mealType, newMeal);
        })
        .catch((error) => {
            console.error("[ERROR] Failed to regenerate meal plan:", error);
        })
        .finally(() => setIsRegenerating(false));
};


  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className="bg-black/30 border border-white/10 backdrop-blur-md rounded-xl overflow-hidden relative"
    >
      {/* Regenerating overlay */}
      {isRegenerating && (
        <div className="absolute inset-0 bg-black/70 z-20 flex flex-col items-center justify-center">
          <motion.div
            animate={{ 
              rotate: 360,
              transition: { duration: 2, repeat: Infinity, ease: "linear" }
            }}
          >
            <RefreshCw size={32} className="text-blue-400" />
          </motion.div>
          <p className="mt-4 text-blue-300">Creating new recipe...</p>
        </div>
      )}

      {/* Meal image section */}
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
        
        {/* Action buttons */}
        <div className="absolute top-3 right-3 flex space-x-2">
          {/* Ingredient toggle button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowIngredients(!showIngredients)}
            className="bg-black/40 rounded-full p-1.5 text-white/70 hover:text-white transition-colors"
          >
            {showIngredients ? <CheckCircle size={16} /> : <Utensils size={16} />}
          </motion.button>
          
          {/* Refresh meal button */}
          <motion.button
            whileHover={{ rotate: 180, scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onSwap}
            className="bg-black/40 rounded-full p-1.5 text-white/70 hover:text-white transition-colors"
          >
            <RefreshCw size={16} />
          </motion.button>
        </div>
      </div>
      
      {/* Meal info section */}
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
        
        {/* Ingredients list with remove functionality */}
        <AnimatePresence>
          {showIngredients && meal.ingredients && meal.ingredients.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-3"
            >
              <p className="text-xs text-gray-300 mb-2">Ingredients:</p>
              <div className="flex flex-wrap gap-2">
                {meal.ingredients.map((ingredient, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="text-xs px-2 py-1 rounded-full bg-gray-700/50 text-white/90 flex items-center"
                  >
                    {ingredient}
                    <button 
                      onClick={() => handleRemoveIngredient(ingredient)}
                      className="ml-1 text-gray-400 hover:text-white"
                    >
                      <X size={12} />
                    </button>
                  </motion.div>
                ))}
              </div>
              
              {/* Regenerate with unused ingredients button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleRegenerateRequest}
                className="mt-3 w-full py-1.5 px-3 bg-gradient-to-r from-blue-500/30 to-purple-500/30 rounded-lg text-sm text-blue-300 hover:text-white border border-blue-500/30 transition-colors flex items-center justify-center"
              >
                <RefreshCw size={14} className="mr-2" />
                Regenerate with unused ingredients
              </motion.button>
            </motion.div>
          ) : showIngredients && (!meal.ingredients || meal.ingredients.length === 0) ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center py-2 text-sm text-amber-300"
            >
              <AlertCircle size={16} className="mr-2" />
              No ingredients listed
            </motion.div>
          ) : null}
        </AnimatePresence>
        
        {/* Tags display when ingredients are not shown */}
        {!showIngredients && (
          <div className="text-xs text-gray-400 line-clamp-2 mb-2">
            {meal.ingredients ? meal.ingredients.join(", ") : "No ingredients listed"}
          </div>
        )}
        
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

export default EnhancedMealCard;