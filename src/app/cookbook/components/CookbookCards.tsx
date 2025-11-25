"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Flame, Heart, Trash2, Share2, Book, ThumbsUp, ThumbsDown, BookOpen, Bookmark, Pencil, DollarSign, CheckCircle } from 'lucide-react';
import Link from 'next/link';

// --- Interfaces ---
export interface Meal { 
    id: string; 
    name: string; 
    image?: string; 
    calories: number; 
    protein: number; 
    author?: { 
        id: string; 
        user_id?: string; 
        user_nickname: string; 
        avatar_url: string; 
    }; 
    is_public?: boolean; 
    is_system_generated?: boolean; 
}

export interface CookbookType { 
    id: string; 
    name: string; 
    description: string; 
    cover_image_url?: string; 
    price: number; 
    recipe_count?: number; 
    recipes?: any[]; // Added to handle the join logic
    is_published?: boolean; 
    author?: { 
        id: string; 
        user_id: string; 
        user_nickname: string; 
        avatar_url: string; 
        isVerified?: boolean; 
    }; 
}

const prepareAuthorForClick = (author: any) => {
    if (!author) return null;
    return { ...author, id: author.user_id || author.id };
};

// --- Helper to Calculate Count Logic ---
const getRecipeCount = (cookbook: CookbookType) => {
    // 1. Check if direct column exists
    if (typeof cookbook.recipe_count === 'number') return cookbook.recipe_count;
    
    // 2. Check Supabase Aggregate style: recipes: [{ count: 5 }]
    if (Array.isArray(cookbook.recipes) && cookbook.recipes.length > 0) {
        if (typeof cookbook.recipes[0].count === 'number') {
            return cookbook.recipes[0].count;
        }
        // 3. Check if it's just an array of recipes
        return cookbook.recipes.length;
    }
    
    return 0;
};

// --- Components ---

export const CookbookCard = ({ meal, onSelectMeal, session, rating, onRateMeal, onAuthorClick, onShareMeal, onDelete, onEditMeal }: any) => {
    
    const handleAuthorClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        const safeAuthor = prepareAuthorForClick(meal.author);
        if (safeAuthor) onAuthorClick(safeAuthor);
    };

    return (
        <motion.div 
            layout 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            onClick={() => onSelectMeal(meal)}
            // 🟢 REMOVED: Fixed widths/heights. The parent container controls the width.
            className="group relative bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col cursor-pointer h-full"
        >
            {/* Image Area */}
            <div className="relative aspect-square w-full overflow-hidden bg-gray-100">
                {meal.is_public === false && (
                    <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/60 backdrop-blur-sm rounded-full text-white text-[10px] font-bold z-20">
                        Private
                    </div>
                )}

                {/* Action Buttons Overlay */}
                <div className="absolute top-2 right-2 flex flex-col gap-1.5 z-20">
                    {onEditMeal && (
                         <button onClick={(e) => { e.stopPropagation(); onEditMeal(meal); }} className="p-1.5 bg-white/90 backdrop-blur rounded-full text-gray-700 shadow-sm">
                            <Pencil size={12} />
                        </button>
                    )}
                    {onDelete && (
                         <button onClick={(e) => { e.stopPropagation(); onDelete(meal.id, meal.name); }} className="p-1.5 bg-white/90 backdrop-blur rounded-full text-red-500 shadow-sm">
                            <Trash2 size={12} />
                        </button>
                    )}
                    <button onClick={(e) => { e.stopPropagation(); onShareMeal(meal); }} className="p-1.5 bg-white/90 backdrop-blur rounded-full text-blue-500 shadow-sm">
                        <Share2 size={12} />
                    </button>
                </div>

                {meal.image ? (
                    <img src={meal.image} alt={meal.name} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center">
                        <Sparkles className="w-8 h-8 text-white opacity-50" />
                    </div>
                )}
                
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-2.5">
                    <h3 className="text-white font-bold text-sm leading-tight line-clamp-2 drop-shadow-md">{meal.name}</h3>
                </div>
            </div>

            {/* Info Footer - Compact */}
            <div className="p-2.5 flex flex-col gap-2 flex-grow justify-between">
                {meal.author && (
                    <div className="flex items-center gap-1.5 cursor-pointer" onClick={handleAuthorClick}>
                        <img src={meal.author.avatar_url || "https://placehold.co/40x40"} alt="author" className="w-5 h-5 rounded-full object-cover" />
                        <span className="text-[11px] font-medium text-gray-600 dark:text-gray-300 truncate">
                            {meal.author.user_nickname}
                        </span>
                    </div>
                )}

                <div className="flex justify-between items-center pt-1 border-t border-gray-50 dark:border-gray-700/50">
                    <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                        <div className="flex items-center gap-0.5"><Flame size={10} className="text-orange-500" /> {meal.calories}</div>
                        <div className="flex items-center gap-0.5"><Heart size={10} className="text-red-500" /> {meal.protein}g</div>
                    </div>

                    <button onClick={(e) => { e.stopPropagation(); onRateMeal(meal.id, meal.name, rating === 'liked' ? null : 'liked'); }} disabled={!session} className={`transition-all ${rating === 'liked' ? 'text-green-600' : 'text-gray-300'}`}>
                        <ThumbsUp size={14} fill={rating === 'liked' ? "currentColor" : "none"} />
                    </button>
                </div>
            </div>
        </motion.div>
    );
};

