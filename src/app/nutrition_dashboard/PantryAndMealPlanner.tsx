"use client";
import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import PantryManager from '../components/PantryManager';
import EnhancedMealCard from './EnhancedMealCard';
import {
    RefreshCw, ChevronLeft, ChevronRight, FileText, Check, Award, ShoppingBag,
    Calendar, Utensils, Zap, ChefHat, Sparkles, Heart, Flame, ThumbsUp, ThumbsDown, 
    ChevronDown, Trash2, Pizza, Repeat, BookOpen, MessageSquarePlus, Lock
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
import { AuthWallModal } from '../components/AuthWallModal'; 

// --- UI Constants ---
const mobileTabs = [
  { id: 'Meal Plan', label: 'Meal Plan', icon: Calendar, color: 'from-blue-500 to-purple-600' },
  { id: 'Meal Ingredients', label: 'Shopping', icon: ShoppingBag, color: 'from-green-500 to-teal-600' },
  { id: 'Pantry Manager', label: 'Pantry', icon: ChefHat, color: 'from-orange-500 to-red-600' }
];
const desktopTabs = ['Meal Plan', 'Meal Ingredients', 'Pantry Manager'];

// --- DATE HELPER (Top Level for Consistency) ---
const getLocalDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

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
  isGuest?: boolean;
}

interface ShoppingListTabProps {
  shoppingList: ShopProduct[];
  isLoading: boolean;
  onShowHistory: (id: number, name: string) => void;
}

// --- LOCKED CARD COMPONENT ---
const LockedMealCard = ({ onUnlock, title }: { onUnlock: () => void, title: string }) => (
    <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="h-full min-h-[300px] bg-white rounded-3xl border border-gray-200 shadow-sm relative overflow-hidden flex flex-col items-center justify-center p-6 text-center"
    >
        {/* Background Blur Effect */}
        <div className="absolute inset-0 bg-gray-50/50 backdrop-blur-[2px] z-0" />
        
        <div className="relative z-10 flex flex-col items-center gap-4">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                <Lock className="w-8 h-8 text-gray-400" />
            </div>
            <div>
                <h3 className="text-lg font-bold text-gray-800">{title} Locked</h3>
                <p className="text-sm text-gray-500 max-w-[220px] mt-2">
                    Guest access allows one meal generation per day based on current time.
                </p>
            </div>
            <button 
                onClick={onUnlock}
                className="mt-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/20 transition-all transform hover:scale-105"
            >
                Unlock Full Plan
            </button>
        </div>
    </motion.div>
);

// --- AUTH WALL PLACEHOLDER FOR SHOPPING/PANTRY ---
const AuthWallPlaceholder = ({ onUnlock, title, icon: Icon }: { onUnlock: () => void, title: string, icon: any }) => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <Icon className="w-12 h-12 text-gray-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-3">{title}</h2>
        <p className="text-gray-500 max-w-md mb-8">
            Create a free account to unlock this feature, sync your pantry, and save your shopping lists.
        </p>
        <button 
            onClick={onUnlock}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg shadow-lg"
        >
            Create Free Account
        </button>
    </div>
);

