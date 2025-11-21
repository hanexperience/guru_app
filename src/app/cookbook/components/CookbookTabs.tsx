// app/cookbook/components/CookbookTabs.tsx

"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Users, Heart, Book } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CookbookTabs({ onOpenManager }: { onOpenManager: () => void }) {
  const pathname = usePathname();

  // 1. CHECK: Is this the main personal page? 
  // It is personal if it is EXACTLY '/cookbook' or ends in '/cookbook/'
  const isPersonalPage = pathname === '/cookbook' || pathname === '/cookbook/';
  
  const isCommunityOrFollowing = pathname.startsWith('/cookbook/community') || pathname.startsWith('/cookbook/following');

  // Helper to determine active state
  const isPathActive = (path: string) => {
    if (path === '/cookbook') return isPersonalPage;
    return pathname.startsWith(path);
  };
  
  let containerClasses = "p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl items-center gap-1 shadow-inner overflow-x-auto mb-6";
  
  if (isPersonalPage) {
    containerClasses += " flex justify-center sm:justify-start";
  } else if (isCommunityOrFollowing) {
    containerClasses += " hidden sm:flex";
  } else {
    return null; 
  }

  return (
    <div className={containerClasses}>
      <div className="hidden sm:flex items-center gap-1">
        
        {/* 2. UPDATE: Link now points to /cookbook */}
        <Link 
          href="/cookbook" 
          id="tour-target-personal"
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isPathActive('/cookbook') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
        >
          <BookOpen size={16} />
          <span>My Cookbook</span>
        </Link>
        
        <Link 
          href="/cookbook/community" 
          id="tour-target-community"
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isPathActive('/cookbook/community') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
        >
          <Users size={16} />
          <span>Discover</span>
        </Link>

        <Link 
          href="/cookbook/following" 
          id="tour-target-following"
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isPathActive('/cookbook/following') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
        >
          <Heart size={16} />
          <span>Following</span>
        </Link>
      </div>

      <div className="hidden sm:block flex-grow h-full min-w-[24px]"></div>
      
      {isPersonalPage && (
        <motion.button
          id="tour-target-create-cookbook"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onOpenManager}
          className="px-3 sm:px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 flex-shrink-0"
        >
          <Book size={16} />
          <span className="inline">Create Cookbooks</span> 
        </motion.button>
      )}
    </div>
  );
}