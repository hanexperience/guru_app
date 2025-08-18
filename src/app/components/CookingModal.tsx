import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, List, ChefHat, Timer, Check, Clock, Users, Flame } from 'lucide-react';

// Define the structure of a Meal object
interface Meal {
  name: string;
  ingredients: { name: string; amount?: string }[];
  instructions: string[]; 
  cookTime?: number;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
}

interface Props {
  meal: Meal | null;
  onClose: () => void;
}

export default function CookingModal({ meal, onClose }: Props) {
  const [activeTab, setActiveTab] = useState('instructions');
  const [currentStep, setCurrentStep] = useState(0);
  const [checkedIngredients, setCheckedIngredients] = useState(new Set<number>());
  const [cookingTimer, setCookingTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    if (meal) {
      console.log("CookingModal received meal:", meal);
    }
  }, [meal]);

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
  
  const startTimer = (minutes: number) => {
    setCookingTimer(minutes * 60);
    setIsTimerRunning(true);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDifficultyColor = (difficulty?: string) => {
    switch (difficulty) {
      case 'Easy': return 'text-emerald-600';
      case 'Medium': return 'text-amber-600';
      case 'Hard': return 'text-red-600';
      default: return 'text-slate-600';
    }
  };

  if (!meal) return null;

  const instructions = Array.isArray(meal.instructions) ? meal.instructions.filter(step => step && step.trim() !== '') : [];
  const totalSteps = instructions.length;

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, totalSteps - 1));
  const prevStep = () => setCurrentStep(prev => Math.max(0, prev - 1));

  const toggleIngredient = (index: number) => {
    const newChecked = new Set(checkedIngredients);
    if (newChecked.has(index)) {
      newChecked.delete(index);
    } else {
      newChecked.add(index);
    }
    setCheckedIngredients(newChecked);
  };

  return (
    <AnimatePresence>
      {meal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          // CHANGE: Added p-0 for mobile, md:p-6 for larger screens
          className="fixed inset-0 bg-gradient-to-br from-slate-900/60 via-indigo-900/40 to-slate-900/60 backdrop-blur-2xl z-50 flex items-center justify-center p-0 md:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.85, y: 50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: 50, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            // CHANGE: Full screen on mobile, styled with rounded corners and fixed height on medium screens and up.
            className="bg-gradient-to-br from-white/95 via-white/98 to-slate-50/95 backdrop-blur-md w-full h-full md:rounded-[2rem] shadow-2xl md:max-w-4xl md:h-[90vh] flex flex-col overflow-hidden border-white/40 ring-1 ring-black/5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Enhanced Header with Recipe Info */}
            {/* CHANGE: Reduced padding for mobile (p-4) */}
            <div className="relative p-4 md:px-8 md:py-8 bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 text-white overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-slate-800/90 via-slate-900/90 to-slate-800/90 backdrop-blur-sm" />
              <div className="absolute top-0 left-0 w-full h-full opacity-10">
                <div className="absolute top-4 left-8 w-32 h-32 bg-white rounded-full blur-3xl"></div>
                <div className="absolute bottom-4 right-8 w-24 h-24 bg-white rounded-full blur-2xl"></div>
              </div>
              <div className="relative">
                {/* CHANGE: Reduced margin for mobile */}
                <div className="flex items-start justify-between mb-4 md:mb-6">
                  <div className="flex-1 pr-4 md:pr-6">
                    {/* CHANGE: Reduced font size for mobile (text-3xl) */}
                    <h2 className="text-3xl md:text-5xl font-light leading-[1.1] drop-shadow-sm tracking-tight text-white/95 mb-2">{meal.name}</h2>
                  </div>
                  <motion.button 
                    whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.15)" }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onClose} 
                    // CHANGE: Reduced padding for mobile (p-2)
                    className="p-2 md:p-4 rounded-full bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-all duration-300 shadow-lg border border-white/20"
                  >
                    <X size={22} className="text-white/90" />
                  </motion.button>
                </div>
                
                {/* Recipe Meta Information */}
                {/* CHANGE: flex-wrap ensures items stack on small screens */}
                <div className="flex flex-wrap gap-x-4 gap-y-2 md:gap-6">
                  {meal.cookTime && (
                    <div className="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-white/10 backdrop-blur-sm">
                      <Clock size={16} className="text-white/80" />
                      <span className="text-sm md:text-base text-white/90 font-light">{meal.cookTime} min</span>
                    </div>
                  )}
                  {meal.servings && (
                    <div className="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-white/10 backdrop-blur-sm">
                      <Users size={16} className="text-white/80" />
                      <span className="text-sm md:text-base text-white/90 font-light">{meal.servings} servings</span>
                    </div>
                  )}
                  {meal.difficulty && (
                    <div className="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-white/10 backdrop-blur-sm">
                      <Flame size={16} className="text-white/80" />
                      <span className={`font-light ${getDifficultyColor(meal.difficulty)} bg-white px-2 py-1 rounded text-xs md:text-sm`}>{meal.difficulty}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Enhanced Tab Navigation with Timer */}
            {/* CHANGE: Reduced padding for mobile */}
            <div className="px-4 py-4 md:px-8 md:py-6 bg-gradient-to-b from-slate-50/50 to-white/80 backdrop-blur-sm border-b border-slate-200/30">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                {/* CHANGE: Reduced padding and font size for mobile */}
                <div className="flex gap-2 bg-white/60 backdrop-blur-sm p-1.5 rounded-2xl shadow-inner border border-slate-200/50">
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setActiveTab('ingredients')}
                    className={`py-2 px-3 md:py-4 md:px-6 rounded-xl text-base md:text-lg font-light flex items-center justify-center gap-2 md:gap-3 transition-all duration-500 tracking-wide ${
                      activeTab === 'ingredients' 
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-200/50' 
                        : 'text-slate-700 hover:bg-white/80 hover:text-slate-800'
                    }`}
                  >
                    <List size={18} className="opacity-90" /> Ingredients
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setActiveTab('instructions')}
                    className={`py-2 px-3 md:py-4 md:px-6 rounded-xl text-base md:text-lg font-light flex items-center justify-center gap-2 md:gap-3 transition-all duration-500 tracking-wide ${
                      activeTab === 'instructions' 
                        ? 'bg-gradient-to-r from-amber-600 to-orange-700 text-white shadow-lg shadow-amber-200/50' 
                        : 'text-slate-700 hover:bg-white/80 hover:text-slate-800'
                    }`}
                  >
                    <ChefHat size={18} className="opacity-90" /> Instructions
                  </motion.button>
                </div>
                
                {/* Floating Timer */}
                {cookingTimer > 0 && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-2 px-4 py-2 md:px-6 md:py-3 bg-gradient-to-r from-red-500 to-orange-600 text-white rounded-2xl shadow-lg"
                  >
                    <Timer size={18} />
                    <span className="font-light text-base md:text-lg">{formatTime(cookingTimer)}</span>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Refined Content Area */}
            {/* CHANGE: Reduced padding for mobile */}
            <div className="flex-1 overflow-y-auto p-4 md:px-8 md:pb-8">
              <AnimatePresence mode="wait">
                {activeTab === 'ingredients' && (
                  <motion.div
                    key="ingredients"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                  >
                    {/* CHANGE: Reduced font size and margin */}
                    <div className="mb-6 md:mb-10">
                      <h3 className="text-3xl md:text-5xl font-light mb-4 md:mb-6 bg-gradient-to-r from-emerald-700 to-teal-800 bg-clip-text text-transparent tracking-tight">
                        Ingredients
                      </h3>
                      <p className="text-slate-600 text-lg md:text-2xl font-light italic">Gather these finest components</p>
                    </div>
                    
                    <div className="space-y-4 md:space-y-5">
                      {meal.ingredients.map((ing, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.08, ease: "easeOut" }}
                          // CHANGE: Reduced padding for mobile
                          className={`flex items-center gap-4 p-4 md:gap-6 md:p-6 rounded-2xl border transition-all duration-500 cursor-pointer hover:shadow-md ${
                            checkedIngredients.has(index)
                              ? 'bg-gradient-to-r from-emerald-50/80 to-teal-50/80 border-emerald-200/60 shadow-sm'
                              : 'bg-white/70 backdrop-blur-sm border-slate-200/60 hover:border-slate-300/60 hover:bg-white/90'
                          }`}
                          onClick={() => toggleIngredient(index)}
                        >
                          <motion.div
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className={`flex items-center justify-center w-7 h-7 rounded-full border-2 transition-all duration-300 ${
                              checkedIngredients.has(index)
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 border-emerald-500'
                                : 'border-slate-300 hover:border-emerald-400'
                            }`}
                          >
                            {checkedIngredients.has(index) && (
                              <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", damping: 15 }}>
                                <Check size={14} className="text-white" />
                              </motion.div>
                            )}
                          </motion.div>
                          <div className="flex-1">
                            {/* CHANGE: Reduced font size for mobile */}
                            <span className={`text-lg md:text-2xl font-light transition-all tracking-wide block ${
                              checkedIngredients.has(index) 
                                ? 'text-emerald-800 line-through opacity-70' 
                                : 'text-slate-800'
                            }`}>
                              {ing.name}
                            </span>
                            {ing.amount && (
                              <span className="text-slate-500 text-base md:text-lg font-light italic">
                                {ing.amount}
                              </span>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'instructions' && (
                  <motion.div
                    key="instructions"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="flex flex-col h-full"
                  >
                    {/* CHANGE: Reduced margin and padding */}
                    <div className="text-center mb-8 md:mb-12">
                      <div className="inline-flex items-center gap-3 px-4 py-2 md:px-8 md:py-4 bg-gradient-to-r from-amber-50/80 to-orange-50/80 backdrop-blur-sm rounded-full border border-amber-200/40">
                        <Timer size={20} className="text-amber-700" />
                        <p className="text-lg md:text-3xl font-light text-amber-800 tracking-wide">
                          Step {currentStep + 1} of {totalSteps}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex-1 flex items-center justify-center">
                      <motion.div
                        key={currentStep}
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="text-center w-full max-w-4xl"
                      >
                        {/* CHANGE: Reduced padding and font size for mobile */}
                        <div className="bg-gradient-to-br from-white/90 to-amber-50/50 backdrop-blur-sm p-6 md:p-12 lg:p-16 rounded-3xl shadow-xl border border-amber-100/60 relative overflow-hidden">
                           <div className="absolute top-0 left-0 w-full h-full opacity-5">
                            <div className="absolute top-8 left-8 w-24 h-24 bg-amber-400 rounded-full blur-2xl"></div>
                            <div className="absolute bottom-8 right-8 w-32 h-32 bg-orange-400 rounded-full blur-3xl"></div>
                          </div>
                          <div className="relative">
                            <p className="text-2xl md:text-4xl lg:text-6xl font-light leading-tight text-slate-800 mb-6 md:mb-8 tracking-tight">
                              {instructions[currentStep]}
                            </p>
                            <div className="flex justify-center mb-6">
                              <div className="w-24 md:w-32 h-0.5 bg-gradient-to-r from-amber-300 via-orange-400 to-amber-300 rounded-full opacity-60"></div>
                            </div>
                            
                            <div className="flex justify-center gap-2">
                               {/* Quick timer buttons can stay, they are small enough */}
                               <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => startTimer(5)} className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-full text-sm font-light transition-colors flex items-center gap-2"> <Timer size={16} /> Set 5min </motion.button>
                               <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => startTimer(10)} className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-full text-sm font-light transition-colors flex items-center gap-2"> <Timer size={16} /> Set 10min </motion.button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            {/* CHANGE: This entire footer section is refactored to stack on mobile */}
            {activeTab === 'instructions' && totalSteps > 0 && (
              <div className="p-4 md:px-8 md:py-8 bg-gradient-to-t from-slate-50/50 to-white/80 backdrop-blur-sm border-t border-slate-200/50">
                <div className="flex flex-col md:flex-row items-center md:gap-8 space-y-4 md:space-y-0">
                  
                  {/* Progress Bar (moved for better mobile layout) */}
                  <div className="w-full md:flex-1 order-2 md:order-1">
                    <div className="w-full bg-slate-200/60 rounded-full h-2 shadow-inner backdrop-blur-sm">
                      <motion.div
                        className="h-2 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-600 rounded-full shadow-sm"
                        animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                      />
                    </div>
                    <div className="flex justify-between mt-2 md:mt-4">
                      <span className="text-sm md:text-lg font-light text-slate-600 tracking-wide">Progress</span>
                      <span className="text-sm md:text-lg font-light text-slate-800 tracking-wide">
                        {Math.round(((currentStep + 1) / totalSteps) * 100)}%
                      </span>
                    </div>
                  </div>

                  {/* Navigation Buttons */}
                  <div className="w-full flex justify-between items-center gap-3 order-1 md:order-2">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={prevStep}
                      disabled={currentStep === 0}
                      // CHANGE: Reduced padding and font size for mobile
                      className="flex-1 py-3 md:px-10 md:py-5 rounded-2xl bg-white/80 backdrop-blur-sm border border-slate-300/60 text-slate-700 font-light text-base md:text-xl disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2 md:gap-4 shadow-sm hover:shadow-md transition-all tracking-wide hover:bg-white"
                    >
                      <ChevronLeft size={20} className="opacity-80" /> Prev
                    </motion.button>
                    
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={nextStep}
                      disabled={currentStep === totalSteps - 1}
                      // CHANGE: Reduced padding and font size for mobile
                      className="flex-1 py-3 md:px-10 md:py-5 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-700 text-white font-light text-base md:text-xl disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2 md:gap-4 shadow-lg hover:shadow-xl transition-all tracking-wide"
                    >
                      {currentStep === totalSteps - 1 ? 'Complete' : 'Next'} <ChevronRight size={20} className="opacity-90" />
                    </motion.button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}