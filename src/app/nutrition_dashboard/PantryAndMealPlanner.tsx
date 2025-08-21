"use client";
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PantryManager from '../components/PantryManager';
import EnhancedMealCard from './EnhancedMealCard';
import Cookbook from '../components/Cookbook';
import {
    RefreshCw, ChevronLeft, ChevronRight, FileText, Check, Award, ShoppingBag,
    Calendar, Utensils, Zap, ChefHat, Sparkles, Heart, Flame, ThumbsUp, ThumbsDown, ChevronDown, Trash2, Pizza, Repeat, BookOpen
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ShopProduct } from '../smart_groceries/ShopProductsSection';
import { useCart } from '@/contexts/CartContext';
import ShopProductCard from '../components/ShopProductCard';
import { useIsMobileApp } from '@/hooks/useIsMobileApp';
import Image from 'next/image';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import CookingModal from '../components/CookingModal';
import { useCredits } from '@/contexts/CreditsContext'; // Import useCredits
import CreditsDisplay from '../components/CreditsDisplay'; // Import CreditsDisplay

// --- UI Constants ---
const mobileTabs = [
  { id: 'Meal Plan', label: 'Meal Plan', icon: Calendar, color: 'from-blue-500 to-purple-600' },
  { id: 'Shopping List', label: 'Shopping', icon: ShoppingBag, color: 'from-green-500 to-teal-600' },
  { id: 'My Cook Book', label: 'Cook Book', icon: BookOpen, color: 'from-rose-400 to-pink-500' },
  { id: 'Pantry Manager', label: 'Pantry', icon: ChefHat, color: 'from-orange-500 to-red-600' }

];
const mobileMealTypes = [
  { name: 'Breakfast', icon: '🌅', color: 'from-yellow-400 to-orange-500' },
  { name: 'Lunch', icon: '☀️', color: 'from-blue-400 to-cyan-500' },
  { name: 'Dinner', icon: '🌙', color: 'from-purple-500 to-pink-600' },
  { name: 'Snacks', icon: '⭐', color: 'from-green-400 to-emerald-500' }
];
const desktopTabs = ['Meal Plan', 'Shopping List', 'My Cook Book','Pantry Manager'];

// --- Type Definitions ---
type PantryItem = { name: string; expiration_date: string | null; used?: boolean; };
type UserGoals = { target_calories: number | string; target_protein: number | string; target_carbs: number | string; target_fats: number | string; };
type NutritionStats = { totalCalories: number; totalProtein: number; totalCarbs: number; totalFat: number; };

// Re-using the Meal interface from EnhancedMealCard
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
}

interface Props {
  userId: string;
  session: any;
  userGoals: UserGoals;
  setUserGoals: React.Dispatch<React.SetStateAction<UserGoals>>;
  mealPlan: any;
  setMealPlan: React.Dispatch<React.SetStateAction<any>>;
  mealRatings: Record<string, 'liked' | 'disliked'>;
  setMealRatings: React.Dispatch<React.SetStateAction<Record<string, 'liked' | 'disliked'>>>;
  pantryItems: PantryItem[];
  onMealSwap: (originalMeal: any, mealType: string, dayIndex: number, mode: 'pantry' | 'preference') => Promise<boolean>; // Make it return a promise
  onGenerateRagMeal: (mealType: string, dayIndex: number, mode: 'pantry' | 'preference') => void;
  onMealDelete: (planItemId: string, mealType: string, dayIndex: number) => void;
  isGoalsModalOpen: boolean;
  setIsGoalsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  cookbookMeals: Meal[];
  communityMeals: Meal[];
  followingList: string[]; 
  followingUsers: any[];
  recommendedUsers: any[];
  setFollowingList: React.Dispatch<React.SetStateAction<string[]>>;
  nutritionStats: NutritionStats;
  // ADD THIS PROP
  onMealImageUpdate: (mealId: string, newImageUrl: string) => void;
  followingMeals: Meal[];
  onAuthorClick: (author: any) => void;
  onShowHistory: (id: number, name: string) => void;
  onDataRefresh: () => void;
}

interface ShoppingListTabProps {
  shoppingList: ShopProduct[];
  isLoading: boolean;
  onShowHistory: (id: number, name: string) => void;
}

