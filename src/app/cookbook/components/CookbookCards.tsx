"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Flame, Heart, Trash2, Share2, ThumbsUp, ThumbsDown, BookOpen, Bookmark, Pencil, Book, DollarSign, CheckCircle } from 'lucide-react';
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
}

export interface CookbookType { 
    id: string; 
    name: string; 
    description: string; 
    cover_image_url?: string; 
    price: number; 
    recipe_count: number; 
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
    return {
        ...author,
        id: author.user_id || author.id 
    };
};

// --- Components ---

// 1. ADD onEditMeal to the destructured props here
export const CookbookCard = ({ meal, onSelectMeal, session, rating, onRateMeal, currentUserId, onAuthorClick, isFollowLoading, onShareMeal, onDelete, onEditMeal }: any) => {
    
    const handleAuthorClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        const safeAuthor = prepareAuthorForClick(meal.author);
        if (safeAuthor) onAuthorClick(safeAuthor);
    };

    return (
        <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} whileHover={{ y: -8 }} onClick={() => onSelectMeal(meal)}
            className="group relative bg-white dark:bg-gray-800 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col cursor-pointer">
            <div className="relative h-48 overflow-hidden">
                {meal.is_public === false && (
                    <div className="absolute top-3 left-3 px-2 py-1 bg-gray-800/70 backdrop-blur-sm rounded-full text-white text-xs font-semibold z-10">
                        Private
                    </div>
                )}
                {meal.image ? (
                    <img src={meal.image} alt={meal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center">
                        <Sparkles className="w-12 h-12 text-white opacity-50" />
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4"><h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{meal.name}</h3></div>
            </div>
            <div className="p-4 space-y-3 flex-grow flex flex-col">
                {meal.author && (
                    <div className="flex items-center justify-between border-b dark:border-gray-700 pb-3 mb-2">
                        <div className="flex items-center gap-3 cursor-pointer group/author" onClick={handleAuthorClick}>
                            <div className="relative">
                                <img src={meal.author.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={meal.author.user_nickname} className="w-10 h-10 rounded-full object-cover" />
                            </div>
                            <div><span className="text-sm font-semibold text-gray-700 dark:text-gray-200 group-hover/author:text-purple-600 transition-colors">{meal.author.user_nickname}</span></div>
                        </div>
                    </div>
                )}
                <div className="flex justify-between items-center flex-grow text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex items-center gap-2"><Flame size={16} className="text-orange-500" /> <span className="font-semibold dark:text-gray-300">{meal.calories}</span><span className="text-xs">kcal</span></div>
                    <div className="flex items-center gap-2"><Heart size={16} className="text-red-500" /> <span className="font-semibold dark:text-gray-300">{meal.protein}g</span><span className="text-xs">protein</span></div>
                </div>
                <div className="border-t border-gray-100 dark:border-gray-700 pt-3 flex justify-end items-center gap-2">
                    
                    {/* --- NEW EDIT BUTTON --- */}
                    {onEditMeal && (
                         <motion.button 
                            whileTap={{ scale: 0.9 }} 
                            whileHover={{ scale: 1.1 }} 
                            onClick={(e) => { e.stopPropagation(); onEditMeal(meal); }} 
                            className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-amber-100 dark:hover:bg-amber-900/50 hover:text-amber-600 dark:hover:text-amber-400 transition-all"
                            title="Edit Recipe"
                        >
                            <Pencil size={16} />
                        </motion.button>
                    )}

                    {onDelete && (
                         <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); onDelete(meal.id, meal.name); }} className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-red-100 dark:hover:bg-red-900/50 hover:text-red-600 dark:hover:text-red-400 transition-all"><Trash2 size={16} /></motion.button>
                    )}
                    <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); onShareMeal(meal); }} className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-blue-100 dark:hover:bg-blue-900/50 hover:text-blue-600 dark:hover:text-blue-400 transition-all"><Share2 size={16} /></motion.button>
                    <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); onRateMeal(meal.id, meal.name, rating === 'liked' ? null : 'liked'); }} disabled={!session} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${rating === 'liked' ? 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-green-100 dark:hover:bg-green-900/50'}`}><ThumbsUp size={16} /></motion.button>
                    <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); onRateMeal(meal.id, meal.name, rating === 'disliked' ? null : 'disliked'); }} disabled={!session} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${rating === 'disliked' ? 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-red-100 dark:hover:bg-red-900/50'}`}><ThumbsDown size={16} /></motion.button>
                </div>
            </div>
        </motion.div>
    );
};

