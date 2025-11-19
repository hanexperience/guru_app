"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Users, Heart, Book } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CookbookTabs({ onOpenManager }: { onOpenManager: () => void }) {
  const pathname = usePathname();

  const isActive = (path: string) => {
    if (path === '/cookbook' && pathname === '/cookbook') return true;
    if (path !== '/cookbook' && pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <div className="p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center gap-1 shadow-inner overflow-x-auto mb-6">
      <Link 
        href="/cookbook" 
        id="tour-target-personal"
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isActive('/cookbook') && !isActive('/cookbook/community') && !isActive('/cookbook/following') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
      >
        <BookOpen size={16} />
        <span className="hidden sm:inline">My Cookbook</span>
      </Link>
      
      <Link 
        href="/cookbook/community" 
        id="tour-target-community"
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isActive('/cookbook/community') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
      >
        <Users size={16} />
        <span className="hidden sm:inline">Discover</span>
      </Link>

      <Link 
        href="/cookbook/following" 
        id="tour-target-following"
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isActive('/cookbook/following') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
      >
        <Heart size={16} />
        <span className="hidden sm:inline">Following</span>
      </Link>

      <div className="flex-grow h-full min-w-[24px]"></div>
      
        <motion.button
        id="tour-target-create-cookbook"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onOpenManager}
        className="px-3 sm:px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 flex-shrink-0"
      >
        <Book size={16} />
        {/* Changed from 'hidden md:inline' to 'inline' (or just remove the class) */}
        <span className="inline">Create Cookbooks</span>
      </motion.button>
    </div>
  );
}