const DailyNutritionSummary = ({ dailyStats, userGoals }) => {
    const stats = [
        { label: "Calories", value: dailyStats.totalCalories, target: userGoals.target_calories, unit: "kcal", icon: <Flame size={18} />, color: "from-orange-400 to-red-500" },
        { label: "Protein", value: dailyStats.totalProtein, target: userGoals.target_protein, unit: "g", icon: <Heart size={18} />, color: "from-sky-400 to-blue-500" },
        { label: "Carbs", value: dailyStats.totalCarbs, target: userGoals.target_carbs, unit: "g", icon: <Utensils size={18} />, color: "from-emerald-400 to-green-500" },
        { label: "Fats", value: dailyStats.totalFat, target: userGoals.target_fats, unit: "g", icon: <Zap size={18} />, color: "from-amber-400 to-yellow-500" },
    ];

    return (
        <motion.div 
            className="mx-4 mb-6 bg-white rounded-2xl shadow-lg p-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
        >
            <h3 className="text-md font-bold text-gray-800 mb-3">Daily Nutrition Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {stats.map(stat => {
                    const targetValue = Number(stat.target) || 0;
                    // Calculate progress, ensuring it doesn't exceed a visual maximum (e.g., 120%)
                    const progress = targetValue > 0 ? Math.min((stat.value / targetValue) * 100, 120) : 0;
                    
                    // Determine color based on progress
                    const progressBarColor = stat.value > targetValue ? "bg-red-400" : `bg-gradient-to-r ${stat.color}`;

                    return (
                        <div key={stat.label}>
                            <div className="flex justify-between items-baseline mb-1">
                                <span className="text-sm font-medium text-gray-600">{stat.label}</span>
                                <span className="text-xs text-gray-400">{targetValue}{stat.unit}</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5 mb-1">
                                <motion.div 
                                    className={`h-2.5 rounded-full ${progressBarColor}`}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progress}%` }}
                                    transition={{ duration: 0.5, ease: "easeOut" }}
                                />
                            </div>
                            <p className="text-right text-sm font-semibold text-gray-800">
                                {Math.round(stat.value)}{stat.unit}
                            </p>
                        </div>
                    );
                })}
            </div>
        </motion.div>
    );
};


const StorePreferenceToggle = ({ preferredStore, setPreferredStore }) => (
    <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-4 mb-6"
    >
        <div className="bg-white rounded-2xl p-1 shadow-lg flex max-w-md mx-auto">
            <motion.button
                onClick={() => setPreferredStore('woolworths')}
                className={`flex-1 px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all ${preferredStore === 'woolworths' ? 'bg-green-600 text-white shadow-lg' : 'text-gray-600'}`}
                whileTap={{ scale: 0.95 }}
            >
                <Image src={WoolLogo} alt="Woolworths" width={20} height={20} /> Woolworths
            </motion.button>
            <motion.button
                onClick={() => setPreferredStore('coles')}
                className={`flex-1 px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all ${preferredStore === 'coles' ? 'bg-red-600 text-white shadow-lg' : 'text-gray-600'}`}
                whileTap={{ scale: 0.95 }}
            >
                <Image src={ColesLogo} alt="Coles" width={20} height={20} /> Coles
            </motion.button>
        </div>
    </motion.div>
);

export default function PantryAndMealPlanner({ userId, session, userGoals, setUserGoals, mealPlan, setMealPlan, mealRatings, pantryItems, setMealRatings, onMealSwap, onGenerateRagMeal, onMealDelete, isGoalsModalOpen, setIsGoalsModalOpen, cookbookMeals, communityMeals, followingList, setFollowingList, followingMeals, followingUsers, nutritionStats, onMealImageUpdate, onAuthorClick, recommendedUsers, onShowHistory, onDataRefresh }: Props) {
  const [activeTab, setActiveTab] = useState('Meal Plan');
  const [isFindingProducts, setIsFindingProducts] = useState(false);
  const isMobileApp = useIsMobileApp();
  const [isClient, setIsClient] = useState(false);
  const [currentDayIndex, setCurrentDayIndex] = useState(0);
  const [shoppingList, setShoppingList] = useState<ShopProduct[]>([]);
  const [preferredStore, setPreferredStore] = useState<'woolworths' | 'coles'>('woolworths');
  const [planMode, setPlanMode] = useState<'pantry' | 'preference'>('preference');
  const [isLeftoversModalOpen, setIsLeftoversModalOpen] = useState(false);
  const [leftoverSourceMeal, setLeftoverSourceMeal] = useState(null);
  const [cookingModeMeal, setCookingModeMeal] = useState(null);
  const [cookbookView, setCookbookView] = useState<'personal' | 'community'>('personal');
  const [activeCookbookView, setActiveCookbookView] = useState<'personal' | 'community'>('personal');
  useEffect(() => {
    setIsClient(true);
  }, []);

useEffect(() => {
  console.log("PANTRY PLANNER - Received mealPlan:", mealPlan);
}, [mealPlan]);

useEffect(() => {
    const calculateAndFetchShoppingList = async () => {
      if (!mealPlan) {
        setShoppingList([]);
        return;
      }

      const requiredIngredients = new Set<string>();
      Object.values(mealPlan).forEach((mealList: any) => {
        if (mealList && Array.isArray(mealList)) {
          mealList.forEach(meal => {
            meal?.ingredients?.forEach(ing => ing && requiredIngredients.add(ing.name));
          });
        }
      });

      const neededItemNames = Array.from(requiredIngredients).filter(ingredient => {
        const genericIngredient = ingredient.toLowerCase();
        const foundInPantry = pantryItems.some(pantryItem =>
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
        const res = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/fetch_shopping_list_products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
          body: JSON.stringify({
            ingredient_names: neededItemNames,
            store: preferredStore
          })
        });
        
        if (!res.ok) throw new Error('Failed to fetch products for shopping list');
        const data = await res.json();

        // This transformation maps the 'id' to 'db_id' AND converts it to a number.
        const transformedResults = (data.results || [])
          .map((product: any) => ({
            ...product,
            db_id: parseInt(product.id, 10), 
          }))
          .filter(product => !isNaN(product.db_id)); // Safely remove any items where the ID wasn't a number
        
        setShoppingList(transformedResults);

      } catch (error) {
        console.error("Error fetching shopping list products:", error);
        toast.error('Could not create shopping list.');
        setShoppingList([]);
      } finally {
        setIsFindingProducts(false);
      }
    };

    calculateAndFetchShoppingList();
  }, [mealPlan, pantryItems, session, preferredStore]);
  
  const handleOpenCookingModal = (mealToCook) => {
    setCookingModeMeal(mealToCook);
  };
  
const handleUpdateMealStatus = async (planItemId, status, mealType, dayIndex) => {
    const toastId = toast.loading('Updating meal...');
    try {
      const res = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/update-meal-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
        // Add meal_type and day_index to the body
        body: JSON.stringify({ 
          plan_item_id: planItemId, 
          status,
          meal_type: mealType,
          day_index: dayIndex
        })
      });
      if (!res.ok) throw new Error('Failed to update status.');
      
      const { updatedMeal } = await res.json();

      setMealPlan(currentPlan => {
        const newPlan = { ...currentPlan };
        newPlan[mealType][dayIndex] = updatedMeal.meal_data;
        newPlan[mealType][dayIndex].plan_item_id = updatedMeal.id;
        return newPlan;
      });

      toast.success('Meal status updated!', { id: toastId });
    } catch (error) {
      toast.error('Could not update meal status.', { id: toastId });
      console.error(error);
    }
  };

  const handleOpenLeftoversModal = (sourceMeal) => {
    setLeftoverSourceMeal(sourceMeal);
    setIsLeftoversModalOpen(true);
  };
  

const handleCopyMealToSlot = async (targetDayIndex, targetMealType) => {
    if (!leftoverSourceMeal) return;

    // --- FIX: Calculate the exact target date to send to the backend ---
    const today = new Date();
    const dayOfWeek = today.getDay();
    const offsetToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - offsetToMonday);

    const targetDate = new Date(startOfWeek);
    targetDate.setDate(targetDate.getDate() + absoluteDayIndex);
    // --- End of FIX ---

    const toastId = toast.loading('Copying leftovers...');
    try {
        const res = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/copy-meal-to-slot`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({
                source_plan_item_id: leftoverSourceMeal.plan_item_id,
                target_date: targetDateString, // Send the full date
                target_meal_type: targetMealType
            })
        });

        if (!res.ok) throw new Error('Failed to copy meal.');

        const { updatedMeal } = await res.json();

        setMealPlan(currentPlan => {
            const newPlan = { ...currentPlan };
            const newMealsForType = [...(currentPlan[targetMealType] || new Array(7).fill(null))];
            newMealsForType[targetDayIndex] = updatedMeal;
            newPlan[targetMealType] = newMealsForType;
            return newPlan;
        });

        toast.success('Leftovers added!', { id: toastId });
        setIsLeftoversModalOpen(false);
        setLeftoverSourceMeal(null);

    } catch (error) {
        toast.error('Could not add leftovers.', { id: toastId });
        console.error(error);
    }
  };
  
  
  const handleClearPlan = () => {
    if (window.confirm("Are you sure you want to clear the current plan from your view? This will give you a blank slate to start over.")) {
      setMealPlan({});
      toast.success('Plan cleared. You can now generate a new one.');
    }
  };

  if (!isClient) { return null; }

  const MobileLayout = () => (
      <div className="bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
          <StickyNavigation activeTab={activeTab} setActiveTab={setActiveTab} />
          <div className="pt-4">
              <div style={{ display: activeTab === 'Meal Plan' ? 'block' : 'none' }}>
            <MealPlanTab key={`meal-plan-tab-${JSON.stringify(mealPlan)}`}
                    key="meal-plan-tab" 
                    isMobileApp={isMobileApp} 
                    mobileMealTypes={mobileMealTypes} 
                    userId={userId} 
                    session={session} 
                    mealPlan={mealPlan} 
                    setMealPlan={setMealPlan} 
                    onOpenGoalsModal={() => setIsGoalsModalOpen(true)} 
                    planMode={planMode} 
                    setPlanMode={setPlanMode} 
                    mealRatings={mealRatings} 
                    setMealRatings={setMealRatings} 
                    onMealSwap={onMealSwap} 
                    nutritionStats={nutritionStats} 
                    userGoals={userGoals} 
                    currentDayIndex={currentDayIndex} 
                    setCurrentDayIndex={setCurrentDayIndex} 
                    onMealDelete={onMealDelete} 
                    preferredStore={preferredStore} 
                    setPreferredStore={setPreferredStore} 
                    onUpdateMealStatus={handleUpdateMealStatus} 
                    onGenerateRagMeal={onGenerateRagMeal} 
                    onOpenLeftoversModal={handleOpenLeftoversModal} 
                    onOpenCookingModal={handleOpenCookingModal} 
                    onMealImageUpdate={onMealImageUpdate} 
                />              
                </div>
              <div style={{ display: activeTab === 'Shopping List' ? 'block' : 'none' }}>
                  <div className="p-4"><ShoppingListTab shoppingList={shoppingList} isLoading={isFindingProducts} onShowHistory={onShowHistory} /></div>
              </div>
              <div style={{ display: activeTab === 'Pantry Manager' ? 'block' : 'none' }}>
                  <div className="p-4"><PantryManager isActive={activeTab === 'Pantry Manager'} /></div>
              </div>
              <div style={{ display: activeTab === 'My Cook Book' ? 'block' : 'none' }}>
                  <div className="p-4">        
                    <Cookbook 
                        myMeals={cookbookMeals} // <-- FIX: Changed 'meals' to 'myMeals'
                        communityMeals={communityMeals}
                        followingMeals={followingMeals}
                        followingUsers={followingUsers}
                        onOpenCookingModal={handleOpenCookingModal}
                        session={session}
                        mealRatings={mealRatings}
                        setMealRatings={setMealRatings}
                        activeView={activeCookbookView} // Ensure this prop is being passed
                        setActiveView={setActiveCookbookView} // Ensure this prop is being passed
                        followingList={followingList}
                        setFollowingList={setFollowingList}   
                        recommendedUsers={recommendedUsers}
                        onAuthorClick={onAuthorClick}  
                        onDataRefresh={onDataRefresh}                    
                    />
                </div>
              </div>
          </div>
      </div>
  );

  const DesktopLayout = () => (
      <div className='bg-gray-50 text-gray-900 px-0 sm:px-4 py-6 max-w-6xl mx-auto'>
          <DesktopNav activeTab={activeTab} setActiveTab={setActiveTab} />
          <div className="px-4 sm:px-0">
              <div style={{ display: activeTab === 'Meal Plan' ? 'block' : 'none' }}>
                <MealPlanTab key={`meal-plan-tab-${JSON.stringify(mealPlan)}`}
                    key="meal-plan-tab" 
                    isMobileApp={isMobileApp} 
                    mobileMealTypes={mobileMealTypes} 
                    userId={userId} 
                    session={session} 
                    mealPlan={mealPlan} 
                    setMealPlan={setMealPlan} 
                    onOpenGoalsModal={() => setIsGoalsModalOpen(true)} 
                    planMode={planMode} 
                    setPlanMode={setPlanMode} 
                    mealRatings={mealRatings} 
                    setMealRatings={setMealRatings} 
                    onMealSwap={onMealSwap} 
                    onGenerateRagMeal={onGenerateRagMeal} 
                    nutritionStats={nutritionStats} 
                    userGoals={userGoals} 
                    currentDayIndex={currentDayIndex} 
                    setCurrentDayIndex={setCurrentDayIndex} 
                    onMealDelete={onMealDelete} 
                    preferredStore={preferredStore} 
                    setPreferredStore={setPreferredStore} 
                    onUpdateMealStatus={handleUpdateMealStatus} 
                    onOpenLeftoversModal={handleOpenLeftoversModal} 
                    onClearPlan={handleClearPlan} 
                    onOpenCookingModal={handleOpenCookingModal} 
                    onMealImageUpdate={onMealImageUpdate}
                />              
                </div>
              <div style={{ display: activeTab === 'Shopping List' ? 'block' : 'none' }}>
                  <ShoppingListTab shoppingList={shoppingList} isLoading={isFindingProducts} onShowHistory={onShowHistory} />
              </div>
              <div style={{ display: activeTab === 'Pantry Manager' ? 'block' : 'none' }}>
                  <PantryManager isActive={activeTab === 'Pantry Manager'} />
              </div>
              <div style={{ display: activeTab === 'My Cook Book' ? 'block' : 'none' }}>
                    <Cookbook 
                        myMeals={cookbookMeals} // <-- FIX: Changed 'meals' to 'myMeals'
                        communityMeals={communityMeals}
                        followingMeals={followingMeals}
                        followingUsers={followingUsers}
                        onOpenCookingModal={handleOpenCookingModal}
                        session={session}
                        mealRatings={mealRatings}
                        setMealRatings={setMealRatings}
                        activeView={activeCookbookView} // Ensure this prop is being passed
                        setActiveView={setActiveCookbookView} // Ensure this prop is being passed
                        followingList={followingList}
                        setFollowingList={setFollowingList}   
                        recommendedUsers={recommendedUsers}
                        onAuthorClick={onAuthorClick}       
                        onDataRefresh={onDataRefresh}               
                    />
              </div>
          </div>
      </div>
  );

return (
    <>
      {isMobileApp ? <MobileLayout /> : <DesktopLayout />}
      
      <LeftoversModal
        isOpen={isLeftoversModalOpen}
        onClose={() => setIsLeftoversModalOpen(false)}
        mealPlan={mealPlan}
        currentDayIndex={currentDayIndex}
        onSelectSlot={handleCopyMealToSlot}
        sourceMeal={leftoverSourceMeal}
      />

        <CookingModal 
            meal={cookingModeMeal}
            onClose={() => setCookingModeMeal(null)}
            session={session} // Pass the user session
            onMealImageUpdate={onMealImageUpdate} // Pass the update function
        />
    </>
  );
}


