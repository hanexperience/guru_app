import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, X, Flame, Heart, Clock, Utensils, ChefHat, ThumbsUp, ThumbsDown, Trash2, Pizza, Repeat, Sparkles, Zap, Star, Camera, ChevronDown } from 'lucide-react';
import { API_URL } from '@/lib/config';
import toast from 'react-hot-toast';
import ImageUploadButton from './ImageUploadButton';

// --- TYPE DEFINITIONS (Unchanged) ---
interface Ingredient {
  name: string;
  unused?: boolean;
}

interface Meal {
  id: string;
  name: string;
  image?: string;
  calories: number;
  protein: number;
  carbs?: number;
  fats?: number;
  instructions?: string[] | string;
  ingredients: Ingredient[];
  plan_item_id?: string;
  status?: 'EATEN_OUT' | 'LEFTOVER';
}

interface Props {
  meal: Meal | null;
  mealType: string;
  userId: string;
  session: any;
  mealRatings: Record<string, 'liked' | 'disliked'>;
  setMealRatings: React.Dispatch<React.SetStateAction<Record<string, 'liked' | 'disliked'>>>;
  onGenerate: (mode: 'pantry' | 'preference') => void;
  onDelete: () => void;
  onUpdateMealStatus: (status: 'eaten_out' | 'clear') => void;
  onOpenLeftoversModal: () => void;
  onOpenCookingModal: (meal: Meal) => void;
  onMealImageUpdate: (mealId: string, newImageUrl: string) => void;
}
// --- HELPER FUNCTIONS ---
const getGradient = (mealType: string, status?: Meal['status']) => {
  if (status === 'EATEN_OUT') return 'from-slate-400 via-slate-500 to-slate-600';
  switch (mealType.toLowerCase()) {
    case 'breakfast': return 'from-amber-300 via-orange-300 to-pink-300';
    case 'lunch': return 'from-emerald-300 via-teal-300 to-cyan-300';
    case 'dinner': return 'from-violet-300 via-purple-300 to-fuchsia-300';
    case 'snacks': return 'from-lime-300 via-green-300 to-emerald-300';
    default: return 'from-gray-300 via-gray-400 to-gray-500';
  }
};

const getMealIcon = (mealType: string, status?: Meal['status']) => {
  if (status === 'EATEN_OUT') return <Pizza size={20} className="text-white drop-shadow-sm" />;
  switch (mealType.toLowerCase()) {
    case 'breakfast': return <ChefHat size={20} className="text-white drop-shadow-sm" />;
    case 'lunch': return <Utensils size={20} className="text-white drop-shadow-sm" />;
    case 'dinner': return <Star size={20} className="text-white drop-shadow-sm" />;
    case 'snacks': return <Clock size={20} className="text-white drop-shadow-sm" />;
    default: return <Utensils size={20} className="text-white drop-shadow-sm" />;
  }
};


// --- SUB-COMPONENTS ---

const MealCardPlaceholder = ({ mealType, onGenerate, onUpdateMealStatus }: Pick<Props, 'mealType' | 'onGenerate' | 'onUpdateMealStatus'>) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="group bg-gradient-to-br from-white to-gray-50/50 backdrop-blur-sm border border-gray-200/60 rounded-3xl shadow-lg hover:shadow-xl transition-all duration-500 overflow-hidden h-full flex flex-col"
  >
    <div className={`h-44 bg-gradient-to-br ${getGradient(mealType)} relative flex items-center justify-center p-4`}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-xl" />
        <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-white/10 rounded-full blur-lg" />
        <div className="text-center relative z-10">
            <div className="mb-3 p-4 bg-white/20 backdrop-blur-sm rounded-full inline-block border border-white/30">{getMealIcon(mealType)}</div>
            <h3 className="font-semibold text-white text-lg drop-shadow-sm">{mealType}</h3>
            <p className="text-white/80 text-sm mt-1 drop-shadow-sm">Ready to plan?</p>
        </div>
    </div>

    <div className="p-6 flex-grow flex flex-col justify-center">
        <div className="text-center mb-6">
            <h4 className="text-gray-600 font-medium">Choose how to fill this slot</h4>
        </div>
        <div className="space-y-3">
            <button onClick={() => onGenerate('pantry')} className="w-full flex items-center justify-center gap-3 px-5 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl shadow-md hover:shadow-lg transform hover:scale-105 transition-all duration-300 group">
                <Zap size={18} className="group-hover:rotate-12 transition-transform" />
                <span className="font-medium">Use Pantry Items</span>
            </button>
            <button onClick={() => onGenerate('preference')} className="w-full flex items-center justify-center gap-3 px-5 py-3 bg-gradient-to-r from-violet-500 to-purple-500 text-white rounded-xl shadow-md hover:shadow-lg transform hover:scale-105 transition-all duration-300 group">
                <Sparkles size={18} className="group-hover:rotate-12 transition-transform" />
                <span className="font-medium">Generate Ideal Meal</span>
            </button>
            <button onClick={() => onUpdateMealStatus('eaten_out')} className="w-full flex items-center justify-center gap-3 px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl border-2 border-gray-200/80 transition-all duration-300 group">
                <Pizza size={18} className="group-hover:rotate-12 transition-transform" />
                <span className="font-medium">I'm Dining Out</span>
            </button>
        </div>
    </div>
  </motion.div>
);

