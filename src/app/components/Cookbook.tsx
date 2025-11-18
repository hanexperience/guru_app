"use client";

import React, { useState, useEffect  } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Users, Bookmark, Heart, Search, Plus, Trash2, Sparkles, Pencil, ArrowLeft, Book, DollarSign, CheckCircle, Flame, Clock, ThumbsUp, ThumbsDown, UserPlus, UserCheck, Share2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CreateRecipeModal from './CreateRecipeModal';
import CustomLoader from '../components/CustomLoader';

// --- INTERFACES & PROPS ---
interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; is_published?: boolean; author: { id: string; user_id: string; user_nickname: string; avatar_url: string; isVerified?: boolean; }; }
interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: { id: string; user_nickname: string; avatar_url: string; }; is_public?: boolean; }
interface CookbookProps {
    myMeals: Meal[]; myCookbooks: CookbookType[]; communityCookbooks: CookbookType[]; followingMeals: Meal[]; followingUsers: any[];
    pendingRequests: any[]; session: any; activeView: 'personal' | 'community' | 'following' | 'author' | 'cookbookDetail';
    setActiveView: React.Dispatch<React.SetStateAction<any>>; selectedCookbook: CookbookType | null; selectedCookbookRecipes: Meal[];
    isCookbookDetailLoading: boolean; onSelectCookbook: (cookbook: CookbookType) => void; onBackToCommunity: () => void;
    purchasedCookbookIds: string[]; onPurchase: (cookbookId: string, cookbookName: string) => void; isPurchasing: boolean;
    onOpenCookingModal: (meal: any) => void; mealRatings: Record<string, 'liked' | 'disliked'>; followingList: string[];
    onRateMeal: (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => void;
    isFollowLoading: boolean; onDataRefresh: () => void; isCreator: boolean; userBigIntId: number | null;
    onAuthorClick: (author: any) => void; onShareMeal: (meal: any) => void; onRelationshipAction: (action: 'accept' | 'reject' | 'remove', otherUser: any) => void;
    globalUserSearchTerm: string; setGlobalUserSearchTerm: (term: string) => void; userSearchResults: any[]; isSearching: boolean;
    savedCookbooks: CookbookType[]; savedCookbookIds: Set<string>; onSaveCookbook: (cookbook: CookbookType) => void;
    onUnsaveCookbook: (cookbookId: string) => void; authorPageMeals: Meal[]; viewingAuthor: any; handleBackToPreviousView: () => void;
    onDeleteRecipe: (mealId: string, mealName: string) => void; 
    
    // --- ADDED THIS PROP ---
    featuredCreators: any[];
}
interface CookbookCardProps { meal: Meal; onSelectMeal: (meal: any) => void; session: any; rating: 'liked' | 'disliked' | null;
    currentUserId: string | undefined; onAuthorClick: (author: any) => void; onRateMeal: (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => void;
    isFollowLoading: boolean; onShareMeal: (meal: any) => void; isFollowing: boolean;
    onDelete?: (mealId: string, mealName: string) => void;
}

// --- CHILD COMPONENTS ---

const CookbookCard: React.FC<CookbookCardProps> = ({ meal, onSelectMeal, session, rating, onRateMeal, currentUserId, onAuthorClick, isFollowLoading, onShareMeal, onDelete }) => {
    return (
        <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} whileHover={{ y: -8 }} onClick={() => onSelectMeal(meal)}
            className="group relative bg-white dark:bg-gray-800 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col cursor-pointer">
            <div className="relative h-48 overflow-hidden">
                {meal.is_public === false && (
                    <div className="absolute top-3 left-3 px-2 py-1 bg-gray-800/70 backdrop-blur-sm rounded-full text-white text-xs font-semibold z-10">
                        Private
                    </div>
                )}
                {meal.image ? (
                    <img src={meal.image} alt={meal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center">
                        <Sparkles className="w-12 h-12 text-white opacity-50" />
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4"><h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{meal.name}</h3></div>
            </div>
            <div className="p-4 space-y-3 flex-grow flex flex-col">
                {meal.author && (
                    <div className="flex items-center justify-between border-b dark:border-gray-700 pb-3 mb-2">
                        <div className="flex items-center gap-3 cursor-pointer group/author" onClick={(e) => { e.stopPropagation(); onAuthorClick(meal.author); }}>
                            <div className="relative">
                                <img src={meal.author.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={meal.author.user_nickname} className="w-10 h-10 rounded-full object-cover" />
                            </div>
                            <div><span className="text-sm font-semibold text-gray-700 dark:text-gray-200 group-hover/author:text-purple-600 transition-colors">{meal.author.user_nickname}</span></div>
                        </div>
                    </div>
                )}
                <div className="flex justify-between items-center flex-grow text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex items-center gap-2"><Flame size={16} className="text-orange-500" /> <span className="font-semibold dark:text-gray-300">{meal.calories}</span><span className="text-xs">kcal</span></div>
                    <div className="flex items-center gap-2"><Heart size={16} className="text-red-500" /> <span className="font-semibold dark:text-gray-300">{meal.protein}g</span><span className="text-xs">protein</span></div>
                </div>
                <div className="border-t border-gray-100 dark:border-gray-700 pt-3 flex justify-end items-center gap-2">
                    {onDelete && (
                         <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); onDelete(meal.id, meal.name); }} className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-red-100 dark:hover:bg-red-900/50 hover:text-red-600 dark:hover:text-red-400 transition-all"><Trash2 size={16} /></motion.button>
                    )}
                    <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); onShareMeal(meal); }} className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-blue-100 dark:hover:bg-blue-900/50 hover:text-blue-600 dark:hover:text-blue-400 transition-all"><Share2 size={16} /></motion.button>
                    <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); onRateMeal(meal.id, meal.name, rating === 'liked' ? null : 'liked'); }} disabled={!session} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${rating === 'liked' ? 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-green-100 dark:hover:bg-green-900/50'}`}><ThumbsUp size={16} /></motion.button>
                    <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} onClick={(e) => { e.stopPropagation(); onRateMeal(meal.id, meal.name, rating === 'disliked' ? null : 'disliked'); }} disabled={!session} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${rating === 'disliked' ? 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 hover:bg-red-100 dark:hover:bg-red-900/50'}`}><ThumbsDown size={16} /></motion.button>
                </div>
            </div>
        </motion.div>
    );
};

