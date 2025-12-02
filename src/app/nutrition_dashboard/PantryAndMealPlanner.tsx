// FILE: PantryAndMealPlanner.tsx

"use client";
import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import PantryManager from '../components/PantryManager';
import EnhancedMealCard from './EnhancedMealCard';
import {
    RefreshCw, ChevronLeft, ChevronRight, FileText, Check, Award, ShoppingBag,
    Calendar, Utensils, Zap, ChefHat, Sparkles, Heart, Flame, ThumbsUp, ThumbsDown, 
    ChevronDown, Trash2, Pizza, Repeat, BookOpen, MessageSquarePlus
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ShopProduct } from '../smart_groceries/ShopProductsSection';
import { useCart } from '@/contexts/CartContext';
import ShopProductCard from '../components/ShopProductCard';
import Image from 'next/image';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import CookingModal from '../components/CookingModalPlan';
import { useCredits } from '@/contexts/CreditsContext';
import CreditsDisplay from '../components/CreditsDisplay';
import { supabase } from '@/lib/supabaseClient';
import { loadStripe } from "@stripe/stripe-js";
import UpgradePopup from '../components/UpgradePopup';
import { API_URL } from '@/lib/config';
import { purchasePremium, restorePurchases } from "@/services/iapService";
import CustomLoader from '../components/CustomLoader'; 
import { usePlatformDetection } from "@/hooks/usePlatformDetection";
import { useIAP } from '@/contexts/IAPContext';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

// --- UI Constants ---
const mobileTabs = [
  { id: 'Meal Plan', label: 'Meal Plan', icon: Calendar, color: 'from-blue-500 to-purple-600' },
  { id: 'Meal Ingredients', label: 'Shopping', icon: ShoppingBag, color: 'from-green-500 to-teal-600' },
  { id: 'Pantry Manager', label: 'Pantry', icon: ChefHat, color: 'from-orange-500 to-red-600' }
];
const mobileMealTypes = [
  { name: 'Breakfast', icon: '🌅', color: 'from-yellow-400 to-orange-500' },
  { name: 'Lunch', icon: '☀️', color: 'from-blue-400 to-cyan-500' },
  { name: 'Dinner', icon: '🌙', color: 'from-purple-500 to-pink-600' },
];
const desktopTabs = ['Meal Plan', 'Meal Ingredients', 'Pantry Manager'];

// --- Type Definitions ---
type PantryItem = { name: string; expiration_date: string | null; used?: boolean; };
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
  plan_item_id?: string;
  status?: 'EATEN_OUT' | 'LEFTOVER';
  meal_data?: any;
}
interface Props {
  userId: string;
  session: any;
  userProfile: any; 
  mealPlan: any;
  setMealPlan: React.Dispatch<React.SetStateAction<any>>;
  pantryItems: PantryItem[];
  mealRatings: Record<string, 'liked' | 'disliked'>;
  setMealRatings: React.Dispatch<React.SetStateAction<Record<string, 'liked' | 'disliked'>>>;
  onPlanUpdate: (preserveDay?: boolean) => void; 
  onShowHistory: (id: number, name: string) => void;
  onOpenGoalsModal: () => void;
}

interface ShoppingListTabProps {
  shoppingList: ShopProduct[];
  isLoading: boolean;
  onShowHistory: (id: number, name: string) => void;
}

