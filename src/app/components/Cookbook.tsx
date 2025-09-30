// /app/components/Cookbook.tsx

"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    BookOpen, Users, Heart, Search, Sparkles, ArrowLeft, Book, DollarSign, Loader, CheckCircle, Flame, Clock, ThumbsUp, ThumbsDown, UserPlus, UserCheck, Share2, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import CreateRecipeModal from './CreateRecipeModal';
import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';

// --- INTERFACES ---

interface CookbookType {
  id: string;
  name: string;
  description: string;
  cover_image_url?: string;
  price: number;
  recipe_count: number;
  is_published?: boolean;
  author: { id: string; nickname: string; avatar_url: string; isVerified?: boolean; };
}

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

// UPDATED: The main component's props
interface CookbookProps {
    myMeals: any[];
    communityCookbooks: CookbookType[];
    followingMeals: any[];
    followingUsers: any[];
    session: any;
    
    // View management props from parent
    activeView: 'personal' | 'community' | 'following' | 'cookbookDetail';
    setActiveView: React.Dispatch<React.SetStateAction<'personal' | 'community' | 'following' | 'cookbookDetail'>>;
    selectedCookbook: CookbookType | null;
    selectedCookbookRecipes: Meal[];
    isCookbookDetailLoading: boolean;
    onSelectCookbook: (cookbook: CookbookType) => void;
    onBackToCommunity: () => void;
    
    // Purchase logic props
    purchasedCookbookIds: string[];
    onPurchase: (cookbookId: string, cookbookName: string) => void;
    isPurchasing: boolean;
    userBigIntId: number | null;
    // Other existing props
    onOpenCookingModal: (meal: any) => void;
    mealRatings: Record<string, 'liked' | 'disliked'>;
    followingList: string[];
    onRateMeal: (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => void;
    onFollowToggle: (userId: string) => void;
    isFollowLoading: boolean;
    onDataRefresh: () => void;
    isCreator: boolean;
    userBigIntId: number | null; 
    onAuthorClick: (author: any) => void;
    onShareMeal: (meal: any) => void;
}

interface CookbookCardProps {
    meal: any;
    onSelectMeal: (meal: any) => void;
    session: any;
    rating: 'liked' | 'disliked' | null;
    currentUserId: string | undefined;
    isFollowing: boolean;
    onAuthorClick: (author: any) => void;
    onRateMeal: (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => void;
    onFollowToggle: (authorId: string) => void;
    isFollowLoading: boolean;
    onShareMeal: (meal: any) => void;
}

const CookbookCard: React.FC<CookbookCardProps> = ({ 
    meal, 
    onSelectMeal, 
    session, 
    rating, 
    onRateMeal,
    currentUserId, 
    isFollowing, 
    onFollowToggle, 
    isFollowLoading, 
    onAuthorClick,
    onShareMeal 
}) => {
    const handleRatingClick = (e: React.MouseEvent, newRatingValue: 'liked' | 'disliked') => {
        e.stopPropagation();
        onRateMeal(meal.id, meal.name, rating === newRatingValue ? null : newRatingValue);
    };

    const handleFollowClick = (e: React.MouseEvent) => {
        e.stopPropagation(); 
        if (!currentUserId || !meal.author?.id) return;
        onFollowToggle(meal.author.id);
    };
    
    return (
         <motion.div 
             layout 
             initial={{ opacity: 0, y: 20 }} 
             animate={{ opacity: 1, y: 0 }} 
             exit={{ opacity: 0, y: -20 }} 
             whileHover={{ y: -8 }} 
             onClick={() => onSelectMeal(meal)}
             className="group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col cursor-pointer"
            >
            <div className="relative h-48 overflow-hidden">
                {meal.image ? (
                    <>
                        <img src={meal.image} alt={meal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    </>
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-green-400 to-teal-400"><Sparkles size={48} className="text-white/80 drop-shadow-lg" /></div>
                )}
                <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{meal.name}</h3>
                </div>
            </div>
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
                                {isFollowLoading ? <Loader size={16} className="animate-spin"/> : (isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />)}
                            </motion.button>
                        )}
                    </div>
                )}
                <div className="flex justify-between items-center flex-grow text-sm text-gray-600">
                    <div className="flex items-center gap-2"><Flame size={16} className="text-orange-500" /> <span className="font-semibold">{meal.calories}</span><span className="text-xs text-gray-400">kcal</span></div>
                    <div className="flex items-center gap-2"><Heart size={16} className="text-red-500" /> <span className="font-semibold">{meal.protein}g</span><span className="text-xs text-gray-400">protein</span></div>
                    {meal.cookingTime && (<div className="flex items-center gap-2"><Clock size={16} className="text-blue-500" /><span className="font-semibold">{meal.cookingTime}m</span></div>)}
                </div>
              <div className="border-t border-gray-100 pt-3 flex justify-end items-center gap-2">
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
              </div>
            </div>
      </motion.div>
    );
};

