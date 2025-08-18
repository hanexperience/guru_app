import React, { useState } from 'react';
import { BookOpen, Flame, Heart, Clock, Users, ChefHat, Sparkles, Search, Filter } from 'lucide-react';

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
}

// Beautiful gradient backgrounds for meals without images
const gradientBackgrounds = [
  'bg-gradient-to-br from-orange-400 via-red-400 to-pink-400',
  'bg-gradient-to-br from-green-400 via-blue-400 to-purple-400',
  'bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400',
  'bg-gradient-to-br from-purple-400 via-pink-400 to-red-400',
  'bg-gradient-to-br from-blue-400 via-purple-400 to-pink-400',
  'bg-gradient-to-br from-green-400 via-teal-400 to-blue-400',
  'bg-gradient-to-br from-indigo-400 via-purple-400 to-pink-400',
  'bg-gradient-to-br from-red-400 via-pink-400 to-purple-400',
];

const CookbookCard: React.FC<CookbookCardProps> = ({ meal, onSelectMeal }) => {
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

  return (
    <div
      onClick={() => onSelectMeal(meal)}
      className="group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden cursor-pointer transform hover:-translate-y-2 hover:scale-105"
    >
      {/* Sparkle animation overlay */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        <div className="absolute top-4 right-4 text-yellow-400 animate-pulse">
          <Sparkles size={20} />
        </div>
      </div>

      {/* Image or gradient background */}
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
          <>
            <div className="absolute inset-0 flex items-center justify-center">
              <ChefHat size={48} className="text-white/80 drop-shadow-lg" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          </>
        )}
        
        {/* Difficulty badge */}
        {meal.difficulty && (
          <div className={`absolute top-3 left-3 px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(meal.difficulty)}`}>
            {meal.difficulty}
          </div>
        )}

        {/* Title overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">
            {meal.name}
          </h3>
          {meal.tags && meal.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {meal.tags.slice(0, 2).map((tag, index) => (
                <span key={index} className="text-xs bg-white/20 backdrop-blur-sm text-white px-2 py-1 rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Card content */}
      <div className="p-4 space-y-3">
        {/* Primary stats */}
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

        {/* Secondary stats */}
        <div className="flex justify-between items-center text-xs text-gray-500">
          {meal.cookingTime && (
            <div className="flex items-center gap-1">
              <Clock size={12} />
              <span>{meal.cookingTime}min</span>
            </div>
          )}
          {meal.servings && (
            <div className="flex items-center gap-1">
              <Users size={12} />
              <span>{meal.servings} servings</span>
            </div>
          )}
          <div className="text-xs text-gray-400">
            {meal.ingredients.length} ingredients
          </div>
        </div>

        {/* Hover indicator */}
        <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
        </div>
      </div>
    </div>
  );
};

interface CookbookProps {
  meals: Meal[];
  onOpenCookingModal: (meal: Meal) => void;
}

const Cookbook: React.FC<CookbookProps> = ({ meals, onOpenCookingModal }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTag, setFilterTag] = useState('');

  // Get all unique tags from meals
  const allTags = Array.from(new Set(meals.flatMap(meal => meal.tags || [])));

  // Filter meals based on search and tag filter
  const filteredMeals = meals.filter(meal => {
    const matchesSearch = meal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         meal.ingredients.some(ing => ing.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFilter = !filterTag || (meal.tags && meal.tags.includes(filterTag));
    return matchesSearch && matchesFilter;
  });

  // Sample meals for demo purposes
  const sampleMeals: Meal[] = [
    {
      id: '1',
      name: 'Grilled Salmon with Herbs',
      calories: 450,
      protein: 35,
      carbs: 12,
      fats: 28,
      cookingTime: 25,
      servings: 2,
      difficulty: 'medium',
      tags: ['healthy', 'seafood', 'low-carb'],
      ingredients: [{ name: 'salmon' }, { name: 'herbs' }, { name: 'lemon' }]
    },
    {
      id: '2',
      name: 'Vegetarian Buddha Bowl',
      calories: 380,
      protein: 18,
      carbs: 45,
      fats: 15,
      cookingTime: 30,
      servings: 1,
      difficulty: 'easy',
      tags: ['vegetarian', 'healthy', 'bowl'],
      ingredients: [{ name: 'quinoa' }, { name: 'vegetables' }, { name: 'tahini' }]
    },
    {
      id: '3',
      name: 'Spicy Chicken Stir Fry',
      calories: 520,
      protein: 42,
      carbs: 28,
      fats: 22,
      cookingTime: 20,
      servings: 3,
      difficulty: 'easy',
      tags: ['spicy', 'chicken', 'quick'],
      ingredients: [{ name: 'chicken' }, { name: 'vegetables' }, { name: 'sauce' }]
    }
  ];

  const displayMeals = meals.length > 0 ? filteredMeals : sampleMeals;

  if (meals.length === 0) {
    return (
      <div className="relative min-h-96">
        {/* Animated background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 rounded-3xl">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
        </div>
        
        <div className="relative text-center py-20 px-8">
          <div className="mb-8 relative">
            <div className="w-24 h-24 mx-auto bg-gradient-to-br from-orange-400 to-pink-500 rounded-3xl flex items-center justify-center shadow-2xl">
              <BookOpen size={40} className="text-white" />
            </div>
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center animate-bounce">
              <Sparkles size={16} className="text-white" />
            </div>
          </div>
          
          <h3 className="text-3xl font-bold text-gray-800 mb-4">Like a Meal for it to Appear</h3>
          <p className="text-gray-600 max-w-lg mx-auto mb-8 text-lg leading-relaxed">
            Start building your personal collection of delicious meals. Every recipe you LIKE will become part of your culinary journey.
          </p>
          
          {/* Preview cards showing what's possible */}
          <div className="mt-12">
            <p className="text-sm text-gray-500 mb-6">Here's a preview of what your cookbook could look like:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {sampleMeals.map(meal => (
                <CookbookCard key={meal.id} meal={meal} onSelectMeal={() => {}} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <h2 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-pink-500 rounded-2xl flex items-center justify-center">
              <BookOpen className="text-white" size={24} />
            </div>
            My Cook Book
          </h2>
          <p className="text-gray-600">
            {meals.length} delicious recipe{meals.length !== 1 ? 's' : ''} in your collection
          </p>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3 min-w-0 lg:w-auto">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search recipes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm w-full sm:w-64"
            />
          </div>
          
          {allTags.length > 0 && (
            <div className="relative">
              <Filter size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <select
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
                className="pl-10 pr-8 py-3 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm appearance-none cursor-pointer"
              >
                <option value="">All recipes</option>
                {allTags.map(tag => (
                  <option key={tag} value={tag}>
                    {tag.charAt(0).toUpperCase() + tag.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Results count */}
      {(searchTerm || filterTag) && (
        <div className="text-sm text-gray-600">
          {filteredMeals.length === 0 
            ? "No recipes found matching your criteria"
            : `Found ${filteredMeals.length} recipe${filteredMeals.length !== 1 ? 's' : ''}`
          }
        </div>
      )}

      {/* Meals grid */}
      {filteredMeals.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {filteredMeals.map(meal => (
            <CookbookCard key={meal.id} meal={meal} onSelectMeal={onOpenCookingModal} />
          ))}
        </div>
      ) : (
        searchTerm || filterTag ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 mx-auto bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
              <Search size={24} className="text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No recipes found</h3>
            <p className="text-gray-500">Try adjusting your search terms or filters</p>
          </div>
        ) : null
      )}
    </div>
  );
};

export default Cookbook;