const MobilePlannerHeader = ({ onOpenGoalsModal, handleOpenGenerateModal, planMode, setPlanMode, nutritionStats }) => (
    <motion.div 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-200 p-4 mb-4"
    >
        <div className="flex justify-between items-center mb-4">
            <div>
                <h3 className="font-bold text-gray-800">Daily Totals</h3>
                <p className="text-xs text-gray-500">{Math.round(nutritionStats.totalCalories)} kcal &bull; {Math.round(nutritionStats.totalProtein)}g Protein</p>
            </div>
            <div className="flex items-center gap-2">
                <button onClick={onOpenGoalsModal} className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-md border border-gray-200">
                    <Award size={18} className="text-gray-600" />
                </button>
                <button onClick={handleOpenGenerateModal} className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center shadow-lg shadow-blue-200">
                    <RefreshCw size={18} className="text-white" />
                </button>
            </div>
        </div>

        <div className="bg-gray-100 rounded-2xl p-1 flex">
            <button onClick={() => setPlanMode('pantry')} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${planMode === 'pantry' ? 'bg-white shadow' : 'text-gray-600'}`}>
                Use Pantry
            </button>
            <button onClick={() => setPlanMode('preference')} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${planMode === 'preference' ? 'bg-white shadow' : 'text-gray-600'}`}>
                Ideal Week
            </button>
        </div>
    </motion.div>
);

// --- Navigation Components ---
const StickyNavigation = ({ activeTab, setActiveTab }) => (
    <motion.div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-100" initial={{ y: -100 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
        <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-3">
                <motion.div className="flex items-center gap-2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${mobileTabs.find(tab => tab.id === activeTab)?.color} flex items-center justify-center`}>
                        {(() => { const TabIcon = mobileTabs.find(tab => tab.id === activeTab)?.icon; return TabIcon ? <TabIcon size={16} className="text-white" /> : null; })()}
                    </div>
                    <h1 className="text-lg font-bold text-gray-800">{activeTab}</h1>
                </motion.div>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                {mobileTabs.map((tab, index) => (
                    <motion.button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl whitespace-nowrap transition-all duration-300 ${activeTab === tab.id ? `bg-gradient-to-r ${tab.color} text-white shadow-lg` : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }} whileTap={{ scale: 0.95 }}>
                        <tab.icon size={16} /><span className="text-sm font-medium">{tab.label}</span>
                        {activeTab === tab.id && <motion.div className="w-1.5 h-1.5 bg-white rounded-full" layoutId="active-dot" />}
                    </motion.button>
                ))}
            </div>
        </div>
    </motion.div>
);