const CommunityCookbookCard: React.FC<any> = ({ cookbook, onSelect, onAuthorClick, showEditButton = false, isSaved, onSave, onUnsave }) => {
    const handleSaveToggle = (e: React.MouseEvent) => { e.stopPropagation(); isSaved ? onUnsave(cookbook.id) : onSave(cookbook); };
    const handleAuthorAreaClick = (e: React.MouseEvent) => { e.stopPropagation(); if (cookbook.author) onAuthorClick(cookbook.author); };

    return (
        <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} whileHover={{ y: -8 }} onClick={() => onSelect(cookbook)}
            className="group relative bg-white dark:bg-gray-800 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden flex flex-col cursor-pointer">
            <div className="relative h-48 overflow-hidden">
                {cookbook.cover_image_url ? (
                    <img src={cookbook.cover_image_url} alt={cookbook.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center">
                        <BookOpen className="w-12 h-12 text-white opacity-50" />
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4"><h3 className="text-white font-bold text-lg leading-tight drop-shadow-lg mb-1">{cookbook.name}</h3></div>
                {!showEditButton && (<button onClick={handleSaveToggle} className="absolute top-3 right-3 p-2 bg-black/40 backdrop-blur-sm rounded-full text-white hover:bg-black/60 transition-colors" aria-label="Save cookbook"><Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} /></button>)}
                {showEditButton && (<Link href={`/cookbook/edit?id=${cookbook.id}`} onClick={(e) => e.stopPropagation()} className="absolute top-3 left-3 bg-white/80 backdrop-blur-sm text-gray-800 p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white" aria-label="Edit Cookbook"><Pencil size={16} /></Link>)}
            </div>
            <div className="p-4 space-y-3 flex-grow flex flex-col">
                {cookbook.author && (
                    <div onClick={handleAuthorAreaClick} className="flex items-center gap-3 border-b dark:border-gray-700 pb-3 mb-2 cursor-pointer group/author">
                        <img src={cookbook.author.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={cookbook.author.user_nickname} className="w-10 h-10 rounded-full object-cover" />
                        <div><span className="text-sm font-semibold text-gray-700 dark:text-gray-200 group-hover/author:text-purple-600 transition-colors">{cookbook.author.user_nickname}</span></div>
                    </div>
                )}
                <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-400 flex-grow">
                    <div className="flex items-center gap-2"><Book size={16} className="text-purple-500" /> <span className="font-semibold dark:text-gray-300">{cookbook.recipe_count || 0}</span> Recipes</div>
                    <div className="flex items-center gap-2"><DollarSign size={16} className="text-green-500" /> <span className="font-semibold dark:text-gray-300">{cookbook.price > 0 ? `$${cookbook.price}` : 'Free'}</span></div>
                </div>
            </div>
        </motion.div>
    );
};

const FollowingUserCard = ({ user, onAuthorClick }) => (
    <motion.div layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} onClick={() => onAuthorClick(user)}
        className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
        <div className="flex items-center gap-4">
            <img src={user.avatar_url || "https://placehold.co/40x40/cccccc/ffffff?text=U"} alt={user.user_nickname} className="w-12 h-12 rounded-full object-cover"/>
            <div>
                <h4 className="font-bold text-gray-800 dark:text-gray-100">{user.user_nickname}</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-1">{user.bio || 'No bio available.'}</p>
            </div>
        </div>
        <span className="text-sm text-gray-400">&rarr;</span>
    </motion.div>
);

const RequestCard = ({ request, onAction }) => (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-3">
            <img src={request.avatar_url || 'https://placehold.co/40x40/cccccc/ffffff?text=U'} alt={request.nickname} className="w-10 h-10 rounded-full" />
            <div>
                <span className="font-semibold dark:text-gray-100">{request.nickname}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400"> sent you a Foodie request.</span>
            </div>
        </div>
        <div className="flex gap-2">
            <button onClick={() => onAction('accept', request)} className="px-3 py-1 text-sm font-semibold bg-emerald-500 text-white rounded-md hover:bg-emerald-600">Accept</button>
            <button onClick={() => onAction('reject', request)} className="px-3 py-1 text-sm font-semibold bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300">Decline</button>
        </div>
    </motion.div>
);

// --- ADDED THIS NEW COMPONENT ---
const FeaturedCreatorCard: React.FC<any> = ({ creator, onAuthorClick }) => {
    return (
        <motion.div
            onClick={() => onAuthorClick(creator)}
            className="flex-shrink-0 w-32 flex flex-col items-center gap-2 cursor-pointer group"
            whileHover={{ scale: 1.05 }}
            layout
        >
            <img 
                src={creator.avatar_url || "https://placehold.co/100x100/cccccc/ffffff?text=U"}
                alt={creator.user_nickname}
                className="w-24 h-24 rounded-full object-cover shadow-lg transition-all duration-300 group-hover:shadow-xl"
            />
            <div className="text-center">
                <h4 className="font-semibold text-sm text-gray-800 dark:text-gray-100 group-hover:text-purple-600 transition-colors truncate w-full">{creator.user_nickname}</h4>
                {creator.is_verified && <CheckCircle size={14} className="text-blue-500 inline-block" />}
            </div>
        </motion.div>
    );
};
// --- END NEW COMPONENT ---

const CookbookManagerModal = ({ isOpen, onClose, onDataRefresh, userBigIntId }) => {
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
          onDataRefresh();
          onClose();
          router.push(`/cookbook/edit?id=${data.cookbook.id}`);
      }
      setIsSaving(false);
    };

    const handleDeleteCookbook = async (e: React.MouseEvent, cookbookId: string, cookbookName: string) => {
        e.stopPropagation(); e.preventDefault();
        if (confirm(`Are you sure you want to delete "${cookbookName}"?`)) {
            const { error } = await supabase.from('cookbooks').delete().eq('id', cookbookId);
            if (error) { toast.error(error.message); } 
            else {
                toast.success(`"${cookbookName}" was deleted.`);
                setCookbooks(prev => prev.filter(cb => cb.id !== cookbookId));
                onDataRefresh();
            }
        }
    };

    if (!isOpen) return null;

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md relative p-6" onClick={(e) => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"><X size={24} /></button>
                <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Manage Your Cookbooks</h2>
                <form onSubmit={handleCreateCookbook} className="flex gap-2 mb-4 pb-4 border-b dark:border-gray-700">
                    <input type="text" value={newCookbookName} onChange={(e) => setNewCookbookName(e.target.value)} placeholder="New Cookbook Name..."
                        className="flex-grow rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white focus:border-emerald-500 focus:ring-emerald-500" />
                    <button type="submit" disabled={isSaving || !newCookbookName.trim()} className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-md disabled:opacity-50 flex items-center justify-center">
                        {isSaving ? <CustomLoader className="mr-3" size={48} speed="fast" /> : 'Create'}
                    </button>
                </form>
                <h3 className="font-semibold mb-2 text-gray-800 dark:text-gray-200">Your Existing Cookbooks:</h3>
                {isLoading ? <div className="flex justify-center py-4"><CustomLoader className="mr-3" size={48} speed="fast" /></div> : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {cookbooks.map(cb => (
                            <Link href={`/creator/cookbooks/edit?id=${cb.id}`} key={cb.id} onClick={onClose}
                                className="flex justify-between items-center p-3 group bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                                <div>
                                    <span className="font-medium text-gray-800 dark:text-gray-100">{cb.name}</span>
                                    {cb.is_published ? <span className="block text-xs text-green-700 dark:text-green-400">Published</span> : <span className="block text-xs text-amber-700 dark:text-amber-400">Draft</span>}
                                </div>
                                <button onClick={(e) => handleDeleteCookbook(e, cb.id, cb.name)}
                                    className="p-2 rounded-full text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-red-100 dark:hover:bg-red-900/50 hover:text-red-600 dark:hover:text-red-400">
                                    <Trash2 size={16} />
                                </button>
                            </Link>
                        ))}
                        {cookbooks.length === 0 && <p className="text-center text-gray-500 dark:text-gray-400 py-4">You haven't created any cookbooks yet.</p>}
                    </div>
                )}
            </motion.div>
        </motion.div>
    );
};

