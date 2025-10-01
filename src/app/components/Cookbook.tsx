// /app/components/Cookbook.tsx

"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    BookOpen, Users, Bookmark, Heart, Search, Plus, Trash2, Sparkles, Pencil, ArrowLeft, Book, DollarSign, Loader, CheckCircle, Flame, Clock, ThumbsUp, ThumbsDown, UserPlus, UserCheck, Share2, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';
import { useRouter } from 'next/navigation'; 
import CreateRecipeModal from './CreateRecipeModal';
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

interface CookbookProps {
    myMeals: Meal[];
    myCookbooks: CookbookType[];
    communityCookbooks: CookbookType[];
    followingMeals: Meal[];
    followingUsers: any[];
    pendingRequests: any[];
    session: any;
    activeView: 'personal' | 'community' | 'following' | 'cookbookDetail';
    setActiveView: React.Dispatch<React.SetStateAction<'personal' | 'community' | 'following' | 'cookbookDetail'>>;
    selectedCookbook: CookbookType | null;
    selectedCookbookRecipes: Meal[];
    isCookbookDetailLoading: boolean;
    onSelectCookbook: (cookbook: CookbookType) => void;
    onBackToCommunity: () => void;
    purchasedCookbookIds: string[];
    onPurchase: (cookbookId: string, cookbookName: string) => void;
    isPurchasing: boolean;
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
    onRelationshipAction: (action: 'accept' | 'reject', otherUser: any) => void;
    globalUserSearchTerm: string;
    setGlobalUserSearchTerm: (term: string) => void;
    userSearchResults: any[];
    isSearching: boolean;
    savedCookbooks: CookbookType[];
    savedCookbookIds: Set<string>;
    onSaveCookbook: (cookbook: CookbookType) => void;
    onUnsaveCookbook: (cookbookId: string) => void;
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

const RequestCard = ({ request, onAction }) => (
    <div className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm">
        <div className="flex items-center gap-3">
            <img src={request.avatar_url || '...'} alt={request.nickname} className="w-10 h-10 rounded-full" />
            <div>
                <span className="font-semibold">{request.nickname}</span>
                <span className="text-sm text-gray-500"> sent you a Foodie request.</span>
            </div>
        </div>
        <div className="flex gap-2">
            <button onClick={() => onAction('accept', request)} className="px-3 py-1 text-sm font-semibold bg-emerald-500 text-white rounded-md">Accept</button>
            <button onClick={() => onAction('reject', request)} className="px-3 py-1 text-sm font-semibold bg-gray-200 text-gray-700 rounded-md">Decline</button>
        </div>
    </div>
);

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
    onAuthorClick: (author: any) => void;
    showEditButton?: boolean;
    // ADD NEW PROPS
    isSaved: boolean;
    onSave: (cookbook: CookbookType) => void;
    onUnsave: (cookbookId: string) => void;
}> = ({ cookbook, onSelect, isPurchased, onAuthorClick, showEditButton = false, isSaved, onSave, onUnsave }) => {
    
    const handleSaveToggle = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent the card's main onSelect from firing
        if (isSaved) {
            onUnsave(cookbook.id);
        } else {
            onSave(cookbook);
        }
    };
        
    const handleAuthorAreaClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (cookbook.author) {
            onAuthorClick(cookbook.author);
        }
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            whileHover={{ y: -8 }}
            onClick={() => onSelect(cookbook)}
            className="group relative bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col cursor-pointer"
        >
            <div className="relative h-48 overflow-hidden">
                <img src={cookbook.cover_image_url || 'https://placehold.co/600x400/34d399/ffffff?text=Cookbook'} alt={cookbook.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{cookbook.name}</h3>
                </div>

                {!showEditButton && (
                    <button 
                        onClick={handleSaveToggle}
                        className="absolute top-3 right-3 p-2 bg-black/40 backdrop-blur-sm rounded-full text-white hover:bg-black/60 transition-colors"
                        aria-label="Save cookbook"
                    >
                        <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                )}               
                
                {showEditButton && (
                    // --- FIX: Changed `cb.id` to `cookbook.id` ---
                    <Link 
                        href={`/cookbook/edit?id=${cookbook.id}`} 
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-3 left-3 bg-white/80 backdrop-blur-sm text-gray-800 p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                        aria-label="Edit Cookbook"
                    >
                        <Pencil size={16} />
                    </Link>
                )}

                {isPurchased && (
                    <div className="absolute top-3 right-3 bg-green-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg z-10">
                        <CheckCircle size={12} className="inline mr-1" /> Owned
                    </div>
                )}
            </div>

            <div className="p-4 space-y-3 flex-grow flex flex-col">
                 {cookbook.author && (
                    <div 
                        onClick={handleAuthorAreaClick} 
                        className="flex items-center gap-3 border-b pb-3 mb-2 cursor-pointer group/author"
                    >
                        <img src={cookbook.author.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={cookbook.author.nickname} className="w-10 h-10 rounded-full object-cover" />
                        <div>
                            <span className="text-sm font-semibold text-gray-700 group-hover/author:text-purple-600 transition-colors">{cookbook.author.nickname}</span>
                        </div>
                    </div>
                 )}
                <div className="flex justify-between items-center text-sm text-gray-600 flex-grow">
                    <div className="flex items-center gap-2"><Book size={16} className="text-purple-500" /> <span className="font-semibold">{cookbook.recipe_count}</span> Recipes</div>
                    <div className="flex items-center gap-2"><DollarSign size={16} className="text-green-500" /> <span className="font-semibold">{cookbook.price > 0 ? `$${cookbook.price}` : 'Free'}</span></div>
                </div>
            </div>
        </motion.div>
    );
};