export const CommunityCookbookCard = ({ cookbook, onSelect, onAuthorClick, showEditButton = false, isSaved, onSave, onUnsave, hidePrice = false }: any) => {
    const handleSaveToggle = (e: React.MouseEvent) => { e.stopPropagation(); isSaved ? onUnsave(cookbook.id) : onSave(cookbook); };
    const handleAuthorAreaClick = (e: React.MouseEvent) => { e.stopPropagation(); const safeAuthor = prepareAuthorForClick(cookbook.author); if (safeAuthor) onAuthorClick(safeAuthor); };

    // 🟢 LOGIC FIX: Get correct count
    const count = getRecipeCount(cookbook);

    return (
        <motion.div 
            layout 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            onClick={() => onSelect(cookbook)}
            // 🟢 REMOVED: Fixed width. Now flexible based on parent.
            className="group relative bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col cursor-pointer h-full"
        >
            <div className="relative aspect-square w-full overflow-hidden bg-gray-100">
                {cookbook.cover_image_url ? (
                    <img src={cookbook.cover_image_url} alt={cookbook.name} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center">
                        <BookOpen className="w-8 h-8 text-white opacity-50" />
                    </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-2.5">
                    <h3 className="text-white font-bold text-sm leading-tight line-clamp-2 drop-shadow-md">{cookbook.name}</h3>
                </div>
                
                {!showEditButton && (
                    <button onClick={handleSaveToggle} className="absolute top-2 right-2 p-1.5 bg-black/40 backdrop-blur rounded-full text-white hover:bg-emerald-500 transition-colors">
                        <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                )}

                {showEditButton && (
                    <Link href={`/cookbook/edit?id=${cookbook.id}`} onClick={(e) => e.stopPropagation()} className="absolute top-2 right-2 p-1.5 bg-white/90 backdrop-blur rounded-full text-gray-600 hover:text-purple-600 shadow-sm">
                        <Pencil size={14} />
                    </Link>
                )}           
            </div>

            <div className="p-2.5 flex flex-col gap-2 flex-grow justify-between">
                {cookbook.author && (
                    <div onClick={handleAuthorAreaClick} className="flex items-center gap-1.5 cursor-pointer group/author">
                        <img src={cookbook.author.avatar_url || "https://placehold.co/40x40"} alt="author" className="w-5 h-5 rounded-full object-cover" />
                        <span className="text-[11px] font-medium text-gray-600 dark:text-gray-300 truncate">
                            {cookbook.author.user_nickname}
                        </span>
                    </div>
                )}

                <div className="flex justify-between items-center pt-1 border-t border-gray-50 dark:border-gray-700/50 text-[11px] text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                        <Book size={12} className="text-purple-500" /> 
                        <span className="font-semibold dark:text-gray-300">{count}</span> Recipes
                    </div>

                    {!hidePrice && (
                        <div className="flex items-center gap-0.5">
                            {cookbook.price > 0 ? (
                                <>
                                    <DollarSign size={12} className="text-emerald-500" /> 
                                    <span className="font-semibold dark:text-gray-300">${cookbook.price}</span>
                                </>
                            ) : (
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Free</span>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

// ... Keep FollowingUserCard, RequestCard, FeaturedCreatorCard unchanged ...
export const FollowingUserCard = ({ user, onAuthorClick }: any) => (
    <div onClick={() => onAuthorClick(user)} className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer group">
        <div className="relative">
            <img src={user.avatar_url || "https://placehold.co/64x64"} className="w-14 h-14 rounded-full object-cover border-2 border-transparent group-hover:border-emerald-500 transition-all" />
        </div>
        <span className="text-[10px] font-medium text-gray-700 dark:text-gray-300 truncate w-16 text-center">{user.user_nickname}</span>
    </div>
);

export const RequestCard = ({ request, onAction }: any) => (
    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
            <img src={request.avatar_url || 'https://placehold.co/40x40'} className="w-8 h-8 rounded-full" />
            <div className="text-xs">
                <span className="font-bold block dark:text-gray-100">{request.nickname}</span>
                <span className="text-gray-500">Requesting to follow</span>
            </div>
        </div>
        <div className="flex gap-2">
            <button onClick={() => onAction('accept', request)} className="px-3 py-1 text-xs font-bold bg-emerald-500 text-white rounded-lg">Accept</button>
            <button onClick={() => onAction('reject', request)} className="px-3 py-1 text-xs font-bold bg-gray-100 text-gray-600 rounded-lg">No</button>
        </div>
    </motion.div>
);

export const FeaturedCreatorCard = ({ creator, onAuthorClick }: any) => {
    return (
        <motion.div onClick={() => onAuthorClick(creator)} className="w-32 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 p-3 flex flex-col items-center gap-2 cursor-pointer relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-r from-emerald-100 to-teal-100" />
            <div className="relative mt-2">
                <img src={creator.avatar_url} className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm" />
                {creator.is_verified && <div className="absolute bottom-0 right-0 bg-white rounded-full"><CheckCircle size={12} className="text-blue-500 fill-white" /></div>}
            </div>
            <div className="text-center w-full">
                <h4 className="font-bold text-xs text-gray-800 truncate">{creator.user_nickname}</h4>
            </div>
        </motion.div>
    );
};