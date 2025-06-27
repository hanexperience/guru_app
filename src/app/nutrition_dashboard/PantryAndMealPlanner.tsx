"use client";
import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PantryManager from '../components/PantryManager';
import EnhancedMealCard from './EnhancedMealCard';
import { useRouter } from 'next/navigation';
import { RefreshCw, ChevronLeft, ChevronRight,FileText,Check, Award, ShoppingBag,Calendar, Utensils, Zap, Edit } from 'lucide-react'; // Added Zap and Edit icons
import { API_URL } from '@/lib/config';
import toast from 'react-hot-toast'; 
import { ShopProduct } from '../smart_groceries/ShopProductsSection'; 
import { useCart } from '@/contexts/CartContext'; 
import ShopProductCard from '../components/ShopProductCard'; 

const tabs = ['Meal Plan', 'Shopping List', 'Pantry Manager'];

type PantryItem = {
  name: string;
  expiration_date: string | null;
  used?: boolean;
};

type UserGoals = {
  target_calories: number | string;
  target_protein: number | string;
  target_carbs: number | string;
  target_fats: number | string;
};

interface Props {
  userId: string;
  session: any;
  userGoals: UserGoals;
  setUserGoals: React.Dispatch<React.SetStateAction<UserGoals>>;
  mealPlan: any;
  setMealPlan: React.Dispatch<React.SetStateAction<any>>;
}

type ShoppingListItem = {
  name: string;
  category: string;
};