const DesktopNav = ({ activeTab, setActiveTab }) => (
    <div className="flex gap-3 justify-center mb-8">
        {desktopTabs.map(tab => (
            <motion.button key={tab} onClick={() => setActiveTab(tab)} className={`px-6 py-2 rounded-xl transition-all flex items-center gap-2 ${activeTab === tab ? 'bg-gradient-to-r from-green-400 to-teal-400 text-white shadow' : 'bg-white text-gray-700 border border-gray-200 hover:shadow-sm'}`}>
                {tab === 'Pantry Manager' ? <ShoppingBag size={16} /> : 
                 tab === 'Meal Plan' ? <Calendar size={16} /> : 
                 tab === 'Shopping List' ? <FileText size={16} /> :
                 <BookOpen size={16} />}
                {tab}
            </motion.button>
        ))}
    </div>
);
// =================================================================
// MAIN MEAL PLAN TAB - Receives planMode as a prop
// =================================================================
function MealPlanTab({ isMobileApp, mobileMealTypes, userId, session, mealPlan, setMealPlan, onOpenGoalsModal, planMode, setPlanMode, onGenerateRagMeal, mealRatings, setMealRatings, onMealSwap, userGoals, currentDayIndex, setCurrentDayIndex, onMealDelete, preferredStore, setPreferredStore, onUpdateMealStatus, onOpenLeftoversModal, onClearPlan, onOpenCookingModal, nutritionStats, onMealImageUpdate }) {  
    const { mealPlannerCredits, decrementMealCredits, isTrialUser } = useCredits();

    const weekData = useMemo(() => {
    // This logic robustly calculates the start of the week (Monday)
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize time to prevent timezone edge cases
    const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon
    const offsetToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - offsetToMonday);

    const backendWeekIndices = [0, 1, 2, 3, 4, 5, 6]; // Mon=0, Sun=6

    // Create a master array of objects for the entire week
    return backendWeekIndices.map(index => {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + index);
        return {
            backendIndex: index, // The index we send to the server (0-6)
            date: date,          // The full Date object for that day
        };
    });
}, []);

const dayNames = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayDateString = today.toISOString().split('T')[0];

    return weekData.map(dayInfo => {
        if (dayInfo.date.toISOString().split('T')[0] === todayDateString) {
            return 'Today';
        }
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        return days[dayInfo.backendIndex];
    });
}, [weekData]);