// --- MAIN COOKBOOK COMPONENT ---
const Cookbook: React.FC<CookbookProps> = ({
    myMeals, myCookbooks, communityCookbooks, followingMeals, followingUsers, pendingRequests, session, activeView, setActiveView,
    selectedCookbook, selectedCookbookRecipes, isCookbookDetailLoading, onSelectCookbook, onBackToCommunity, purchasedCookbookIds,
    onPurchase, isPurchasing, onOpenCookingModal, mealRatings, followingList, onRateMeal, isFollowLoading, onAuthorClick, onShareMeal,
    onDataRefresh, isCreator, userBigIntId, onRelationshipAction, globalUserSearchTerm, setGlobalUserSearchTerm, userSearchResults,
    isSearching, savedCookbooks, savedCookbookIds, onSaveCookbook, onUnsaveCookbook, authorPageMeals, viewingAuthor, handleBackToPreviousView, onDeleteRecipe,
    
    // --- RECEIVE THE NEW PROP ---
    featuredCreators,
}) => {

    const [isCookbookManagerOpen, setIsCookbookManagerOpen] = useState(false);
    const [followingSubView, setFollowingSubView] = useState<'people' | 'recipes' | 'requests'>('people');
    const [isCreateRecipeModalOpen, setIsCreateRecipeModalOpen] = useState(false);
    const router = useRouter();
    const filteredMyMeals = myMeals.filter(m => m && m.name.toLowerCase().includes(globalUserSearchTerm.toLowerCase()));

    const renderContent = () => {
        switch (activeView) {
            case 'community':
                const otherUsersCookbooks = communityCookbooks;
                const communityList = otherUsersCookbooks.filter(cb => !savedCookbookIds.has(cb.id));
                return (
                    <div className="space-y-12">
                        
                        {/* --- ADD THE NEW SECTION --- */}
                        {featuredCreators.length > 0 && (
                            <div>
                                <h3 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">✨ Spotlight</h3>
                                <div className="flex gap-6 overflow-x-auto pb-4 -mb-4">
                                    {featuredCreators.map(creator => (
                                        <FeaturedCreatorCard 
                                            key={creator.id} 
                                            creator={creator} 
                                            onAuthorClick={onAuthorClick}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                        {/* --- END NEW SECTION --- */}

                        {savedCookbooks.length > 0 && (
                            <div>
                                <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">My Saved Cookbooks</h3>
                                <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                    {savedCookbooks.map(cookbook => ( <CommunityCookbookCard key={`saved-${cookbook.id}`} cookbook={cookbook} onSelect={onSelectCookbook} onAuthorClick={onAuthorClick} isSaved={true} onSave={onSaveCookbook} onUnsave={onUnsaveCookbook} /> ))}
                                </motion.div>
                            </div>
                        )}
                        <div>
                            <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Community Cookbooks</h3>
                            <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                {communityList.map(cookbook => ( <CommunityCookbookCard key={cookbook.id} cookbook={cookbook} onSelect={onSelectCookbook} onAuthorClick={onAuthorClick} isSaved={false} onSave={onSaveCookbook} onUnsave={onUnsaveCookbook} /> ))}
                            </motion.div>
                        </div>
                    </div>
                );

            case 'cookbookDetail':
                if (isCookbookDetailLoading) { /* ... (loading) */ }
                const isPurchased = selectedCookbook ? purchasedCookbookIds.includes(selectedCookbook.id) || selectedCookbook.price === 0 : false;
                
                // --- 3. ADD FILTERING LOGIC ---
                const isMyCookbook = myCookbooks.some(cb => cb.id === selectedCookbook?.id);
                const recipesToShow = isPurchased 
                    ? (isMyCookbook 
                        ? selectedCookbookRecipes // Show all if it's mine
                        : selectedCookbookRecipes.filter(r => r.is_public !== false)) // Filter if it's not
                    : [];
                    
                return (
                    <div>
                        {selectedCookbook && (
                            <div className="mb-8 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-md">
                               <h2 className="text-2xl font-bold dark:text-white">{selectedCookbook.name}</h2>
                               {selectedCookbook.author && (<p className="text-gray-500 dark:text-gray-400 mt-1">by {selectedCookbook.author.user_nickname}</p>)}
                               {!isPurchased && ( <motion.button onClick={() => onPurchase(selectedCookbook.id, selectedCookbook.name)} disabled={isPurchasing}
                                    className="mt-4 w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow disabled:opacity-50">
                                    {isPurchasing ? <CustomLoader className="mr-3" size={48} speed="fast" /> : `Unlock for $${selectedCookbook.price}`}
                                </motion.button>)}
                            </div>
                        )}
                    {isPurchased ? (
                           <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                {recipesToShow.map(meal => ( <CookbookCard key={meal.id} meal={meal} onSelectMeal={(meal) => router.push(`/recipe?id=${meal.id}`)} session={session} rating={mealRatings[meal.id] || null} onRateMeal={onRateMeal} currentUserId={session?.user?.id} onAuthorClick={onAuthorClick} isFollowLoading={isFollowLoading} onShareMeal={onShareMeal} isFollowing={false}/> ))}                          
                          </motion.div>
                        ) : ( <div className="text-center py-10 text-gray-500 dark:text-gray-400">Purchase this cookbook to view the recipes inside.</div> )}
                    </div>
                );
            
            case 'following':
                const isSearchingUsers = globalUserSearchTerm.trim().length > 1;
                return (
                    <div>
                        <div className="relative mb-6">
                            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input type="text" placeholder="Find any user by name..." value={globalUserSearchTerm} onChange={(e) => setGlobalUserSearchTerm(e.target.value)} className="w-full pl-12 pr-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg text-lg text-gray-900 dark:text-white"/>
                        </div>
                        {isSearchingUsers ? (
                            <div>
                                <h3 className="font-bold text-lg mb-4 dark:text-white">Search Results</h3>
                                {isSearching ? <div className="flex justify-center py-8"><CustomLoader className="mr-3" size={48} speed="fast" /></div> : (
                                    <div className="space-y-4">
                                        {userSearchResults.map(user => ( <FollowingUserCard key={user.user_id} user={user} onAuthorClick={onAuthorClick} /> ))}
                                        {userSearchResults.length === 0 && <p className="text-gray-500 dark:text-gray-400 text-center py-8">No users found.</p>}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div>
                                <div className="flex items-center gap-2 mb-6 border-b border-gray-200 dark:border-gray-700">
                                    <button onClick={() => setFollowingSubView('people')} className={`px-4 py-2 text-sm font-medium ${followingSubView === 'people' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500 dark:text-gray-400'}`}>Foodies ({followingUsers.length})</button>
                                    <button onClick={() => setFollowingSubView('recipes')} className={`px-4 py-2 text-sm font-medium ${followingSubView === 'recipes' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500 dark:text-gray-400'}`}>Recipes</button>
                                    <button onClick={() => setFollowingSubView('requests')} className={`px-4 py-2 text-sm font-medium relative ${followingSubView === 'requests' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500 dark:text-gray-400'}`}>
                                        Requests {pendingRequests.length > 0 && <span className="absolute top-1 right-0 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"></span>}
                                    </button>
                                </div>
                                {followingSubView === 'requests' ? (
                                    <div className="space-y-4">{pendingRequests.length > 0 ? pendingRequests.map(req => ( <RequestCard key={req.request_id} request={req} onAction={onRelationshipAction} /> )) : <p className="text-center text-gray-500 dark:text-gray-400 py-8">No pending requests.</p>}</div>
                                ) : followingSubView === 'people' ? (
                                    <div className="space-y-4">{followingUsers.map(user => (<FollowingUserCard key={user.id} user={user} onAuthorClick={onAuthorClick} />))}</div>
                                ) : (
                                    <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                        {followingMeals.map(meal => ( <CookbookCard key={meal.id} meal={meal} onSelectMeal={(meal) => router.push(`/recipe?id=${meal.id}`)} session={session} rating={mealRatings[meal.id] || null} onRateMeal={onRateMeal} currentUserId={session?.user?.id} onAuthorClick={onAuthorClick} isFollowLoading={isFollowLoading} onShareMeal={onShareMeal} isFollowing={true}/> ))}
                                    </motion.div>
                                )}
                            </div>
                        )}
                    </div>
                );

            case 'author':
                if (!viewingAuthor) return null;
                return (
                    <div>
                        <button onClick={handleBackToPreviousView} className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white mb-4"><ArrowLeft size={16} /> Back</button>
                        <div className="flex items-center gap-4 mb-6">
                            <img src={viewingAuthor.avatar_url} alt={viewingAuthor.user_nickname} className="w-16 h-16 rounded-full" />
                            <div>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Recipes by</p>
                                <h2 className="text-3xl font-bold dark:text-white">{viewingAuthor.user_nickname}</h2>
                            </div>
                        </div>
                        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {authorPageMeals.filter(meal => meal.is_public !== false).map(meal => (
                                <CookbookCard key={meal.id} meal={meal} onSelectMeal={(meal) => router.push(`/recipe?id=${meal.id}`)} session={session}
                                    rating={mealRatings[meal.id] || null} onRateMeal={onRateMeal} currentUserId={session?.user?.id}
                                    isFollowing={followingList.includes(meal.author?.id)} onAuthorClick={onAuthorClick}
                                    isFollowLoading={isFollowLoading} onShareMeal={onShareMeal} />
                            ))}
                        </motion.div>
                    </div>
                );
            
            case 'personal':
            default:
                return (
                    <div className="space-y-10">
                        <div>
                            <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">My Created Cookbooks</h3>
                            {myCookbooks.length > 0 ? (
                                <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                    {myCookbooks.map(cookbook => (
                                        <CommunityCookbookCard 
                                            key={cookbook.id} 
                                            cookbook={cookbook} 
                                            onSelect={onSelectCookbook}
                                            onAuthorClick={onAuthorClick}
                                            showEditButton={true}
                                            isSaved={savedCookbookIds.has(cookbook.id)}
                                            onSave={onSaveCookbook}
                                            onUnsave={onUnsaveCookbook}
                                        />
                                    ))}
                                </motion.div>
                            ) : ( <p className="text-gray-500 dark:text-gray-400">You haven't created any cookbooks yet. Click 'My Cookbooks' in the toolbar to start.</p> )}
                        </div>
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-2xl font-bold text-gray-800 dark:text-white">My Saved Recipes</h3>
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
                                <CookbookCard 
                                    key={meal.id} 
                                    meal={meal} 
                                    onSelectMeal={(meal) => {
                                    if (selectedCookbook) {
                                        router.push(`/recipe?id=${meal.id}&cookbookId=${selectedCookbook.id}`);
                                    } else {
                                        // Fallback just in case
                                        router.push(`/recipe?id=${meal.id}`);
                                    }
                                    }}
                                    session={session} 
                                    rating={mealRatings[meal.id] || null} 
                                    onRateMeal={onRateMeal} 
                                    currentUserId={session?.user?.id} 
                                    onAuthorClick={onAuthorClick} 
                                    isFollowLoading={isFollowLoading} 
                                    onShareMeal={onShareMeal} 
                                    isFollowing={false}
                                    onDelete={onDeleteRecipe} 
                                />
                                ))}
                            </motion.div>
                            {filteredMyMeals.length === 0 && (
                            <div className="flex flex-col items-center text-center py-10 px-4">
                                <svg 
                                    xmlns="http://www.w3.org/2000/svg" 
                                    className="h-12 w-12 text-gray-400" 
                                    fill="none" 
                                    viewBox="0 0 24 24" 
                                    stroke="currentColor"
                                    strokeWidth={1}>
                                    <path 
                                    strokeLinecap="round" 
                                    strokeLinejoin="round" 
                                    d="M4 6h16M4 12h16M4 18h7" />
                                </svg>
                                <h3 className="mt-4 text-lg font-medium text-gray-800 dark:text-white">No Recipes Found</h3>
                                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                    Start your culinary journey by creating a new recipe or asking the chat for ideas.
                                </p>
                                </div>                         
                            )}
                        </div>
                    </div>
                );
        }
    };
    
    let currentTitle = "My Cookbook";
    if (activeView === 'community') currentTitle = "Discover"; // Renamed
    if (activeView === 'following') currentTitle = "Following";
    if (activeView === 'cookbookDetail') currentTitle = selectedCookbook?.name || "Cookbook";
    if (activeView === 'author') currentTitle = viewingAuthor?.user_nickname || "Creator Profile";

    return (
        <div className="space-y-8">
            <motion.div key={currentTitle} initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
                {activeView === 'cookbookDetail' ? (
                    <button onClick={onBackToCommunity} className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white mb-2">
                        <ArrowLeft size={16} /> Back
                    </button>
                ) : null}
                 {activeView === 'author' ? (
                    <button onClick={handleBackToPreviousView} className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white mb-2">
                        <ArrowLeft size={16} /> Back
                    </button>
                ) : null}
                <h2 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-green-500 to-teal-500 bg-clip-text text-transparent mb-1">
                    {currentTitle}
                </h2>
            </motion.div>

            {activeView !== 'cookbookDetail' && activeView !== 'author' && (
                <div className="p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center gap-2 shadow-inner overflow-x-auto">
                    <button
                     id="tour-target-personal"
                     onClick={() => setActiveView('personal')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'personal' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}>
                        <BookOpen size={16} />
                        <span className="hidden sm:inline">My Cookbook</span>
                    </button>
                    <button
                     id="tour-target-community"
                     onClick={() => setActiveView('community')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'community' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}>
                        <Users size={16} />
                        <span className="hidden sm:inline">Discover</span>
                    </button>
                    <button
                     id="tour-target-following"
                     onClick={() => setActiveView('following')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 flex-shrink-0 ${activeView === 'following' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}>
                        <Heart size={16} />
                        <span className="hidden sm:inline">Following</span>
                    </button>
                    <div className="flex-grow h-full min-w-[24px]"></div>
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
                </div>
            )}

            {renderContent()}

            <AnimatePresence>
              {isCookbookManagerOpen && (
                <CookbookManagerModal
                    isOpen={isCookbookManagerOpen}
                    onClose={() => setIsCookbookManagerOpen(false)}
                    onDataRefresh={onDataRefresh}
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