function AddPromptModal({ isOpen, onClose, onGenerate, initialPreferredStore }: any) { 
    const [prompt, setPrompt] = useState("");
    const [generationMode, setGenerationMode] = useState<'preference' | 'prompt_only'>('preference');
    const [preferredStore, setPreferredStore] = useState(initialPreferredStore);
    useEffect(() => { if (isOpen) setPreferredStore(initialPreferredStore); }, [isOpen, initialPreferredStore]);
    const handleSubmit = () => { onGenerate(prompt, generationMode, preferredStore); setPrompt(""); setGenerationMode('preference'); onClose(); };
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-center p-4 sm:items-center items-start" onClick={onClose}>
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 text-gray-800 overflow-y-auto max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold mb-2">Add a Prompt</h2>
                        <div className="mb-6"><label className="block text-sm font-medium text-gray-700 mb-2">Choose Store</label><div className="bg-gray-100 rounded-lg p-1 flex"><button onClick={() => setPreferredStore('woolworths')} className={`w-1/2 px-3 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-all ${preferredStore === 'woolworths' ? 'bg-green-600 text-white shadow' : 'text-gray-600'}`}><Image src={WoolLogo} alt="Woolworths" width={16} height={16} /> Woolies</button><button onClick={() => setPreferredStore('coles')} className={`w-1/2 px-3 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-all ${preferredStore === 'coles' ? 'bg-red-600 text-white shadow' : 'text-gray-600'}`}><Image src={ColesLogo} alt="Coles" width={16} height={16} /> Coles</button></div></div>
                        <div className="mb-6"><label className="block text-sm font-medium text-gray-700 mb-2">Generation Mode</label><div className="bg-gray-100 rounded-lg p-1 flex"><button onClick={() => setGenerationMode('preference')} className={`w-1/2 px-3 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-all ${generationMode === 'preference' ? 'bg-blue-600 text-white shadow' : 'text-gray-600'}`}><ChefHat size={16} /> Combine with Pantry</button><button onClick={() => setGenerationMode('prompt_only')} className={`w-1/2 px-3 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 transition-all ${generationMode === 'prompt_only' ? 'bg-purple-600 text-white shadow' : 'text-gray-600'}`}><MessageSquarePlus size={16} /> Use Only Prompt</button></div></div>
                        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full h-24 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" placeholder="Type your prompt here..." />
                        <div className="mt-8 flex justify-end gap-3"><button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200">Cancel</button><button onClick={handleSubmit} className="px-5 py-2 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold">Generate Meal</button></div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

// =================================================================
// MAIN MEAL PLAN TAB
// =================================================================
function MealPlanTab({ isMobileApp, userId, session, mealPlan, setMealPlan, mealRatings, setMealRatings, onPlanUpdate, userProfile, pantryItems, currentDayIndex, setCurrentDayIndex, onOpenGoalsModal, setShowUpgradePopup, isGenerateModalOpen, setIsGenerateModalOpen, onClearPlan, preferredStore, isGuest, onTriggerAuth }) {    
    const [cookingModeMeal, setCookingModeMeal] = useState<Meal | null>(null);
    const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);
    const { isTrialUser, mealPlannerCredits, decrementMealCredits } = useCredits();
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

    // 🟢 FIXED: Use Local Date String for "Today" Comparison
    const dayNames = useMemo(() => {
        const todayStr = getLocalDateString(new Date());
        return weekData.map(dayInfo => {
            if (getLocalDateString(dayInfo.date) === todayStr) return 'Today';
            return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][dayInfo.backendIndex];
        });
    }, [weekData]);

    // 🟢 FIXED: Robust Guest Slot Logic using Local Date Strings
    const getGuestAllowedSlot = useCallback(() => {
        const now = new Date();
        const todayStr = getLocalDateString(now);
        
        // 1. Find Today's Backend Index by comparing string to string
        const todayIndex = weekData.findIndex(d => getLocalDateString(d.date) === todayStr);
        
        // Safety check
        if (todayIndex === -1) return null; 

        // 2. Determine Meal Type based on Time
        const hour = now.getHours();
        let allowedType = 'Breakfast';
        
        // Logic: 
        // < 11:00 AM -> Breakfast
        // 11:00 AM - 4:00 PM -> Lunch
        // > 4:00 PM -> Dinner
        if (hour >= 11 && hour < 16) allowedType = 'Lunch';
        if (hour >= 16) allowedType = 'Dinner';

        return { dayIndex: todayIndex, mealType: allowedType };
    }, [weekData]);

    const guestSlot = useMemo(() => isGuest ? getGuestAllowedSlot() : null, [isGuest, getGuestAllowedSlot]);


    const handleGenerateOrSwapMeal = useCallback(async (originalMeal, mealType, date, dayIndex, mode, customPrompt = "", store) => {
        if (isTrialUser && mealPlannerCredits < 1 && !isGuest) {
            toast.error("You don't have enough credits.");
            return false;
        }

        const cardKey = `${mealType}-${dayIndex}`;
        setLoadingStates(prev => ({ ...prev, [cardKey]: true }));
        const toastId = toast.loading(`✨ Finding your ideal ${mealType}...`);

        try {
            const userPreferences = {
                diet: userProfile?.dietary_needs?.join(', ') || '',
                calories: userGoals.target_calories,
                protein: userGoals.target_protein,
                cuisines: userProfile?.meal_preferences || [],
                allergies: userProfile?.food_allergies || [],
                cookingTime: userProfile?.cooking_time || '',
            };

            const requestBody = {
                userPreferences: userPreferences,
                pantryItems: (mode === 'prompt_only' || isGuest) ? [] : pantryItems.map(p => p.name),
                mealType: mealType,
                planMode: mode,
                customPrompt: customPrompt,
                store: store
            };
            
            const headers: any = { 'Content-Type': 'application/json' };
            if (session?.access_token) {
                headers['Authorization'] = `Bearer ${session.access_token}`;
            } else {
                headers['Authorization'] = `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`;
            }

            const startResponse = await fetch(`${API_URL}/generate-rag-meal`, {
                method: 'POST',
                headers,
                body: JSON.stringify(requestBody)
            });
            
            if (startResponse.status !== 202) throw new Error("Failed to start meal generation.");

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
                const generatedMeal = jobResult.result_data;
                
                if (isGuest) {
                    setMealPlan(currentPlan => {
                        const newPlan = JSON.parse(JSON.stringify(currentPlan));
                        const mealTypeKey = mealType.toLowerCase();
                        if (!newPlan[mealTypeKey]) newPlan[mealTypeKey] = Array(7).fill(null);
                        
                        const tempMeal = { ...generatedMeal, plan_item_id: `guest-${Date.now()}` };
                        newPlan[mealTypeKey][dayIndex] = tempMeal;
                        return newPlan;
                    });
                    toast.success(`Your ${mealType} is ready!`, { id: toastId });
                    return true;
                }

                const saveResponse = await fetch(`${API_URL}/save-meal-plan-item`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                    body: JSON.stringify({ mealData: generatedMeal, mealType, date, userId })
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
    }, [isTrialUser, mealPlannerCredits, userProfile, userGoals, pantryItems, session, decrementMealCredits, onPlanUpdate, userId, isGuest]);

   const handleUpdateMealStatus = useCallback(async (planItemId, status, mealType, date, dayIndex) => {
        if (isGuest) {
            if (status === 'clear') {
                setMealPlan(current => {
                    const next = { ...current };
                    if (next[mealType.toLowerCase()]) next[mealType.toLowerCase()][dayIndex] = null;
                    return next;
                });
                toast.success("Meal removed!");
            }
            return;
        }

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
    }, [mealPlan, setMealPlan, onPlanUpdate, isGuest]);

    const handleOpenLeftoversModal = (meal) => { setLeftoverSourceMeal(meal); setIsLeftoversModalOpen(true); };
    const handleOpenCookingModal = (meal) => { setCookingModeMeal(meal); setIsCookingModalOpen(true); };
    const handleCloseCookingModal = () => { setIsCookingModalOpen(false); setCookingModeMeal(null); };
    const handleCopyMealToSlot = async () => { }; 
    const GeneratePlanModal = ({ isOpen, onClose, onGenerate }) => null; 
    const LeftoversModal = ({ isOpen, onClose }) => null; 

    return (
        <div>
            {!isMobileApp && <div className="mb-8 flex justify-center items-center gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
                {dayNames.map((day, index) => (
                    <button key={day} onClick={() => setCurrentDayIndex(index)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all w-full ${currentDayIndex === index ? 'bg-teal-500 text-white shadow' : 'text-gray-500 hover:bg-gray-100'}`}>
                        {day}
                    </button>
                ))}
            </div>}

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
                        <div className="flex items-center gap-2">
                            <button onClick={onOpenGoalsModal} className="w-full bg-white border border-gray-200 text-blue-600 font-semibold px-4 py-3 rounded-lg shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2">
                                <Award size={16} /> Goals & Preferences
                            </button>
                            <button onClick={onClearPlan} className="flex-shrink-0 h-full px-4 py-3 bg-red-500 text-white rounded-lg shadow-md hover:bg-red-600 transition-all">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

           <div className={isMobileApp ? "px-3 pb-24 space-y-3" : "grid grid-cols-1 md:grid-cols-3 xl:grid-cols-3 gap-6"}>
                {['Breakfast', 'Lunch', 'Dinner'].map((mealType, index) => {
                    const currentDayData = weekData[currentDayIndex];
                    const absoluteDayIndex = currentDayData.backendIndex;
                    const mealForThisCard = mealPlan?.[mealType.toLowerCase()]?.[absoluteDayIndex] || mealPlan?.[mealType]?.[absoluteDayIndex];
                    const dateString = getLocalDateString(currentDayData.date); // Use local date
                    const cardKey = `${mealType}-${absoluteDayIndex}`;
                    const isCardGenerating = loadingStates[cardKey] || false;
                    
                    // --- ⭐️ LOCKING LOGIC ---
                    let isLocked = false;
                    if (isGuest && guestSlot) {
                        // Locked if NOT today (dayIndex mismatch) OR NOT the allowed meal type
                        if (absoluteDayIndex !== guestSlot.dayIndex || mealType !== guestSlot.mealType) {
                            isLocked = true;
                        }
                    }

                    if (isLocked) {
                        return (
                            <motion.div key={cardKey} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                                <LockedMealCard title={mealType} onUnlock={onTriggerAuth} />
                            </motion.div>
                        );
                    }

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
                        onGenerate={(mode) => {
                            const args = {
                                originalMeal: mealForThisCard,
                                mealType: mealType,
                                date: dateString,
                                dayIndex: absoluteDayIndex
                            };
                            
                            if (mode === 'pantry') {
                                handleGenerateOrSwapMeal(args.originalMeal, args.mealType, args.date, args.dayIndex, 'pantry');
                            } else {
                                setCurrentGenerationArgs(args); 
                                setIsPromptModalOpen(true);    
                            }
                        }}
                        onDelete={() => {}}
                        onOpenLeftoversModal={() => handleOpenLeftoversModal(mealForThisCard)}
                        onOpenCookingModal={handleOpenCookingModal}
                        onMealImageUpdate={() => {}} 
                        onUpdateMealStatus={(status) => handleUpdateMealStatus(mealForThisCard?.plan_item_id, status, mealType, dateString, absoluteDayIndex)}
                        isGenerating={isCardGenerating}    
                    />
                    </motion.div>
                    );
                })}
            </div>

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
                onMealImageUpdate={() => {}}
            />
            <GeneratePlanModal isOpen={isGenerateModalOpen} onClose={() => setIsGenerateModalOpen(false)} onGenerate={() => {}} />
            <LeftoversModal isOpen={isLeftoversModalOpen} onClose={() => setIsLeftoversModalOpen(false)} mealPlan={mealPlan} currentDayIndex={currentDayIndex} onSelectSlot={handleCopyMealToSlot} sourceMeal={leftoverSourceMeal} weekData={weekData}/>
        </div>
    );
}

// --- ShoppingListTab Component ---
function ShoppingListTab({ shoppingList, isLoading, onShowHistory }: ShoppingListTabProps) {
  const { selectedItems, handleQuantityChange } = useCart();
  
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <CustomLoader size={48} speed="fast" />
        <p className="mt-4 text-gray-500">Finding the best ingredients...</p>
      </div>
    );
  }

  if (shoppingList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <ShoppingBag size={64} className="text-gray-300 mb-4" />
        <h3 className="text-lg font-semibold text-gray-700">Your shopping list is empty</h3>
        <p className="text-gray-500 mt-2">Generate a meal plan to see ingredients here.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-20">
      {shoppingList.map((product) => (
        <ShopProductCard
          key={`${product.vendor}-${product.db_id}`}
          id={product.db_id}
          product_name={product.product_name}
          price={product.price || 0}
          image_url={product.image_url || undefined}
          category={product.category_path || 'Pantry'}
          selectedQuantity={selectedItems[product.db_id]?.quantity || 0}
          onQuantityChange={(id, delta, price, wasPrice) => handleQuantityChange(id, delta, price, wasPrice, product.product_name)}
          onShowHistory={onShowHistory}
          theme="light" 
          woolworths={product.vendor === 'woolworths'}
          coles={product.vendor === 'coles'}
          size={product.size}
        />
      ))}
    </div>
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
  
  // --- AUTH WALL STATE ---
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTriggerSource, setAuthTriggerSource] = useState('plan_feature');

  const triggerAuth = (source: string) => {
      setAuthTriggerSource(source);
      setShowAuthModal(true);
  };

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
      setActiveTab('Meal Plan');
    }
  }, [searchParams]);
  
const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    let viewParam = 'plan';
    if (newTab === 'Meal Ingredients') viewParam = 'shopping';
    if (newTab === 'Pantry Manager') viewParam = 'pantry';
    
    router.replace(`${pathname}?view=${viewParam}`, { scroll: false });
  };  
const handleUpgradeNowClick = async () => {
    setIsShowingCheckoutLoader(true);
    setShowUpgradePopup(false);
    setIsRedirecting(true);

    try {
        if (isIOS) {
            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) {
                localStorage.removeItem('isCheckingPayment');
                throw new Error("Purchase was cancelled or failed.");
            }
            setIsShowingCheckoutLoader(false);
            setIsRedirecting(false);

        } else if (isAndroid) {
            const returnUrl = `https://enjoycovered.com/payment-return`;
            let pageLoadedListener: any = null;
            let finishedListener: any = null;

            const cleanupListeners = () => {
                if (pageLoadedListener) pageLoadedListener.remove();
                if (finishedListener) finishedListener.remove();
            };
            
            pageLoadedListener = await Browser.addListener('browserPageLoaded', (info) => {
                if (info.url.startsWith(returnUrl)) {
                    cleanupListeners(); 
                    const url = new URL(info.url);
                    if (url.searchParams.get('session_id')) {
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
                cleanupListeners();
                localStorage.removeItem('isCheckingPayment');
                setIsShowingCheckoutLoader(false);
                setIsRedirecting(false);
            });

            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: returnUrl }),
            });
            
            const data = await response.json();
            if (response.ok && data.url) {
                await Browser.open({ url: data.url });
            } else {
                cleanupListeners();
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        
        } else {
            // WEB FLOW
            const returnUrl = `https://enjoycovered.com/dashboard`;
            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: returnUrl }),
            });
            
            const data = await response.json();
            if (response.ok && data.url) {
                window.location.href = data.url;
            } else {
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        }
    } catch (error: any) {
        localStorage.removeItem('isCheckingPayment');
        console.error("handleUpgradeClick Error:", error.message);
        if (!error.message.includes("cancelled")) {
          toast.error(`Failed to start subscription: ${error.message}`);
        }
        setIsShowingCheckoutLoader(false);
        setIsRedirecting(false);
    }
};

const handleRestorePurchases = async () => {
  if (!isIOS) return;
  setIsRedirecting(true);
  try {
    const success = await restorePurchases();
    if (success) {
      setShowUpgradePopup(false);
    }
  } catch (error: any) {
    console.error("Restore failed:", error);
    toast.error(error.message || "Failed to restore purchases.");
  } finally {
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
    if (props.isGuest) return; // Prevent clear for guest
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
  }, [props.session, props.onPlanUpdate, props.isGuest]);

  useEffect(() => {
    const calculateAndFetchShoppingList = async () => {
      if (!props.mealPlan || props.isGuest) { // Skip for guest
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
  }, [props.mealPlan, props.pantryItems, accessToken, preferredStore, props.isGuest]);

  if (!isClient) return null;

const MobileLayout = () => (
  <div className="bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      
      {/* 1. CREDITS DISPLAY */}
      {isCreditsLoading ? (
          <div className="text-center text-xs text-gray-400 p-2">Checking credits...</div>
      ) : (
          isTrialUser && !props.isGuest && (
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

      {/* 2. MAIN CONTENT */}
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
                isGuest={props.isGuest}
                onTriggerAuth={() => triggerAuth('plan_mobile_lock')}
              />               
          </div>

          {/* Shopping List View */}
          <div style={{ display: activeTab === 'Meal Ingredients' ? 'block' : 'none' }}>
              <div className="p-4">
                {props.isGuest ? (
                    <AuthWallPlaceholder onUnlock={() => triggerAuth('shopping_tab')} title="Shopping List" icon={ShoppingBag} />
                ) : (
                    <MemoizedShoppingListTab 
                        shoppingList={shoppingList} 
                        isLoading={isFindingProducts} 
                        onShowHistory={props.onShowHistory} 
                    />
                )}
              </div>
          </div>

          {/* Pantry Manager View */}
          <div style={{ display: activeTab === 'Pantry Manager' ? 'block' : 'none' }}>
              <div className="p-4">
                {props.isGuest ? (
                    <AuthWallPlaceholder onUnlock={() => triggerAuth('pantry_tab')} title="Pantry Manager" icon={ChefHat} />
                ) : (
                    <PantryManager isActive={activeTab === 'Pantry Manager'} />
                )}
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
              isTrialUser && !props.isGuest && (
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
                isGuest={props.isGuest}
                onTriggerAuth={() => triggerAuth('plan_desktop_lock')}
              />
          </div>
          <div style={{ display: activeTab === 'Meal Ingredients' ? 'block' : 'none' }}>
              {props.isGuest ? (
                  <AuthWallPlaceholder onUnlock={() => triggerAuth('shopping_desktop_lock')} title="Shopping List" icon={ShoppingBag} />
              ) : (
                  <MemoizedShoppingListTab shoppingList={shoppingList} isLoading={isFindingProducts} onShowHistory={props.onShowHistory} />
              )}
          </div>
          <div style={{ display: activeTab === 'Pantry Manager' ? 'block' : 'none' }}>
              {props.isGuest ? (
                  <AuthWallPlaceholder onUnlock={() => triggerAuth('pantry_desktop_lock')} title="Pantry Manager" icon={ChefHat} />
              ) : (
                  <PantryManager isActive={activeTab === 'Pantry Manager'} />
              )}
          </div>
      </div>
  </div>
    
);

  return (
    <>
    <AuthWallModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} triggerSource={authTriggerSource} />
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