const dailyNutritionStats = useMemo(() => {
    const stats = { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 };
    if (!mealPlan || !weekData[currentDayIndex]) return stats;

    // FIX: Get the correct day index from our new 'weekData' master list
    const absoluteDayIndex = weekData[currentDayIndex].backendIndex;

    ['Breakfast', 'Lunch', 'Dinner', 'Snacks'].forEach(mealType => {
        const meal = mealPlan[mealType]?.[absoluteDayIndex];
        if (meal) {
            stats.totalCalories += meal.calories || 0;
            stats.totalProtein += meal.protein || 0;
            stats.totalCarbs += meal.carbs || 0;
            stats.totalFat += meal.fats || 0;
        }
    });
    return stats;
    // FIX: Update the dependency array to use 'weekData'
}, [mealPlan, currentDayIndex, weekData]);


  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleOpenGenerateModal = () => {
      if (isTrialUser && mealPlannerCredits === 0) {
          toast.error("You're out of meal planning credits for today.");
          return;
      }
      setIsGenerateModalOpen(true);
  };

  const handleSingleMealGeneration = async (originalMeal, mealType, date, dayIndex, mode) => {
      if (isTrialUser && mealPlannerCredits < 1) {
          toast.error("You don't have enough credits to generate a meal.");
          return;
      }
      
      const success = await onMealSwap(originalMeal, mealType, date, dayIndex, mode);

      if (success && isTrialUser) {
          await decrementMealCredits(1);
      }
  };

  const handleGeneratePlan = async (options) => {
    const creditsNeeded = options.mealTypes.length * options.days.length;
    if (isTrialUser && mealPlannerCredits < creditsNeeded) {
        toast.error(`You need ${creditsNeeded} credits, but you only have ${mealPlannerCredits}.`);
        return;
    }

    setLoading(true);
    const toastMessage = planMode === 'pantry'
      ? 'Generating plan from your pantry...'
      : 'Generating your ideal plan...';
    toast.loading(toastMessage, { id: 'generate-toast' });

    let generatedCount = 0;

    try {
      for (const mealType of options.mealTypes) {
        for (const dayIndex of options.days) {
          const today = new Date();
          const startOfWeek = new Date(today);
          const currentDayOfWeek = today.getDay(); 
          const offsetToMonday = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
          startOfWeek.setDate(today.getDate() - offsetToMonday);
          const targetDate = new Date(startOfWeek);
          targetDate.setDate(startOfWeek.getDate() + dayIndex);
            const year = targetDate.getFullYear();
            const month = String(targetDate.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
            const day = String(targetDate.getDate()).padStart(2, '0');
            const dateString = `${year}-${month}-${day}`;
          const success = await onMealSwap(null, mealType, dateString, dayIndex, planMode);
          if(success) generatedCount++;
        }
      }
      
      if (isTrialUser && generatedCount > 0) {
          await decrementMealCredits(generatedCount);
      }
      toast.success('Your plan has been updated!', { id: 'generate-toast' });
    } catch (error) {
      toast.error('Could not update the plan.', { id: 'generate-toast' });
    } finally {
      setLoading(false);
      setIsGenerateModalOpen(false);
    }
  };

  const handleDragEnd = (event, info) => {
    const swipeThreshold = 50;
    if (info.offset.x > swipeThreshold) {
      setCurrentDayIndex(Math.max(0, currentDayIndex - 1));
    } else if (info.offset.x < -swipeThreshold) {
      setCurrentDayIndex(Math.min(dayNames.length - 1, currentDayIndex + 1));
    }
  };

  const mainContent = (
    <div className={isMobileApp ? "pb-8" : ""}>
      {isMobileApp ? (
        <>
          {/* ✅ CHANGE: Replaced multiple stacked components with the new single header */}
          <MobilePlannerHeader 
            nutritionStats={nutritionStats}
            planMode={planMode}
            setPlanMode={setPlanMode}
            onOpenGoalsModal={onOpenGoalsModal}
            handleOpenGenerateModal={handleOpenGenerateModal}
          />
          {isTrialUser && <CreditsDisplay creditCount={mealPlannerCredits} featureName="Meal Plan" icon="meal" />}
          {planMode === 'preference' && <StorePreferenceToggle preferredStore={preferredStore} setPreferredStore={setPreferredStore} />}
          <EnhancedDaySelector dayNames={dayNames} currentDayIndex={currentDayIndex} setCurrentDayIndex={setCurrentDayIndex} />
        </>
      ) : (
        <>
          {/* Desktop controls remain unchanged */}
          <div className="flex justify-between items-center mb-4 flex-wrap gap-y-4">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent flex items-center">
              <Utensils className="mr-2" /> Your Meal Plan
            </h2>
            <div className="flex items-center gap-2">
              <button onClick={onOpenGoalsModal} className="bg-white border border-gray-200 text-gray-700 px-3 py-2 sm:px-4 rounded-lg flex items-center gap-2 hover:shadow-sm transition-all text-sm sm:text-base">
                <Award size={16} /> Goals & Preferences
              </button>
            </div>
          </div>
          {isTrialUser && <CreditsDisplay creditCount={mealPlannerCredits} featureName="Meal Plan" icon="meal" />}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8 bg-gray-50/50 p-3 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <div className="p-1 bg-white border border-gray-200 rounded-xl flex shadow-sm">
                <button onClick={() => setPlanMode('pantry')} className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${planMode === 'pantry' ? 'bg-teal-500 text-white shadow' : 'text-gray-600 hover:bg-gray-100'}`}>
                  <Zap size={16} /> Use Pantry
                </button>
                <button onClick={() => setPlanMode('preference')} className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${planMode === 'preference' ? 'bg-blue-500 text-white shadow' : 'text-gray-600 hover:bg-gray-100'}`}>
                  <Sparkles size={16} /> Ideal Week
                </button>
              </div>
              <AnimatePresence>
                {planMode === 'preference' && (
                  <motion.div initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }} exit={{ opacity: 0, width: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                    <div className="bg-white rounded-xl p-1 shadow-sm flex border border-gray-200">
                      <motion.button onClick={() => setPreferredStore('woolworths')} className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${preferredStore === 'woolworths' ? 'bg-green-600 text-white shadow' : 'text-gray-600'}`} whileTap={{ scale: 0.95 }}>
                        <Image src={WoolLogo} alt="Woolworths" width={18} height={18} /> Woolworths
                      </motion.button>
                      <motion.button onClick={() => setPreferredStore('coles')} className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${preferredStore === 'coles' ? 'bg-red-600 text-white shadow' : 'text-gray-600'}`} whileTap={{ scale: 0.95 }}>
                        <Image src={ColesLogo} alt="Coles" width={18} height={18} /> Coles
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="flex-shrink-0 flex items-center gap-2">
              <button onClick={onClearPlan} title="Clear current plan" className="p-2.5 bg-white border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-100 hover:text-red-500 transition-all">
                <Trash2 size={16} />
              </button>
              <button onClick={handleOpenGenerateModal} className="bg-gradient-to-r from-green-400 to-teal-500 text-white font-semibold px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2">
                <RefreshCw size={16} /> Generate Plan
              </button>
            </div>
          </div>
          <DesktopDaySelector dayNames={dayNames} currentDayIndex={currentDayIndex} setCurrentDayIndex={setCurrentDayIndex} />
        </>
      )}
      
      <motion.div key={currentDayIndex} drag={isMobileApp ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.1} onDragEnd={handleDragEnd} className={isMobileApp ? "px-4 space-y-4" : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6"}>
        <AnimatePresence mode="wait">
          <motion.div key={currentDayIndex} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.3 }} className={isMobileApp ? "space-y-4" : "contents"}>
            {mobileMealTypes.map(({ name }, index) => {
                const currentDayData = weekData[currentDayIndex];
                const absoluteDayIndex = currentDayData.backendIndex;
                const targetDate = currentDayData.date;
                const mealForThisCard = mealPlan?.[name]?.[absoluteDayIndex];
                const year = targetDate.getFullYear();
                const month = String(targetDate.getMonth() + 1).padStart(2, '0');
                const day = String(targetDate.getDate()).padStart(2, '0');
                const dateString = `${year}-${month}-${day}`;

              return isMobileApp ? (
                <ModernMealCard 
                  key={`${name}-${absoluteDayIndex}`} 
                  meal={mealForThisCard} 
                  mealType={name} 
                  index={index} 
                  onGenerate={(mode) => handleSingleMealGeneration(mealForThisCard, name, dateString, absoluteDayIndex, mode)} 
                  session={session} 
                  mealRatings={mealRatings} 
                  setMealRatings={setMealRatings} 
                  onDelete={() => onMealDelete(mealForThisCard?.plan_item_id, name, absoluteDayIndex)} 
                  onUpdateMealStatus={(status) => onUpdateMealStatus(mealForThisCard?.plan_item_id, status, name, absoluteDayIndex)} 
                  onOpenLeftoversModal={() => onOpenLeftoversModal(mealForThisCard)} 
                  onOpenCookingModal={onOpenCookingModal} 
                  onMealImageUpdate={onMealImageUpdate}
                />
              ) : (
                <EnhancedMealCard 
                  key={name} 
                  meal={mealForThisCard} 
                  mealType={name} 
                  userId={userId} 
                  session={session} 
                  mealRatings={mealRatings} 
                  setMealRatings={setMealRatings} 
                  onGenerate={(mode) => handleSingleMealGeneration(mealForThisCard, name, dateString, absoluteDayIndex, mode)} 
                  onDelete={() => onMealDelete(mealForThisCard?.plan_item_id, name, absoluteDayIndex)} 
                  onUpdateMealStatus={(status) => onUpdateMealStatus(mealForThisCard?.plan_item_id, status, name, absoluteDayIndex)} 
                  onOpenLeftoversModal={() => onOpenLeftoversModal(mealForThisCard)} 
                  onOpenCookingModal={onOpenCookingModal} 
                  onMealImageUpdate={onMealImageUpdate} 
                />
              );
            })}
          </motion.div>
        </AnimatePresence>
      </motion.div>   
 
      
      {/* ✅ CHANGE: Conditionally render the summary so it's hidden on mobile */}
      {!isMobileApp && <DailyNutritionSummary dailyStats={dailyNutritionStats} userGoals={userGoals} />}

      {isMobileApp ? (
        <ModernGeneratePlanModal isOpen={isGenerateModalOpen} onClose={() => setIsGenerateModalOpen(false)} onGenerate={handleGeneratePlan} />
      ) : (
        <DesktopGeneratePlanModal isOpen={isGenerateModalOpen} onClose={() => setIsGenerateModalOpen(false)} onGenerate={handleGeneratePlan} />
      )}
    </div>
  );

  return (
    <motion.div key="meals" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      {loading ? <div className="flex justify-center items-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div></div> : mainContent}
    </motion.div>
  );
}

