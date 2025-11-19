// /app/cookbook/Cookbook.tsx (Major Update/Refactor)

"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Users, Bookmark, Heart, Search, Plus, Trash2, Sparkles, Pencil, ArrowLeft, Book, DollarSign, CheckCircle, Flame, Clock, ThumbsUp, ThumbsDown, UserPlus, UserCheck, Share2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import CreateRecipeModal from '../components/CreateRecipeModal'; 
import CustomLoader from '../components/CustomLoader'; 
import { useCookbookData } from './CookbookContext'; 

// --- INTERFACES & PROPS ---
interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; is_published?: boolean; author: { id: string; user_id: string; user_nickname: string; avatar_url: string; isVerified?: boolean; }; }
interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: { id: string; user_nickname: string; avatar_url: string; }; is_public?: boolean; }
interface User { id: string; user_id: string; user_nickname: string; avatar_url: string; bio?: string; is_verified?: boolean; }
interface CookbookCardProps { meal: Meal; onSelectMeal: (meal: Meal) => void; session: any; rating: any; onRateMeal: (id: string, name: string, rating: any) => void; currentUserId: string | null; onAuthorClick: (author: any) => void; isFollowLoading: boolean; onShareMeal: (meal: Meal) => void; onDelete?: (id: string, name: string) => void; isFollowing: boolean; }
interface CommunityCookbookCardProps { cookbook: CookbookType; onSelect: (cookbook: CookbookType) => void; onAuthorClick: (author: any) => void; showEditButton: boolean; isSaved: boolean; onSave: (cookbook: CookbookType) => void; onUnsave: (id: string) => void; }
interface FollowingUserCardProps { user: User; onAuthorClick: (user: User) => void; }
interface RequestCardProps { request: any; onAction: (action: 'request' | 'accept' | 'reject' | 'remove', user: any) => void; }
interface FeaturedCreatorCardProps { creator: User; onAuthorClick: (creator: User) => void; }


// --- ACTUAL CHILD COMPONENT DEFINITIONS (The missing components must be defined here) ---

// 1. CookbookCard Definition
const CookbookCard: React.FC<CookbookCardProps> = ({ meal, onSelectMeal, session, rating, onRateMeal, currentUserId, onAuthorClick, isFollowLoading, onShareMeal, onDelete, isFollowing }) => {
    // --- PLACE YOUR FULL COOKBOOKCARD IMPLEMENTATION HERE ---
    return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-lg hover:shadow-xl transition-shadow cursor-pointer border border-gray-100 dark:border-gray-700">
             <h4 className="font-bold text-lg">{meal.name}</h4>
             <p className="text-sm text-gray-500">Placeholder Card</p>
             <button onClick={() => onDelete && onDelete(meal.id, meal.name)} disabled={!onDelete}>
                <Trash2 size={16} />
             </button>
        </div>
    );
};

// 2. CommunityCookbookCard Definition
const CommunityCookbookCard: React.FC<CommunityCookbookCardProps> = ({ cookbook, onSelect, onAuthorClick, showEditButton = false, isSaved, onSave, onUnsave }) => {
    // --- PLACE YOUR FULL COMMUNITYCOOKBOOKCARD IMPLEMENTATION HERE ---
    return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700">
             <h4 className="font-bold text-lg">{cookbook.name}</h4>
             <p className="text-sm text-gray-500">Community Cookbook Placeholder</p>
             <button onClick={() => isSaved ? onUnsave(cookbook.id) : onSave(cookbook)}>
                {isSaved ? <Bookmark fill="currentColor" size={16} /> : <Bookmark size={16} />}
             </button>
        </div>
    );
};

// 3. FollowingUserCard Definition
const FollowingUserCard: React.FC<FollowingUserCardProps> = ({ user, onAuthorClick }) => {
    // --- PLACE YOUR FULL FOLLOWINGUSERCARD IMPLEMENTATION HERE ---
    return (
        <div className="flex items-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <span className="font-medium">{user.user_nickname}</span>
        </div>
    );
};

// 4. RequestCard Definition
const RequestCard: React.FC<RequestCardProps> = ({ request, onAction }) => {
    // --- PLACE YOUR FULL REQUESTCARD IMPLEMENTATION HERE ---
    return (
        <div className="flex justify-between items-center p-4 border rounded-lg">
            <span className="font-medium">Request from {request.requester_nickname}</span>
        </div>
    );
};

