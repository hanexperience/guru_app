import React, { useState } from 'react';
import { BookOpen, Flame, Heart, Clock, Users, ChefHat, Sparkles, Search, Filter, ThumbsUp, ThumbsDown } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

// This interface should match the one in EnhancedMealCard.tsx
interface Meal {
  id: string;
  name: string;
  image?: string;
  calories: number;
  protein: number;
  carbs?: number;
  fats?: number;
  instructions?: string;
  ingredients: { name: string }[];
  cookingTime?: number;
  servings?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  tags?: string[];
}

interface CookbookCardProps {
  meal: Meal;
  onSelectMeal: (meal: Meal) => void;
  session: any;
  rating: 'liked' | 'disliked' | null;
  onRateMeal: (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => void;
}


// Beautiful gradient backgrounds for meals without images
const gradientBackgrounds = [
  'bg-gradient-to-br from-orange-400 via-red-400 to-pink-400',
  'bg-gradient-to-br from-green-400 via-blue-400 to-purple-400',
  'bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400',
  'bg-gradient-to-br from-purple-400 via-pink-400 to-red-400',
  'bg-gradient-to-br from-blue-400 via-purple-400 to-pink-400',
  'bg-gradient-to-br from-green-400 via-teal-400 to-blue-400',
];

const CookbookCard: React.FC<CookbookCardProps> = ({ meal, onSelectMeal, session, rating, onRateMeal }) => {
  const hasImage = meal.image && meal.image !== 'https://placehold.co/600x400/a7f3d0/1e293b?text=Meal';
  const gradientBg = gradientBackgrounds[Math.abs(meal.name.charCodeAt(0)) % gradientBackgrounds.length];
  
  const getDifficultyColor = (difficulty?: string) => {
    switch (difficulty) {
      case 'easy': return 'text-green-500 bg-green-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'hard': return 'text-red-500 bg-red-50';
      default: return 'text-gray-500 bg-gray-50';
    }
  };

  const handleRatingClick = (e: React.MouseEvent, newRatingValue: 'liked' | 'disliked') => {
    e.stopPropagation(); // Prevent opening the modal
    if (!session) {
      toast.error("You need to be signed in to rate meals.");
      return;
    }
    const finalRating = rating === newRatingValue ? null : newRatingValue;
    onRateMeal(meal.id, meal.name, finalRating);
  };


  return (
    <div
      onClick={() => onSelectMeal(meal)}
      className="group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden cursor-pointer transform hover:-translate-y-2"
    >
      <div className={`relative h-48 overflow-hidden ${!hasImage ? gradientBg : ''}`}>
        {hasImage ? (
          <>
            <img
              src={meal.image}
              alt={meal.name}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <ChefHat size={48} className="text-white/80 drop-shadow-lg" />
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">
            {meal.name}
          </h3>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-1.5 text-sm text-gray-600">
            <Flame size={16} className="text-orange-500" />
            <span className="font-medium">{meal.calories}</span>
            <span className="text-xs text-gray-400">kcal</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-gray-600">
            <Heart size={16} className="text-red-500" />
            <span className="font-medium">{meal.protein}g</span>
            <span className="text-xs text-gray-400">protein</span>
          </div>
        </div>
        <div className="border-t border-gray-100 pt-3 flex justify-end items-center gap-1">
            <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={(e) => handleRatingClick(e, 'liked')}
                disabled={!session}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                rating === 'liked'
                    ? 'bg-green-100 text-green-600'
                    : 'bg-gray-100 text-gray-400 hover:bg-green-100 hover:text-green-500'
                }`}
                title="I like this!"
            >
                <ThumbsUp size={16} />
            </motion.button>
            <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={(e) => handleRatingClick(e, 'disliked')}
                disabled={!session}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                rating === 'disliked'
                    ? 'bg-red-100 text-red-600'
                    : 'bg-gray-100 text-gray-400 hover:bg-red-100 hover:text-red-500'
                }`}
                title="Not for me"
            >
                <ThumbsDown size={16} />
            </motion.button>
        </div>
      </div>
    </div>
  );
};

interface CookbookProps {
  meals: Meal[];
  communityMeals: Meal[];
  onOpenCookingModal: (meal: Meal) => void;
  session: any;
  mealRatings: Record<string, 'liked' | 'disliked'>;
  setMealRatings: React.Dispatch<React.SetStateAction<Record<string, 'liked' | 'disliked'>>>;  
  activeView: 'personal' | 'community';  
  setActiveView: React.Dispatch<React.SetStateAction<'personal' | 'community'>>;
 }
 
  const Cookbook: React.FC<CookbookProps> = ({ meals, communityMeals, onOpenCookingModal, session, mealRatings, setMealRatings, activeView, setActiveView }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTag, setFilterTag] = useState('');

  const handleRateMeal = async (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => {
    if (!session) return;
    const currentRating = mealRatings[mealId];
    setMealRatings(prev => ({ ...prev, [mealId]: newRating }));

    try {
        const res = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/rate_meal`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({ meal_id: mealId, meal_name: mealName, rating: newRating })
        });
        if (!res.ok) {
            setMealRatings(prev => ({ ...prev, [mealId]: currentRating }));
            toast.error('Could not save feedback.');
        } else {
            toast.success('Feedback saved!');
        }
    } catch (error) {
        setMealRatings(prev => ({ ...prev, [mealId]: currentRating }));
        toast.error('Could not save feedback.');
    }
  };
  
  
  const personalCookbookMeals = meals.filter(meal => mealRatings[meal.id] === 'liked');
  const allTags = Array.from(new Set(meals.flatMap(meal => meal.tags || [])));
  const mealsToDisplay = activeView === 'personal' ? personalCookbookMeals : communityMeals;

  const filteredMeals = mealsToDisplay.filter(meal => {
    const matchesSearch = meal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         meal.ingredients.some(ing => ing.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFilter = !filterTag || (meal.tags && meal.tags.includes(filterTag));
    return matchesSearch && matchesFilter;
  });

  if (meals.length === 0 && activeView === 'personal' && personalCookbookMeals.length === 0) {
    return (
      <div className="text-center py-20 px-8">
        <BookOpen size={40} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-2xl font-bold text-gray-800 mb-2">Your Cookbook is Empty</h3>
        <p className="text-gray-600 max-w-md mx-auto">
          Like meals from your meal plan or the community picks to add them here!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
            <h2 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
                My Cook Book
            </h2>
        </div>
      </div>
      
        <div className="flex justify-center">
            <div className="p-1 bg-gray-100 rounded-2xl flex items-center gap-2">
                <button 
                    onClick={() => setActiveView('personal')}
                    className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${activeView === 'personal' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}
                >
                    My Cookbook
                </button>
                <button 
                    onClick={() => setActiveView('community')}
                    className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${activeView === 'community' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}
                >
                    Community Picks
                </button>
            </div>
        </div>

      {filteredMeals.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {filteredMeals.map(meal => (
            <CookbookCard 
              key={`${activeView}-${meal.id}`} 
              meal={meal} 
              onSelectMeal={onOpenCookingModal}
              session={session}
              rating={mealRatings[meal.id] || null}
              onRateMeal={handleRateMeal}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
            <Search size={24} className="text-gray-400 mx-auto mb-2" />
            <h3 className="text-xl font-semibold text-gray-700">No recipes found</h3>
            <p className="text-gray-500">Try a different search term or filter.</p>
        </div>
      )}
    </div>
  );
};

export default Cookbook;