const CommunityCookbookCard: React.FC<{
    cookbook: CookbookType;
    onSelect: (cookbook: CookbookType) => void;
    isPurchased: boolean;
    onAuthorClick: (author: any) => void; // 1. Accept the new prop
}> = ({ cookbook, onSelect, isPurchased, onAuthorClick }) => {
    
    // Handler to stop the card click from happening when the author is clicked
    const handleAuthorAreaClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onAuthorClick(cookbook.author);
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            whileHover={{ y: -8 }}
            onClick={() => onSelect(cookbook)} // This navigates to the cookbook detail page
            className="group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col cursor-pointer"
        >
            <div className="relative h-48 overflow-hidden">
                <img src={cookbook.cover_image_url || 'https://placehold.co/600x400/34d399/ffffff?text=Cookbook'} alt={cookbook.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{cookbook.name}</h3>
                </div>
                {isPurchased && (
                    <div className="absolute top-3 right-3 bg-green-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg z-10">
                        <CheckCircle size={12} className="inline mr-1" /> Owned
                    </div>
                )}
            </div>

            <div className="p-4 space-y-3 flex-grow flex flex-col">
                 {/* 2. This is the updated, clickable author section */}
                 <div 
                    onClick={handleAuthorAreaClick} 
                    className="flex items-center gap-3 border-b pb-3 mb-2 cursor-pointer group/author"
                 >
                    <img src={cookbook.author.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={cookbook.author.nickname} className="w-10 h-10 rounded-full object-cover" />
                    <div>
                        <span className="text-sm font-semibold text-gray-700 group-hover/author:text-purple-600 transition-colors">{cookbook.author.nickname}</span>
                    </div>
                </div>
                <div className="flex justify-between items-center text-sm text-gray-600 flex-grow">
                    <div className="flex items-center gap-2"><Book size={16} className="text-purple-500" /> <span className="font-semibold">{cookbook.recipe_count}</span> Recipes</div>
                    <div className="flex items-center gap-2"><DollarSign size={16} className="text-green-500" /> <span className="font-semibold">{cookbook.price > 0 ? `$${cookbook.price}` : 'Free'}</span></div>
                </div>
            </div>
        </motion.div>
    );
};

// --- NEW MODAL for managing cookbooks ---
const CookbookManagerModal = ({ isOpen, onClose, onCookbookCreated, userBigIntId }) => { // 1. Accept the prop
  const [cookbooks, setCookbooks] = useState<CookbookType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newCookbookName, setNewCookbookName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const fetchMyCookbooks = async () => {
        setIsLoading(true);
        const { data } = await supabase.rpc('get_my_created_cookbooks');
        setCookbooks(data || []);
        setIsLoading(false);
      };
      fetchMyCookbooks();
    }
  }, [isOpen]);

const handleCreateCookbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCookbookName.trim()) return;

    setIsSaving(true);

    // THIS IS THE NEW LOGIC
    const { data, error } = await supabase.functions.invoke('create-cookbook', {
        body: { newCookbookName: newCookbookName },
    });

    if (error) {
        toast.error(error.message);
    } else {
        toast.success(`Cookbook "${data.cookbook.name}" created!`);
        setCookbooks(prev => [...prev, data.cookbook]);
        setNewCookbookName('');
        onCookbookCreated();
    }
    setIsSaving(false);
};
  
  if (!isOpen) return null;

  return (
    <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
    >
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        className="bg-white rounded-lg shadow-xl w-full max-w-md relative p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
          <X size={24} />
        </button>
        <h2 className="text-xl font-bold mb-4 text-gray-900">Manage Your Cookbooks</h2>
        
        <form onSubmit={handleCreateCookbook} className="flex gap-2 mb-4 pb-4 border-b">
          <input
            type="text"
            value={newCookbookName}
            onChange={(e) => setNewCookbookName(e.target.value)}
            placeholder="New Cookbook Name..."
            className="flex-grow rounded-md border-gray-300 shadow-sm text-gray-900 focus:border-emerald-500 focus:ring-emerald-500"
          />
          <button type="submit" disabled={isSaving || !newCookbookName.trim()} className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-md disabled:opacity-50 flex items-center justify-center">
            {isSaving ? <Loader size={20} className="animate-spin" /> : 'Create'}
          </button>
        </form>

        <h3 className="font-semibold mb-2 text-gray-800">Your Existing Cookbooks:</h3>
        {isLoading ? <div className="flex justify-center py-4"><Loader size={24} className="animate-spin" /></div> : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
            {cookbooks.map(cb => (
                // WRAP THE DIV IN A LINK COMPONENT
                <Link 
                    href={`/creator/cookbooks/edit?id=${cb.id}`} 
                    key={cb.id} 
                    onClick={onClose}
                    className="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                <div>
                    <span className="font-medium text-gray-800">{cb.name}</span>
                    {cb.is_published 
                    ? <span className="block text-xs text-green-700">Published</span> 
                    : <span className="block text-xs text-amber-700">Draft</span>
                    }
                </div>
                <span className="text-sm text-gray-500">Edit &rarr;</span>
                </Link>
            ))}
            {cookbooks.length === 0 && <p className="text-sm text-gray-500 text-center py-4">You haven't created any cookbooks yet.</p>}
            </div>
        )}
      </motion.div>
    </motion.div>
  );
};