const MealCardHeader = ({ meal, mealType, onGenerate, onDelete, onMealImageUpdate, setIsLoadingCard, isLoadingCard }: Pick<Props, 'meal' | 'mealType' | 'onGenerate' | 'onDelete' | 'onMealImageUpdate'> & { setIsLoadingCard: (loading: boolean) => void, isLoadingCard: boolean }) => {
    const [showSwapOptions, setShowSwapOptions] = useState(false);
    const swapOptionsRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // FIX #1: Corrected the typo from 'swapOptions-Ref' to 'swapOptionsRef'
            if (swapOptionsRef.current && !swapOptionsRef.current.contains(event.target as Node)) {
                setShowSwapOptions(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [swapOptionsRef]);

    if (!meal) return null;

    return (
        <div className="relative h-52 overflow-hidden">
            {meal.image && meal.status !== 'EATEN_OUT' ? (
                <>
                    <img src={meal.image} alt={meal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                </>
            ) : (
                <div className={`w-full h-full bg-gradient-to-br ${getGradient(mealType, meal.status)} relative`}>
                    <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
                    <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-xl" />
                    <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-white/10 rounded-full blur-lg" />
                </div>
            )}

            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start z-20">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-black/30 backdrop-blur-md rounded-full border border-white/20">
                    {getMealIcon(mealType, meal.status)}
                    <span className="font-medium text-white text-sm">{mealType}</span>
                </div>
                <div className="flex items-center gap-2" ref={swapOptionsRef}>
                    {meal.id && meal.plan_item_id && <ImageUploadButton mealId={meal.id} onUploadSuccess={(url) => onMealImageUpdate(meal.id, url)} isLoading={isLoadingCard} setIsLoading={setIsLoadingCard} />}
                    <div className="relative">
                        <button onClick={(e) => { e.stopPropagation(); setShowSwapOptions(p => !p); }} className="p-2.5 bg-black/30 backdrop-blur-md rounded-full text-white border border-white/20 hover:bg-black/50 transition-colors" title="Regenerate"><RefreshCw size={18} /></button>
                        <AnimatePresence>
                            {showSwapOptions && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute top-full right-0 mt-2 w-56 bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-gray-200/60 z-30 overflow-hidden">
                                    <button onClick={(e) => { e.stopPropagation(); onGenerate('pantry'); setShowSwapOptions(false); }} className="w-full text-left flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors border-b"><div className="p-2 bg-teal-100 rounded-lg"><Zap size={16} className="text-teal-600" /></div><span className="font-medium text-gray-700 text-sm">Use Pantry</span></button>
                                    <button onClick={(e) => { e.stopPropagation(); onGenerate('preference'); setShowSwapOptions(false); }} className="w-full text-left flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors"><div className="p-2 bg-purple-100 rounded-lg"><Sparkles size={16} className="text-purple-600" /></div><span className="font-medium text-gray-700 text-sm">Generate Ideal</span></button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); onDelete(); }} disabled={!meal.plan_item_id} className="p-2.5 bg-red-600/80 backdrop-blur-md rounded-full text-white border border-red-400/30 hover:bg-red-600 transition-colors disabled:opacity-50" title="Delete Meal"><Trash2 size={18} /></button>
                </div>
            </div>

            {meal.status === 'LEFTOVER' && (
                <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-blue-500/90 backdrop-blur-md rounded-full border border-blue-400/30 flex items-center gap-2">
                    <Repeat size={14} className="text-white" />
                    <span className="text-white text-sm font-medium">Leftover</span>
                </div>
            )}
            
            <div className="absolute bottom-0 left-0 right-0 p-5">
                <h1 className="text-white font-bold text-2xl leading-tight drop-shadow-lg">{meal.name}</h1>
            </div>
        </div>
    );
};

