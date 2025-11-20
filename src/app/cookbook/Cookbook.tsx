// /app/cookbook/Cookbook.tsx

"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Users, Heart, Book, ArrowLeft, Plus } from 'lucide-react'; // Added Plus icon
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import CreateRecipeModal from '../components/CreateRecipeModal'; 
import CookbookManagerModal from './components/CookbookManagerModal';
import { useCookbookData } from './CookbookContext'; 
import { useSupabase } from '@/app/supabase-provider'; // Import supabase provider hook or client

// --- 1. IMPORT YOUR REAL CARDS HERE ---
import { 
  CookbookCard, 
  CommunityCookbookCard, 
  FollowingUserCard, 
  RequestCard, 
  FeaturedCreatorCard 
} from './components/CookbookCards';

// --- INTERFACES ---
interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; is_published?: boolean; author: { id: string; user_id: string; user_nickname: string; avatar_url: string; isVerified?: boolean; }; }
interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: { id: string; user_nickname: string; avatar_url: string; }; is_public?: boolean; }

// --- HEADER COMPONENT (UPDATED) ---
const CookbookHeader = ({ currentTitle, activeView }: { currentTitle: string; activeView: 'personal' | 'community' | 'following' | 'cookbookDetail' | 'author'; }) => {
    const { isCreator, fetchAllCookbookData, userBigIntId } = useCookbookData();
    const [isCookbookManagerOpen, setIsCookbookManagerOpen] = useState(false);
    const [isCreateRecipeOpen, setIsCreateRecipeOpen] = useState(false); // State for recipe modal
    const { supabase } = useSupabase(); // Get Supabase client
    const [session, setSession] = useState<any>(null); // Store session

    const pathname = usePathname();
    const isDetailView = pathname.includes('/cookbook/view');
    const isAuthorView = pathname.includes('/user');
    
    const router = useRouter();
    const handleBack = () => router.back(); 

    // Fetch session so we can pass it to CreateRecipeModal
    useEffect(() => {
        const getSession = async () => {
            const { data } = await supabase.auth.getSession();
            setSession(data.session);
        };
        getSession();
    }, [supabase]);

    return (
        <>
            <motion.div key={currentTitle} initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-end mb-1">
                <div>
                    {(isDetailView || isAuthorView) && (
                        <button onClick={handleBack} className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white mb-2">
                            <ArrowLeft size={16} /> Back
                        </button>
                    )}
                    <h2 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-green-500 to-teal-500 bg-clip-text text-transparent">
                        {currentTitle}
                    </h2>
                </div>
                
                {/* NEW: Create Recipe Button (Visible in Personal View for everyone) */}
                {activeView === 'personal' && (
                     <button
                        onClick={() => setIsCreateRecipeOpen(true)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 shadow-lg transition-all text-sm"
                    >
                        <Plus size={18} />
                        <span className="hidden sm:inline">New Recipe</span>
                    </button>
                )}
            </motion.div>

            {activeView !== 'cookbookDetail' && activeView !== 'author' && (
                <div className="p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center gap-2 shadow-inner overflow-x-auto">
                    <Link href="/cookbook/personal" id="tour-target-personal" className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'personal' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}>
                        <BookOpen size={16} />
                        <span className="hidden sm:inline">My Cookbook</span>
                    </Link>
                    <Link href="/cookbook/community" id="tour-target-community" className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'community' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}>
                        <Users size={16} />
                        <span className="hidden sm:inline">Discover</span>
                    </Link>
                    <Link href="/cookbook/following" id="tour-target-following" className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'following' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}>
                        <Heart size={16} />
                        <span className="hidden sm:inline">Following</span>
                    </Link>
                    <div className="flex-grow h-full min-w-[24px]"></div>
                    {isCreator && (
                        <motion.button
                            id="tour-target-create-cookbook"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setIsCookbookManagerOpen(true)}
                            className="px-3 sm:px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 flex-shrink-0"
                        >
                            <Book size={16} />
                            <span className="hidden md:inline">My Cookbooks</span>
                        </motion.button>
                    )}
                </div>
            )}
            
            {/* Modal for Creators to manage cookbooks */}
            <AnimatePresence>
                {isCookbookManagerOpen && (
                    <CookbookManagerModal
                        isOpen={isCookbookManagerOpen}
                        onClose={() => setIsCookbookManagerOpen(false)}
                        onDataRefresh={fetchAllCookbookData}
                        userBigIntId={userBigIntId}
                    />
                )}
            </AnimatePresence>

            {/* NEW: Modal for Creating Recipes (For EVERYONE) */}
            {isCreateRecipeOpen && (
                <CreateRecipeModal 
                    isOpen={isCreateRecipeOpen} 
                    onClose={() => setIsCreateRecipeOpen(false)} 
                    session={session} // Pass the session so search works!
                    onRecipeCreated={() => {
                        fetchAllCookbookData();
                        setIsCreateRecipeOpen(false);
                    }} 
                    isCreator={isCreator} // Pass creator status logic
                />
            )}
        </>
    );
};