// --- Mobile-First Components ---
const MobileNutritionStats = ({ nutritionStats, userGoals }) => {
    const [isOpen, setIsOpen] = useState(false);
    const stats = [
      { label: "Calories", value: nutritionStats.totalCalories, unit: "kcal", icon: <Flame size={18} />, color: "from-orange-500 to-red-400", target: userGoals.target_calories },
      { label: "Protein", value: nutritionStats.totalProtein, unit: "g", icon: <Heart size={18} />, color: "from-blue-500 to-cyan-400", target: userGoals.target_protein },
      { label: "Carbs", value: nutritionStats.totalCarbs, unit: "g", icon: <Utensils size={18} />, color: "from-green-500 to-emerald-400", target: userGoals.target_carbs },
      { label: "Fat", value: nutritionStats.totalFat, unit: "g", icon: <Zap size={18} />, color: "from-amber-500 to-yellow-400", target: userGoals.target_fats },
    ];

    return (
        <div className="mx-4 mb-4">
            <motion.div layout className="bg-white rounded-2xl shadow-lg overflow-hidden">
                <motion.button layout onClick={() => setIsOpen(!isOpen)} className="w-full p-4 flex justify-between items-center">
                    <div className="text-left">
                        <h3 className="font-bold text-gray-800">Daily Totals</h3>
                        <p className="text-xs text-gray-500">{nutritionStats.totalCalories} kcal &bull; {nutritionStats.totalProtein}g Protein</p>
                    </div>
                    <motion.div animate={{ rotate: isOpen ? 180 : 0 }}>
                        <ChevronDown size={20} className="text-gray-500" />
                    </motion.div>
                </motion.button>
                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="px-4 pb-4"
                        >
                            <div className="grid grid-cols-2 gap-3 mt-2">
                                {stats.map((stat, index) => {
                                    const progress = stat.target ? (stat.value / Number(stat.target)) * 100 : 0;
                                    return (
                                        <div key={index} className="bg-gray-50 rounded-xl p-3">
                                            <p className="text-xs text-gray-500">{stat.label}</p>
                                            <p className="font-bold text-sm text-gray-800">{stat.value}{stat.unit === 'g' ? 'g' : ''}</p>
                                            {stat.target && (
                                                <div className="w-full bg-gray-200 rounded-full h-1 mt-1.5">
                                                    <motion.div className={`h-1 rounded-full bg-gradient-to-r ${stat.color}`} initial={{ width: 0 }} animate={{ width: `${Math.min(progress, 100)}%` }} />
                                                </div>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

const EnhancedDaySelector = ({ dayNames, currentDayIndex, setCurrentDayIndex }) => (
  <motion.div className="mb-6 mx-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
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
      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <motion.div className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full" initial={{ width: 0 }} animate={{ width: `${((currentDayIndex) / (dayNames.length - 1)) * 100}%` }} transition={{ duration: 0.5, ease: "easeOut" }} />
      </div>
  </motion.div>
);

const PlanModeToggle = ({ planMode, setPlanMode }) => (
    <motion.div className="mx-4 mb-6" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }}>
        <div className="bg-white rounded-2xl p-1 shadow-lg flex">
            <motion.button onClick={() => setPlanMode('pantry')} className={`flex-1 px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all ${planMode === 'pantry' ? 'bg-gradient-to-r from-teal-500 to-cyan-600 text-white shadow-lg' : 'text-gray-600'}`} whileTap={{ scale: 0.95 }}>
                <Zap size={16} /> Use What I Have
            </motion.button>
            <motion.button onClick={() => setPlanMode('preference')} className={`flex-1 px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all ${planMode === 'preference' ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-lg' : 'text-gray-600'}`} whileTap={{ scale: 0.95 }}>
                <Sparkles size={16} /> Plan Ideal Week
            </motion.button>
        </div>
    </motion.div>
);

const ActionButtons = ({ onOpenGoalsModal, onOpenGenerateModal }) => (
  <motion.div className="flex gap-3 mx-4 mb-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
      <motion.button onClick={onOpenGoalsModal} className="flex-1 bg-white border border-gray-200 text-gray-700 py-3 rounded-2xl flex items-center justify-center gap-2 shadow-sm" whileTap={{ scale: 0.95 }}>
          <Award size={16} /> <span className="text-sm font-medium">Goals & Prefs</span>
      </motion.button>
      <motion.button onClick={onOpenGenerateModal} className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-2xl flex items-center justify-center gap-2 shadow-lg" whileTap={{ scale: 0.95 }}>
          <RefreshCw size={16} /> <span className="text-sm font-medium">Generate</span> <Sparkles size={14} />
      </motion.button>
  </motion.div>
);

const ModernMealCard = ({ meal, mealType, index, onGenerate, session, mealRatings, setMealRatings, onDelete, onUpdateMealStatus, onOpenLeftoversModal, onOpenCookingModal, onMealImageUpdate }) => {    const [isExpanded, setIsExpanded] = useState(false);
    const [showSwapOptions, setShowSwapOptions] = useState(false);
    const swapOptionsRef = useRef(null);
    const handleRateMeal = async (rating) => {
        if (!meal || !session) return;
        const currentRating = mealRatings[meal.id];
        const newRating = currentRating === rating ? null : rating;
        setMealRatings(prev => ({...prev, [meal.id]: newRating}));
        try {
            const res = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/rate_meal`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ meal_id: meal.id, meal_name: meal.name, rating: newRating })
            });
            if (!res.ok) {
                setMealRatings(prev => ({ ...prev, [meal.id]: currentRating }));
                toast.error('Could not save feedback.');
            } else {
                toast.success('Feedback saved!');
            }
        } catch (error) {
            setMealRatings(prev => ({ ...prev, [meal.id]: currentRating }));
            toast.error('Could not save feedback.');
        }
    };
    const rating = meal ? mealRatings[meal.id] : null;

    useEffect(() => {
        function handleClickOutside(event) {
        if (swapOptionsRef.current && !swapOptionsRef.current.contains(event.target)) {
            setShowSwapOptions(false);
        }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [swapOptionsRef]);

    return (
    <motion.div layout onClick={() => meal && onOpenCookingModal(meal)} className="bg-white rounded-3xl shadow-lg overflow-hidden cursor-pointer" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
            <div className={`h-2 bg-gradient-to-r ${mobileMealTypes.find(m => m.name === mealType)?.color}`} />
            <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <span className="text-xl">{mobileMealTypes.find(m => m.name === mealType)?.icon}</span>
                        <h3 className="font-semibold text-gray-800 text-sm">{mealType}</h3>
                    </div>

                    <div className="flex items-center gap-2 relative" ref={swapOptionsRef} onClick={(e) => e.stopPropagation()}>
                        {meal && meal.name && (
                             <motion.button
                                onClick={() => setShowSwapOptions(p => !p)}
                                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                                whileTap={{ scale: 0.9 }}
                                title="Regenerate"
                            >
                                <RefreshCw size={14} className="text-gray-600" />
                            </motion.button>
                        )}

                        {showSwapOptions && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                className="absolute top-full right-0 mt-2 w-40 bg-white rounded-lg shadow-xl border z-20"
                            >
                                <button onClick={() => { onGenerate('pantry'); setShowSwapOptions(false); }} className="w-full text-left flex items-center gap-2 p-3 hover:bg-gray-50 text-xs">
                                    <Zap size={14} /> Use Pantry
                                </button>
                                <button onClick={() => { onGenerate('preference'); setShowSwapOptions(false); }} className="w-full text-left flex items-center gap-2 p-3 hover:bg-gray-50 text-xs">
                                    <Sparkles size={14} /> Ideal Meal
                                </button>
                            </motion.div>
                        )}

                        {meal && (
                            <motion.button
                                onClick={onDelete}
                                className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center"
                                whileTap={{ scale: 0.9 }}
                                title="Delete Meal"
                            >
                                <Trash2 size={14} className="text-red-600" />
                            </motion.button>
                        )}
                    </div>
                </div>
                {!meal || !meal.name ? (
                    <div className="text-center py-4">
                        <p className="text-xs text-gray-500 mb-3">Add a meal or set status</p>
                        <div className="flex justify-center gap-2">
                            <motion.button onClick={() => onGenerate('pantry')} className="flex-1 px-3 py-2 text-xs rounded-lg bg-gradient-to-r from-teal-400 to-cyan-500 text-white" whileTap={{ scale: 0.95 }}>
                                <Zap size={14} /> Pantry
                            </motion.button>
                            <motion.button onClick={() => onGenerate('preference')} className="flex-1 px-3 py-2 text-xs rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 text-white" whileTap={{ scale: 0.95 }}>
                                <Sparkles size={14}/> Ideal
                            </motion.button>
                             <motion.button onClick={() => onUpdateMealStatus('eaten_out')} className="px-3 py-2 text-xs rounded-lg bg-gray-100 text-gray-600" whileTap={{ scale: 0.95 }}>
                                 Dining Out
                            </motion.button>
                        </div>
                    </div>
                ) : (
                <div>
                    <h4 className="font-medium text-gray-800 text-sm mb-3 flex-1">{meal.name}</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-gray-600 mb-4">
                       <span className="flex items-center gap-1.5"><Flame size={14} className="text-orange-400"/> {meal.calories} kcal</span>
                       <span className="flex items-center gap-1.5"><Heart size={14} className="text-red-400"/> {meal.protein}g protein</span>
                       <span className="flex items-center gap-1.5"><Utensils size={14} className="text-green-400"/> {meal.carbs || 0}g carbs</span>
                       <span className="flex items-center gap-1.5"><Zap size={14} className="text-yellow-400"/> {meal.fats || 0}g fat</span>
                    </div>
                    <AnimatePresence>
                    {isExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                            <div className="mb-4">
                                <h5 className="text-xs font-semibold text-gray-500 mb-2">Ingredients</h5>
                                <div className="flex flex-wrap gap-1.5">
                                    {meal.ingredients?.map(ing => (
                                        <span key={ing.name} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">{ing.name}</span>
                                    ))}
                                </div>
                            </div>
                            <div className="mb-4">
                                <h5 className="text-xs font-semibold text-gray-500 mb-2">Instructions</h5>
                                <div className="text-xs text-gray-700 bg-gray-50 p-2 rounded-lg prose prose-sm">
                                    <p>{meal.instructions || 'No instructions available.'}</p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                    </AnimatePresence>
                    <div className="border-t border-gray-100 pt-3">
                        <div className="flex justify-between items-center">
                            <button onClick={() => setIsExpanded(!isExpanded)} className="text-xs text-blue-600 hover:underline">
                                {isExpanded ? 'Show Less' : 'Show Details'}
                            </button>
                            <div className="flex items-center gap-1">
                                <motion.button whileTap={{ scale: 0.9 }} onClick={onOpenLeftoversModal} className="w-7 h-7 rounded-full flex items-center justify-center bg-gray-100 text-gray-400 hover:bg-blue-100 hover:text-blue-500 transition-colors" title="Use as Leftovers">
                                    <Repeat size={14} />
                                </motion.button>
                                <motion.button whileTap={{ scale: 0.9 }} onClick={() => handleRateMeal('liked')} disabled={!session} className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${rating === 'liked' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400 hover:bg-green-100 hover:text-green-500'}`}>
                                    <ThumbsUp size={14} />
                                </motion.button>
                                <motion.button whileTap={{ scale: 0.9 }} onClick={() => handleRateMeal('disliked')} disabled={!session} className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${rating === 'disliked' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400 hover:bg-red-100 hover:text-red-500'}`}>
                                    <ThumbsDown size={14} />
                                </motion.button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    </motion.div>
);
}


function ModernGeneratePlanModal({ isOpen, onClose, onGenerate }) {
    const [selectedMeals, setSelectedMeals] = useState<Record<string, boolean>>({ Breakfast: true, Lunch: true, Dinner: true, Snacks: false });
    const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
    const allDays = [ { name: 'Mon', value: 0 }, { name: 'Tue', value: 1 }, { name: 'Wed', value: 2 }, { name: 'Thu', value: 3 }, { name: 'Fri', value: 4 }, { name: 'Sat', value: 5 }, { name: 'Sun', value: 6 }];

    const handleConfirmGenerate = () => {
        const mealTypes = Object.entries(selectedMeals).filter(([, isSelected]) => isSelected).map(([mealType]) => mealType);
        onGenerate({ mealTypes, days: selectedDays });
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end" onClick={onClose}>
                    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="bg-white rounded-t-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                        <div className="p-6">
                            <div className="w-12 h-1 bg-gray-300 rounded-full mx-auto mb-6" />
                            <h2 className="text-xl font-bold text-gray-800 mb-2">Generate Custom Plan</h2>
                            <p className="text-gray-600 text-sm mb-6">Choose which meals and days you'd like the AI to plan.</p>
                            <div className="space-y-6">
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-3">1. Meal Types</h3>
                                    <div className="grid grid-cols-2 gap-3">
                                        {mobileMealTypes.map(meal => (
                                            <motion.button key={meal.name} onClick={() => setSelectedMeals(p => ({...p, [meal.name]: !p[meal.name]}))} className={`p-4 rounded-2xl border-2 text-left ${selectedMeals[meal.name] ? `border-blue-500 bg-blue-50` : 'border-gray-200 bg-white'}`} whileTap={{ scale: 0.95 }}>
                                                <div className="text-2xl mb-2">{meal.icon}</div>
                                                <div className="text-sm font-medium text-gray-800">{meal.name}</div>
                                            </motion.button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-3">2. Days of the Week</h3>
                                    <div className="grid grid-cols-4 gap-2">
                                        {allDays.map(day => (
                                            <motion.button key={day.value} onClick={() => setSelectedDays(prev => prev.includes(day.value) ? prev.filter(d => d !== day.value) : [...prev, day.value])} className={`py-3 rounded-lg border-2 text-sm ${selectedDays.includes(day.value) ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-700 border-gray-200'}`} whileTap={{scale: 0.95}}>
                                                {day.name}
                                            </motion.button>
                                        ))}
                                    </div>
                                     <div className="mt-2 flex items-center gap-3">
                                        <button onClick={() => setSelectedDays([0,1,2,3,4])} className="text-xs text-blue-600 hover:underline">Weekdays</button>
                                        <button onClick={() => setSelectedDays([5,6])} className="text-xs text-blue-600 hover:underline">Weekend</button>
                                        <button onClick={() => setSelectedDays([0,1,2,3,4,5,6])} className="text-xs text-blue-600 hover:underline">All</button>
                                    </div>
                                </div>
                                <div className="flex gap-3 pt-4">
                                    <motion.button onClick={onClose} className="flex-1 py-3 rounded-2xl bg-gray-100 text-gray-700 font-medium" whileTap={{ scale: 0.95 }}>Cancel</motion.button>
                                    <motion.button onClick={handleConfirmGenerate} className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium" whileTap={{ scale: 0.95 }}>Generate Plan ✨</motion.button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
function DesktopGeneratePlanModal({ isOpen, onClose, onGenerate }) {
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
                        <p className="text-gray-500 text-sm mb-6">Choose which meals and days you'd like the AI to plan for you.</p>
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


// --- Desktop Components ---
const DesktopDaySelector = ({ dayNames, currentDayIndex, setCurrentDayIndex }) => (
    <div className="mb-8 flex justify-center items-center gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
        {dayNames.map((day, index) => (
            <button key={day} onClick={() => setCurrentDayIndex(index)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all w-full ${currentDayIndex === index ? 'bg-teal-500 text-white shadow' : 'text-gray-500 hover:bg-gray-100'}`}>
                {day}
            </button>
        ))}
    </div>
);

const DesktopPlanModeToggle = ({ planMode, setPlanMode }) => (
    <div className="mb-6 p-1 bg-white border border-gray-200 rounded-xl flex max-w-md mx-auto shadow-sm">
        <button onClick={() => setPlanMode('pantry')} className={`w-1/2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all ${planMode === 'pantry' ? 'bg-teal-500 text-white shadow' : 'text-gray-600 hover:bg-gray-100'}`}>
            <Zap size={16} /> Use What I Have
        </button>
        <button onClick={() => setPlanMode('preference')} className={`w-1/2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all ${planMode === 'preference' ? 'bg-teal-500 text-white shadow' : 'text-gray-600 hover:bg-gray-100'}`}>
            <Sparkles size={16} /> Plan My Ideal Week
        </button>
    </div>
);

const DesktopNutritionStats = ({ nutritionStats, userGoals }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
    {[
      { label: "Total Calories", value: nutritionStats.totalCalories, unit: "kcal", icon: <Flame size={18} />, color: "from-orange-500 to-red-400", target: userGoals.target_calories },
      { label: "Protein", value: nutritionStats.totalProtein, unit: "g", icon: <Heart size={18} />, color: "from-blue-500 to-cyan-400", target: userGoals.target_protein },
      { label: "Carbohydrates", value: nutritionStats.totalCarbs, unit: "g", icon: <Utensils size={18} />, color: "from-green-500 to-emerald-400", target: userGoals.target_carbs },
      { label: "Fat", value: nutritionStats.totalFat, unit: "g", icon: <Zap size={18} />, color: "from-amber-500 to-yellow-400", target: userGoals.target_fats },
    ].map((stat, index) => {
      const progress = stat.target ? (stat.value / Number(stat.target)) * 100 : 0;
      return (
        <motion.div key={index} className="bg-gradient-to-br from-emerald-500/20 border border-white/10 backdrop-blur-md rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center text-white`}>{stat.icon}</div>
            </div>
            <p className="text-gray-400 text-sm">{stat.label}</p>
            <p className="text-2xl font-bold">
              {stat.value}
              {stat.target && <span className="text-base text-gray-400 font-normal"> / {stat.target}{stat.unit === 'kcal' ? '' : 'g'}</span>}
              {!stat.target && <span className="text-sm text-gray-400 ml-1">{stat.unit}</span>}
            </p>
          </div>
          {stat.target && (
            <div className="w-full bg-black/20 rounded-full h-1.5 mt-3">
              <motion.div className={`h-1.5 rounded-full bg-gradient-to-r ${stat.color}`} initial={{ width: 0 }} animate={{ width: `${Math.min(progress, 100)}%` }} transition={{ duration: 0.5, ease: "easeInOut" }} />
            </div>
          )}
        </motion.div>
      )}
    )}
    </div>
);

// FIX: Update the function signature to use the correct props interface
function ShoppingListTab({ shoppingList, isLoading, onShowHistory }: ShoppingListTabProps) {
  const { selectedItems, handleQuantityChange, addDynamicProducts } = useCart();

  useEffect(() => {
    if (shoppingList && shoppingList.length > 0) {
      
      const itemsForCartContext = shoppingList.map(p => {
        const price = p.price ?? 0;
        // The 'p.id' from the shopping list is the vendor's product code (e.g., "253320")
        const vendorProductId = p.id; 
        
        return {
          // --- Main details (from previous fixes) ---
          id: p.db_id,
          item_name: p.product_name,
          price: price,
          vendor: p.vendor,
          image_url: p.image_url,
          was_price: p.was_price,
          category: p.category_path || 'Uncategorized',
          prices: {
            woolworths: p.vendor === 'woolworths' ? [{ price, source: 'woolworths' as const }] : [],
            coles: p.vendor === 'coles' ? [{ price, source: 'coles' as const }] : [],
          },

          // --- FIX: Add the missing vendor-specific product IDs ---
          woolworths_product_id: p.vendor === 'woolworths' ? vendorProductId : undefined,
          coles_product_id: p.vendor === 'coles' ? vendorProductId : undefined,
        };
      });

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
          <h2 className="text-2xl font-bold text-gray-800">Shopping List</h2>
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

function GoalsModal({ isOpen, onClose, currentGoals, onSave, session }) {
    const [goals, setGoals] = useState(currentGoals);
    useEffect(() => { setGoals(currentGoals); }, [currentGoals]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setGoals(prev => ({ ...prev, [name]: value === '' ? '' : Number(value) }));
    };

    const handleSave = async () => {
        const payload = { calories: goals.target_calories || null, protein: goals.target_protein || null, carbs: goals.target_carbs || null, fats: goals.target_fats || null };
        const toastId = toast.loading('Saving goals...');
        try {
            const res = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/update_user_goals`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error('Failed to save goals.');
            toast.success('Goals saved!', { id: toastId });
            onSave(goals);
        } catch (error) {
            toast.error('Could not save goals.', { id: toastId });
        }
    };
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Set Your Daily Goals</h2>
                        <p className="text-gray-500 text-sm mb-6">These targets will be used to track your nutritional intake for each day of your meal plan.</p>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm font-medium text-gray-600">Calories (kcal)</label>
                                <input type="number" name="target_calories" value={goals.target_calories || ''} onChange={handleInputChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 2000" />
                            </div>
                             <div>
                                <label className="text-sm font-medium text-gray-600">Protein (g)</label>
                                <input type="number" name="target_protein" value={goals.target_protein || ''} onChange={handleInputChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 150" />
                            </div>
                             <div>
                                <label className="text-sm font-medium text-gray-600">Carbs (g)</label>
                                <input type="number" name="target_carbs" value={goals.target_carbs || ''} onChange={handleInputChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 250" />
                            </div>
                             <div>
                                <label className="text-sm font-medium text-gray-600">Fats (g)</label>
                                <input type="number" name="target_fats" value={goals.target_fats || ''} onChange={handleInputChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 70" />
                            </div>
                        </div>
                        <div className="mt-8 flex justify-end gap-3">
                            <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200">Cancel</button>
                            <button onClick={handleSave} className="px-4 py-2 rounded-lg text-white bg-teal-600 hover:bg-teal-700 flex items-center gap-2"><Check size={16}/> Save Changes</button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
  }

// --- NEW Leftovers Modal Component ---
function LeftoversModal({ isOpen, onClose, mealPlan, currentDayIndex, onSelectSlot, sourceMeal }) {
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const mealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

    const jsDayOfWeek = new Date().getDay();
    const jsToBackendIndex = [6, 0, 1, 2, 3, 4, 5];
    const backendWeek = [0, 1, 2, 3, 4, 5, 6];
    const todayAsBackendIndex = jsToBackendIndex[jsDayOfWeek];
    const orderedBackendWeek = [...backendWeek.slice(todayAsBackendIndex), ...backendWeek.slice(0, todayAsBackendIndex)];
    const currentBackendDayIndex = orderedBackendWeek[currentDayIndex];

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Add Leftovers To...</h2>
                        <p className="text-gray-500 text-sm mb-6">Select an empty slot in the future to add your leftovers from <span className="font-semibold text-gray-700">{sourceMeal?.name}</span>.</p>

                        <div className="space-y-4 max-h-80 overflow-y-auto">
                            {orderedBackendWeek.map((dayIdx, viewIndex) => {
                                if (viewIndex < currentDayIndex) return null;

                                const isToday = viewIndex === currentDayIndex;
                                const daySlots = mealTypes.map(mealType => {
                                    const meal = mealPlan?.[mealType]?.[dayIdx];
                                    const canSelect = !meal || meal.status === 'EATEN_OUT';
                                    return { mealType, canSelect };
                                }).filter(slot => slot.canSelect);

                                if (daySlots.length === 0) return null;

                                return (
                                    <div key={dayIdx}>
                                        <h3 className="font-semibold text-gray-700 border-b pb-1 mb-2">
                                            {isToday ? "Today" : dayNames[dayIdx]}
                                        </h3>
                                        <div className="grid grid-cols-2 gap-2">
                                            {daySlots.map(({ mealType }) => (
                                                <button
                                                    key={mealType}
                                                    onClick={() => onSelectSlot(dayIdx, mealType)}
                                                    className="w-full text-left p-3 bg-gray-50 hover:bg-blue-100 rounded-lg transition-colors text-sm text-gray-800"
                                                >
                                                    {mealType}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-8 flex justify-end">
                            <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200">Cancel</button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