// --- MAIN COOKBOOK COMPONENT (Refactored) ---

const Cookbook: React.FC<CookbookProps> = ({
    myMeals = [],
    communityCookbooks = [],
    followingMeals = [],
    onOpenCookingModal,
    session,
    activeView,
    setActiveView,
    selectedCookbook,
    selectedCookbookRecipes,
    isCookbookDetailLoading,
    onSelectCookbook,
    onBackToCommunity,
    purchasedCookbookIds,
    onPurchase,
    isPurchasing,
    mealRatings,
    followingList,
    onRateMeal,
    onFollowToggle,
    isFollowLoading,
    onAuthorClick,
    onShareMeal,
    onDataRefresh,
    isCreator,
    userBigIntId,
    followingUsers,
}) => {

    console.log("DEBUG #2 (Cookbook Prop): Received numerical Profile ID:", userBigIntId);


    const [searchTerm, setSearchTerm] = useState('');
    const [isCookbookManagerOpen, setIsCookbookManagerOpen] = useState(false);

    // Filter logic for different views
    const filteredMyMeals = myMeals.filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const filteredFollowingMeals = followingMeals.filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const filteredCommunityCookbooks = communityCookbooks.filter(c => c && c.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const [followingSubView, setFollowingSubView] = useState<'people' | 'recipes'>('people');

    const FollowingUserCard = ({ user, onFollowToggle, isFollowLoading }) => (
    <motion.div
        layout
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border border-gray-100"
    >
        <div className="flex items-center gap-4">
        <img 
            src={user.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} 
            alt={user.nickname} 
            className="w-12 h-12 rounded-full object-cover"
        />
        <div>
            <h4 className="font-bold text-gray-800">{user.nickname}</h4>
            <p className="text-sm text-gray-500">{user.bio || 'No bio available.'}</p>
        </div>
        </div>
        <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => onFollowToggle(user.id)}
        disabled={isFollowLoading}
        className="px-4 py-2 text-sm font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
        >
        Unfollow
        </motion.button>
    </motion.div>
    );
// Inside your Cookbook.tsx component

const renderContent = () => {
    switch (activeView) {
        // --- VIEW 1: Community Cookbooks ---
case 'community':
    return (
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {filteredCommunityCookbooks.map(cookbook => (
                <CommunityCookbookCard
                    key={cookbook.id}
                    cookbook={cookbook}
                    onSelect={onSelectCookbook}
                    isPurchased={purchasedCookbookIds.includes(cookbook.id)}
                    
                    // ADD THIS LINE
                    onAuthorClick={onAuthorClick}
                />
            ))}
        </motion.div>
    );
    
        // --- VIEW 2: Inside a single Cookbook ---
            case 'cookbookDetail':
                if (isCookbookDetailLoading) {
                    return <div className="flex justify-center items-center py-20"><Loader className="animate-spin" size={32} /></div>;
                }
                const isPurchased = selectedCookbook ? purchasedCookbookIds.includes(selectedCookbook.id) || selectedCookbook.price === 0 : false;
                return (
                    <div>
                        {selectedCookbook && (
                            <div className="mb-8 p-6 bg-white rounded-2xl shadow-md">
                               <h2 className="text-2xl font-bold">{selectedCookbook.name}</h2>
                               <p className="text-gray-500 mt-1">by {selectedCookbook.author.nickname}</p>
                               {!isPurchased && (
                                   <motion.button
                                        onClick={() => onPurchase(selectedCookbook.id, selectedCookbook.name)}
                                        disabled={isPurchasing}
                                        className="mt-4 w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow disabled:opacity-50"
                                    >
                                        {isPurchasing ? <Loader className="animate-spin mx-auto" /> : `Unlock for $${selectedCookbook.price}`}
                                    </motion.button>
                               )}
                            </div>
                        )}
                        {isPurchased ? (
                           <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                {selectedCookbookRecipes.map(meal => (
                                    <CookbookCard 
                                        key={meal.id} 
                                        meal={meal} 
                                        onSelectMeal={onOpenCookingModal} 
                                        session={session} 
                                        rating={mealRatings[meal.id] || null} 
                                        onRateMeal={onRateMeal}
                                        currentUserId={session?.user?.id}
                                        isFollowing={meal.author ? followingList.includes(meal.author.id) : false}
                                        onFollowToggle={onFollowToggle}
                                        isFollowLoading={isFollowLoading}
                                        onAuthorClick={onAuthorClick}
                                        onShareMeal={onShareMeal}
                                    />
                                ))}
                           </motion.div>
                        ) : (
                            <div className="text-center py-10 text-gray-500">Purchase this cookbook to view the recipes inside.</div>
                        )}
                    </div>
                );
            

        
        // --- VIEW 3: Following (with new tabs) ---
        case 'following':
            return (
                <div>
                    {/* Sub-tab navigation */}
                    <div className="flex items-center gap-2 mb-6 border-b border-gray-200">
                        <button onClick={() => setFollowingSubView('recipes')} className={`px-4 py-2 text-sm font-medium ${followingSubView === 'recipes' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500'}`}>
                            Recipes
                        </button>
                        <button onClick={() => setFollowingSubView('people')} className={`px-4 py-2 text-sm font-medium ${followingSubView === 'people' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500'}`}>
                            People ({followingUsers.length})
                        </button>
                    </div>

                    {/* Conditional rendering based on the active sub-tab */}
                    {followingSubView === 'people' ? (
                        <div className="space-y-4">
                            {followingUsers.map(user => (
                                <FollowingUserCard 
                                    key={user.id}
                                    user={user}
                                    onFollowToggle={onFollowToggle}
                                    isFollowLoading={isFollowLoading}
                                />
                            ))}
                        </div>
                    ) : (
                        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {filteredFollowingMeals.map(meal => (
                                <CookbookCard key={meal.id} meal={meal} /* ...all your other props... */ />
                            ))}
                        </motion.div>
                    )}
                </div>
            );
        
        // --- VIEW 4: Personal / Default ---
        case 'personal':
        default:
            return (
                 <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {filteredMyMeals.map(meal => (
                       <CookbookCard key={meal.id} meal={meal} /* ...all your other props... */ />
                    ))}
                 </motion.div>
            );
    }
};
    
    // Determine the title based on the view
    let currentTitle = "My Cookbook";
    if (activeView === 'community') currentTitle = "Community Cookbooks";
    if (activeView === 'following') currentTitle = "Following";
    if (activeView === 'cookbookDetail') currentTitle = selectedCookbook?.name || "Cookbook";

    return (
        <div className="space-y-8">
            <motion.div key={currentTitle} initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
                {activeView === 'cookbookDetail' ? (
                    <button onClick={onBackToCommunity} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-2">
                        <ArrowLeft size={16} /> Back to Community
                    </button>
                ) : null}
                <h2 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-green-500 to-teal-500 bg-clip-text text-transparent mb-1">
                    {currentTitle}
                </h2>
            </motion.div>

            {/* Toolbar remains mostly the same */}
            {activeView !== 'cookbookDetail' && (
                <div className="p-1 bg-gray-100 rounded-2xl flex items-center gap-2 shadow-inner overflow-x-auto">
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
                    <div className="flex-grow h-full min-w-[24px]"></div>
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
                     {isCreator && (
                      <motion.button 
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
            
            {renderContent()}

            <AnimatePresence>
              {isCookbookManagerOpen && (
                <CookbookManagerModal
                    isOpen={isCookbookManagerOpen}
                    onClose={() => setIsCookbookManagerOpen(false)}
                    onCookbookCreated={onDataRefresh}
                    userBigIntId={userBigIntId}
                />
              )}
            </AnimatePresence>
        </div>
    );
};

export default Cookbook;