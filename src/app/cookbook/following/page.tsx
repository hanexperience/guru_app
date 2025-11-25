"use client";

import React, { useState, useEffect, Suspense } from 'react'; 
import { supabase } from '@/lib/supabaseClient';
import { RequestCard, CookbookCard } from '../components/CookbookCards';
import CustomLoader from '@/app/components/CustomLoader';
import { useRouter } from 'next/navigation';
import { Search, UserPlus, Users, Bell, ChevronDown } from 'lucide-react'; // 🟢 Added ChevronDown
import { useCookbookData } from '../CookbookContext';
import { motion } from 'framer-motion';

// 🟢 UNIFORM SPACING CONSTANTS
const SCROLL_CONTAINER_CLASSES = "flex overflow-x-auto gap-4 pb-4 snap-x snap-mandatory scrollbar-hide -mx-2 sm:-mx-4 px-4 sm:px-6";

function FollowingContent() {
    const { 
        followingUsers, pendingRequests, followingMeals, 
        handleRelationshipAction, isFollowingLoading, userId, 
        fetchFollowingData, session, onAuthorClick, handleRateMeal, mealRatings 
    } = useCookbookData();
    const router = useRouter();

    // 🟢 PAGINATION STATE
    const [visibleActivityCount, setVisibleActivityCount] = useState(12);

    useEffect(() => {
        fetchFollowingData();
    }, [fetchFollowingData]);

    // Simple search state
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    // Search Logic
    useEffect(() => {
        if(searchTerm.length < 2) { setSearchResults([]); return; }
        setIsSearching(true);
        const timer = setTimeout(async () => {
             const { data } = await supabase.rpc('search_users', { p_search_term: searchTerm });
             setSearchResults(data || []);
             setIsSearching(false);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    if (isFollowingLoading && followingUsers.length === 0) { 
        return <div className="flex justify-center py-20"><CustomLoader size={48} /></div>;
    }

    return (
        <div className="space-y-10 min-h-screen pb-20">
            
            {/* 1. PENDING REQUESTS (Conditional) */}
            {pendingRequests.length > 0 && (
                <motion.div 
                    initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                    className="mx-1 sm:mx-0 bg-orange-50 dark:bg-orange-900/20 p-4 rounded-2xl border border-orange-100 dark:border-orange-900/50"
                >
                    <div className="flex items-center gap-2 mb-3">
                        <Bell size={16} className="text-orange-600 dark:text-orange-400" />
                        <h3 className="font-bold text-orange-800 dark:text-orange-200 text-sm uppercase tracking-wide">Pending Requests</h3>
                    </div>
                    <div className="space-y-2">
                        {pendingRequests.map((req: any) => ( <RequestCard key={req.request_id} request={req} onAction={handleRelationshipAction} /> ))}
                    </div>
                </motion.div>
            )}

            {/* 2. "STORIES" STYLE USER LIST */}
            <div>
                 <div className="flex justify-between items-center mb-4 pl-1">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white">Your Foodies</h3>
                    <button onClick={() => document.getElementById('search-box')?.focus()} className="text-sm text-emerald-600 font-medium flex items-center gap-1 hover:text-emerald-700">
                        <UserPlus size={16} /> Find More
                    </button>
                 </div>
                 
                 <div className={SCROLL_CONTAINER_CLASSES}>
                    {/* Add User Circle */}
                    <div className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer group snap-start" onClick={() => document.getElementById('search-box')?.focus()}>
                        <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 group-hover:border-emerald-500 transition-colors">
                            <UserPlus size={24} className="text-gray-400 dark:text-gray-500 group-hover:text-emerald-500" />
                        </div>
                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 group-hover:text-emerald-600">Add New</span>
                    </div>

                    {/* Following Users */}
                    {followingUsers.map((user: any) => (
                        <div key={user.id} onClick={() => router.push(`/user?id=${user.user_id}`)} className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer group snap-start">
                            <div className="relative">
                                <img src={user.avatar_url || "https://placehold.co/64x64"} className="w-16 h-16 rounded-full object-cover border-2 border-transparent group-hover:border-emerald-500 transition-all shadow-sm" />
                            </div>
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate w-16 text-center group-hover:text-emerald-600 transition-colors">
                                {user.user_nickname}
                            </span>
                        </div>
                    ))}

                    {followingUsers.length === 0 && (
                        <div className="flex items-center text-gray-400 text-sm italic pl-2">
                            You aren't following anyone yet.
                        </div>
                    )}
                 </div>
            </div>

            {/* 3. SEARCH BAR */}
            <div className="relative mx-1 sm:mx-0">
                 <div className="relative">
                    <input 
                        id="search-box"
                        type="text" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search for friends to follow..." 
                        className="w-full pl-12 pr-4 py-4 bg-white dark:bg-gray-800 border-none rounded-2xl shadow-sm focus:ring-2 focus:ring-emerald-500 text-gray-900 dark:text-white placeholder-gray-400"
                    />
                    <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    {isSearching && <div className="absolute right-4 top-1/2 -translate-y-1/2"><CustomLoader size={16} /></div>}
                 </div>

                {/* Search Results Dropdown */}
                {searchResults.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-2 absolute z-20 w-full mt-2 border border-gray-100 dark:border-gray-700 max-h-60 overflow-y-auto">
                        {searchResults.map((user: any) => (
                             <div key={user.user_id} onClick={() => router.push(`/user?id=${user.user_id}`)} className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg flex items-center gap-3 cursor-pointer transition-colors">
                                <img src={user.avatar_url || "https://placehold.co/40x40"} className="w-10 h-10 rounded-full object-cover" />
                                <div>
                                    <span className="font-bold text-gray-800 dark:text-gray-200 block text-sm">{user.user_nickname}</span>
                                    <span className="text-xs text-gray-500">Click to view profile</span>
                                </div>
                             </div>
                        ))}
                    </motion.div>
                )}
            </div>

            {/* 4. ACTIVITY FEED (GRID + PAGINATION) */}
            <div>
                <h3 className="text-xl font-bold mb-6 text-gray-800 dark:text-white pl-1">Latest Activity</h3>
                
                {followingMeals.length > 0 ? (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 px-1 sm:px-0">
                            {/* 🟢 SLICE THE DATA */}
                            {followingMeals.slice(0, visibleActivityCount).map((meal: any) => ( 
                                <div key={meal.id} className="w-full h-full">
                                    <CookbookCard 
                                        meal={meal} 
                                        onSelectMeal={() => router.push(`/recipe?id=${meal.id}`)} 
                                        session={session} 
                                        rating={mealRatings[meal.id] || null} 
                                        onRateMeal={handleRateMeal}
                                        onAuthorClick={onAuthorClick} 
                                        onShareMeal={() => {}}
                                    /> 
                                </div>
                            ))}
                        </div>

                        {/* 🟢 LOAD MORE BUTTON */}
                        {visibleActivityCount < followingMeals.length && (
                            <div className="flex justify-center mt-12">
                                <button 
                                    onClick={() => setVisibleActivityCount(prev => prev + 12)}
                                    className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-sm hover:shadow-md text-gray-700 dark:text-gray-200 font-medium transition-all"
                                >
                                    Load More Activity <ChevronDown size={16} />
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 mx-1 sm:mx-0">
                        <Users size={48} className="text-gray-300 mb-4" />
                        <h4 className="text-lg font-semibold text-gray-600 dark:text-gray-300">Your feed is quiet</h4>
                        <p className="text-gray-400 text-sm mt-1 max-w-xs text-center">Follow creators or friends to see their latest recipes here!</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function FollowingPage() {
    return (
        <Suspense fallback={<div className="flex justify-center py-20"><CustomLoader size={48} /></div>}>
            <FollowingContent />
        </Suspense>
    );
}