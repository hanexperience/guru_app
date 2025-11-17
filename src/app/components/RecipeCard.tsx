// /app/components/RecipeCard.tsx
"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Star, User, MessageSquare, Share2, Edit, Trash2 } from 'lucide-react'; // Added Edit, Trash2, Share2
import Image from 'next/image';

// Define the types for the props
interface Meal {
  id: string;
  name: string;
  image?: string;
  author?: {
    user_nickname: string;
    avatar_url: string;
  };
}

interface RecipeCardProps {
  meal: Meal;
  onSelectMeal: (meal: Meal) => void;
  onShareMeal: (meal: Meal) => void;
  onRateMeal?: (mealId: string, rating: 'liked' | 'disliked' | null) => void;
  rating?: 'liked' | 'disliked' | null;
  onAuthorClick?: (author: any) => void;
  isOwner?: boolean; // NEW PROP
  onEditMeal?: (meal: Meal) => void; // NEW PROP
  onDeleteMeal?: (mealId: string, mealName: string) => void; // NEW PROP
}

export default function RecipeCard({
  meal,
  onSelectMeal,
  onShareMeal,
  onRateMeal,
  rating,
  onAuthorClick,
  isOwner = false, // Default to false
  onEditMeal,
  onDeleteMeal
}: RecipeCardProps) {

  const handleAuthorClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click
    if (onAuthorClick && meal.author) {
      onAuthorClick(meal.author);
    }
  };

  const handleShareClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onShareMeal) {
      onShareMeal(meal);
    }
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEditMeal) {
      onEditMeal(meal);
    }
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDeleteMeal) {
      onDeleteMeal(meal.id, meal.name);
    }
  };

  // Fallback image
  const imageUrl = meal.image || 'https://placehold.co/600x400/e2e8f0/64748b?text=Recipe';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      onClick={() => onSelectMeal(meal)}
      className="group bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col cursor-pointer border dark:border-gray-700"
    >
      {/* Image */}
      <div className="relative h-48 w-full overflow-hidden">
        <Image
          src={imageUrl}
          alt={meal.name}
          layout="fill"
          objectFit="cover"
          className="group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
      </div>

      {/* Content */}
      <div className="p-4 flex-grow">
        <h3 className="font-bold text-lg text-gray-800 dark:text-white truncate" title={meal.name}>
          {meal.name}
        </h3>
      </div>

      {/* --- ACTION BAR (Conditional) --- */}
      {isOwner ? (
        // OWNER Action Bar (Edit, Share, Delete)
        <div className="p-3 border-t bg-gray-50 dark:bg-gray-800 dark:border-gray-700 flex justify-end space-x-2">
          <button
            onClick={handleEditClick}
            className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={handleShareClick}
            className="p-2 text-gray-500 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Share"
          >
            <Share2 size={16} />
          </button>
          <button
            onClick={handleDeleteClick}
            className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ) : (
        // PUBLIC Action Bar (Author, Rating, Share)
        <div className="p-3 border-t bg-gray-50 dark:bg-gray-800 dark:border-gray-700 flex justify-between items-center">
          {meal.author && onAuthorClick ? (
            <div onClick={handleAuthorClick} className="flex items-center gap-2 group/author cursor-pointer">
              <img
                src={meal.author.avatar_url || 'https://placehold.co/24x24'}
                alt={meal.author.user_nickname}
                className="w-6 h-6 rounded-full object-cover"
              />
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300 group-hover/author:text-emerald-600">
                {meal.author.user_nickname}
              </span>
            </div>
          ) : (
            <div /> // Empty div for spacing
          )}

          <div className="flex items-center gap-3">
            {onRateMeal && (
              <>
                {/* ... (Rating buttons if you want them) ... */}
              </>
            )}
            <button
              onClick={handleShareClick}
              className="p-2 text-gray-500 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              title="Share"
            >
              <Share2 size={16} />
            </button>
          </div>
        </div>
      )}
      {/* --- END ACTION BAR --- */}
    </motion.div>
  );
}