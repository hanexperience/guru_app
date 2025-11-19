"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Users, Heart, Book } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CookbookTabs({ onOpenManager }: { onOpenManager: () => void }) {
  const pathname = usePathname();

  // Determine the current view
  const isPersonalPage = pathname.startsWith('/cookbook/personal');
  const isCommunityOrFollowing = pathname.startsWith('/cookbook/community') || pathname.startsWith('/cookbook/following');

  // Helper to determine the active state for styling
  const isPathActive = (path: string) => {
    return pathname.startsWith(path);
  };
  
  // Dynamically build the container classes based on the current page
  let containerClasses = "p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl items-center gap-1 shadow-inner overflow-x-auto mb-6";
  
  if (isPersonalPage) {
    // Personal Page: Always visible. Uses flex, centers the button on mobile.
    containerClasses += " flex justify-center sm:justify-start";
  } else if (isCommunityOrFollowing) {
    // Community/Following: Hidden on mobile, visible on desktop.
    containerClasses += " hidden sm:flex";
  } else {
    // If we're on a detail page or an unknown path, hide this component.
    return null; 
  }

  return (
    <div className={containerClasses}>
      
      {/* --- MAIN TABS ---
        These tabs are now visible if the outer container is visible (i.e., on personal page, or on desktop).
        We keep 'hidden sm:flex' for the Personal page only, to hide the tabs part on mobile *within* the always-visible container, ensuring only the button shows.
      */}
      <div className="hidden sm:flex items-center gap-1">
        
        {/* My Cookbook Tab */}
        <Link 
          href="/cookbook/personal" 
          id="tour-target-personal"
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isPathActive('/cookbook/personal') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
        >
          <BookOpen size={16} />
          <span>My Cookbook</span>
        </Link>
        
        {/* Discover Tab */}
        <Link 
          href="/cookbook/community" 
          id="tour-target-community"
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isPathActive('/cookbook/community') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
        >
          <Users size={16} />
          <span>Discover</span>
        </Link>

        {/* Following Tab */}
        <Link 
          href="/cookbook/following" 
          id="tour-target-following"
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${isPathActive('/cookbook/following') ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}
        >
          <Heart size={16} />
          <span>Following</span>
        </Link>
      </div>

      {/* Spacer: Only visible and growing on screens >= sm */}
      <div className="hidden sm:block flex-grow h-full min-w-[24px]"></div>
      
      {/* --- CREATE COOKBOOKS BUTTON: Only visible on the personal page --- */}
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