// =================================================================
// ADD PROMPT MODAL (NEW COMPONENT)
// =================================================================
function AddPromptModal({ 
  isOpen, 
  onClose, 
  onGenerate, 
  initialPreferredStore 
}: {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (prompt: string, generationMode: 'preference' | 'prompt_only', store: 'woolworths' | 'coles') => void;
  initialPreferredStore: 'woolworths' | 'coles';
}) { 
    const [prompt, setPrompt] = useState("");
    const [generationMode, setGenerationMode] = useState<'preference' | 'prompt_only'>('preference');
    
    // --- ⭐️ FIX 1: Give the modal its OWN state for the store ---
    const [preferredStore, setPreferredStore] = useState(initialPreferredStore);
    
    // Syncs the modal's store state with the app's state when it opens
    useEffect(() => {
        if (isOpen) {
            setPreferredStore(initialPreferredStore);
        }
    }, [isOpen, initialPreferredStore]);

    const handleSubmit = () => {
            // --- ⭐️ FIX 1: Pass the modal's internal store state out ---
            onGenerate(prompt, generationMode, preferredStore); 
            setPrompt("");
            setGenerationMode('preference'); 
            onClose();
        };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    exit={{ opacity: 0 }} 
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-center p-4 sm:items-center items-start" 
                    onClick={onClose}
                >
                    <motion.div 
                        initial={{ scale: 0.9, y: 20 }} 
                        animate={{ scale: 1, y: 0 }} 
                        exit={{ scale: 0.9, y: 20 }} 
                        className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 text-gray-800 overflow-y-auto max-h-[90vh]" 
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 className="text-xl font-bold mb-2">Add a Prompt</h2>
                        <p className="text-gray-500 text-sm mb-6">
                            Add any specific ingredients, cuisines, or preferences. 
                            (e.g., "a high-protein chicken dish", "something quick with salmon and rice").
                        </p>
                        
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Choose Store</label>
                            <p className="text-gray-500 text-xs mb-3">
                                We'll recommend products from this store for your shopping list.
                            </p>
                            <div className="bg-gray-100 rounded-lg p-1 flex">
                                <button 
                                    onClick={() => setPreferredStore('woolworths')} 
                                    className={`w-1/2 px-3 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                                        preferredStore === 'woolworths' ? 'bg-green-600 text-white shadow' : 'text-gray-600'
                                    }`}
                                >
                                    <Image src={WoolLogo} alt="Woolworths" width={16} height={16} /> Woolies
                                </button>
                                <button 
                                    onClick={() => setPreferredStore('coles')} 
                                    className={`w-1/2 px-3 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                                        preferredStore === 'coles' ? 'bg-red-600 text-white shadow' : 'text-gray-600'
                                    }`}
                                >
                                    <Image src={ColesLogo} alt="Coles" width={16} height={16} /> Coles
                                </button>
                            </div>
                        </div>

                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Generation Mode</label>
                            <p className="text-gray-500 text-xs mb-3">
                                Choose whether to use your pantry or just your prompt.
                            </p>
                            <div className="bg-gray-100 rounded-lg p-1 flex">
                                <button 
                                    onClick={() => setGenerationMode('preference')} 
                                    className={`w-1/2 px-3 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                                        generationMode === 'preference' ? 'bg-blue-600 text-white shadow' : 'text-gray-600'
                                    }`}
                                >
                                    <ChefHat size={16} /> Combine with Pantry
                                </button>
                                <button 
                                    onClick={() => setGenerationMode('prompt_only')} 
                                    className={`w-1/2 px-3 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                                        generationMode === 'prompt_only' ? 'bg-purple-600 text-white shadow' : 'text-gray-600'
                                    }`}
                                >
                                    <MessageSquarePlus size={16} /> Use Only Prompt
                                </button>
                            </div>
                        </div>
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full h-24 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            placeholder="Type your prompt here..."
                        />
                        <div className="mt-8 flex justify-end gap-3">
                            <button 
                                onClick={onClose} 
                                className="px-4 py-2 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleSubmit} 
                                className="px-5 py-2 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold"
                            >
                                Generate Meal
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
// FILE: PantryAndMealPlanner.tsx

// =================================================================
// MAIN MEAL PLAN TAB (MODIFIED)
// =================================================================
function MealPlanTab({ isMobileApp, userId, session, mealPlan, setMealPlan, mealRatings, setMealRatings, onPlanUpdate, userProfile, pantryItems, currentDayIndex, setCurrentDayIndex, onOpenGoalsModal, setShowUpgradePopup, isGenerateModalOpen, setIsGenerateModalOpen, onClearPlan, preferredStore }) {    
    const [cookingModeMeal, setCookingModeMeal] = useState<Meal | null>(null);
    const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);
    const { isTrialUser, mealPlannerCredits, decrementMealCredits } = useCredits();
    // Removed preferredStore state, it's now in the modal
    const [isLeftoversModalOpen, setIsLeftoversModalOpen] = useState(false);
    const [leftoverSourceMeal, setLeftoverSourceMeal] = useState<Meal | null>(null);
    const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

    const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
    const [currentGenerationArgs, setCurrentGenerationArgs] = useState<any>(null);


    const userGoals = useMemo(() => ({
        target_calories: userProfile?.target_calories || 0,
        target_protein: userProfile?.target_protein || 0,
    }), [userProfile]);

    const weekData = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dayOfWeek = today.getDay();
        const offsetToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - offsetToMonday);
        return Array.from({ length: 7 }).map((_, index) => {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + index);
            return { backendIndex: index, date };
        });
    }, []);

    const dayNames = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayDateString = today.toISOString().split('T')[0];
        return weekData.map(dayInfo => {
            if (dayInfo.date.toISOString().split('T')[0] === todayDateString) return 'Today';
            return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][dayInfo.backendIndex];
        });
    }, [weekData]);

    const getLocalDateString = (date: Date): string => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // --- UPDATED handleGenerateOrSwapMeal signature and body ---
    const handleGenerateOrSwapMeal = useCallback(async (originalMeal, mealType, date, dayIndex, mode, customPrompt = "", store) => {
            if (isTrialUser && mealPlannerCredits < 1) {
            toast.error("You don't have enough credits.");
            return false;
        }

        const cardKey = `${mealType}-${dayIndex}`;
        setLoadingStates(prev => ({ ...prev, [cardKey]: true }));

        const toastId = toast.loading(`✨ Finding your ideal ${mealType}...`);

        try {
            const userPreferences = {
                diet: userProfile.dietary_needs?.join(', '),
                calories: userGoals.target_calories,
                protein: userGoals.target_protein,
                cuisines: userProfile.meal_preferences || [],
                allergies: userProfile.food_allergies || [],
                cookingTime: userProfile.cooking_time || '',
            };

const requestBody = {
                userPreferences: userPreferences,
                pantryItems: (mode === 'prompt_only') ? [] : pantryItems.map(p => p.name),
                mealType: mealType,
                planMode: mode, // This will now be 'pantry', 'preference', or 'prompt_only'
                customPrompt: customPrompt,
                store: store
            };
            
            console.log("Sending to generate-rag-meal:", requestBody); 

            const startResponse = await fetch(`${API_URL}/generate-rag-meal`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify(requestBody)
            });
            
            if (startResponse.status !== 202) throw new Error("Failed to start meal generation.");

            // ... (rest of the polling logic is unchanged) ...
            const { jobId } = await startResponse.json();
            let jobResult = null;
            for (let i = 0; i < 45; i++) {
                await new Promise(resolve => setTimeout(resolve, 2000));
                const { data: job } = await supabase.from('meal_generation_jobs').select('status, result_data, error_message').eq('id', jobId).single();
                if (job && (job.status === 'complete' || job.status === 'failed')) {
                    jobResult = job;
                    break;
                }
            }

            if (jobResult?.status === 'complete') {
                const saveResponse = await fetch(`${API_URL}/save-meal-plan-item`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                    body: JSON.stringify({ mealData: jobResult.result_data, mealType, date, userId })
                });
                if (!saveResponse.ok) throw new Error("Failed to save the generated meal.");

                toast.success(`Your ${mealType} is ready!`, { id: toastId });
                if (isTrialUser) await decrementMealCredits(1);
                onPlanUpdate(true);
                return true;
            } else {
                throw new Error(jobResult?.error_message || "Meal generation timed out.");
            }
        } catch (error) {
            toast.error(error.message, { id: toastId });
            return false;
        } finally {
            setLoadingStates(prev => ({ ...prev, [cardKey]: false }));
        }
    }, [isTrialUser, mealPlannerCredits, userProfile, userGoals, pantryItems, session, decrementMealCredits, onPlanUpdate, userId]);

   const handleUpdateMealStatus = useCallback(async (planItemId, status, mealType, date, dayIndex) => {
        const toastId = toast.loading("Updating status...");
        const originalPlan = JSON.parse(JSON.stringify(mealPlan));

        let optimisticMealData = null;
        if (status === 'eaten_out') {
            optimisticMealData = { name: "Dining Out", calories: 0, protein: 0, status: "EATEN_OUT", plan_item_id: planItemId || `temp-${Date.now()}` };
        }

        setMealPlan(currentPlan => {
            const newPlan = JSON.parse(JSON.stringify(currentPlan));
            const mealTypeKey = mealType.toLowerCase();
            if (!newPlan[mealTypeKey]) newPlan[mealTypeKey] = Array(7).fill(null);
            newPlan[mealTypeKey][dayIndex] = optimisticMealData;
            return newPlan;
        });

        try {
            const { data: result, error } = await supabase.functions.invoke('update-meal-status', {
                body: { plan_item_id: planItemId, status, date, meal_type: mealType }
            });

            if (error) throw new Error(error.message);

            if (status === 'clear') {
                toast.success("Meal removed!", { id: toastId });
                onPlanUpdate(true);
            } else if (status === 'eaten_out' && result.updatedMeal) {
                toast.success("Status updated!", { id: toastId });
                setMealPlan(currentPlan => {
                    const newPlan = JSON.parse(JSON.stringify(currentPlan));
                    const mealTypeKey = mealType.toLowerCase();
                    const finalMealData = { ...result.updatedMeal.meal_data, plan_item_id: result.updatedMeal.id };
                    newPlan[mealTypeKey][dayIndex] = finalMealData;
                    return newPlan;
                });
            }

        } catch (error) {
            toast.error(`Error: ${error.message}`, { id: toastId });
            setMealPlan(originalPlan);
        }
    }, [mealPlan, setMealPlan, onPlanUpdate]);

    const handleMealImageUpdate = useCallback(async (mealId, newImageUrl) => {
        setMealPlan(currentPlan => {
            const newPlan = JSON.parse(JSON.stringify(currentPlan));
            for (const mealType in newPlan) {
                if (Array.isArray(newPlan[mealType])) {
                    newPlan[mealType] = newPlan[mealType].map(dayMeal => {
                        if (dayMeal && dayMeal.id === mealId) {
                            return { ...dayMeal, image: newImageUrl };
                        }
                        return dayMeal;
                    });
                }
            }
            return newPlan;
        });

        setCookingModeMeal(prevMeal => {
            if (prevMeal && prevMeal.id === mealId) {
                return { ...prevMeal, image: newImageUrl };
            }
            return prevMeal;
        });

        const toastId = toast.loading("Saving image...");
        try {
            const response = await fetch(`${API_URL}/update-meal-image`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ mealId, newImageUrl }),
            });

            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || "Failed to save image.");
            }

            toast.success("Image saved!", { id: toastId });

        } catch (error) {
            toast.error(`Save failed: ${error.message}`, { id: toastId });
        }
    }, [session, setMealPlan, setCookingModeMeal]);

    // --- handleGeneratePlan MODIFIED (removed planMode) ---
    const handleGeneratePlan = useCallback(async (options) => {
        const creditsNeeded = options.mealTypes.length * options.days.length;
        if (isTrialUser && mealPlannerCredits < creditsNeeded) {
            toast.error(`You need ${creditsNeeded} credits, but have ${mealPlannerCredits}.`);
            return;
        }
        const toastId = toast.loading('Generating your custom plan...');
        const promises = options.mealTypes.flatMap(mealType =>
            options.days.map(dayIndex => {
                const targetDate = weekData[dayIndex].date;
                const dateString = getLocalDateString(targetDate);
                // Default to 'pantry' mode since the top-level toggle is gone
                return handleGenerateOrSwapMeal(null, mealType, dateString, dayIndex, 'pantry'); 
            })
        );
        await Promise.all(promises);
        toast.success('Plan updated!', { id: toastId });
        setIsGenerateModalOpen(false);
    }, [isTrialUser, mealPlannerCredits, weekData, handleGenerateOrSwapMeal, setIsGenerateModalOpen]);

    const handleMealDelete = useCallback(async (planItemId) => {
        if (!planItemId) return;
        const toastId = toast.loading('Deleting meal...');

        try {
            const { error } = await supabase.functions.invoke('delete_meal_plan_item', {
                body: { plan_item_id: planItemId }
            });

            if (error) {
                throw error;
            }

            toast.success("Meal deleted.", { id: toastId });
            onPlanUpdate(true);

        } catch (error) {
            console.error("Deletion error:", error);
            toast.error(error.message || "Could not delete the meal.", { id: toastId });
        }
    }, [onPlanUpdate]);

    const handleOpenLeftoversModal = useCallback((sourceMeal) => {
        setLeftoverSourceMeal(sourceMeal);
        setIsLeftoversModalOpen(true);
    }, []);

    const handleCopyMealToSlot = useCallback(async (targetDayIndex, targetMealType) => {
        if (!leftoverSourceMeal) return;
        const targetDate = getLocalDateString(weekData[targetDayIndex].date);
        const toastId = toast.loading('Copying leftovers...');
        try {
            const response = await fetch(`${API_URL}/copy-meal-to-slot`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({
                    source_meal_id: leftoverSourceMeal.id,
                    target_date: targetDate,
                    target_meal_type: targetMealType,
                    meal_data: leftoverSourceMeal
                })
            });
            if (!response.ok) throw new Error('Failed to copy meal.');
            toast.success('Leftovers added!', { id: toastId });
            onPlanUpdate(true);
        } catch (error) {
            toast.error('Could not add leftovers.', { id: toastId });
        } finally {
            setIsLeftoversModalOpen(false);
            setLeftoverSourceMeal(null);
        }
    }, [leftoverSourceMeal, weekData, session, onPlanUpdate]);

    const handleCardDeletion = useCallback((meal, mealType, date, dayIndex) => {
        if (!meal || !meal.plan_item_id) return;

        if (meal.status === 'EATEN_OUT') {
            handleUpdateMealStatus(meal.plan_item_id, 'clear', mealType, date, dayIndex);
        } else {
            handleMealDelete(meal.plan_item_id);
        }
    }, [handleUpdateMealStatus, handleMealDelete]);

    const handleOpenCookingModal = useCallback((meal: Meal) => {
        setCookingModeMeal(meal);
        setIsCookingModalOpen(true);
    }, []);
    const handleCloseCookingModal = useCallback(() => {
        setCookingModeMeal(null);
        setIsCookingModalOpen(false);
    }, []);

    return (
        <div>
            {!isMobileApp && <div className="mb-8 flex justify-center items-center gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
                {dayNames.map((day, index) => (
                    <button key={day} onClick={() => setCurrentDayIndex(index)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all w-full ${currentDayIndex === index ? 'bg-teal-500 text-white shadow' : 'text-gray-500 hover:bg-gray-100'}`}>
                        {day}
                    </button>
                ))}
            </div>}

            {/* --- MOBILE HEADER (MODIFIED) --- */}
            {isMobileApp && (
                <div className="px-4 mb-6">
                    <div className="flex justify-between items-center mb-4">
                        <motion.button onClick={() => setCurrentDayIndex(Math.max(0, currentDayIndex - 1))} disabled={currentDayIndex === 0} className="w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center disabled:opacity-30 disabled:shadow-none" whileTap={{ scale: 0.9 }}>
                            <ChevronLeft size={20} className="text-gray-700" />
                        </motion.button>
                        <div className="text-center">
                            <motion.h3 className="text-xl font-bold text-gray-800" key={currentDayIndex} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                                {dayNames[currentDayIndex]}
                            </motion.h3>
                        </div>
                        <motion.button onClick={() => setCurrentDayIndex(Math.min(dayNames.length - 1, currentDayIndex + 1))} disabled={currentDayIndex === dayNames.length - 1} className="w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center disabled:opacity-30 disabled:shadow-none" whileTap={{ scale: 0.9 }}>
                            <ChevronRight size={20} className="text-gray-700" />
                        </motion.button>
                    </div>

                    <div className="bg-white/80 backdrop-blur-sm p-2 rounded-xl border border-gray-200 shadow-sm flex flex-col gap-3 mb-4">
                        {/* REMOVED: planMode toggle */}
                        {/* REMOVED: AnimatePresence for store toggle */}
                        
                        {/* MODIFIED: Put Goals and Clear in one row */}
                        <div className="flex items-center gap-2">
                            <button onClick={onOpenGoalsModal} className="w-full bg-white border border-gray-200 text-blue-600 font-semibold px-4 py-3 rounded-lg shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2">
                                <Award size={16} /> Goals & Preferences
                            </button>
                            <button onClick={onClearPlan} className="flex-shrink-0 h-full px-4 py-3 bg-red-500 text-white rounded-lg shadow-md hover:bg-red-600 transition-all">
                                <Trash2 size={16} />
                            </button>
                        </div>
                        {/* REMOVED: Generate button row */}
                    </div>
                </div>
            )}

           <div className={isMobileApp ? "px-3 pb-24 space-y-3" : "grid grid-cols-1 md:grid-cols-3 xl:grid-cols-3 gap-6"}>
                {['Breakfast', 'Lunch', 'Dinner'].map((mealType, index) => {
                    const currentDayData = weekData[currentDayIndex];
                    const absoluteDayIndex = currentDayData.backendIndex;
                    const mealForThisCard = mealPlan?.[mealType.toLowerCase()]?.[absoluteDayIndex] || mealPlan?.[mealType]?.[absoluteDayIndex];
                    const dateString = getLocalDateString(currentDayData.date);
                    const cardKey = `${mealType}-${absoluteDayIndex}`;
                    const isCardGenerating = loadingStates[cardKey] || false;
                    
                    return (
                    <motion.div
                            key={cardKey}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className={isMobileApp ? "w-full" : ""}
                    >
                    <EnhancedMealCard
                        meal={mealForThisCard}
                        mealType={mealType}
                        userId={userId}
                        session={session}
                        mealRatings={mealRatings}
                        setMealRatings={setMealRatings}
                        // --- THIS onGenerate LOGIC IS UPDATED (passes 'pantry' or 'preference' to open modal) ---
                        onGenerate={(mode) => {
                            const args = {
                                originalMeal: mealForThisCard,
                                mealType: mealType,
                                date: dateString,
                                dayIndex: absoluteDayIndex
                            };
                            
                            if (mode === 'pantry') {
                                // 'pantry' mode generates directly
                                handleGenerateOrSwapMeal(args.originalMeal, args.mealType, args.date, args.dayIndex, 'pantry');
                            } else {
                                // 'preference' mode now opens the prompt modal
                                setCurrentGenerationArgs(args); // Save args
                                setIsPromptModalOpen(true);    // Open modal
                            }
                        }}
                        onDelete={() => handleCardDeletion(mealForThisCard, mealType, dateString, absoluteDayIndex)}
                        onOpenLeftoversModal={() => handleOpenLeftoversModal(mealForThisCard)}
                        onOpenCookingModal={handleOpenCookingModal}
                        onMealImageUpdate={handleMealImageUpdate}
                        onUpdateMealStatus={(status) => handleUpdateMealStatus(mealForThisCard?.plan_item_id, status, mealType, dateString, absoluteDayIndex)}
                        isGenerating={isCardGenerating}    
                    />
                    </motion.div>
                    );
                })}
            </div>

            {/* --- ADD PROMPT MODAL (MODIFIED onGenerate) --- */}
            <AddPromptModal
                isOpen={isPromptModalOpen}
                onClose={() => setIsPromptModalOpen(false)}
                preferredStore={preferredStore}
                onGenerate={(prompt, mode, store) => {
                    if (currentGenerationArgs) {
                        handleGenerateOrSwapMeal(
                            currentGenerationArgs.originalMeal,
                            currentGenerationArgs.mealType,
                            currentGenerationArgs.date,
                            currentGenerationArgs.dayIndex,
                            mode,
                            prompt, 
                            store
                        );
                    }
                }}
            />

            <CookingModal
                isOpen={isCookingModalOpen}
                meal={cookingModeMeal}
                onClose={handleCloseCookingModal}
                session={session}
                onMealImageUpdate={handleMealImageUpdate}
            />
            {/* We keep GeneratePlanModal in case you want to add it back later */}
            <GeneratePlanModal isOpen={isGenerateModalOpen} onClose={() => setIsGenerateModalOpen(false)} onGenerate={handleGeneratePlan} />
            <LeftoversModal isOpen={isLeftoversModalOpen} onClose={() => setIsLeftoversModalOpen(false)} mealPlan={mealPlan} currentDayIndex={currentDayIndex} onSelectSlot={handleCopyMealToSlot} sourceMeal={leftoverSourceMeal} weekData={weekData}/>
        </div>
    );
}


// =================================================================
// SHOPPING LIST TAB
// =================================================================
function ShoppingListTab({ shoppingList, isLoading, onShowHistory }: ShoppingListTabProps) {
  const { selectedItems, handleQuantityChange, addDynamicProducts } = useCart();

  useEffect(() => {
    if (shoppingList && shoppingList.length > 0) {
      const itemsForCartContext = shoppingList.map(p => ({
        id: p.db_id,
        item_name: p.product_name,
        price: p.price ?? 0,
        vendor: p.vendor,
        image_url: p.image_url,
        was_price: p.was_price,
        category: p.category_path || 'Uncategorized', // <-- FIXED: Removed stray text
        prices: {
          woolworths: p.vendor === 'woolworths' ? [{ price: p.price ?? 0, source: 'woolworths' as const }] : [],
          coles: p.vendor === 'coles' ? [{ price: p.price ?? 0, source: 'coles' as const }] : [],
        },
        woolworths_product_id: p.vendor === 'woolworths' ? p.id : undefined,
        coles_product_id: p.vendor === 'coles' ? p.id : undefined,
      }));
      addDynamicProducts(itemsForCartContext);
    }
  }, [shoppingList, addDynamicProducts]);

  if (isLoading) return (
      <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
  );

  if (shoppingList.length === 0) return (
      <div className="text-center py-12 text-gray-500">
          <ShoppingBag size={48} className="mx-auto mb-4" />
          <h3 className="text-xl font-semibold">Your Shopping List is Empty</h3>
          <p className="mt-2">Your shopping list will appear here once your meal plan requires ingredients you don't have in your pantry.</p>
      </div>
  );

  return (
      <div className="space-y-6">
          <h2 className="text-2xl font-bold text-gray-800">Ingredients from Meals</h2>
          <h1 className="text-2xs font-bold text-gray-500">We are actively improving this section</h1>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {shoppingList.map(p => (
                  <ShopProductCard
                      key={`${p.vendor}-${p.db_id}`}
                      id={p.db_id}
                      product_name={p.product_name}
                      image_url={p.image_url}
                      price={p.price ?? 0}
                      was_price={p.was_price}
                      category={p.category_path ?? "Uncategorized"}
                      selectedQuantity={selectedItems[p.db_id]?.quantity || 0}
                      onQuantityChange={handleQuantityChange}
                      theme="light"
                      onShowHistory={onShowHistory}
                      woolworths={p.vendor === 'woolworths'}
                      coles={p.vendor === 'coles'}
                  />
              ))}
          </div>
      </div>
  );
}

// =================================================================
// LEFTOVERS MODAL
// =================================================================
function LeftoversModal({ isOpen, onClose, mealPlan, currentDayIndex, onSelectSlot, sourceMeal, weekData }) {
    if (!isOpen) return null;
    const mealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
                    <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-2xl w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold">Add Leftovers To...</h2>
                        <p className="text-sm text-gray-500 mb-6">Select an empty slot for leftovers from <span className="font-semibold">{sourceMeal?.name}</span>.</p>
                        <div className="space-y-4 max-h-80 overflow-y-auto">
                            {weekData.slice(currentDayIndex).map(({ backendIndex, date }) => {
                                const daySlots = mealTypes.map(mealType => ({ mealType, meal: mealPlan?.[mealType.toLowerCase()]?.[backendIndex] })).filter(({ meal }) => !meal);
                                if (daySlots.length === 0) return null;
                                return (
                                    <div key={backendIndex}>
                                        <h3 className="font-semibold border-b pb-1 mb-2">{date.toLocaleDateString('en-US', { weekday: 'long' })}</h3>
                                        <div className="grid grid-cols-2 gap-2">
                                            {daySlots.map(({ mealType }) => (
                                                <button key={mealType} onClick={() => onSelectSlot(backendIndex, mealType)} className="w-full text-left p-3 bg-gray-50 hover:bg-blue-100 rounded-lg">
                                                    {mealType}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-8 flex justify-end"><button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100">Cancel</button></div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

// =================================================================
// GENERATE PLAN MODAL
// =================================================================
function GeneratePlanModal({ isOpen, onClose, onGenerate }) {
    const allMealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
    const allDays = [ { name: 'Mon', value: 0 }, { name: 'Tue', value: 1 }, { name: 'Wed', value: 2 }, { name: 'Thu', value: 3 }, { name: 'Fri', value: 4 }, { name: 'Sat', value: 5 }, { name: 'Sun', value: 6 }];
    const [selectedMeals, setSelectedMeals] = useState<Record<string, boolean>>({ Breakfast: true, Lunch: true, Dinner: true, Snacks: false });
    const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

    const handleConfirmGenerate = () => {
        const mealTypes = Object.entries(selectedMeals).filter(([, isSelected]) => isSelected).map(([mealType]) => mealType);
        onGenerate({ mealTypes, days: selectedDays });
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 text-gray-800" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold mb-2">Generate a Custom Plan</h2>
                        <p className="text-gray-500 text-sm mb-6">Choose which meals and days you'd like to plan for.</p>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-semibold">1. Select Meal Types</label>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {allMealTypes.map(type => (
                                        <button key={type} onClick={() => setSelectedMeals(p => ({ ...p, [type]: !p[type] }))} className={`px-4 py-2 text-sm rounded-lg border transition-colors ${selectedMeals[type] ? 'bg-teal-500 text-white border-teal-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>{type}</button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="text-sm font-semibold">2. Select Days</label>
                                <div className="mt-2 grid grid-cols-4 sm:grid-cols-7 gap-2">
                                    {allDays.map(day => (
                                        <button key={day.value} onClick={() => setSelectedDays(prev => prev.includes(day.value) ? prev.filter(d => d !== day.value) : [...prev, day.value])} className={`p-2 text-sm rounded-lg border text-center transition-colors ${selectedDays.includes(day.value) ? 'bg-teal-500 text-white border-teal-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>{day.name}</button>
                                    ))}
                                </div>
                                <div className="mt-2 flex items-center gap-2">
                                    <button onClick={() => setSelectedDays([0,1,2,3,4])} className="text-xs text-blue-600 hover:underline">Weekdays</button>
                                    <button onClick={() => setSelectedDays([5,6])} className="text-xs text-blue-600 hover:underline">Weekend</button>
                                    <button onClick={() => setSelectedDays([0,1,2,3,4,5,6])} className="text-xs text-blue-600 hover:underline">Select All</button>
                                </div>
                            </div>
                        </div>
                        <div className="mt-8 flex justify-end gap-3">
                            <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200">Cancel</button>
                            <button onClick={handleConfirmGenerate} className="px-5 py-2 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold">Generate Plan</button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

// =================================================================
// MEMOIZED COMPONENTS
// =================================================================
const MemoizedMealPlanTab = React.memo(MealPlanTab);
const MemoizedShoppingListTab = React.memo(ShoppingListTab);


// =================================================================
// MAIN PARENT COMPONENT
// =================================================================
export default function PantryAndMealPlanner(props: Props) {  
  const [activeTab, setActiveTab] = useState('Meal Plan');
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  
  const [isClient, setIsClient] = useState(false);
  const [shoppingList, setShoppingList] = useState<ShopProduct[]>([]);
  const [preferredStore, setPreferredStore] = useState<'woolworths' | 'coles'>('woolworths');
  const [currentDayIndex, setCurrentDayIndex] = useState(0); 
  const [isFindingProducts, setIsFindingProducts] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const { isTrialUser, mealPlannerCredits, isLoading: isCreditsLoading, trialEndsAt } = useCredits();
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isTrialEnded, setIsTrialEnded] = useState(false);
  const [isShowingCheckoutLoader, setIsShowingCheckoutLoader] = useState(false);
  const { isIAPReady, isUserIdentified } = useIAP();
  const { isIOS, isAndroid, isDesktop } = usePlatformDetection(); 
  const accessToken = props.session?.access_token;
  useEffect(() => {
    if (isTrialUser && trialEndsAt) {
      const trialEndDate = new Date(trialEndsAt);
      const now = new Date();
      setIsTrialEnded(trialEndDate < now);
    }
  }, [isTrialUser, trialEndsAt]);

const getStripe = async () => {
    const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!STRIPE_PUBLISHABLE_KEY) {
      throw new Error("Stripe public key is not set.");
    }
    return await loadStripe(STRIPE_PUBLISHABLE_KEY);
  };

useEffect(() => {
    const viewParam = searchParams.get('view');
    
    if (viewParam === 'plan') {
      setActiveTab('Meal Plan');
    } else if (viewParam === 'shopping') {
      setActiveTab('Meal Ingredients');
    } else if (viewParam === 'pantry') {
      setActiveTab('Pantry Manager');
    } else {
      // Default state if no param (optional: set param to default)
      setActiveTab('Meal Plan');
    }
  }, [searchParams]);
  
const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    let viewParam = 'plan';
    if (newTab === 'Meal Ingredients') viewParam = 'shopping';
    if (newTab === 'Pantry Manager') viewParam = 'pantry';
    
    // Update URL without full reload
    router.replace(`${pathname}?view=${viewParam}`, { scroll: false });
  };  
const handleUpgradeNowClick = async () => {
    setIsShowingCheckoutLoader(true);
    setShowUpgradePopup(false);
    setIsRedirecting(true);

    // --- NOTE: returnUrl is now defined *inside* each platform's logic ---

    try {
        if (isIOS) {
            // --- 1. NATIVE iOS FLOW (RevenueCat) ---
            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) {
                localStorage.removeItem('isCheckingPayment');
                throw new Error("Purchase was cancelled or failed.");
            }
            // If successful, the IAP listener will handle toasts/redirects.
            setIsShowingCheckoutLoader(false);
            setIsRedirecting(false);

        } else if (isAndroid) {
            // --- 2. NATIVE ANDROID FLOW (Stripe + In-App Browser) ---
            
            // ✅ Set Android-specific returnUrl
            const returnUrl = `https://enjoycovered.com/payment-return`;

            let pageLoadedListener: any = null;
            let finishedListener: any = null;

            const cleanupListeners = () => {
                if (pageLoadedListener) pageLoadedListener.remove();
                if (finishedListener) finishedListener.remove();
            };
            
            pageLoadedListener = await Browser.addListener('browserPageLoaded', (info) => {
                console.log('In-app browser loaded URL:', info.url);

                if (info.url.startsWith(returnUrl)) {
                    cleanupListeners(); 
                
                    const url = new URL(info.url);
                    if (url.searchParams.get('session_id')) { // Stripe adds session_id on success
                        toast.success('Purchase successful! Verifying...');
                        localStorage.setItem('isCheckingPayment', 'true');
                    } else {
                        toast.error('Purchase was cancelled.');
                        localStorage.removeItem('isCheckingPayment');
                    }
                    Browser.close();
                }
      });

            finishedListener = await Browser.addListener('browserFinished', () => {
                // User closed the browser manually
                cleanupListeners();
                localStorage.removeItem('isCheckingPayment');
               setIsShowingCheckoutLoader(false);
                setIsRedirecting(false);
            });

            // Now, get the Stripe session
            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: returnUrl }), // Sends the /payment-return URL
            });
            
            const data = await response.json();
            if (response.ok && data.url) {
                await Browser.open({ url: data.url });
                // The listeners will handle closing the loader
            } else {
                // If this fails, clean up listeners and throw
               cleanupListeners();
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        
        } else {
            // --- 3. WEB FLOW (Stripe Redirect) ---

           // ✅ Set Web-specific returnUrl
            const returnUrl = `https://enjoycovered.com/dashboard`;

            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
             if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
               method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: returnUrl }), // Sends the /dashboard URL
            });
            
             const data = await response.json();
           if (response.ok && data.url) {
                // Web redirect will trigger UserDataContext to reload on the dashboard
                window.location.href = data.url;
           } else {
                throw new Error(data.error || 'Failed to create a checkout session.');
         }
        }
    } catch (error: any) {
        // This is the safety net for all flows
        localStorage.removeItem('isCheckingPayment');
        console.error("handleUpgradeClick Error:", error.message);
        if (!error.message.includes("cancelled")) {
          toast.error(`Failed to start subscription: ${error.message}`);
       }
        // If an error happens, hide the loader and reset state
        setIsShowingCheckoutLoader(false);
        setIsRedirecting(false);
    }
};

// --- FIX 2: Add this new handler function ---
const handleRestorePurchases = async () => {
  // Only run this on iOS
  if (!isIOS) return;

  // Use isRedirecting to disable buttons and prevent double-clicks
  setIsRedirecting(true);
  try {
    const success = await restorePurchases();
    if (success) {
      // The iapService shows a success toast
      // We can also close the popup
      setShowUpgradePopup(false);
    }
    // The iapService already shows an error toast if it fails
  } catch (error: any) {
    console.error("Restore failed:", error);
    toast.error(error.message || "Failed to restore purchases.");
  } finally {
    // Re-enable buttons
    setIsRedirecting(false);
  }
};

  useEffect(() => {
    setIsClient(true);
    const today = new Date();
    const dayOfWeek = today.getDay();
    const offsetToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    setCurrentDayIndex(offsetToMonday);
  }, []);

  const handlePlanUpdate = useCallback((preserveDay = false) => {
      if (!preserveDay) {
          const today = new Date();
          const dayOfWeek = today.getDay();
          const offsetToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
          setCurrentDayIndex(offsetToMonday);
      }
      props.onPlanUpdate();
  }, [props.onPlanUpdate]);
  
  const handleClearPlan = useCallback(async () => {
    if (window.confirm("Are you sure you want to delete your entire meal plan for this week? This cannot be undone.")) {
      const toastId = toast.loading("Clearing your meal plan...");
      try {
          const response = await fetch(`${API_URL}/clear-meal-plan`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${props.session.access_token}` },
          });
          if (!response.ok) throw new Error("Failed to clear plan.");
          toast.success("Meal plan cleared!", { id: toastId });
          props.onPlanUpdate();
      } catch (error) {
          toast.error("Could not clear the meal plan.", { id: toastId });
      }
    }
  }, [props.session, props.onPlanUpdate]);

  useEffect(() => {
    const calculateAndFetchShoppingList = async () => {
      if (!props.mealPlan) {
        setShoppingList([]);
        return;
      }
      const requiredIngredients = new Set<string>();
      Object.values(props.mealPlan).forEach((mealList: any) => {
        if (mealList && Array.isArray(mealList)) {
          mealList.forEach(meal => {
            meal?.ingredients?.forEach(ing => ing && requiredIngredients.add(ing.name));
          });
        }
      });
      const neededItemNames = Array.from(requiredIngredients).filter(ingredient => {
        const genericIngredient = ingredient.toLowerCase();
        const foundInPantry = props.pantryItems.some(pantryItem =>
          pantryItem.name.toLowerCase().includes(genericIngredient)
        );
        return !foundInPantry;
      });
if (neededItemNames.length === 0) {
        setShoppingList([]);
        return;
      }
      setIsFindingProducts(true);
      try {
        const res = await fetch(`${API_URL}/fetch_shopping_list_products`, {
          method: 'POST',
          // --- Use the stable accessToken ---
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` }, 
          body: JSON.stringify({
            ingredient_names: neededItemNames,
            store: preferredStore
          })
        });
 
        if (!res.ok) throw new Error('Failed to fetch products for Shopping List');
        const data = await res.json();
        const transformedResults = (data.results || []).map((product: any) => ({ ...product, db_id: parseInt(product.id, 10) })).filter(p => !isNaN(p.db_id));
        
        const uniqueResults = [];
        const seenKeys = new Set();
        for (const product of transformedResults) {
            const key = `${product.vendor}-${product.db_id}`;
            if (!seenKeys.has(key)) {
                seenKeys.add(key);
                uniqueResults.push(product);
            }
        }
        setShoppingList(uniqueResults);

      } catch (error) {
        toast.error('Could not create Shopping List.');
        setShoppingList([]);
      } finally {
        setIsFindingProducts(false);
      }
    };
    calculateAndFetchShoppingList();
  }, [props.mealPlan, props.pantryItems, accessToken, preferredStore]);

  if (!isClient) return null;

