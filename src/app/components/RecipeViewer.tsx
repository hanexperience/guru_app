import React, { useState, useEffect, useRef, useMemo } from 'react'; // <-- 1. useMemo is added
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Flame, Timer, Clock, Users, UserCheck, ChefHat, Share2, ArrowLeft, Send, Loader2, BookOpen, ShoppingCart } from 'lucide-react';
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
import WoolLogo from "@/public/woolworths.svg"; 
import ColesLogo from "@/public/coles.svg"; 
import { API_URL } from '@/lib/config';

// --- EXPANDED INTERFACES ---
interface Author { id: string; user_id: string; user_nickname: string; avatar_url: string; }

// --- THIS INTERFACE MUST BE FLEXIBLE ---
// It now handles both old and new formats
interface Ingredient {
  name: string;
  amount?: string; // Old format might not have this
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
    ingredients: Ingredient[]; // Use new Ingredient interface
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
}

const parseInstructions = (instructions: Meal['instructions']): string[] => {
    // ... (This function is fine, no changes)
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
    isFollowLoading
}: RecipeViewerProps) {
    
    // --- NEW STATE ---
    const { setSelectedItems, allProductsForCart, addDynamicProducts } = useCart(); 
    const [preferredStore, setPreferredStore] = useState<'woolworths' | 'coles'>('woolworths');
    const [isStoreLoading, setIsStoreLoading] = useState(true);

    // --- Existing State ---
    const [activeTab, setActiveTab] = useState('overview');
    const [currentStep, setCurrentStep] = useState(0);
    const [checkedIngredients, setCheckedIngredients] = useState(new Set<number>());
    const [cookingTimer, setCookingTimer] = useState(0);
    const [isTimerRunning, setIsTimerRunning] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const shareCardRef = useRef(null);
    const isMobileApp = useIsMobileApp();
    const instructions = parseInstructions(meal.instructions);
    const totalSteps = instructions.length;

    // --- 2. THIS IS THE NEW LOGIC ---
    // This checks if the recipe has product data (new format) or is just names (old format)
    const isShoppable = useMemo(() => {
        if (!meal.ingredients || meal.ingredients.length === 0) {
            return false;
        }
        // Check the *first* ingredient for new-format keys.
        // This assumes a recipe is either all-new or all-old.
        const firstIngredient = meal.ingredients[0];
        return !!(firstIngredient.woolworths_product_id || firstIngredient.coles_product_id || firstIngredient.woolworths_product_name);
    }, [meal.ingredients]);
    // --- END OF NEW LOGIC ---


    // --- NEW EFFECT: Get user's default store ---
    useEffect(() => {
      // --- 3. ONLY FETCH PREFERENCES IF THE RECIPE IS SHOPPABLE ---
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
    }, [userId, isShoppable]); // <-- Also depends on isShoppable


    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isTimerRunning && cookingTimer > 0) {
            interval = setInterval(() => {
                setCookingTimer(time => time - 1);
            }, 1000);
        } else if (cookingTimer === 0) {
            setIsTimerRunning(false);
        }
        return () => clearInterval(interval);
    }, [isTimerRunning, cookingTimer]);

    useEffect(() => {
        if (activeTab === 'cooking' && (window as any).KeepAwake) {
            (window as any).KeepAwake.keepAwake();
            return () => (window as any).KeepAwake.allowSleep();
        }
    }, [activeTab]);

    const handleShare = async () => {
        // ... (Sharing logic remains the same) ...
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

    const startTimer = (minutes: number) => {
        setCookingTimer(minutes * 60);
        setIsTimerRunning(true);
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const toggleIngredient = (index: number) => {
        const newChecked = new Set(checkedIngredients);
        newChecked.has(index) ? newChecked.delete(index) : newChecked.add(index);
        setCheckedIngredients(newChecked);
    };

    const nextStep = () => {
        if (currentStep < totalSteps - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            setActiveTab('complete');
        }
    };
    const prevStep = () => setCurrentStep(prev => Math.max(0, prev - 1));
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

      // 1. First pass: Check what we *already* have in the cart context
      for (const index of selectedIndexes) {
        const ing = meal.ingredients[index];
        if (!ing) continue;

        const targetProductId = preferredStore === 'woolworths' 
          ? ing.woolworths_product_id 
          : ing.coles_product_id;

        const productData = allProductsForCart.find(p => p.id === targetProductId);

        if (productData) {
          itemsToAdd[productData.id] = { quantity: 1, price: productData.price };
          itemsFound++;
        } else {
          // If not found, add its ID to a list to fetch
          itemsMissingFromContext.push(targetProductId);
        }
      }

      // 2. Second pass: Fetch any missing products
      if (itemsMissingFromContext.length > 0) {
        try {
          const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` };
          const response = await fetch(`${API_URL}/get-products-by-ids`, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ product_ids: itemsMissingFromContext }),
          });
          
          if (!response.ok) throw new Error('Failed to fetch product details.');

          const newProducts: SearchResult[] = await response.json();

          // Add these new products to the cart's "memory"
          addDynamicProducts(newProducts.map(p => ({
            id: p.db_id, // Use db_id as the primary key
            db_id: p.db_id,
            item_name: p.product_name,
            price: p.price,
            vendor: p.vendor as 'woolworths' | 'coles',
            image_url: p.image_url,
            woolworths_product_id: p.vendor === 'woolworths' ? p.id : undefined,
            coles_product_id: p.vendor === 'coles' ? p.id : undefined,
            prices: { woolworths: [], coles: [] },
            category: p.category_path,
          })));
          
          // Now add them to our `itemsToAdd` list
          for (const product of newProducts) {
            itemsToAdd[product.db_id] = { quantity: 1, price: product.price };
            itemsFound++;
          }

        } catch (error: any) {
          console.error("Failed to fetch missing products:", error);
          itemsNotFound = itemsMissingFromContext.length;
        }
      }

      // 3. Final step: Update the cart
      if (itemsFound > 0) {
        setSelectedItems(prevItems => ({
          ...prevItems,
          ...itemsToAdd
        }));
        
        if (itemsNotFound > 0) {
          toast.success(`${itemsFound} ingredients added! ${itemsNotFound} were unavailable.`, { id: toastId });
        } else {
          toast.success(`${itemsFound} ingredients added to cart!`, { id: toastId });
        }
        // Clear the checks
        setCheckedIngredients(new Set());
      } else {
        toast.error('Could not find any of the selected ingredients.', { id: toastId });
      }
    };
    // --- NEW FUNCTION: Add to Cart ---
    const handleAddAllToCart = () => {
      const toastId = toast.loading('Adding ingredients to cart...');
      
      const itemsToAdd: Record<number, { quantity: number; price: number }> = {};
      let itemsFound = 0;
      let itemsMissing = 0;
      
      for (const ing of meal.ingredients) {
        const targetProductId = preferredStore === 'woolworths' 
          ? ing.woolworths_product_id 
          : ing.coles_product_id;

        // Find the full product from the cart context
        // NOTE: This relies on 'allProductsForCart' being populated,
        // which your smart_groceries page already does. If products
        // are missing, they may need to be "loaded" first.
        const productData = allProductsForCart.find(p => p.id === targetProductId);

        if (productData) {
          // Assume quantity of 1 for each ingredient
          itemsToAdd[productData.id] = { quantity: 1, price: productData.price };
          itemsFound++;
        } else {
          itemsMissing++;
          console.warn(`Product ID ${targetProductId} not found in allProductsForCart context.`);
          // TODO: You could add logic here to fetch missing product details
          // from the DB if `allProductsForCart` doesn't have it.
        }
      }

      if (itemsFound > 0) {
        setSelectedItems(prevItems => ({
          ...prevItems,
          ...itemsToAdd
        }));
        
        if (itemsMissing > 0) {
          toast.success(`${itemsFound} ingredients added! ${itemsMissing} were unavailable.`, { id: toastId });
        } else {
          toast.success('All ingredients added to cart!', { id: toastId });
        }
      } else {
        toast.error('Could not find any of the ingredients.', { id: toastId });
      }
    };

    const renderFollowButton = () => {
        if (!meal.author) return null;

        const handleAction = () => {
            if (!onRelationshipAction) return;

            switch (relationshipStatus) {
                case 'pending_me':
                    onRelationshipAction('accept', meal.author!);
                    break;
                case 'not_friends':
                    onRelationshipAction('request', meal.author!);
                    break;
                case 'friends':
                    if (confirm(`Are you sure you want to remove ${meal.author.user_nickname} as a Foodie?`)) {
                        onRelationshipAction('remove', meal.author!);
                    }
                    break;
                default:
                    break;
            }
        };

        const buttonText = () => {
            switch (relationshipStatus) {
                case 'friends':
                    return 'Foodie (Remove)';
                case 'pending_them':
                    return 'Request Sent';
                case 'pending_me':
                    return 'Accept Request';
                case 'not_friends':
                default:
                    return 'Add Foodie';
            }
        };

        const buttonColor = () => {
            switch (relationshipStatus) {
                case 'friends':
                    return 'bg-green-100 text-green-700 hover:bg-green-200';
                case 'pending_them':
                    return 'bg-gray-100 text-gray-500 cursor-not-allowed';
                case 'pending_me':
                    return 'bg-emerald-500 text-white hover:bg-emerald-600';
                case 'not_friends':
                default:
                    return 'bg-purple-500 text-white hover:bg-purple-600';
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


const containerClasses = isDedicatedPage
        ? "w-full max-w-5xl mx-auto pt-8"
        : "bg-white/95 backdrop-blur-md w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden border border-white/50 flex flex-col";
    
    const contentAreaClasses = isDedicatedPage
        ? "mt-6 p-6 bg-white rounded-2xl shadow-xl min-h-[70vh] flex flex-col"
        : `flex-1 min-h-0 overflow-y-auto ${isMobileApp ? 'p-4' : 'p-8'} overscroll-contain`;

    return (
        
        <div className={containerClasses}>
            
             {/* Shareable Card Ref for Native Share */}
            <div className="fixed -left-[9999px] top-0">
                <ShareableMealCard ref={shareCardRef} meal={meal} />
            </div>

            {/* Header/Author Info for Dedicated Page */}
            {isDedicatedPage && (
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
            )}

            {/* Close Button for Dedicated Page */}
            {isDedicatedPage && (
                 <motion.button 
                    whileTap={{ scale: 0.95 }}
                    onClick={() => window.history.back()} 
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mt-4"
                >
                    <ArrowLeft size={16} /> Back to Cookbook
                </motion.button>
            )}
            {/* Content Container */}
            <div className={contentAreaClasses}>
                 {/* Modal Header (only used if NOT a dedicated page) */}
                {!isDedicatedPage && (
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
                )}
                
                {/* Dedicated Page Title (if page) */}
                {isDedicatedPage && (
                    <div className="mb-6">
                        <h1 className="text-4xl font-bold text-gray-900 mb-3">{meal.name}</h1>
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500">
                            {meal.cookingTime && <div className="flex items-center gap-1.5"><Clock size={16} /><span>{meal.cookingTime} min</span></div>}
                            {meal.servings && <div className="flex items-center gap-1.5"><Users size={16} /><span>{meal.servings} servings</span></div>}
                            {meal.difficulty && <div className="flex items-center gap-1.5"><ChefHat size={16} /><span>{meal.difficulty}</span></div>}
                            {meal.calories && <div className="flex items-center gap-1.5"><Flame size={16} /><span>{meal.calories} kcal</span></div>}
                        </div>
                    </div>
                )}


{/* Tab Navigation */}
                <div className={`${isDedicatedPage ? 'py-4' : 'py-6'} border-b border-slate-100 flex-shrink-0`}>
                    <div className="flex gap-1 bg-slate-50 p-1 rounded-xl">
                    {['overview', 'ingredients', 'cooking'].map((tab) => (
                        <button
                        key={tab}
                        onClick={() => { setActiveTab(tab); if (tab === 'cooking') setCurrentStep(0); }}
                        className={`flex-1 ${isMobileApp ? 'py-2 px-2' : 'py-3 px-4'} rounded-lg text-sm font-medium transition-all ${activeTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                    </div>
                </div>

                {/* Tab Content */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    <AnimatePresence mode="wait">
                    {activeTab === 'overview' && (
                        <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="text-center flex flex-col justify-center min-h-full py-8">
                        <div className="mb-8">
                            {/* Conditional Media Display: Video -> Image -> Fallback */}
                            {(meal.video || meal.image) ? (
                            <div className="mb-6 mx-auto shadow-lg border-4 border-white rounded-xl overflow-hidden">
                                
                                {meal.video ? (
                                <div className="relative" style={{ 
                                    paddingBottom: '56.25%', 
                                    height: 0, 
                                    width: '100%',
                                    maxWidth: '350px', 
                                    margin: '0 auto' 
                                }}>
                                    <video
                                    src={meal.video}
                                    controls
                                    loop
                                    muted
                                    playsInline
                                    className="absolute top-0 left-0 w-full h-full object-contain"
                                    >
                                    Your browser does not support the video tag.
                                    </video>
                                </div>
                                ) : (
                                <div className="w-40 h-40 mx-auto rounded-full overflow-hidden">
                                    <img
                                    src={meal.image}
                                    alt={`Image for ${meal.name}`}
                                    className="w-full h-full object-cover"
                                    />
                                </div>
                                )}
                            </div>
                            ) : (
                            <div className="w-24 h-24 mb-6 mx-auto bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center">
                                <ChefHat size={32} className="text-orange-600" />
                            </div>
                            )}

                        
                            <h2 className="text-2xl font-light text-slate-800 mb-4">Ready to create something delicious?</h2><p className="text-slate-600 leading-relaxed max-w-md mx-auto">This recipe will guide you through each step with care. Take your time and enjoy the process.</p></div>
                            
                            
                            <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto mb-6"><div className="text-center"><div className="text-2xl font-light text-slate-800">{meal.ingredients.length}</div><div className="text-sm text-slate-500">Ingredients</div></div><div className="text-center"><div className="text-2xl font-light text-slate-800">{totalSteps}</div><div className="text-sm text-slate-500">Steps</div></div></div>
                            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setActiveTab('ingredients')} className="px-8 py-4 bg-slate-800 text-white rounded-2xl font-light hover:bg-slate-700 transition-colors">Let's start cooking</motion.button>
                        </motion.div>
                    )}

                    {/* --- THIS IS THE UPDATED SECTION --- */}
{activeTab === 'ingredients' && (
                        <motion.div key="ingredients" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col h-full py-8">
                          
                          {/* --- START OF CONDITIONAL RENDER --- */}
                          {isShoppable ? (
                            <>
                              {/* --- A. SHOPPABLE UI (New Format) --- */}
                              
                              {/* Store Selector */}
                              <div className="mb-6">
                                <h3 className="text-2xl font-light text-slate-800 mb-2">Ingredients</h3>
                                <p className="text-slate-500 text-sm mb-3">Select your store to see products and add to cart.</p>
                                
                                {isStoreLoading ? (
                                  <div className="h-12 bg-gray-100 rounded-lg animate-pulse"></div>
                                ) : (
                                  <div className="flex gap-1 bg-slate-50 p-1 rounded-xl">
                                    <button
                                      onClick={() => setPreferredStore('woolworths')}
                                      className={`flex-1 flex items-center justify-center gap-2 ${isMobileApp ? 'py-2 px-2' : 'py-3 px-4'} rounded-lg text-sm font-medium transition-all ${preferredStore === 'woolworths' ? 'bg-white text-green-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                      <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />
                                      Woolworths
                                    </button>
                                    <button
                                      onClick={() => setPreferredStore('coles')}
                                      className={`flex-1 flex items-center justify-center gap-2 ${isMobileApp ? 'py-2 px-2' : 'py-3 px-4'} rounded-lg text-sm font-medium transition-all ${preferredStore === 'coles' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                      <Image src={ColesLogo} alt="Coles" width={20} height={20} />
                                      Coles
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Ingredient List with Checkboxes */}
                              <div className="space-y-3 flex-1">
                                {meal.ingredients.map((ing, index) => {
                                  // --- ROBUST FALLBACK LOGIC ---
                                  const product = {
                                    name: (preferredStore === 'woolworths' 
                                      ? ing.woolworths_product_name 
                                      : ing.coles_product_name) || ing.name, // Fallback to ing.name
                                    image: (preferredStore === 'woolworths' 
                                      ? ing.woolworths_image_url 
                                      : ing.coles_image_url) || null
                                  };
                                  const displayImage = product.image || "https://placehold.co/50x50/cccccc/ffffff?text=?";
                                  // --- END FALLBACK LOGIC ---

                                  const isChecked = checkedIngredients.has(index);

                                  return (
                                    <motion.div 
                                      key={index} 
                                      initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}
                                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer ${isChecked ? 'bg-green-50 border-green-200' : 'bg-white/50 border-slate-200 hover:border-slate-300'}`} 
                                      onClick={() => toggleIngredient(index)}
                                    >
                                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0 ${isChecked ? 'bg-green-500 border-green-500' : 'border-slate-300'}`}>
                                        {isChecked && <Check size={12} className="text-white" />}
                                      </div>
                                      
                                      <Image src={displayImage} alt={product.name} width={40} height={40} className="rounded object-contain bg-white" />
                                      
                                      <div className="flex-1 min-w-0">
                                        <span className={`block font-light ${isChecked ? 'text-green-700 line-through' : 'text-slate-800'}`}>
                                          {product.name}
                                        </span>
                                        <span className="text-sm text-slate-500">
                                          {ing.amount || ''}
                                        </span>
                                      </div>
                                    </motion.div>
                                  );
                                })}
                              </div>
                              
                              {/* Add to Cart Button */}
                              <motion.button 
                                whileHover={{ scale: 1.02 }} 
                                whileTap={{ scale: 0.98 }} 
                                onClick={handleAddSelectedToCart}
                                disabled={checkedIngredients.size === 0}
                                className="w-full py-4 mt-8 bg-blue-600 text-white rounded-2xl font-semibold hover:bg-blue-700 transition-colors flex-shrink-0 flex items-center justify-center gap-2"
                              >
                                <ShoppingCart size={18} />
                                Add {checkedIngredients.size > 0 ? `${checkedIngredients.size} Selected` : 'Selected'} to Cart
                              </motion.button>
                            </>
                          ) : (
                            <>
                              {/* --- B. SIMPLE LIST UI (Old Format) --- */}

                              <div className="mb-6">
                                <h3 className="text-2xl font-light text-slate-800 mb-2">Ingredients</h3>
                                <p className="text-slate-500 text-sm mb-3">A simple checklist for your recipe.</p>
                              </div>
                              
                              <div className="space-y-3 flex-1">
                                {meal.ingredients.map((ing, index) => (
                                  <motion.div 
                                    key={index} 
                                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}
                                    className="flex items-center gap-4 p-4 rounded-xl bg-white/50 border-slate-200"
                                  >
                                    {/* Simple circle, no checkbox */}
                                    <div className="w-5 h-5 rounded-full border-2 border-slate-300 flex-shrink-0"></div>
                                    
                                    <div className="flex-1 min-w-0">
                                      <span className="block font-light text-slate-800">
                                        {ing.name}
                                      </span>
                                      <span className="text-sm text-slate-500">
                                        {ing.amount || ''} {/* Show amount if it exists */}
                                      </span>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            </>
                          )}
                          {/* --- END OF CONDITIONAL RENDER --- */}

                          {/* "Start Cooking" button is universal */}
                          <motion.button 
                            whileHover={{ scale: 1.02 }} 
                            whileTap={{ scale: 0.98 }} 
                            onClick={() => setActiveTab('cooking')} 
                            className="w-full py-3 mt-3 bg-slate-800 text-white rounded-2xl font-light hover:bg-slate-700 transition-colors flex-shrink-0"
                          >
                            Start cooking
                          </motion.button>
                        </motion.div>
                    )}
                    {/* --- END OF REVISED SECTION --- */}

                    {activeTab === 'cooking' && (
                        <motion.div key="cooking" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col h-full py-8">
                        <div className="flex-1 flex flex-col"><div className="text-center mb-8"><div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full text-sm text-slate-600 mb-6">Step {currentStep + 1} of {totalSteps}</div><motion.div key={currentStep} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-lg mx-auto"><p className="text-xl font-light text-slate-800 leading-relaxed px-2">{instructions[currentStep]}</p></motion.div></div><div className="text-center mb-8">{cookingTimer > 0 ? (<div className="inline-flex items-center gap-3 px-6 py-3 bg-orange-50 border border-orange-200 rounded-2xl"><Timer size={18} className="text-orange-600" /><span className="text-xl font-light text-orange-700">{formatTime(cookingTimer)}</span><button onClick={() => { setIsTimerRunning(false); setCookingTimer(0); }} className="text-orange-600 hover:text-orange-700"><X size={16} /></button></div>) : (<div className="flex justify-center gap-3 flex-wrap">{[5, 10, 15, 20].map((minutes) => (<button key={minutes} onClick={() => startTimer(minutes)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-sm transition-colors">{minutes} min</button>))}</div>)}</div></div>
                        <div className="mt-auto flex-shrink-0"><div className="mb-6"><div className="w-full bg-slate-100 rounded-full h-2"><motion.div className="h-2 bg-slate-800 rounded-full" animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }} transition={{ duration: 0.3 }} /></div></div><div className="flex gap-3"><button onClick={prevStep} disabled={currentStep === 0} className="px-6 py-3 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-30 hover:bg-slate-50 transition-colors">Previous</button><button onClick={nextStep} className="flex-1 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors font-light">{currentStep === totalSteps - 1 ? 'Finish cooking' : 'Next step'}</button></div></div>
                        </motion.div>
                    )}
                    {activeTab === 'complete' && (
                        <motion.div key="complete" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-8 flex flex-col items-center justify-center text-center h-full">
                        <div className="w-20 h-20 mb-6 mx-auto bg-green-100 rounded-full flex items-center justify-center"><Check size={32} className="text-green-600" /></div>
                        <h3 className="text-3xl font-light text-slate-800 mb-4">Beautiful work!</h3>
                        <p className="text-slate-600 mb-8 max-w-md mx-auto">You've created something wonderful. Why not share a photo of your masterpiece?</p>
                        {meal?.id && session && (<div className="mb-8"><ImageUploadButton mealId={meal.id} onUploadSuccess={(newImageUrl) => onMealImageUpdate(meal.id, newImageUrl)} isLoading={isUploading} setIsLoading={setIsUploading} variant="modal" /></div>)}
                        <button onClick={handleShare} className="mt-4 flex items-center justify-center gap-2 text-blue-600 font-semibold hover:bg-blue-50 py-2 px-4 rounded-lg transition-colors">
                            <Share2 size={16} /> Share to Socials
                        </button>
                        <button onClick={onClose || (() => window.history.back())} className="mt-12 px-8 py-3 bg-slate-800 text-white rounded-2xl hover:bg-slate-700 transition-colors font-light">Close recipe</button>
                        </motion.div>
                    )}
                    </AnimatePresence>
                </div>
            </div>

        </div>
    );
}