// ... [Keep CommunityCookbookCard, FollowingUserCard, RequestCard, FeaturedCreatorCard unchanged] ...
export const CommunityCookbookCard = ({ cookbook, onSelect, onAuthorClick, showEditButton = false, isSaved, onSave, onUnsave }: any) => {
    const handleSaveToggle = (e: React.MouseEvent) => { e.stopPropagation(); isSaved ? onUnsave(cookbook.id) : onSave(cookbook); };
    const handleAuthorAreaClick = (e: React.MouseEvent) => { e.stopPropagation(); const safeAuthor = prepareAuthorForClick(cookbook.author); if (safeAuthor) onAuthorClick(safeAuthor); };

    return (
        <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} whileHover={{ y: -8 }} onClick={() => onSelect(cookbook)}
            className="group relative bg-white dark:bg-gray-800 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col cursor-pointer">
            <div className="relative h-48 overflow-hidden">
                {cookbook.cover_image_url ? (
                    <img src={cookbook.cover_image_url} alt={cookbook.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center">
                        <BookOpen className="w-12 h-12 text-white opacity-50" />
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4"><h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{cookbook.name}</h3></div>
                {!showEditButton && (<button onClick={handleSaveToggle} className="absolute top-3 right-3 p-2 bg-black/40 backdrop-blur-sm rounded-full text-white hover:bg-black/60 transition-colors" aria-label="Save cookbook"><Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} /></button>)}
                {showEditButton && (
                    <Link 
                        href={`/cookbook/edit?id=${cookbook.id}`} 
                        onClick={(e) => e.stopPropagation()} 
                        className="absolute top-3 left-3 bg-white/80 backdrop-blur-sm text-gray-800 p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white" 
                        aria-label="Edit Cookbook"
                    >
                        <Pencil size={16} />
                    </Link>
                )}           
            </div>
            <div className="p-4 space-y-3 flex-grow flex flex-col">
                {cookbook.author && (
                    <div onClick={handleAuthorAreaClick} className="flex items-center gap-3 border-b dark:border-gray-700 pb-3 mb-2 cursor-pointer group/author">
                        <img src={cookbook.author.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={cookbook.author.user_nickname} className="w-10 h-10 rounded-full object-cover" />
                        <div><span className="text-sm font-semibold text-gray-700 dark:text-gray-200 group-hover/author:text-purple-600 transition-colors">{cookbook.author.user_nickname}</span></div>
                    </div>
                )}
                <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-400 flex-grow">
                    <div className="flex items-center gap-2"><Book size={16} className="text-purple-500" /> <span className="font-semibold dark:text-gray-300">{cookbook.recipe_count || 0}</span> Recipes</div>
                    <div className="flex items-center gap-2"><DollarSign size={16} className="text-green-500" /> <span className="font-semibold dark:text-gray-300">{cookbook.price > 0 ? `$${cookbook.price}` : 'Free'}</span></div>
                </div>
            </div>
        </motion.div>
    );
};

export const FollowingUserCard = ({ user, onAuthorClick }: any) => (
    <motion.div layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} onClick={() => onAuthorClick(user)}
        className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
        <div className="flex items-center gap-4">
            <img src={user.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={user.user_nickname} className="w-12 h-12 rounded-full object-cover"/>
            <div>
                <h4 className="font-bold text-gray-800 dark:text-gray-100">{user.user_nickname}</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-1">{user.bio || 'No bio available.'}</p>
            </div>
        </div>
        <span className="text-sm text-gray-400">&rarr;</span>
    </motion.div>
);

export const RequestCard = ({ request, onAction }: any) => (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-3">
            <img src={request.avatar_url || 'https://placehold.co/40x40/cccccc/ffffff?text=U'} alt={request.nickname} className="w-10 h-10 rounded-full" />
            <div>
                <span className="font-semibold dark:text-gray-100">{request.nickname}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400"> sent you a Foodie request.</span>
            </div>
        </div>
        <div className="flex gap-2">
            <button onClick={() => onAction('accept', request)} className="px-3 py-1 text-sm font-semibold bg-emerald-500 text-white rounded-md hover:bg-emerald-600">Accept</button>
            <button onClick={() => onAction('reject', request)} className="px-3 py-1 text-sm font-semibold bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300">Decline</button>
        </div>
    </motion.div>
);

export const FeaturedCreatorCard = ({ creator, onAuthorClick }: any) => {
    return (
        <motion.div
            onClick={() => onAuthorClick(creator)}
            className="flex-shrink-0 w-32 flex flex-col items-center gap-2 cursor-pointer group"
            whileHover={{ scale: 1.05 }}
            layout
        >
            <img 
                src={creator.avatar_url || "https://placehold.co/100x100/cccccc/ffffff?text=U"}
                alt={creator.user_nickname}
                className="w-24 h-24 rounded-full object-cover shadow-lg transition-all duration-300 group-hover:shadow-xl"
            />
            <div className="text-center">
                <h4 className="font-semibold text-sm text-gray-800 dark:text-gray-100 group-hover:text-purple-600 transition-colors truncate w-full">{creator.user_nickname}</h4>
                {creator.is_verified && <CheckCircle size={14} className="text-blue-500 inline-block" />}
            </div>
        </motion.div>
    );
};