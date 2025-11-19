import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from "next/navigation";
import { X, Check, Flame, Timer, Clock, Users, UserCheck, ChefHat, Share2, ArrowLeft, Send, Loader2, BookOpen, ShoppingCart, Play } from 'lucide-react'; // Added Play
import ImageUploadButton from '../nutrition_dashboard/ImageUploadButton';
import toast from 'react-hot-toast';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { toPng } from 'html-to-image';
import ShareableMealCard from './ShareableMealCard';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import Link from 'next/link';
import Image from 'next/image'; 
import { supabase } from '@/lib/supabaseClient'; 
import { useCart } from "@/contexts/CartContext"; 
import { API_URL } from '@/lib/config';

// --- NEW COMPONENT IMPORTS ---
import RecipeIngredients from './RecipeIngredients';
import RecipeInstructions from './RecipeInstructions';
import CookingModeOverlay from './CookingModeOverlay';

// --- INTERFACES (Unchanged) ---
interface Author { id: string; user_id: string; user_nickname: string; avatar_url: string; }
interface Ingredient {
  name: string;
  amount?: string;
  woolworths_product_id?: number;
  coles_product_id?: number;
  woolworths_product_name?: string;
  coles_product_name?: string;
  woolworths_image_url?: string;
  coles_image_url?: string;
}
interface Meal {
    id: string;
    name: string;
    image?: string;
    ingredients: Ingredient[];
    instructions: string[] | { step: number; instruction: string }[];
    cookingTime?: number;
    servings?: number;
    difficulty?: 'Easy' | 'Medium' | 'Hard';
    video?: string;
    author?: Author; 
    calories?: number;
    protein?: number;
}
interface RecipeViewerProps {
    meal: Meal;
    session: any;
    userId: string | null; 
    onMealImageUpdate: (mealId: string, newImageUrl: string) => void;
    isDedicatedPage?: boolean; 
    onClose?: () => void; 
    relationshipStatus?: 'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null;
    onRelationshipAction?: (action: 'request' | 'accept' | 'withdraw' | 'remove', author: Author) => void;
    isFollowLoading?: boolean;
    cookbookId?: string | null;
}

// --- PARSE FUNCTION (Unchanged) ---
const parseInstructions = (instructions: Meal['instructions']): string[] => {
    if (Array.isArray(instructions)) {
        return instructions
            .map((step: any) => {
                if (typeof step === 'object' && step !== null && 'instruction' in step) {
                    return step.instruction || '';
                }
                if (typeof step === 'string') {
                    return step;
                }
                return '';
            })
            .map(step => (step || '').trim().replace(/^\d+\.\s*/, ''))
            .filter(step => step);
    }
    if (typeof instructions === 'string') {
        return instructions.split('\n')
            .map(step => step.trim().replace(/^\d+\.\s*/, ''))
            .filter(step => step);
    }
    return [];
};