const CookbookManagerModal = ({ isOpen, onClose, onDataRefresh }) => {
    const router = useRouter(); 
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
  
      const { data, error } = await supabase.functions.invoke('create-cookbook', {
          body: { newCookbookName: newCookbookName },
      });
  
      if (error) {
          toast.error(error.message);
      } else {
          toast.success(`Cookbook "${data.cookbook.name}" created!`);
          onDataRefresh(); // Refresh the main list
          onClose();
          router.push(`/cookbook/edit?id=${data.cookbook.id}`); // Navigate to edit page
      }
      setIsSaving(false);
    };

    const handleDeleteCookbook = async (e: React.MouseEvent, cookbookId: string, cookbookName: string) => {
        e.stopPropagation(); // Stop the link from being clicked
        e.preventDefault();

        if (confirm(`Are you sure you want to delete "${cookbookName}"?`)) {
            const { error } = await supabase.from('cookbooks').delete().eq('id', cookbookId);
            if (error) {
                toast.error(error.message);
            } else {
                toast.success(`"${cookbookName}" was deleted.`);
                setCookbooks(prev => prev.filter(cb => cb.id !== cookbookId)); // Update UI
                onDataRefresh(); // Refresh the main page data
            }
        }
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
              {isLoading ? <div /> : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                    {cookbooks.map(cb => (
                        <Link
                            href={`/cookbook/edit?id=${cb.id}`}
                            key={cb.id}
                            onClick={onClose}
                            className="flex justify-between items-center p-3 group bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                            <div>
                                <span className="font-medium text-gray-800">{cb.name}</span>
                                {cb.is_published 
                                    ? <span className="block text-xs text-green-700">Published</span> 
                                    : <span className="block text-xs text-amber-700">Draft</span>
                                }
                            </div>
                            
                            {/* THIS IS THE NEW DELETE BUTTON */}
                            <button 
                                onClick={(e) => handleDeleteCookbook(e, cb.id, cb.name)}
                                className="p-2 rounded-full text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-red-100 hover:text-red-600"
                            >
                                <Trash2 size={16} />
                            </button>
                        </Link>
                    ))}
                    {cookbooks.length === 0 && <p>You haven't created any cookbooks yet.</p>}
                    </div>
                )}
            </motion.div>
        </motion.div>
    );
};

