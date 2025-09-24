"use client";

import React, { useState } from 'react';
import { 
    BookOpen, Flame, Heart, Clock, Users, Sparkles, Search, ThumbsUp, 
    ThumbsDown, UserPlus, UserCheck, X, CheckCircle, ArrowLeft, Loader2, Eye, Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { API_URL } from '@/lib/config';
import { toggleFollowUser } from '@/lib/userActions';
import UserProfileModal from './UserProfileModal';
import CreateRecipeModal from './CreateRecipeModal';


// --- 1. INTERFACES ---

interface Meal {
    id: string;
    name: string;
    image?: string;
    calories: number;
    protein: number;
    carbs?: number;
    fats?: number;
    instructions?: string[];
    ingredients: { name: string }[];
    cookingTime?: number;
    difficulty?: 'easy' | 'medium' | 'hard';
    author?: {
        id: string;
        nickname: string;
        avatar_url: string;
        bio?: string;
        isVerified?: boolean;
    };
    views?: number;
    likes?: number;
    createdAt?: string;
}

interface CookbookProps {
    myMeals: any[];
    communityMeals: any[];
    followingMeals: any[];
    followingUsers: any[];
    recommendedUsers: any[];
    onOpenCookingModal: (meal: any) => void;
    session: any;
    mealRatings: Record<string, 'liked' | 'disliked'>;
    setMealRatings: React.Dispatch<React.SetStateAction<Record<string, 'liked' | 'disliked'>>>;
    followingList: string[];
    setFollowingList: React.Dispatch<React.SetStateAction<string[]>>;
    onRateMeal: (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => void;
    onFollowToggle: (userId: string) => void;
    isFollowLoading: boolean;
    onDataRefresh: () => void;
    onAuthorClick: (author: any) => void;
    onShareMeal: (meal: any) => void;  
    isCreator: boolean;
    // FIX: These properties were missing from the interface
    purchasedRecipeIds: string[];
    onPurchase: (recipeId: number | string, recipeName: string) => void;
    isPurchasing: boolean;
}

interface CookbookCardProps {
    meal: any;
    onSelectMeal: (meal: any) => void;
    session: any;
    rating: 'liked' | 'disliked' | null;
    currentUserId: string | undefined;
    isFollowing: boolean;
    setFollowingList: React.Dispatch<React.SetStateAction<string[]>>;
    onAuthorClick: (author: any) => void;
    isCommunityView: boolean;
    onRateMeal: (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => void;
    onFollowToggle: (authorId: string) => void;
    isFollowLoading: boolean;
    onShareMeal: (meal: any) => void;
    isPurchased: boolean;
    onPurchase: (recipeId: number | string, recipeName: string) => void;
    isPurchasing: boolean;
}

// --- 2. HELPER COMPONENTS ---

const gradientBackgrounds = [
    'bg-gradient-to-br from-orange-400 via-red-400 to-pink-400',
    'bg-gradient-to-br from-green-400 via-blue-400 to-purple-400',
];

const CookbookCard: React.FC<CookbookCardProps> = ({ 
    meal, 
    isPurchased, 
    onPurchase, 
    isPurchasing, 
    onSelectMeal, 
    session, 
    rating, 
    onRateMeal,
    currentUserId, 
    isFollowing, 
    onFollowToggle, 
    isFollowLoading, 
    onAuthorClick, 
    isCommunityView, 
    onShareMeal 
}) => {
    // FIX: This variable is now correctly defined once, inside the component body.
    const isLocked = meal.is_premium && !isPurchased; 
    console.log({
        cardName: meal.name,
        isPremium: meal.is_premium,
        price: meal.price,
        isPurchased: isPurchased,
        isLocked: isLocked
    });
    console.log("Data for meal card:", meal);

    const handleRatingClick = (e: React.MouseEvent, newRatingValue: 'liked' | 'disliked') => {
        e.stopPropagation();
        onRateMeal(meal.id, meal.name, rating === newRatingValue ? null : newRatingValue);
    };

    const handleFollowClick = (e: React.MouseEvent) => {
        e.stopPropagation(); 
        if (!currentUserId || !meal.author?.id) return;
        onFollowToggle(meal.author.id);
    };
    
    
  const handlePurchase = () => {
    // We will trigger the checkout from here
    // This would likely open a modal or call a function passed down from the parent
    console.log(`Attempting to purchase meal ID: ${meal.id}`);
    // onPurchase(meal.id); // This function will call our new Edge Function
  };

    
    return (
         <motion.div 
             layout 
             initial={{ opacity: 0, y: 20 }} 
             animate={{ opacity: 1, y: 0 }} 
             exit={{ opacity: 0, y: -20 }} 
             whileHover={{ y: -8 }} 
             onClick={() => {
                if (!isLocked) {
                    onSelectMeal(meal);
                }
            }}
         className={`group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col ${isLocked ? 'cursor-default' : 'cursor-pointer'}`}
            >
            <div className={`relative h-48 overflow-hidden ${!meal.image ? gradientBackgrounds[0] : ''}`}>
                {meal.image ? (
                    <>
                        <img src={meal.image} alt={meal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    </>
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center"><Sparkles size={48} className="text-white/80 drop-shadow-lg" /></div>
                )}
                <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{meal.name}</h3>
                </div>
            </div>
            {meal.is_premium && !isPurchased && (
                <div className="absolute top-3 left-3 bg-purple-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                    ${meal.price}
                </div>
            )}
            <div className="p-4 space-y-3 flex-grow flex flex-col">
                {meal.author && (
                    <div className="flex items-center justify-between border-b pb-3 mb-2">
                        <div className="flex items-center gap-3 cursor-pointer group/author" onClick={(e) => { e.stopPropagation(); onAuthorClick(meal.author); }}>
                            <div className="relative">
                                <img src={meal.author.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={meal.author.nickname} className="w-10 h-10 rounded-full object-cover" />
                                {meal.author.isVerified && (
                                    <div className="absolute -bottom-0.5 -right-0.5 bg-blue-500 rounded-full p-0.5"><CheckCircle size={10} className="text-white" /></div>
                                )}
                            </div>
                            <div>
                                <span className="text-sm font-semibold text-gray-700 group-hover/author:text-purple-600 transition-colors">{meal.author.nickname}</span>
                            </div>
                        </div>
                        {currentUserId !== meal.author.id && (
                            <motion.button 
                                whileTap={{ scale: 0.9 }} 
                                onClick={handleFollowClick} 
                                className={`p-2.5 rounded-full w-10 h-10 flex items-center justify-center ${isFollowing ? "bg-blue-100 text-blue-600" : "bg-gray-100 hover:bg-gray-200"}`}
                                disabled={isFollowLoading}
                            >
                                {isFollowLoading ? <Loader2 size={16} className="animate-spin"/> : (isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />)}
                            </motion.button>
                        )}
                    </div>
                )}
                <div className="flex justify-between items-center flex-grow">
                    <div className="flex items-center gap-2 text-sm text-gray-600"><Flame size={16} className="text-orange-500" /> <span className="font-semibold">{meal.calories}</span><span className="text-xs text-gray-400">kcal</span></div>
                    <div className="flex items-center gap-2 text-sm text-gray-600"><Heart size={16} className="text-red-500" /> <span className="font-semibold">{meal.protein}g</span><span className="text-xs text-gray-400">protein</span></div>
                    {meal.cookingTime && (<div className="flex items-center gap-2 text-sm text-gray-600"><Clock size={16} className="text-blue-500" /><span className="font-semibold">{meal.cookingTime}m</span></div>)}
                </div>
          <div className="border-t border-gray-100 pt-3 flex justify-end items-center gap-2">
            {isLocked ? (
              // IF LOCKED: Show only the purchase button
              <motion.button
                    onClick={() => onPurchase(meal.id, meal.name)}
                    disabled={isPurchasing}
                    className="w-full py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow disabled:bg-gray-400 disabled:from-gray-400"
                >
                    {isPurchasing ? <Loader2 className="animate-spin mx-auto" /> : `Unlock for $${meal.price}`}
                </motion.button>
                ) : (
              // IF UNLOCKED: Show the original action buttons
              <>
                <motion.button 
                  whileTap={{ scale: 0.9 }} 
                  whileHover={{ scale: 1.1 }} 
                  onClick={(e) => {
                      e.stopPropagation();
                      onShareMeal(meal);
                  }}
                  className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 text-gray-400 hover:bg-blue-100 hover:text-blue-600 transition-all"
                >
                    <Share2 size={16} />
                </motion.button>
                <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => handleRatingClick(e, 'liked')} disabled={!session} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${rating === 'liked' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400 hover:bg-green-100'}`}><ThumbsUp size={16} /></motion.button>
                <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => handleRatingClick(e, 'disliked')} disabled={!session} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${rating === 'disliked' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400 hover:bg-red-100'}`}><ThumbsDown size={16} /></motion.button>
              </>
            )}
          </div>
        </div>
        
        {/* "Purchased" badge - correctly positioned inside the main motion.div */}
        {isPurchased && (
          <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full z-10">
            Purchased
          </div>
        )}
      </motion.div>
    );
};

const RecommendedUsers = ({ users, onFollowToggle }) => (
    <div className="mb-12">
        <h3 className="text-xl font-bold text-gray-800 mb-4">You Might Like</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {users.map(user => (<div key={user.id} className="text-center"><img src={user.avatar_url || 'https://placehold.co/96x96/cccccc/ffffff?text=U'} alt={user.nickname} className="w-24 h-24 rounded-full mx-auto mb-3 object-cover shadow-lg" /><p className="font-semibold text-gray-800 text-sm truncate">{user.nickname}</p><p className="text-xs text-gray-500 mb-3">Based on {user.common_likes} shared likes</p><motion.button whileTap={{ scale: 0.95 }} onClick={() => onFollowToggle(user.id)} className="text-xs font-semibold text-white bg-blue-500 hover:bg-blue-600 px-4 py-1.5 rounded-full transition-colors shadow">Follow</motion.button></div>))}
        </div>
    </div>
);

const FollowingUserList = ({ users, onUnfollow }) => (
    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
        {users.map(user => (<motion.div key={user.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm"><div className="flex items-center gap-4"><img src={user.avatar_url || 'https://placehold.co/48x48/cccccc/ffffff?text=U'} alt={user.nickname} className="w-12 h-12 rounded-full object-cover" /><div><p className="font-semibold text-gray-800">{user.nickname}</p><p className="text-sm text-gray-500 truncate max-w-xs">{user.bio || 'No bio available.'}</p></div></div><motion.button whileTap={{ scale: 0.95 }} onClick={() => onUnfollow(user.id)} className="px-4 py-2 text-sm font-medium bg-gray-100 text-gray-700 rounded-lg hover:bg-red-50 hover:text-red-600 transition-colors">Unfollow</motion.button></motion.div>))}
    </motion.div>
);

// --- 3. MAIN COOKBOOK COMPONENT ---

const Cookbook: React.FC<CookbookProps> = ({ 
    myMeals = [], 
    communityMeals = [], 
    followingMeals = [], 
    followingUsers = [], 
    recommendedUsers = [], 
    onOpenCookingModal,
    session,
    mealRatings,
    setMealRatings,
    followingList,
    setFollowingList,
    onRateMeal, 
    onFollowToggle, 
    isFollowLoading,
    onAuthorClick,
    onShareMeal,
    onDataRefresh,
    purchasedRecipeIds, 
    onPurchase, 
    isPurchasing,
    isCreator
}) => {

    const [searchTerm, setSearchTerm] = useState('');
    const [activeView, setActiveView] = useState<'personal' | 'community' | 'following' | 'author'>('personal');
    const [followingView, setFollowingView] = useState<'recipes' | 'people'>('recipes');
    const [selectedAuthor, setSelectedAuthor] = useState<Meal['author'] | null>(null);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    // All handler functions now have access to the correct props (session, setMealRatings, etc.)

    const handleRecipeCreated = () => {
        setIsCreateModalOpen(false);
        toast.success("Recipe created! Refreshing your cookbook.");
        onDataRefresh(); // <-- This will now reload everything
    };


    let mealsToDisplay: Meal[] = [];
    let currentTitle = "My Cookbook";
    if (activeView === 'personal') mealsToDisplay = myMeals;
    else if (activeView === 'community') { mealsToDisplay = communityMeals; currentTitle = "Community Picks"; } 
    else if (activeView === 'following') { mealsToDisplay = followingMeals; currentTitle = "Following"; } 
    else if (activeView === 'author' && selectedAuthor) { mealsToDisplay = communityMeals.filter(meal => meal.author?.id === selectedAuthor.id); currentTitle = `${selectedAuthor.nickname}'s Recipes`; }
    
    const filteredMeals = (mealsToDisplay || []).filter(meal => 
        meal && meal.name && typeof meal.name === 'string' && meal.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    return (
        <div className="space-y-8">

        <motion.div 
            key={currentTitle} // This makes it re-animate when the title changes
            initial={{ opacity: 0, y: -20 }} 
            animate={{ opacity: 1, y: 0 }}
        >
            <h2 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-green-500 to-teal-500 bg-clip-text text-transparent mb-1">
                {currentTitle}
            </h2>
            <p className="text-gray-500">Discover, save, and create amazing meals</p>
        </motion.div>
            {activeView !== 'author' ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
                {/* This single div now acts as our main toolbar */}
                <div className="p-1 bg-gray-100 rounded-2xl flex items-center gap-2 shadow-inner overflow-x-auto">
                    
                    {/* --- TABS --- */}
                    {/* These buttons are now slightly smaller to fit better in the bar */}
                    <button onClick={() => setActiveView('personal')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'personal' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:bg-white/50'}`}>
                        <BookOpen size={16} />
                        <span className="hidden sm:inline">My Cookbook</span>
                    </button>
                    <button onClick={() => setActiveView('community')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'community' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:bg-white/50'}`}>
                        <Users size={16} />
                        <span className="hidden sm:inline">Community</span>
                    </button>
                    <button onClick={() => setActiveView('following')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'following' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:bg-white/50'}`}>
                        <Heart size={16} />
                        <span className="hidden sm:inline">Following</span>
                    </button>

                    {/* --- SPACER --- */}
                    {/* This div will push the search and create button to the right on larger screens */}
                    <div className="flex-grow h-full min-w-[24px]"></div>

                    {/* --- SEARCH INPUT --- */}
                    <div className="relative flex-shrink-0">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                        <input 
                            type="text" 
                            placeholder="Search..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            className="pl-9 pr-3 py-2 text-sm w-32 sm:w-40 bg-white/60 border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-300 transition-all focus:w-48 sm:focus:w-56"
                        />
                    </div>

                    {/* --- CREATE BUTTON --- */}
                    <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIsCreateModalOpen(true)}
                        className="px-3 sm:px-4 py-2 bg-gradient-to-r from-green-500 to-teal-500 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 flex-shrink-0"
                    >
                        <Sparkles size={16} />
                        <span className="hidden md:inline">Create</span>
                    </motion.button>
                </div>
            </motion.div>
                          
                ) : (
                <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => setActiveView('community')} className="px-4 py-2 text-sm text-gray-600 rounded-lg flex items-center gap-2 hover:bg-gray-100"><ArrowLeft size={16} /> Back to Community</motion.button>
            )}

            {activeView === 'following' && recommendedUsers.length > 0 && (<RecommendedUsers users={recommendedUsers} onFollowToggle={onFollowToggle} />)}
            
            {activeView === 'following' && (<div className="flex justify-center"><div className="p-1 bg-gray-100 rounded-xl flex items-center gap-1"><button onClick={() => setFollowingView('recipes')} className={`px-5 py-2 rounded-lg text-sm font-medium ${followingView === 'recipes' ? 'bg-white shadow' : 'text-gray-500'}`}>Recipes</button><button onClick={() => setFollowingView('people')} className={`px-5 py-2 rounded-lg text-sm font-medium ${followingView === 'people' ? 'bg-white shadow' : 'text-gray-500'}`}>People ({followingUsers.length})</button></div></div>)}

            {activeView === 'following' && followingView === 'people' ? (<FollowingUserList users={followingUsers} onUnfollow={onFollowToggle} />) : filteredMeals.length > 0 ? (
               
               <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {filteredMeals.map(meal => {
                    console.log(`Checking meal: "${meal.name}" | ID: ${meal.id} (type: ${typeof meal.id})`);
                    return (
                    <CookbookCard 
                        key={meal.id} 
                        meal={meal} 
                        onSelectMeal={onOpenCookingModal} 
                        session={session} 
                        rating={mealRatings[meal.id] || null} 
                        onRateMeal={onRateMeal} // <-- Pass down the prop
                        currentUserId={session?.user?.id} 
                        isFollowing={meal.author ? followingList.includes(meal.author.id) : false}
                        onFollowToggle={onFollowToggle} // <-- Pass down the prop
                        isFollowLoading={isFollowLoading} // <-- Pass down the prop
                        onAuthorClick={onAuthorClick}
                        isCommunityView={activeView !== 'personal'} 
                        onShareMeal={onShareMeal}
                        isPurchased={purchasedRecipeIds.includes(String(meal.id))}
                        onPurchase={onPurchase}
                        isPurchasing={isPurchasing}
                        />
                        );
                    })}
                </motion.div>
            ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
                    <h3 className="text-3xl font-bold text-gray-800 mb-4">{searchTerm ? 'No Recipes Found' : 'Nothing to see here!'}</h3>
                    <p className="text-gray-600 max-w-md mx-auto mb-8">{searchTerm ? `We couldn't find recipes matching "${searchTerm}"` : (activeView === 'following' ? 'Follow some cooks to see their recipes in your feed.' : 'Start exploring the community to find and save recipes!')}</p>
                    <motion.button whileHover={{ scale: 1.05 }} onClick={() => searchTerm ? setSearchTerm('') : setActiveView('community')} className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-2xl font-semibold shadow-lg">{searchTerm ? 'Clear Search' : 'Discover Recipes'}</motion.button>
                </motion.div>
            )}

            {/* ADD THIS AT THE END: The call to the new modal */}
            <CreateRecipeModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                session={session}
                onRecipeCreated={handleRecipeCreated}
                isCreator={isCreator} 
                
            />
        </div>
    );
};

export default Cookbook;