export default function RecipeViewer({ 
    meal, 
    session, 
    userId, 
    onMealImageUpdate, 
    isDedicatedPage = false, 
    onClose,
    relationshipStatus,
    onRelationshipAction,
    isFollowLoading,
    cookbookId
}: RecipeViewerProps) {
    
    // --- STATE FOR SHOPPING/INGREDIENTS ---
    const { setSelectedItems, allProductsForCart, addDynamicProducts } = useCart(); 
    const [preferredStore, setPreferredStore] = useState<'woolworths' | 'coles'>('woolworths');
    const [isStoreLoading, setIsStoreLoading] = useState(true);
    const [checkedIngredients, setCheckedIngredients] = useState(new Set<number>());

    // --- REFACTORED STATE ---
    // 'overview' and 'recipe' for modal, dedicated page doesn't use this for layout
    const [activeTab, setActiveTab] = useState(isDedicatedPage ? 'recipe' : 'overview');
    const [isCookingMode, setIsCookingMode] = useState(false); // NEW: Controls overlay
    const router = useRouter();
    // --- Existing State ---
    const [isUploading, setIsUploading] = useState(false); // For completion screen
    const shareCardRef = useRef(null);
    const isMobileApp = useIsMobileApp();
    const instructions = parseInstructions(meal.instructions);

    // --- SHOPPABLE LOGIC (Unchanged) ---
    const isShoppable = useMemo(() => {
        if (!meal.ingredients || meal.ingredients.length === 0) {
            return false;
        }
        const firstIngredient = meal.ingredients[0];
        return !!(firstIngredient.woolworths_product_id || firstIngredient.coles_product_id || firstIngredient.woolworths_product_name);
    }, [meal.ingredients]);

    // --- EFFECT: Get user's default store (Unchanged) ---
    useEffect(() => {
      if (!userId || !isShoppable) {
        setIsStoreLoading(false);
        return;
      }
      
      const fetchUserPreferences = async () => {
        setIsStoreLoading(true);
        const { data, error } = await supabase
          .from('users')
          .select('usual_shops')
          .eq('user_id', userId)
          .maybeSingle();
        
        if (data?.usual_shops && Array.isArray(data.usual_shops) && data.usual_shops.length > 0) {
          const defaultShop = data.usual_shops[0].toLowerCase();
          if (defaultShop === 'coles' || defaultShop === 'woolworths') {
            setPreferredStore(defaultShop);
          }
        }
        setIsStoreLoading(false);
      };

      fetchUserPreferences();
    }, [userId, isShoppable]);

    // --- SHARE FUNCTION (Unchanged) ---
    const handleShare = async () => {
        if (!shareCardRef.current || !meal) return;
        const toastId = toast.loading("Creating share image...");
        let errorOccurred: Error | null = null;
        try {
            const dataUrl = await toPng(shareCardRef.current, { pixelRatio: 2 });
            if (Capacitor.isNativePlatform()) {
                const result = await Filesystem.writeFile({
                    path: `share-${Date.now()}.png`,
                    data: dataUrl,
                    directory: Directory.Cache,
                });
                await Share.share({
                    title: meal.name,
                    text: `Check out this recipe for ${meal.name}!`,
                    files: [result.uri],
                    dialogTitle: 'Share Recipe',
                });
                toast.success("Shared!", { id: toastId });
            } else if (navigator.share) {
                const blob = await (await fetch(dataUrl)).blob();
                const file = new File([blob], `${meal.name}.png`, { type: blob.type });
                await navigator.share({
                    title: meal.name,
                    text: `Check out this recipe for ${meal.name}!`,
                    files: [file],
                });
                toast.success("Ready to share!", { id: toastId });
            } else {
                toast.error("Sharing is not supported on this browser.", { id: toastId });
            }
        } catch (error) {
            errorOccurred = error as Error;
            const errorMessage = errorOccurred.message;
            if (errorMessage !== 'Share canceled' && !errorMessage.includes('AbortError')) {
                toast.error("Could not share image.", { id: toastId });
                console.error(error);
            } else {
                toast.dismiss(toastId);
            }
        }
    };

    // --- INGREDIENT/CART FUNCTIONS (Moved to RecipeIngredients, but logic is called from here) ---
    const toggleIngredient = (index: number) => {
        const newChecked = new Set(checkedIngredients);
        newChecked.has(index) ? newChecked.delete(index) : newChecked.add(index);
        setCheckedIngredients(newChecked);
    };

    const handleAddSelectedToCart = async () => {
      const selectedIndexes = Array.from(checkedIngredients);
      if (selectedIndexes.length === 0) {
        toast.error("Please select some ingredients to add.");
        return;
      }
      const toastId = toast.loading('Adding ingredients to cart...');
      
      const itemsToAdd: Record<number, { quantity: number; price: number }> = {};
      let itemsMissingFromContext: number[] = [];
      let itemsFound = 0;
      let itemsNotFound = 0;

      for (const index of selectedIndexes) {
        const ing = meal.ingredients[index];
        if (!ing) continue;
        const targetProductId = preferredStore === 'woolworths' ? ing.woolworths_product_id : ing.coles_product_id;
        const productData = allProductsForCart.find(p => p.id === targetProductId);
        if (productData) {
          itemsToAdd[productData.id] = { quantity: 1, price: productData.price };
          itemsFound++;
        } else {
          itemsMissingFromContext.push(targetProductId);
        }
      }

      if (itemsMissingFromContext.length > 0) {
        try {
          const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` };
          const response = await fetch(`${API_URL}/get-products-by-ids`, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ product_ids: itemsMissingFromContext }),
          });
          if (!response.ok) throw new Error('Failed to fetch product details.');
          const newProducts: any[] = await response.json(); // Define 'any' for SearchResult
          
          // Add to cart's "memory"
          addDynamicProducts(newProducts.map(p => ({
            id: p.db_id, db_id: p.db_id, item_name: p.product_name, price: p.price,
            vendor: p.vendor as 'woolworths' | 'coles', image_url: p.image_url,
            woolworths_product_id: p.vendor === 'woolworths' ? p.id : undefined,
            coles_product_id: p.vendor === 'coles' ? p.id : undefined,
            prices: { woolworths: [], coles: [] }, category: p.category_path,
          })));
          
          for (const product of newProducts) {
            itemsToAdd[product.db_id] = { quantity: 1, price: product.price };
            itemsFound++;
          }
        } catch (error: any) {
          console.error("Failed to fetch missing products:", error);
          itemsNotFound = itemsMissingFromContext.length;
        }
      }

      if (itemsFound > 0) {
        setSelectedItems(prevItems => ({ ...prevItems, ...itemsToAdd }));
        if (itemsNotFound > 0) {
          toast.success(`${itemsFound} ingredients added! ${itemsNotFound} were unavailable.`, { id: toastId });
        } else {
          toast.success(`${itemsFound} ingredients added to cart!`, { id: toastId });
        }
        setCheckedIngredients(new Set());
      } else {
        toast.error('Could not find any of the selected ingredients.', { id: toastId });
      }
    };
    
    // --- FOLLOW BUTTON (Unchanged) ---
    const renderFollowButton = () => {
        if (!meal.author) return null;
        const handleAction = () => {
            if (!onRelationshipAction) return;
            switch (relationshipStatus) {
                case 'pending_me': onRelationshipAction('accept', meal.author!); break;
                case 'not_friends': onRelationshipAction('request', meal.author!); break;
                case 'friends':
                    if (confirm(`Are you sure you want to remove ${meal.author.user_nickname} as a Foodie?`)) {
                        onRelationshipAction('remove', meal.author!);
                    }
                    break;
                default: break;
            }
        };
        const buttonText = () => {
            switch (relationshipStatus) {
                case 'friends': return 'Foodie (Remove)';
                case 'pending_them': return 'Request Sent';
                case 'pending_me': return 'Accept Request';
                case 'not_friends': default: return 'Add Foodie';
            }
        };
        const buttonColor = () => {
            switch (relationshipStatus) {
                case 'friends': return 'bg-green-100 text-green-700 hover:bg-green-200';
                case 'pending_them': return 'bg-gray-100 text-gray-500 cursor-not-allowed';
                case 'pending_me': return 'bg-emerald-500 text-white hover:bg-emerald-600';
                case 'not_friends': default: return 'bg-purple-500 text-white hover:bg-purple-600';
            }
        };
        return (
            <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleAction}
                disabled={isFollowLoading || relationshipStatus === 'pending_them'}
                className={`flex-1 py-2 px-4 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${buttonColor()}`}
            >
                {isFollowLoading ? <Loader2 size={18} className="animate-spin" /> : relationshipStatus === 'not_friends' ? <Send size={16} /> : <UserCheck size={16} />}
                {buttonText()}
            </motion.button>
        );
    };

    // --- DYNAMIC CLASSES ---
    const containerClasses = isDedicatedPage
        ? "w-full max-w-6xl mx-auto py-8 px-4" // Wider container for 2-col
        : "bg-white/95 backdrop-blur-md w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden border border-white/50 flex flex-col";
    
    // Modal content area
    const modalContentAreaClasses = `flex-1 min-h-0 overflow-y-auto ${isMobileApp ? 'p-4' : 'p-8'} overscroll-contain`;

    // --- RENDER FUNCTION ---
    return (
        <div className={containerClasses}>
            
             {/* Shareable Card Ref (Unchanged) */}
            <div className="fixed -left-[9999px] top-0">
                <ShareableMealCard ref={shareCardRef} meal={meal} />
            </div>

            {/* ===== START: DEDICATED PAGE LAYOUT ===== */}
            {isDedicatedPage && (
                <>
                    {/* Header/Author Info */}
                    <div className="flex justify-between items-start mb-6 pb-4 border-b">
                        <div className="flex items-center gap-4">
                            <Link href={`/user/${meal.author?.user_id}`} className="flex items-center gap-3 group">
                                <img src={meal.author?.avatar_url || "https://placehold.co/50x50/cccccc/ffffff?text=U"} alt={meal.author?.user_nickname} className="w-12 h-12 rounded-full object-cover border-2 border-purple-400" />
                                <div>
                                    <h3 className="text-sm font-semibold text-gray-500">Recipe by</h3>
                                    <h2 className="text-xl font-bold text-gray-800 group-hover:text-purple-600 transition-colors">{meal.author?.user_nickname || 'Unknown Creator'}</h2>
                                </div>
                            </Link>
                        </div>
                        {meal.author && session?.user?.id !== meal.author.user_id && (
                            <div className="flex gap-2">
                               {renderFollowButton()}
                               <Link href={`/user/${meal.author.user_id}`} className="py-2 px-4 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 flex items-center gap-2 text-sm">
                                    <BookOpen size={16} /> View Profile
                               </Link>
                            </div>
                        )}
                    </div>
                    
                    {/* Back Button */}
                    <motion.button 
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                        // This is the new "smart" back button logic
                        if (cookbookId) {
                            // If we know which cookbook we came from,
                            // navigate there directly to rebuild the state.
                            router.push(`/cookbook?view=cookbookDetail&id=${cookbookId}`);
                        } else {
                            // Otherwise, just go back one page.
                            router.back();
                        }
                        }} 
                        className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6"
                    >
                        <ArrowLeft size={16} /> Back to Cookbook
                    </motion.button>

                    {/* --- NEW 2-COLUMN LAYOUT --- */}
                    <div className="flex flex-col lg:flex-row lg:gap-12">

                        {/* --- LEFT (STICKY) COLUMN --- */}
                        <div className="w-full lg:w-1/3 lg:sticky lg:top-8 self-start">
                            {/* Title & Meta (Mobile) */}
                            <div className="lg:hidden mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-3">{meal.name}</h1>
                                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500">
                                    {meal.cookingTime && <div className="flex items-center gap-1.5"><Clock size={16} /><span>{meal.cookingTime} min</span></div>}
                                    {meal.servings && <div className="flex items-center gap-1.5"><Users size={16} /><span>{meal.servings} servings</span></div>}
                                    {meal.difficulty && <div className="flex items-center gap-1.5"><ChefHat size={16} /><span>{meal.difficulty}</span></div>}
                                    {meal.calories && <div className="flex items-center gap-1.5"><Flame size={16} /><span>{meal.calories} kcal</span></div>}
                                </div>
                            </div>
                            
                            {/* Media (Image/Video) */}
                            <div className="mb-6 shadow-xl border-4 border-white rounded-2xl overflow-hidden aspect-square">
                                {meal.video ? (
                                    <video
                                        src={meal.video}
                                        controls loop muted playsInline
                                        className="w-full h-full object-cover"
                                    />
                                ) : meal.image ? (
                                    <img
                                        src={meal.image}
                                        alt={`Image for ${meal.name}`}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center">
                                        <ChefHat size={64} className="text-orange-600 opacity-50" />
                                    </div>
                                )}
                            </div>
                            
                            {/* Actions */}
                            <motion.button 
                                whileHover={{ scale: 1.02 }} 
                                whileTap={{ scale: 0.98 }} 
                                onClick={() => setIsCookingMode(true)} 
                                className="w-full py-4 mb-4 bg-slate-800 text-white rounded-2xl font-semibold hover:bg-slate-700 transition-colors flex-shrink-0 flex items-center justify-center gap-2"
                            >
                                <Play size={18} />
                                Start Cooking Mode
                            </motion.button>
                        </div>

                        {/* --- RIGHT (SCROLLING) COLUMN --- */}
                        <div className="w-full lg:w-2/3 mt-6 lg:mt-0">
                            {/* Title & Meta (Desktop) */}
                            <div className="hidden lg:block mb-8">
                                <h1 className="text-5xl font-bold text-gray-900 mb-4">{meal.name}</h1>
                                <div className="flex flex-wrap gap-x-8 gap-y-2 text-base text-gray-600">
                                    {meal.cookingTime && <div className="flex items-center gap-2"><Clock size={18} /><span>{meal.cookingTime} min</span></div>}
                                    {meal.servings && <div className="flex items-center gap-2"><Users size={18} /><span>{meal.servings} servings</span></div>}
                                    {meal.difficulty && <div className="flex items-center gap-2"><ChefHat size={18} /><span>{meal.difficulty}</span></div>}
                                    {meal.calories && <div className="flex items-center gap-2"><Flame size={18} /><span>{meal.calories} kcal</span></div>}
                                </div>
                            </div>

                            {/* Ingredients Component */}
                            <div className="p-6 bg-white rounded-2xl shadow-lg mb-8">
                                <RecipeIngredients
                                    meal={meal}
                                    isShoppable={isShoppable}
                                    isStoreLoading={isStoreLoading}
                                    preferredStore={preferredStore}
                                    onStoreChange={setPreferredStore}
                                    checkedIngredients={checkedIngredients}
                                    onToggleIngredient={toggleIngredient}
                                    onAddSelectedToCart={handleAddSelectedToCart}
                                />
                            </div>

                            {/* Instructions Component */}
                            <div className="p-6 bg-white rounded-2xl shadow-lg">
                                <RecipeInstructions
                                    instructions={instructions}
                                    onStartCooking={() => setIsCookingMode(true)}
                                />
                            </div>
                        </div>
                    </div>
                </>
            )}
            {/* ===== END: DEDICATED PAGE LAYOUT ===== */}


            {/* ===== START: MODAL LAYOUT ===== */}
            {!isDedicatedPage && (
                <div className="flex flex-col min-h-0 flex-1">
                    {/* Modal Header */}
                    <div className={`relative ${isMobileApp ? 'p-4 pt-6' : 'p-8'} bg-gradient-to-br from-slate-50 to-white border-b border-slate-100 flex-shrink-0`}>
                        <button onClick={onClose} className={`absolute ${isMobileApp ? 'top-4 right-4' : 'top-6 right-6'} p-2 rounded-full hover:bg-slate-100 transition-colors z-10`}>
                            <X size={20} className="text-slate-400" />
                        </button>
                        <div className={`${isMobileApp ? 'pr-16' : 'pr-12'}`}>
                            <h1 className={`${isMobileApp ? 'text-2xl' : 'text-4xl'} font-light text-slate-800 mb-3 tracking-tight line-clamp-2`}>{meal.name}</h1>
                            <div className={`flex ${isMobileApp ? 'flex-wrap gap-3' : 'gap-6'} text-sm text-slate-500`}>
                                {meal.cookingTime && <div className="flex items-center gap-1.5"><Clock size={16} /><span>{meal.cookingTime} min</span></div>}
                                {meal.servings && <div className="flex items-center gap-1.5"><Users size={16} /><span>{meal.servings} servings</span></div>}
                                {meal.difficulty && <div className="flex items-center gap-1.5"><ChefHat size={16} /><span>{meal.difficulty}</span></div>}
                            </div>
                        </div>
                    </div>
                
                    {/* SIMPLIFIED Tab Navigation */}
                    <div className={`${isDedicatedPage ? 'py-4' : 'py-6'} border-b border-slate-100 flex-shrink-0 ${isMobileApp ? 'px-4' : 'px-8'}`}>
                        <div className="flex gap-1 bg-slate-50 p-1 rounded-xl">
                        {['overview', 'recipe'].map((tab) => (
                            <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`flex-1 ${isMobileApp ? 'py-2 px-2' : 'py-3 px-4'} rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                            {tab === 'recipe' ? 'Recipe' : 'Overview'}
                            </button>
                        ))}
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className={modalContentAreaClasses}>
                        <AnimatePresence mode="wait">
                        {activeTab === 'overview' && (
                            <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="text-center flex flex-col justify-center min-h-full py-8">
                                <div className="mb-8">
                                    {(meal.video || meal.image) ? (
                                    <div className="mb-6 mx-auto shadow-lg border-4 border-white rounded-xl overflow-hidden w-40 h-40">
                                        {meal.video ? (
                                            <video src={meal.video} controls loop muted playsInline className="w-full h-full object-cover" />
                                        ) : (
                                            <img src={meal.image} alt={`Image for ${meal.name}`} className="w-full h-full object-cover" />
                                        )}
                                    </div>
                                    ) : (
                                    <div className="w-24 h-24 mb-6 mx-auto bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center">
                                        <ChefHat size={32} className="text-orange-600" />
                                    </div>
                                    )}
                                    <h2 className="text-2xl font-light text-slate-800 mb-4">Ready to create something delicious?</h2>
                                    <p className="text-slate-600 leading-relaxed max-w-md mx-auto">This recipe will guide you through each step with care. Take your time and enjoy the process.</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto mb-6">
                                    <div className="text-center"><div className="text-2xl font-light text-slate-800">{meal.ingredients.length}</div><div className="text-sm text-slate-500">Ingredients</div></div>
                                    <div className="text-center"><div className="text-2xl font-light text-slate-800">{instructions.length}</div><div className="text-sm text-slate-500">Steps</div></div>
                                </div>
                                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setActiveTab('recipe')} className="px-8 py-4 bg-slate-800 text-white rounded-2xl font-light hover:bg-slate-700 transition-colors">View Recipe</motion.button>
                            </motion.div>
                        )}

                        {activeTab === 'recipe' && (
                            <motion.div key="recipe" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col h-full py-8">
                                {/* Ingredients Component */}
                                <div className="mb-8">
                                    <RecipeIngredients
                                        meal={meal}
                                        isShoppable={isShoppable}
                                        isStoreLoading={isStoreLoading}
                                        preferredStore={preferredStore}
                                        onStoreChange={setPreferredStore}
                                        checkedIngredients={checkedIngredients}
                                        onToggleIngredient={toggleIngredient}
                                        onAddSelectedToCart={handleAddSelectedToCart}
                                    />
                                </div>

                                {/* Instructions Component */}
                                <div className="mb-8">
                                    <RecipeInstructions
                                        instructions={instructions}
                                        onStartCooking={() => setIsCookingMode(true)}
                                    />
                                </div>
                            </motion.div>
                        )}
                        </AnimatePresence>
                    </div>
                </div>
            )}
            {/* ===== END: MODAL LAYOUT ===== */}


            {/* --- NEW COOKING MODE OVERLAY --- */}
            <AnimatePresence>
                {isCookingMode && (
                    <CookingModeOverlay
                        mealName={meal.name}
                        instructions={instructions}
                        onClose={() => setIsCookingMode(false)}
                        // Pass props for completion screen
                        mealId={meal.id}
                        session={session}
                        onMealImageUpdate={onMealImageUpdate}
                        onShare={handleShare}
                        isUploading={isUploading}
                        setIsUploading={setIsUploading}
                        onModalClose={onClose} // Pass the modal's close fn
                    />
                )}
            </AnimatePresence>

        </div>
    );
}