const Cookbook: React.FC<CookbookProps> = ({
    myMeals, myCookbooks, communityCookbooks, followingMeals, followingUsers, pendingRequests,
    session, activeView, setActiveView, selectedCookbook, selectedCookbookRecipes, isCookbookDetailLoading,
    onSelectCookbook, onBackToCommunity, purchasedCookbookIds, onPurchase, isPurchasing, onOpenCookingModal,
    mealRatings, followingList, onRateMeal, onFollowToggle, isFollowLoading, onAuthorClick, onShareMeal,
    onDataRefresh, isCreator, userBigIntId, onRelationshipAction,     globalUserSearchTerm,
    setGlobalUserSearchTerm, userSearchResults, isSearching, savedCookbooks, savedCookbookIds, onSaveCookbook, onUnsaveCookbook,
}) => {

    const [searchTerm, setSearchTerm] = useState('');
    const [isCookbookManagerOpen, setIsCookbookManagerOpen] = useState(false);
    const [followingSubView, setFollowingSubView] = useState<'people' | 'recipes' | 'requests'>('people');

    const filteredMyMeals = myMeals.filter(m => m && m.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const filteredFollowingMeals = followingMeals.filter(m => m && m.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const filteredCommunityCookbooks = communityCookbooks.filter(c => c && c.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const [isCreateRecipeModalOpen, setIsCreateRecipeModalOpen] = useState(false);

    const FollowingUserCard = ({ user, onAuthorClick }) => ( // Simplified props
        <motion.div
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            // The entire card is now a button to open the profile
            onClick={() => onAuthorClick(user)} 
            className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors"
        >
            <div className="flex items-center gap-4">
                <img
                    src={user.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"}
                    alt={user.nickname}
                    className="w-12 h-12 rounded-full object-cover"
                />
            <div>
                {/* FIX: Use user_nickname to display the name */}
                <h4 className="font-bold text-gray-800">{user.user_nickname}</h4>
                <p className="text-sm text-gray-500 line-clamp-1">{user.bio || 'No bio available.'}</p>
            </div>
            </div>
            <span className="text-sm text-gray-400">&rarr;</span>
        </motion.div>
    );

const RequestCard = ({ request, onAction }) => (
    <motion.div 
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm"
    >
        <div className="flex items-center gap-3">
            <img src={request.avatar_url || 'https://placehold.co/40x40/cccccc/ffffff?text=U'} alt={request.nickname} className="w-10 h-10 rounded-full" />
            <div>
                <span className="font-semibold">{request.nickname}</span>
                <span className="text-sm text-gray-500"> sent you a Foodie request.</span>
            </div>
        </div>
        <div className="flex gap-2">
            <button onClick={() => onAction('accept', request)} className="px-3 py-1 text-sm font-semibold bg-emerald-500 text-white rounded-md hover:bg-emerald-600">Accept</button>
            <button onClick={() => onAction('reject', request)} className="px-3 py-1 text-sm font-semibold bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300">Decline</button>
        </div>
    </motion.div>
);


const renderContent = () => {
    switch (activeView) {
case 'community':
    // Filter community cookbooks to exclude ones that are already saved
    const otherUsersCookbooks = filteredCommunityCookbooks.filter(cb => cb.author.user_id !== session.user.id);


    return (
        <div className="space-y-12">
            {/* Section 1: Saved Cookbooks */}
            {savedCookbooks.length > 0 && (
                <div>
                    <h3 className="text-2xl font-bold mb-4 text-gray-800">My Saved Cookbooks</h3>
                    <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                        {savedCookbooks.map(cookbook => (
                            <CommunityCookbookCard
                                key={`saved-${cookbook.id}`}
                                cookbook={cookbook}
                                onSelect={onSelectCookbook}
                                isPurchased={purchasedCookbookIds.includes(cookbook.id)}
                                onAuthorClick={onAuthorClick}
                                // THIS IS THE FIX: Always check dynamically
                                isSaved={savedCookbookIds.has(cookbook.id)}
                                onSave={onSaveCookbook}
                                onUnsave={onUnsaveCookbook}
                            />
                        ))}
                    </motion.div>
                </div>
            )}

            {/* Section 2: Community Cookbooks */}
            <div>
                <h3 className="text-2xl font-bold mb-4 text-gray-800">Community Cookbooks</h3>
                <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {otherUsersCookbooks.map(cookbook => (
                        <CommunityCookbookCard
                            key={cookbook.id}
                            cookbook={cookbook}
                            onSelect={onSelectCookbook}
                            isPurchased={purchasedCookbookIds.includes(cookbook.id)}
                            onAuthorClick={onAuthorClick}
                            // THIS IS THE FIX: Always check dynamically
                            isSaved={savedCookbookIds.has(cookbook.id)}
                            onSave={onSaveCookbook}
                            onUnsave={onUnsaveCookbook}
                        />
                    ))}
                </motion.div>
            </div>
        </div>
    );
    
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
                   {/* --- FIX: Add a check to ensure author exists before rendering --- */}
                   {selectedCookbook.author && (
                       <p className="text-gray-500 mt-1">by {selectedCookbook.author.nickname}</p>
                   )}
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

case 'following':
    const isSearchingUsers = globalUserSearchTerm.trim().length > 1;
    
    return (
        <div>
            {/* Main Search Bar */}
            <div className="relative mb-6">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    placeholder="Find any user by name..."
                    value={globalUserSearchTerm}
                    onChange={(e) => setGlobalUserSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg text-lg"
                />
            </div>

            {/* Conditional Rendering */}
            {isSearchingUsers ? (
                // Show Search Results
                <div>
                    <h3 className="font-bold text-lg mb-4">Search Results</h3>
                    {isSearching ? <Loader /> : (
                        <div className="space-y-4">
                            {userSearchResults.map(user => (
                                <FollowingUserCard
                                    key={user.user_id} // Use the UUID key here
                                    user={user}
                                    onFollowToggle={() => { /* This button is not needed for search results */ }}
                                    isFollowLoading={isFollowLoading}
                                    onAuthorClick={onAuthorClick}
                                    isFollowing={followingList.includes(user.user_id)}
                                />
                            ))}
                            {userSearchResults.length === 0 && <p className="text-gray-500">No users found.</p>}
                        </div>
                    )}
                </div>
            ) : (
                // Show Default View (Following & Requests)
                <div>
                    <div className="flex items-center gap-2 mb-6 border-b border-gray-200">
                        <button onClick={() => setFollowingSubView('people')} className={`px-4 py-2 text-sm font-medium ${followingSubView === 'people' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500'}`}>
                            Following ({followingUsers.length})
                        </button>
                        <button onClick={() => setFollowingSubView('requests')} className={`px-4 py-2 text-sm font-medium relative ${followingSubView === 'requests' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500'}`}>
                            Requests {pendingRequests.length > 0 && <span className="absolute top-1 right-0 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"></span>}
                        </button>
                    </div>
                    
                    {followingSubView === 'requests' ? (
                        <div className="space-y-4">
                            {pendingRequests.map(req => ( <RequestCard key={req.request_id} request={req} onAction={onRelationshipAction} /> ))}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {followingUsers.map(user => (
                                <FollowingUserCard 
                                    key={user.id}
                                    user={user}
                                    onAuthorClick={onAuthorClick}
                                />
                            ))}                       
                        </div>
                    )}
                </div>
            )}
        </div>
    );

        case 'personal':
        default:
            return (
                <div className="space-y-10">
                    <div>
                        <h3 className="text-2xl font-bold mb-4 text-gray-800">My Created Cookbooks</h3>
                        {myCookbooks.length > 0 ? (
                            <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                {myCookbooks.map(cookbook => (
                                    <CommunityCookbookCard 
                                        key={cookbook.id} 
                                        cookbook={cookbook} 
                                        onSelect={onSelectCookbook}
                                        isPurchased={true} 
                                        onAuthorClick={onAuthorClick}
                                        showEditButton={true}
                                        
                                        // --- ADD THESE THREE MISSING PROPS ---
                                        isSaved={savedCookbookIds.has(cookbook.id)}
                                        onSave={onSaveCookbook}
                                        onUnsave={onUnsaveCookbook}
                                    />
                                ))}
                            </motion.div>
                        ) : ( <p className="text-gray-500">You haven't created any cookbooks yet. Click 'My Cookbooks' in the toolbar to start.</p> )}
                    </div>

                    {/* --- THIS IS THE UPDATED SECTION --- */}
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-2xl font-bold text-gray-800">My Saved Recipes</h3>
                            {/* The New "Create Recipe" Button */}
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setIsCreateRecipeModalOpen(true)}
                                className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 transition-colors flex items-center gap-2"
                            >
                                <Plus size={16} />
                                Create Recipe
                            </motion.button>
                        </div>
                        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {filteredMyMeals.map(meal => (
                            <CookbookCard key={meal.id} meal={meal} onSelectMeal={onOpenCookingModal} /* ... all other props ... */ />
                            ))}
                        </motion.div>
                        {filteredMyMeals.length === 0 && (
                            <div className="text-center py-10 text-gray-500">You haven't saved or created any individual recipes yet.</div>
                        )}
                    </div>
                </div>
            );
        }
    };
    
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
                      <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setIsCookbookManagerOpen(true)}
                          className="px-3 sm:px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 flex-shrink-0"
                      >
                          <Book size={16} />
                          <span className="hidden md:inline">My Cookbooks</span>
                      </motion.button>
                </div>
            )}

            {renderContent()}

            <AnimatePresence>
              {isCookbookManagerOpen && (
                <CookbookManagerModal
                    isOpen={isCookbookManagerOpen}
                    onClose={() => setIsCookbookManagerOpen(false)}
                    onDataRefresh={onDataRefresh} // <-- FIX: Use the correct prop name
                    userBigIntId={userBigIntId}
                />
              )}
            </AnimatePresence>
            <AnimatePresence>
            {isCreateRecipeModalOpen && (
                <CreateRecipeModal 
                    isOpen={isCreateRecipeModalOpen}
                    onClose={() => setIsCreateRecipeModalOpen(false)}
                    session={session}
                    onRecipeCreated={onDataRefresh}
                    isCreator={isCreator}
                />
        )}
    </AnimatePresence>
        </div>
    );
};

export default Cookbook;