// ... [Keep RecipeList and CookbookList exactly as they were] ...
const RecipeList = ({ meals, mealRatings, onRateMeal, onShareMeal, session, onDeleteRecipe }: any) => {
    const router = useRouter();
    const { followingUsers, isFollowLoading, onAuthorClick } = useCookbookData();
    const followingIds = new Set(followingUsers.map(u => u.user_id));
    
    if (meals.length === 0) {
        return (
            <div className="flex flex-col items-center text-center py-10 px-4">
                <h3 className="mt-4 text-lg font-medium text-gray-800 dark:text-white">No Recipes Found</h3>
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    {onDeleteRecipe ? 'Start by creating a new recipe.' : 'No recipes to show in this list.'}
                </p>
            </div>
        );
    }
    
    return (
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {meals.map((meal: Meal) => (
                <CookbookCard 
                    key={meal.id} 
                    meal={meal} 
                    onSelectMeal={(m: Meal) => router.push(`/recipe?id=${m.id}`)}
                    session={session} 
                    rating={mealRatings[meal.id] || null} 
                    onRateMeal={onRateMeal} 
                    currentUserId={session?.user?.id} 
                    onAuthorClick={onAuthorClick} 
                    isFollowLoading={isFollowLoading} 
                    onShareMeal={onShareMeal} 
                    isFollowing={meal.author?.id ? followingIds.has(meal.author.id) : false}
                    onDelete={onDeleteRecipe} 
                />
            ))}
        </motion.div>
    );
};

const CookbookList = ({ cookbooks, showEditButton }: any) => {
    const router = useRouter();
    const { savedCookbookIds, handleSaveCookbook, handleUnsaveCookbook, onAuthorClick } = useCookbookData();
    
    if (cookbooks.length === 0) {
        return <p className="text-gray-500 dark:text-gray-400">No cookbooks to display.</p>;
    }
    
    return (
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {cookbooks.map((cookbook: CookbookType) => (
                <CommunityCookbookCard 
                    key={cookbook.id}
                    cookbook={cookbook} 
                    onSelect={() => router.push(`/cookbook/view?id=${cookbook.id}`)}
                    onAuthorClick={() => router.push(`/user?id=${cookbook.author.user_id || cookbook.author.id}`)} 
                    showEditButton={showEditButton}
                    isSaved={savedCookbookIds.has(cookbook.id)}
                    onSave={handleSaveCookbook}
                    onUnsave={handleUnsaveCookbook}
                />
            ))}
        </motion.div>
    );
};

const Cookbook = {
    Header: CookbookHeader,
    RecipeList: RecipeList,
    CookbookList: CookbookList,
    CookbookCard, 
    CommunityCookbookCard,
    FollowingUserCard,
    RequestCard,
    FeaturedCreatorCard,
    CreateRecipeModal, 
};

export default Cookbook;