const MealCardBody = ({ meal, mealRatings, session, handleRateMeal, onOpenLeftoversModal, handleSwapMeal, onUpdateMealStatus }: Pick<Props, 'meal' | 'mealRatings' | 'session' | 'onOpenLeftoversModal' | 'onUpdateMealStatus'> & { handleRateMeal: (rating: 'liked' | 'disliked', e: React.MouseEvent) => void, handleSwapMeal: (e: React.MouseEvent) => void }) => {
    const [isInstructionsExpanded, setIsInstructionsExpanded] = useState(false);
    const [isIngredientsExpanded, setIsIngredientsExpanded] = useState(false);

    if (!meal) return null;

    if (meal.status === 'EATEN_OUT') {
        return (
            <div className="p-6 text-center text-gray-500 flex flex-col items-center justify-center">
                <div className="p-4 bg-gray-100 rounded-2xl inline-block mb-3"><Pizza size={32} className="text-gray-400" /></div>
                <p className="font-medium">Dining Out</p>
                <p className="text-sm text-gray-400 mt-1">Enjoy your meal!</p>
                {/* FIX: The separate "Clear" button has been removed from here */}
            </div>
        );
    }
    
    const unusedCount = meal.ingredients?.filter(i => i.unused).length || 0;
    const rating = mealRatings[meal.id];

    return (
        <div className="p-5">
            <div className="flex flex-wrap gap-2 text-sm mb-4">
                <div className="flex items-center gap-1.5 bg-orange-50 text-orange-700 px-3 py-1.5 rounded-full font-medium"><Flame size={14} />{meal.calories} kcal</div>
                <div className="flex items-center gap-1.5 bg-red-50 text-red-700 px-3 py-1.5 rounded-full font-medium"><Heart size={14} />{meal.protein}g protein</div>
                {meal.carbs && <div className="bg-yellow-50 text-yellow-700 px-3 py-1.5 rounded-full font-medium">{meal.carbs}g carbs</div>}
                {meal.fats && <div className="bg-purple-50 text-purple-700 px-3 py-1.5 rounded-full font-medium">{meal.fats}g fats</div>}
                <div className="flex items-center gap-1.5 bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full font-medium"><Utensils size={14} />{meal.ingredients.length} ingredients</div>
            </div>

            <div className="border-t border-gray-100 pt-4 mb-4">
                <button onClick={() => setIsIngredientsExpanded(!isIngredientsExpanded)} className="w-full flex justify-between items-center text-left text-sm font-semibold text-gray-700">
                    <span>{isIngredientsExpanded ? 'Hide' : 'View'} Ingredients</span>
                    <ChevronDown size={18} className={`transition-transform ${isIngredientsExpanded ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                    {isIngredientsExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0, marginTop: 0 }} animate={{ height: 'auto', opacity: 1, marginTop: '12px' }} exit={{ height: 0, opacity: 0, marginTop: 0 }} className="overflow-hidden">
                            <div className="flex flex-wrap gap-2">
                                {meal.ingredients.filter(i => !i.unused).map((i, index) => (
                                    <span key={`${i.name}-${index}`} className="bg-gray-100 text-gray-800 text-sm font-medium px-3 py-1.5 rounded-full">{i.name}</span>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {unusedCount > 0 && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-800 font-medium">
                    {unusedCount} ingredient{unusedCount > 1 ? 's were' : ' was'} removed.
                    <button onClick={handleSwapMeal} className="ml-2 underline hover:text-yellow-700 font-semibold">Regenerate?</button>
                </div>
            )}

            <div className="border-t border-gray-100 pt-4">
                <div className="flex justify-between items-center">
                    <button onClick={() => setIsInstructionsExpanded(!isInstructionsExpanded)} className="text-sm font-medium text-teal-600 hover:text-teal-500">
                        {isInstructionsExpanded ? 'Hide' : 'View'} Instructions
                    </button>
                    <div className="flex items-center gap-1">
                        <button onClick={(e) => { e.stopPropagation(); onOpenLeftoversModal(); }} disabled={!meal.plan_item_id} className="p-2.5 rounded-xl text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors disabled:opacity-50" title="Use as Leftovers"><Repeat size={18} /></button>
                        <button onClick={(e) => handleRateMeal('liked', e)} disabled={!session} className={`p-2.5 rounded-xl transition-colors ${rating === 'liked' ? 'bg-green-100 text-green-600' : 'text-gray-400 hover:text-green-500 hover:bg-green-50'} disabled:opacity-50`} title="I like this"><ThumbsUp size={18} /></button>
                        <button onClick={(e) => handleRateMeal('disliked', e)} disabled={!session} className={`p-2.5 rounded-xl transition-colors ${rating === 'disliked' ? 'bg-red-100 text-red-600' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'} disabled:opacity-50`} title="Not for me"><ThumbsDown size={18} /></button>
                    </div>
                </div>
                <AnimatePresence>
                    {isInstructionsExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0, marginTop: 0 }} animate={{ height: 'auto', opacity: 1, marginTop: '12px' }} exit={{ height: 0, opacity: 0, marginTop: 0 }} className="overflow-hidden bg-gray-50 p-4 rounded-xl border border-gray-200/80">
                            <h5 className="font-semibold text-gray-700 mb-2 text-sm">Cooking Instructions:</h5>
                            {Array.isArray(meal.instructions) ? (
                                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700 leading-relaxed">
                                    {meal.instructions.map((step, index) => <li key={index}>{step}</li>)}
                                </ol>
                            ) : <p className="text-sm text-gray-700 leading-relaxed">{meal.instructions || 'No instructions available.'}</p>}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---
export default function EnhancedMealCard(props: Props) {
  const { meal, mealType, session, setMealRatings, mealRatings, onOpenCookingModal, onUpdateMealStatus } = props;
  const [isLoadingCard, setIsLoadingCard] = useState(false);
  // FIX #2: Event handlers now accept the event object to stop propagation
  const handleRateMeal = async (rating: 'liked' | 'disliked', e: React.MouseEvent) => {
    e.stopPropagation(); // Prevents the main card's onClick from firing
    if (!meal || !session || !meal.id) {
      toast.error("This meal must be saved before it can be rated.");
      return;
    }

    const currentRating = mealRatings[meal.id];
    const newRating = currentRating === rating ? null : rating;
    setMealRatings(prev => ({ ...prev, [meal.id]: newRating }));
    
    // ... rest of the function is the same
    try {
      const res = await fetch(`${API_URL}/rate_meal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
        body: JSON.stringify({ meal_id: meal.id, meal_name: meal.name, rating: newRating }),
      });
      if (!res.ok) throw new Error('Failed to save rating');
      toast.success('Feedback saved!');
    } catch (error) {
      setMealRatings(prev => ({ ...prev, [meal.id]: currentRating }));
      toast.error('Could not save feedback.');
      console.error(error);
    }
  };

  const handleSwapMeal = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevents the main card's onClick from firing
    if (!meal) return;
    setIsLoadingCard(true);
    props.onGenerate('preference');
    setTimeout(() => setIsLoadingCard(false), 1500); 
  };

  if (!meal || !meal.name) {
      return <MealCardPlaceholder mealType={mealType} onGenerate={props.onGenerate} onUpdateMealStatus={onUpdateMealStatus} />;
    }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="cursor-pointer group bg-white backdrop-blur-sm border border-gray-200/60 rounded-3xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden h-full relative"
        onClick={(e: React.MouseEvent<HTMLDivElement>) => {
            // Check if the clicked element (or any of its parents) is a button.
            // If it is, we ignore the click and do nothing.
            if ((e.target as HTMLElement).closest('button')) {
            return;
            }
            // Otherwise, it's a click on the main card body, so we open the modal.
            onOpenCookingModal(meal);

  }}
    >
      {isLoadingCard && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-3xl">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-gray-700 font-medium">Generating...</p>
          </div>
        </div>
      )}

      <MealCardHeader 
        meal={meal} 
        mealType={mealType}
        onGenerate={props.onGenerate}
        onDelete={props.onDelete}
        onMealImageUpdate={props.onMealImageUpdate}
        setIsLoadingCard={setIsLoadingCard}
        isLoadingCard={isLoadingCard}
      />
      <MealCardBody
        meal={meal}
        mealRatings={mealRatings}
        session={session}
        handleRateMeal={handleRateMeal}
        onOpenLeftoversModal={props.onOpenLeftoversModal}
        handleSwapMeal={handleSwapMeal}
        onUpdateMealStatus={onUpdateMealStatus}
      />
    </motion.div>
  );
}