export default function PantryAndMealPlanner({ userId, session, userGoals, setUserGoals, mealPlan, setMealPlan, mealRatings, setMealRatings }: Props) {
  const [activeTab, setActiveTab] = useState('Meal Plan');
  const [pantryItems, setPantryItems] = useState<PantryItem[]>([]);
  const [isFindingProducts, setIsFindingProducts] = useState(false);

  const [shoppingList, setShoppingList] = useState<ShopProduct[]>([]);
  const [error, setError] = useState("");
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const { addDynamicProducts } = useCart();
  const [planMode, setPlanMode] = useState<'pantry' | 'preference'>('pantry');


  useEffect(() => {
    const calculateAndFetchShoppingList = async () => {
      // ✅ FIX 2: This condition can now correctly see the 'planMode'.
      if (planMode === 'pantry' || !mealPlan) {
        setShoppingList([]);
        return;
      }

      const requiredIngredients = new Set<string>();
      Object.values(mealPlan).forEach((mealList: any) => {
        if(mealList) {
          mealList.forEach(meal => {
            if (meal && meal.ingredients) {
              meal.ingredients.forEach(ing => ing && requiredIngredients.add(ing.name));
            }
          });
        }
      });
      const pantrySet = new Set(pantryItems.map(item => item.name));
      const neededItemNames = [...requiredIngredients].filter(ing => !pantrySet.has(ing));

      if (neededItemNames.length === 0) {
        setShoppingList([]);
        return;
      }
      
      setIsFindingProducts(true);
      try {
        const res = await fetch(`${API_URL}/find_products_for_list`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({ ingredient_names: neededItemNames })
        });
        if (!res.ok) throw new Error('Failed to fetch products');
        const data = await res.json();
        const products = data.results || [];
        
        if (products.length > 0) {
            // ✅ FIX: Transform the fetched ShopProduct[] into GroceryItem[] before adding to the context.
            const productsAsGroceryItems: GroceryItem[] = products.map(p => ({
                id: p.db_id, // Use db_id for the numeric ID
                item_name: p.product_name, // Map product_name to item_name
                price: p.price ?? 0,
                was_price: p.was_price,
                vendor: p.vendor,
                category: p.category_path ?? "Shopping List",
                image_url: p.image_url,
                // Add any other necessary properties for a GroceryItem
                prices: { woolworths: [], coles: [] }, 
                woolworths_product_id: p.vendor === 'woolworths' ? p.id : undefined,
                coles_product_id: p.vendor === 'coles' ? p.id : undefined,
            }));
            
            addDynamicProducts(productsAsGroceryItems);
        }
        
        setShoppingList(products);
      } catch (error) {
        console.error("Error fetching products for shopping list:", error);
        setShoppingList([]);
      } finally {
        setIsFindingProducts(false);
      }
    };
    
    calculateAndFetchShoppingList();
  }, [mealPlan, pantryItems, planMode, addDynamicProducts, session]);

  useEffect(() => {
    if (!userId || !session) return;
    fetch(`${API_URL}/get_ordered_groceries`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
    })
      .then(res => res.json())
      .then(json => {
            const grouped = json.ordered_groceries || {};
            const mapped: PantryItem[] = Object.values(grouped)
              .flat()
              .map((r: any) => ({
                name: r.item_name,
                expiration_date: r.last_purchased,
                used: false,
              }));
            setPantryItems(mapped);
      })
      .catch(err => setError(err.message));
  }, [userId, session]);

    useEffect(() => {
    if (!userId) return;
    fetch(`${API_URL}/get_user_goals`, { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (data.goals) {
          // Set goals, using empty string as fallback for null values
          setUserGoals({
              target_calories: data.goals.target_calories || '',
              target_protein: data.goals.target_protein || '',
              target_carbs: data.goals.target_carbs || '',
              target_fats: data.goals.target_fats || '',
          });
        }
      })
      .catch(err => console.error("Could not fetch user goals:", err));
  }, [userId]);


  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 px-4 py-6 max-w-6xl mx-auto">
      <div className="flex gap-3 justify-center mb-8">
        {tabs.map(tab => (
          <motion.button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeTab === tab
              ? 'bg-gradient-to-r from-green-400 to-teal-400 text-white shadow'
              : 'bg-white text-gray-700 border border-gray-200 hover:shadow-sm'
              }`}
          >
            {/* Logic to show the correct icon for each tab */}
            {tab === 'Pantry Manager' && <ShoppingBag size={16} />}
            {tab === 'Meal Plan' && <Calendar size={16} />}
            {tab === 'Shopping List' && <FileText size={16} />}
            {tab}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'Pantry Manager' && (
          <motion.div key="pantry"><PantryManager initialItems={pantryItems} /></motion.div>
        )}

        {activeTab === 'Meal Plan' && (
          <MealPlanTab 
            // ✅ FIX 3: Pass planMode and setPlanMode down to the child component.
            planMode={planMode}
            setPlanMode={setPlanMode}
            userId={userId} 
            session={session}
            mealPlan={mealPlan}
            setMealPlan={setMealPlan}
            onOpenGoalsModal={() => setIsGoalsModalOpen(true)}
            mealRatings={mealRatings}
            setMealRatings={setMealRatings}
          />
        )}

        {activeTab === 'Shopping List' && (
           <motion.div key="shopping-list">
              <ShoppingListTab shoppingList={shoppingList} isLoading={isFindingProducts} />
           </motion.div>
        )}
      </AnimatePresence>

      <GoalsModal
        isOpen={isGoalsModalOpen}
        onClose={() => setIsGoalsModalOpen(false)}
        currentGoals={userGoals}
        session={session}
        onSave={(newGoals) => {
            setUserGoals(newGoals); 
            setIsGoalsModalOpen(false);
        }}
      />
    </div>
  );
}


// Renamed for clarity from your provided file
function MealPlanTab({ userId, session, mealPlan, setMealPlan, onOpenGoalsModal, planMode, setPlanMode, mealRatings, setMealRatings }) {
  const mealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
  const [unusedIngredients, setUnusedIngredients] = useState([]);
  const [currentDay, setCurrentDay] = useState(0); 
  const [error, setError] = useState("");
  const [isFindingProducts, setIsFindingProducts] = useState(false); // For loading state
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);

    const dayNames = useMemo(() => {
    const todayIndex = new Date().getDay(); // Sunday = 0, Monday = 1...
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    // Rotate array so today is first
    return [...days.slice(todayIndex), ...days.slice(0, todayIndex)].map((day, index) => index === 0 ? 'Today' : day);
  }, []);

  const [currentDayIndex, setCurrentDayIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleGeneratePlan = async (options: { mealTypes: string[], days: number[] }) => {
    setLoading(true);
    toast.loading('Generating your custom plan...');

    try {
        const res = await fetch(`${API_URL}/generate_custom_plan`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
                meal_types: options.mealTypes,
                days: options.days,
                mode: planMode
            })
        });

        if (!res.ok) {
            throw new Error('Failed to generate plan from the server.');
        }

        const data = await res.json();
        const partialPlan = data.meals;

        // Intelligently merge the new partial plan into the existing one
        setMealPlan(prev => {
            const newPlan = { ...(prev || {}) };
            for (const mealType in partialPlan) {
                if (!newPlan[mealType]) {
                    newPlan[mealType] = Array(7).fill(null);
                }
                // Only update the days that were part of this generation request
                options.days.forEach(dayIndex => {
                    // The backend returns a full 7-day array for each type, with nulls
                    // for non-generated slots.
                    const newMeal = partialPlan[mealType][dayIndex];
                    if (newMeal) { // Only replace if the new meal isn't null
                        newPlan[mealType][dayIndex] = newMeal;
                    }
                });
            }
            return newPlan;
        });

        toast.dismiss();
        toast.success('Your plan has been updated!');

    } catch (error) {
        toast.dismiss();
        toast.error('Could not generate plan.');
        console.error("Generate plan error:", error);
    } finally {
        setLoading(false);
    }
  };

  const regenerateAllMeals = () => {
    setLoading(true);
    // In the next step, we will update this function to use the 'planMode' state
    fetch(`${API_URL}/regenerate_meal_plan`, {
      method: 'POST',
      credentials: 'include',
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, mode: planMode }) // Pass the mode to the backend
    })
      .then(async res => {
        if (!res.ok) {
          throw new Error(`API Error: ${res.status}`);
        }
        const data = await res.json();
        setMealPlan(data.meals);
        setUnusedIngredients([]);
      })
      .catch(err => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    setLoading(false);
  }, []);
  
  async function handleGenerate(mealType: string) {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/generate_meal`, {
        method: 'POST',
        headers: {'Content-Type':'application/json', 'Authorization': `Bearer ${session?.access_token}`},
        body: JSON.stringify({
          user_id: userId,
          meal_type: mealType,
          mode: planMode
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Status ${res.status}`);
      
      const { meal } = json;

      setMealPlan(prev => {
        const newPlan = { ...(prev || {}) };
        if (!newPlan[mealType]) {
          newPlan[mealType] = Array(7).fill(null);
        }
        const newMealsForType = [...newPlan[mealType]];
        newMealsForType[currentDayIndex] = meal;
        newPlan[mealType] = newMealsForType;
        return newPlan;
      });

    } catch (err) {
      console.error("Generate error:", err);
      alert(`Could not generate meal:\n${err.message}`);
    } finally {
      setLoading(false);
    }
  }


  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-500/50 rounded-xl p-6 text-center">
        <p className="text-red-400">Error: {error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-red-500/30 hover:bg-red-500/50 rounded-lg transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }


  return (
    <motion.div
      key="meals"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.3 }}
    >
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent flex items-center">
            <Utensils className="mr-2" />
            Your Meal Plan
          </h2>
          <div className="flex items-center gap-2">
            {/* ✅ NEW: "My Goals" button to open the modal */}
            <button 
              onClick={onOpenGoalsModal}
              className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg flex items-center gap-2 hover:shadow-sm transition-all"
            >
              <Award size={16} />
              My Goals
            </button>
            <button 
              onClick={() => setIsGenerateModalOpen(true)}
              className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <RefreshCw size={16} />
              Generate Plan
            </button>
          </div>
        </div>



      <div className="mb-8 flex justify-center items-center gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
        {dayNames.map((day, index) => (
          <button
            key={day}
            onClick={() => setCurrentDayIndex(index)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all w-full ${
              currentDayIndex === index ? 'bg-teal-500 text-white shadow' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            {day}
          </button>
        ))}
      </div>


      

        {unusedIngredients.length > 0 && (
          <div className="mb-6 p-4 bg-yellow-900/20 border border-yellow-500/30 rounded-xl">
            <h3 className="text-yellow-400 font-medium mb-2">Unused Ingredients:</h3>
            <div className="flex flex-wrap gap-2">
              {unusedIngredients.map((ingredient, index) => (
                <span 
                  key={`${ingredient.name}-${index}`}
                  className="bg-black/30 border border-white/10 rounded-full px-3 py-1 text-sm text-gray-300"
                >
                  {ingredient.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      
       <div className="mb-6 p-1 bg-white border border-gray-200 rounded-xl flex max-w-md mx-auto shadow-sm">
          <button
            onClick={() => setPlanMode('pantry')}
            className={`w-1/2 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${
              planMode === 'pantry' ? 'bg-teal-500 text-white shadow' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Zap size={16} /> Use What I Have
          </button>
          <button
            onClick={() => setPlanMode('preference')}
            className={`w-1/2 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${
              planMode === 'preference' ? 'bg-teal-500 text-white shadow' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Edit size={16} /> Plan My Ideal Week
          </button>
        </div>


      {/* ✅ NEW: The Focused Day View - renders 4 cards for the selected day */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentDayIndex} // This tells Framer Motion to animate when the day changes
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6"
        >
          {mealTypes.map(type => (
            <EnhancedMealCard
              key={type}
              meal={mealPlan?.[type]?.[currentDayIndex]}
              mealType={type}
              userId={userId}
              session={session}
              mealRatings={mealRatings}
              setMealRatings={setMealRatings}
              onGenerate={() => handleGenerate(type)}
              onIngredientRemove={() => {}}
            />
          ))}
          
        </motion.div>
        
      </AnimatePresence>
            <GeneratePlanModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onGenerate={handleGeneratePlan}
      />
    </motion.div>
    
  );
}



// ✅ NEW: The entire modal component for the Smart Generation Controls
function GeneratePlanModal({ isOpen, onClose, onGenerate }) {
    const allMealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
    const allDays = [
        { name: 'Mon', value: 0 }, { name: 'Tue', value: 1 }, { name: 'Wed', value: 2 },
        { name: 'Thu', value: 3 }, { name: 'Fri', value: 4 }, { name: 'Sat', value: 5 }, { name: 'Sun', value: 6 }
    ];

    const [selectedMeals, setSelectedMeals] = useState<Record<string, boolean>>({
        Breakfast: true, Lunch: true, Dinner: true, Snacks: false,
    });

    const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

    const handleMealToggle = (mealType: string) => {
        setSelectedMeals(prev => ({ ...prev, [mealType]: !prev[mealType] }));
    };

    const handleDayToggle = (dayIndex: number) => {
        setSelectedDays(prev => 
            prev.includes(dayIndex) ? prev.filter(d => d !== dayIndex) : [...prev, dayIndex]
        );
    };

    const handlePreset = (preset: 'all' | 'weekdays' | 'weekend') => {
        if (preset === 'all') setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
        if (preset === 'weekdays') setSelectedDays([0, 1, 2, 3, 4]);
        if (preset === 'weekend') setSelectedDays([5, 6]);
    };

    const handleConfirmGenerate = () => {
        const mealTypes = Object.entries(selectedMeals).filter(([, isSelected]) => isSelected).map(([mealType]) => mealType);
        onGenerate({ mealTypes, days: selectedDays });
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                        className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 text-gray-800"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 className="text-xl font-bold mb-2">Generate a Custom Plan</h2>
                        <p className="text-gray-500 text-sm mb-6">Choose which meals and days you'd like the AI to plan for you.</p>

                        <div className="space-y-4">
                            {/* Meal Type Selection */}
                            <div>
                                <label className="text-sm font-semibold">1. Select Meal Types</label>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {allMealTypes.map(type => (
                                        <button key={type} onClick={() => handleMealToggle(type)} className={`px-4 py-2 text-sm rounded-lg border transition-colors ${selectedMeals[type] ? 'bg-teal-500 text-white border-teal-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>
                                            {type}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Day Selection */}
                            <div>
                                <label className="text-sm font-semibold">2. Select Days</label>
                                <div className="mt-2 grid grid-cols-7 gap-2">
                                    {allDays.map(day => (
                                        <button key={day.value} onClick={() => handleDayToggle(day.value)} className={`p-2 text-sm rounded-lg border text-center transition-colors ${selectedDays.includes(day.value) ? 'bg-teal-500 text-white border-teal-500' : 'bg-white hover:bg-gray-100 border-gray-300'}`}>
                                            {day.name}
                                        </button>
                                    ))}
                                </div>
                                <div className="mt-2 flex items-center gap-2">
                                    <button onClick={() => handlePreset('weekdays')} className="text-xs text-blue-600 hover:underline">Weekdays</button>
                                    <button onClick={() => handlePreset('weekend')} className="text-xs text-blue-600 hover:underline">Weekend</button>
                                    <button onClick={() => handlePreset('all')} className="text-xs text-blue-600 hover:underline">Select All</button>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 flex justify-end gap-3">
                            <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200">Cancel</button>
                            <button onClick={handleConfirmGenerate} className="px-5 py-2 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold">
                                Generate Plan
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
  
function ShoppingListTab({ shoppingList, isLoading }) {
  const { selectedItems, handleQuantityChange } = useCart();

  if (isLoading) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div></div>;
  }

  if (shoppingList.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <ShoppingBag size={48} className="mx-auto mb-4" />
        <h3 className="text-xl font-semibold">Your Shopping List is Empty</h3>
        <p className="mt-2">Generate a meal plan in "Plan My Ideal Week" mode to see what you need to buy.</p>
      </div>
    );
  }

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

    useEffect(() => {
        setGoals(currentGoals);
    }, [currentGoals]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        // This updates the form's state on every keystroke.
        setGoals(prev => ({ ...prev, [name]: value === '' ? '' : Number(value) }));
    };

    const handleSave = async () => {
        const payload = {
            calories: goals.target_calories || null,
            protein: goals.target_protein || null,
            carbs: goals.target_carbs || null,
            fats: goals.target_fats || null,
        };

        const toastId = toast.loading('Saving goals...');

        // ✅ FIX: Add the Authorization header to the fetch request
        try {
            const res = await fetch(`${API_URL}/update_user_goals`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    // This line explicitly adds the authentication token
                    'Authorization': `Bearer ${session.access_token}` 
                },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                // Now this error will be more descriptive (e.g. 401 Unauthorized)
                throw new Error(`Failed to save goals. Status: ${res.status}`);
            }
            
            toast.success('Goals saved successfully!', { id: toastId });
            onSave(goals);

        } catch (error) {
            toast.error('Could not save goals.', { id: toastId });
            console.error(error);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0.9, y: 20 }}
                        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
                        onClick={(e) => e.stopPropagation()} // Prevent closing modal when clicking inside
                    >
                        <h2 className="text-xl font-bold text-gray-800 mb-4">Set Your Daily Goals</h2>
                        <p className="text-gray-500 text-sm mb-6">The AI will use these targets to generate more relevant meal plans. Leave any field blank to ignore it.</p>
                        
                        <div className="grid grid-cols-2 gap-4">
                            {/* Calorie Input */}
                            <div>
                                <label className="text-sm font-medium text-gray-600">Calories (kcal)</label>
                                <input type="number" name="target_calories" value={goals.target_calories} onChange={handleInputChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 2000" />
                            </div>
                             {/* Protein Input */}
                             <div>
                                <label className="text-sm font-medium text-gray-600">Protein (g)</label>
                                <input type="number" name="target_protein" value={goals.target_protein} onChange={handleInputChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 150" />
                            </div>
                             {/* Carbs Input */}
                             <div>
                                <label className="text-sm font-medium text-gray-600">Carbs (g)</label>
                                <input type="number" name="target_carbs" value={goals.target_carbs} onChange={handleInputChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 250" />
                            </div>
                             {/* Fats Input */}
                             <div>
                                <label className="text-sm font-medium text-gray-600">Fats (g)</label>
                                <input type="number" name="target_fats" value={goals.target_fats} onChange={handleInputChange} className="mt-1 w-full p-2 border border-gray-300 rounded-lg" placeholder="e.g., 70" />
                            </div>
                        </div>

                        <div className="mt-8 flex justify-end gap-3">
                            <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200">Cancel</button>
                            <button onClick={handleSave} className="px-4 py-2 rounded-lg text-white bg-teal-600 hover:bg-teal-700 flex items-center gap-2">
                                <Check size={16}/> Save Changes
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}