const MobileLayout = () => (
  <div className="bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      
      {/* 1. CREDITS DISPLAY (Kept this) */}
      {isCreditsLoading ? (
          <div className="text-center text-xs text-gray-400 p-2">Checking credits...</div>
      ) : (
          isTrialUser && (
          <div className="flex items-center justify-between text-xs text-gray-500 px-4 pt-3 pb-1">
              <p>
              You have <span className="font-bold text-indigo-600">{mealPlannerCredits} Meal Plan credit{mealPlannerCredits !== 1 ? 's' : ''}</span> left.
              </p>
              <button onClick={() => setShowUpgradePopup(true)} className="font-semibold text-indigo-600 hover:underline">
              Go Premium
              </button>
          </div>
          )
      )}

      {/* 2. MAIN CONTENT (Tabs are controlled by URL now) */}
      <div className="pt-4">
          {/* Meal Plan View */}
          <div style={{ display: activeTab === 'Meal Plan' ? 'block' : 'none' }}>
              <MemoizedMealPlanTab 
                isMobileApp={true}
                userId={props.userId} 
                session={props.session} 
                mealPlan={props.mealPlan} 
                setMealPlan={props.setMealPlan} 
                mealRatings={props.mealRatings} 
                setMealRatings={props.setMealRatings} 
                onPlanUpdate={handlePlanUpdate} 
                userProfile={props.userProfile} 
                pantryItems={props.pantryItems} 
                currentDayIndex={currentDayIndex} 
                setCurrentDayIndex={setCurrentDayIndex} 
                onOpenGoalsModal={props.onOpenGoalsModal}
                setShowUpgradePopup={setShowUpgradePopup}
                isGenerateModalOpen={isGenerateModalOpen}
                setIsGenerateModalOpen={setIsGenerateModalOpen}
                onClearPlan={handleClearPlan}
                preferredStore={preferredStore}
              />               
          </div>

          {/* Shopping List View */}
          <div style={{ display: activeTab === 'Meal Ingredients' ? 'block' : 'none' }}>
              <div className="p-4">
                <MemoizedShoppingListTab 
                    shoppingList={shoppingList} 
                    isLoading={isFindingProducts} 
                    onShowHistory={props.onShowHistory} 
                />
              </div>
          </div>

          {/* Pantry Manager View */}
          <div style={{ display: activeTab === 'Pantry Manager' ? 'block' : 'none' }}>
              <div className="p-4">
                <PantryManager isActive={activeTab === 'Pantry Manager'} />
              </div>
          </div>
      </div>
  </div>
);