// 5. FeaturedCreatorCard Definition
const FeaturedCreatorCard: React.FC<FeaturedCreatorCardProps> = ({ creator, onAuthorClick }) => {
    // --- PLACE YOUR FULL FEATUREDCREATORCARD IMPLEMENTATION HERE ---
    return (
        <div className="flex flex-col items-center min-w-[120px] max-w-[120px]">
             <span className="text-sm font-medium">{creator.user_nickname}</span>
        </div>
    );
};

// Assuming CookbookManagerModal is defined and imported from '../components/CookbookManagerModal'

// --- REUSABLE COMPONENTS FOR NEW STRUCTURE ---

// 1. Header component to handle title and main navigation tabs
const CookbookHeader = ({ currentTitle, activeView }: { currentTitle: string; activeView: 'personal' | 'community' | 'following' | 'cookbookDetail' | 'author'; }) => {
    const { isCreator, fetchAllCookbookData, userBigIntId } = useCookbookData();
    const [isCookbookManagerOpen, setIsCookbookManagerOpen] = useState(false);
    
    const pathname = usePathname();
    const isDetailView = pathname.includes('/cookbook/detail/');
    const isAuthorView = pathname.includes('/cookbook/author/');
    
    const router = useRouter();
    const handleBack = () => router.back(); 

    return (
        <>
            <motion.div key={currentTitle} initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
                {(isDetailView || isAuthorView) && (
                    <button onClick={handleBack} className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white mb-2">
                        <ArrowLeft size={16} /> Back
                    </button>
                )}
                <h2 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-green-500 to-teal-500 bg-clip-text text-transparent mb-1">
                    {currentTitle}
                </h2>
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
                            className="px-3 sm:px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 flex-shrink-0"
                        >
                            <Book size={16} />
                            <span className="hidden md:inline">My Cookbooks</span>
                        </motion.button>
                    )}
                </div>
            )}
            
            <AnimatePresence>
                {isCookbookManagerOpen && (
                    <CookbookManagerModal
                        isOpen={isCookbookManagerOpen}
                      
                        onDataRefresh={fetchAllCookbookData}
                        userBigIntId={userBigIntId}
                    />
                )}
            </AnimatePresence>
        </>
    );
};


// 2. RecipeList component
const RecipeList = ({ meals, mealRatings, onRateMeal, onShareMeal, session, onDeleteRecipe }: any) => {
    const router = useRouter();
    const { followingUsers, isFollowLoading, onAuthorClick } = useCookbookData();
    const followingList = useMemo(() => new Set(followingUsers.map(u => u.user_id)), [followingUsers]);
    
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
                    isFollowing={meal.author?.id ? followingList.has(meal.author.id) : false}
                    onDelete={onDeleteRecipe} // Only passed for My Saved Recipes
                />
            ))}
        </motion.div>
    );
};

// FIND THIS COMPONENT: CookbookList
const CookbookList = ({ cookbooks, showEditButton }: any) => {
    const router = useRouter(); // <--- 1. Initialize Router
    const { savedCookbookIds, handleSaveCookbook, handleUnsaveCookbook, onAuthorClick } = useCookbookData();
    
    if (cookbooks.length === 0) {
        return <p className="text-gray-500 dark:text-gray-400">No cookbooks to display.</p>;
    }
    
    return (
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {cookbooks.map((cookbook: CookbookType) => (
                // 2. REMOVED THE <Link> WRAPPER COMPLETELY
                <CommunityCookbookCard 
                    key={cookbook.id}
                    cookbook={cookbook} 
                    // 3. Handle Navigation manually here
                    onSelect={() => router.push(`/cookbook/detail/${cookbook.id}`)} 
                    
                    // 4. FIX THE AUTHOR CLICK (Use user_id, fallback to id if needed)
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
    
    CookbookCard: CookbookCard, 
    CommunityCookbookCard: CommunityCookbookCard,
    FollowingUserCard: FollowingUserCard,
    RequestCard: RequestCard,
    FeaturedCreatorCard: FeaturedCreatorCard,
    
    CreateRecipeModal, 
    // Add CookbookManagerModal here if you need to access it outside
    // CookbookManagerModal: CookbookManagerModal
};

export default Cookbook;