// /app/components/CommunityCookbookCard.tsx

"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Bookmark, Pencil, Book, DollarSign } from 'lucide-react';
import Link from 'next/link';

export default function CommunityCookbookCard({ cookbook, onSelect, onAuthorClick, showEditButton = false, isSaved, onSave, onUnsave }) {
    const handleSaveToggle = (e) => { e.stopPropagation(); isSaved ? onUnsave(cookbook.id) : onSave(cookbook); };
    const handleAuthorAreaClick = (e) => { e.stopPropagation(); if (cookbook.author && onAuthorClick) onAuthorClick(cookbook.author); };

    return (
        <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -8 }} onClick={() => onSelect(cookbook)}
            className="group relative bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col cursor-pointer border">
            <div className="relative h-40 overflow-hidden">
                <img src={cookbook.cover_image_url || 'https://placehold.co/600x400/eeeeee/ffffff?text=No+Image'} alt={cookbook.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-3"><h3 className="text-white font-bold text-md leading-tight drop-shadow-md truncate">{cookbook.name}</h3></div>
                
                {!showEditButton && (
                    <button onClick={handleSaveToggle} className="absolute top-2 right-2 p-2 bg-black/40 backdrop-blur-sm rounded-full text-white hover:bg-black/60 transition-colors" aria-label="Save cookbook">
                        <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                )}
                {showEditButton && (
                    <Link href={`/creator/cookbooks/edit?id=${cookbook.id}`} onClick={(e) => e.stopPropagation()} className="absolute top-2 right-2 bg-white/80 backdrop-blur-sm text-emerald-500 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white" aria-label="Edit Cookbook">
                        <Pencil size={14} />
                    </Link>
                )}
            </div>
            <div className="p-4 space-y-3 flex-grow flex flex-col">
                {cookbook.author && (
                    <div onClick={handleAuthorAreaClick} className="flex items-center gap-3 cursor-pointer group/author">
                        <img src={cookbook.author.avatar_url || "..."} alt={cookbook.author.user_nickname} className="w-8 h-8 rounded-full object-cover" />
                        <div><span className="text-xs font-semibold text-gray-600 group-hover/author:text-purple-600">{cookbook.author.user_nickname}</span></div>
                    </div>
                )}
                 <div className="flex justify-between items-center text-xs text-gray-500 flex-grow pt-2 border-t">
                    <div className="flex items-center gap-1.5"><Book size={14} className="text-purple-500" /> <span className="font-semibold">{cookbook.recipe_count || 0}</span> Recipes</div>
                    <div className="flex items-center gap-1.5"><DollarSign size={14} className="text-green-500" /> <span className="font-semibold">{cookbook.price > 0 ? `$${cookbook.price}` : 'Free'}</span></div>
                </div>
            </div>
        </motion.div>
    );
};