const DesktopLayout = () => (
  <div className='bg-gray-50 text-gray-900 px-0 sm:px-4 py-6 max-w-7xl mx-auto'>
      <div className="flex gap-3 justify-center mb-8">
          {desktopTabs.map(tab => (
              <motion.button key={tab} onClick={() => handleTabChange(tab)}
              id={tab === 'Meal Plan' ? 'tour-target-meal-plan' : tab === 'Meal Ingredients' ? 'tour-target-shopping' : tab === 'Pantry Manager' ? 'tour-target-pantry' : undefined}
              className={`px-6 py-2 rounded-xl transition-all flex items-center gap-2 ${activeTab === tab ? 'bg-gradient-to-r from-green-400 to-teal-400 text-white shadow' : 'bg-white text-gray-700 border border-gray-200 hover:shadow-sm'}`}>
                  {tab === 'Pantry Manager' ? <ShoppingBag size={16} /> : 
                   tab === 'Meal Plan' ? <Calendar size={16} /> : 
                   <FileText size={16} />}
                  {tab}
              </motion.button>
          ))}
      </div>

      {activeTab === 'Meal Plan' && (
        <>
<div className="flex flex-row justify-center items-center gap-4 mb-2 bg-gray-50/50 p-3 rounded-2xl border border-gray-200 shadow-sm">
                   <div className="flex-shrink-0 flex items-center gap-2">
                       <button onClick={props.onOpenGoalsModal} title="Edit Goals & Preferences" className="bg-white border border-gray-300 text-gray-600 font-semibold px-4 py-2 rounded-lg hover:bg-gray-100 hover:text-blue-500 transition-all flex items-center gap-2">
                           <Award size={16} />Goals and Preferences
                       </button>
                       <button
                           onClick={handleClearPlan}
                           title="Clear Entire Plan"
                           className="bg-white border border-red-200 text-red-500 font-medium px-4 py-2 rounded-lg hover:bg-red-50 hover:text-red-600 transition-all flex items-center gap-2"
                       >
                           <Trash2 size={16} />
                       </button>
                   </div>
              </div>
        {isCreditsLoading ? (
              <div className="text-center text-xs text-gray-400 p-2">Checking credits...</div>
          ) : (
              isTrialUser && (
                  <div className="flex items-center justify-center gap-4 text-xs text-gray-500 mb-6 px-2">
                      <p>
                          You have <span className="font-bold text-indigo-600">{mealPlannerCredits} Meal Plan credit{mealPlannerCredits !== 1 ? 's' : ''}</span> left (resets daily).
                      </p>
                      <button onClick={() => setShowUpgradePopup(true)} className="font-semibold text-indigo-600 hover:underline">
                          Go Premium
                      </button>
                  </div>
              )
          )}
        </>
      )}

      <div className="px-4 sm:px-0">
          <div style={{ display: activeTab === 'Meal Plan' ? 'block' : 'none' }}>
              <MemoizedMealPlanTab 
                isMobileApp={false} 
                userId={props.userId} 
                session={props.session} 
                mealPlan={props.mealPlan} 
                mealRatings={props.mealRatings} 
                setMealRatings={props.setMealRatings} 
                setMealPlan={props.setMealPlan} 
                onPlanUpdate={handlePlanUpdate} 
                userProfile={props.userProfile} 
                pantryItems={props.pantryItems} 
                currentDayIndex={currentDayIndex} 
                setCurrentDayIndex={setCurrentDayIndex} 
                onOpenGoalsModal={props.onOpenGoalsModal}
                setShowUpgradePopup={setShowUpgradePopup}
                isGenerateModalOpen={isGenerateModalOpen}
                setIsGenerateModalOpen={setIsGenerateModalOpen}
                onClearPlan={handleClearPlan}
                preferredStore={preferredStore}
                // REMOVED: planMode and setPlanMode
              />
          </div>
          <div style={{ display: activeTab === 'Meal Ingredients' ? 'block' : 'none' }}>
              <MemoizedShoppingListTab shoppingList={shoppingList} isLoading={isFindingProducts} onShowHistory={props.onShowHistory} />
          </div>
          <div style={{ display: activeTab === 'Pantry Manager' ? 'block' : 'none' }}>
              <PantryManager isActive={activeTab === 'Pantry Manager'} />
          </div>
      </div>
  </div>
    
);

  return (
    <>
    <AnimatePresence>
      {isShowingCheckoutLoader && (
        <motion.div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <CustomLoader size={64} />
          <p className="mt-4 text-white font-semibold text-lg">
            Connecting to secure payment...
          </p>
        </motion.div>
      )}
    </AnimatePresence>
        {!isDesktop ? <MobileLayout /> : <DesktopLayout />}
        <UpgradePopup
            isOpen={showUpgradePopup}
            onClose={() => setShowUpgradePopup(false)}
            onUpgradeClick={handleUpgradeNowClick}
            onRestoreClick={handleRestorePurchases}
            isTrialEnded={isTrialEnded}
            isRedirecting={isRedirecting}
            isIOS={isIOS} 
            isIAPReady={isIAPReady}
            isUserIdentified={isUserIdentified}
            />
    </>
  );
}

