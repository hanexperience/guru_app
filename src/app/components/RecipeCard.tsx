// /app/components/RecipeCard.tsx
"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, CheckCircle, Flame, Heart, Clock } from 'lucide-react';

export default function RecipeCard({ meal, onSelectMeal }) {
    return (
        <motion.div
             layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
             whileHover={{ y: -8 }} onClick={() => onSelectMeal(meal)}
             className="group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col cursor-pointer">
            <div className="relative h-48 overflow-hidden">
                <img src={meal.image || 'https://placehold.co/600x400/34d399/ffffff?text=Meal'} alt={meal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4"><h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{meal.name}</h3></div>
            </div>
            <div className="p-4 space-y-3 flex-grow flex flex-col">
                {/* Simplified content for the creator hub view */}
                <div className="flex justify-between items-center flex-grow text-sm text-gray-600">
                    <div className="flex items-center gap-2"><Flame size={16} className="text-orange-500" /> <span className="font-semibold">{meal.calories || 0}</span><span className="text-xs text-gray-400">kcal</span></div>
                    <div className="flex items-center gap-2"><Heart size={16} className="text-red-500" /> <span className="font-semibold">{meal.protein || 0}g</span><span className="text-xs text-gray-400">protein</span></div>
                    {meal.cookingTime && (<div className="flex items-center gap-2"><Clock size={16} className="text-blue-500" /><span className="font-semibold">{meal.cookingTime}m</span></div>)}
                </div>
            </div>
      </motion.div>
    );
}