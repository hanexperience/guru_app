import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, List, ChefHat, Timer, Check, Clock, Users, Flame } from 'lucide-react';

// Define the structure of a Meal object
interface Meal {
  name: string;
  ingredients: { name: string; amount?: string }[];
  instructions: string[]; // Changed to array of strings
  cookTime?: number;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  // Add other meal properties as needed (calories, protein, etc.)
}

interface Props {
  meal: Meal | null;
  onClose: () => void;
}

export default function CookingModal({ meal, onClose }: Props) {
  const [activeTab, setActiveTab] = useState('instructions'); // 'ingredients' or 'instructions'
  const [currentStep, setCurrentStep] = useState(0);
  const [checkedIngredients, setCheckedIngredients] = useState(new Set<number>());
  const [cookingTimer, setCookingTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // --- DEBUG LOG ---
  // This will log the entire meal object to your browser's console when the modal opens.
  useEffect(() => {
    if (meal) {
      console.log("CookingModal received meal:", meal);
      console.log("Instructions prop:", meal.instructions);
      console.log("Is instructions an array?", Array.isArray(meal.instructions));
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
          className="fixed inset-0 bg-gradient-to-br from-slate-900/60 via-indigo-900/40 to-slate-900/60 backdrop-blur-2xl z-50 flex items-center justify-center p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.85, y: 50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: 50, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="bg-gradient-to-br from-white/95 via-white/98 to-slate-50/95 backdrop-blur-md rounded-[2rem] shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden border border-white/40 ring-1 ring-black/5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Enhanced Header with Recipe Info */}
            <div className="relative px-8 py-8 bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 text-white overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-slate-800/90 via-slate-900/90 to-slate-800/90 backdrop-blur-sm" />
              <div className="absolute top-0 left-0 w-full h-full opacity-10">
                <div className="absolute top-4 left-8 w-32 h-32 bg-white rounded-full blur-3xl"></div>
                <div className="absolute bottom-4 right-8 w-24 h-24 bg-white rounded-full blur-2xl"></div>
              </div>
              <div className="relative">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex-1 pr-6">
                    <h2 className="text-4xl md:text-5xl font-light leading-[1.1] drop-shadow-sm tracking-tight text-white/95 mb-2">{meal.name}</h2>
                  </div>
                  <motion.button 
                    whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.15)" }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onClose} 
                    className="p-4 rounded-full bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-all duration-300 shadow-lg border border-white/20"
                  >
                    <X size={26} className="text-white/90" />
                  </motion.button>
                </div>
                
                {/* Recipe Meta Information */}
                <div className="flex flex-wrap gap-6">
                  {meal.cookTime && (
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm">
                      <Clock size={18} className="text-white/80" />
                      <span className="text-white/90 font-light">{meal.cookTime} min</span>
                    </div>
                  )}
                  {meal.servings && (
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm">
                      <Users size={18} className="text-white/80" />
                      <span className="text-white/90 font-light">{meal.servings} servings</span>
                    </div>
                  )}
                  {meal.difficulty && (
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm">
                      <Flame size={18} className="text-white/80" />
                      <span className={`font-light ${getDifficultyColor(meal.difficulty)} bg-white px-2 py-1 rounded text-sm`}>{meal.difficulty}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Enhanced Tab Navigation with Timer */}
            <div className="px-8 py-6 bg-gradient-to-b from-slate-50/50 to-white/80 backdrop-blur-sm border-b border-slate-200/30">
              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-3 bg-white/60 backdrop-blur-sm p-3 rounded-2xl shadow-inner border border-slate-200/50">
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setActiveTab('ingredients')}
                    className={`py-4 px-6 rounded-xl text-lg font-light flex items-center justify-center gap-3 transition-all duration-500 tracking-wide ${
                      activeTab === 'ingredients' 
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-200/50' 
                        : 'text-slate-700 hover:bg-white/80 hover:text-slate-800'
                    }`}
                  >
                    <List size={20} className="opacity-90" /> Ingredients
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setActiveTab('instructions')}
                    className={`py-4 px-6 rounded-xl text-lg font-light flex items-center justify-center gap-3 transition-all duration-500 tracking-wide ${
                      activeTab === 'instructions' 
                        ? 'bg-gradient-to-r from-amber-600 to-orange-700 text-white shadow-lg shadow-amber-200/50' 
                        : 'text-slate-700 hover:bg-white/80 hover:text-slate-800'
                    }`}
                  >
                    <ChefHat size={20} className="opacity-90" /> Instructions
                  </motion.button>
                </div>
                
                {/* Floating Timer */}
                {cookingTimer > 0 && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-red-500 to-orange-600 text-white rounded-2xl shadow-lg"
                  >
                    <Timer size={20} />
                    <span className="font-light text-lg">{formatTime(cookingTimer)}</span>
                  </motion.div>
                )}
              </div>
              
              {/* Quick Timer Controls */}
              <div className="flex gap-2">
                {[5, 10, 15, 30].map((minutes) => (
                  <motion.button
                    key={minutes}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => startTimer(minutes)}
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-light transition-colors"
                  >
                    {minutes}m
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Refined Content Area */}
            <div className="flex-1 overflow-y-auto px-8 pb-8">
              <AnimatePresence mode="wait">
                {activeTab === 'ingredients' && (
                  <motion.div
                    key="ingredients"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                  >
                    <div className="mb-10">
                      <h3 className="text-4xl md:text-5xl font-light mb-6 bg-gradient-to-r from-emerald-700 to-teal-800 bg-clip-text text-transparent tracking-tight">
                        Ingredients
                      </h3>
                      <p className="text-slate-600 text-2xl font-light italic">Gather these finest components</p>
                    </div>
                    
                    <div className="space-y-5">
                      {meal.ingredients.map((ing, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.08, ease: "easeOut" }}
                          className={`flex items-center gap-6 p-6 rounded-2xl border transition-all duration-500 cursor-pointer hover:shadow-md ${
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
                              <motion.div
                                initial={{ scale: 0, rotate: -180 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{ type: "spring", damping: 15 }}
                              >
                                <Check size={14} className="text-white" />
                              </motion.div>
                            )}
                          </motion.div>
                          <div className="flex-1">
                            <span className={`text-xl md:text-2xl font-light transition-all tracking-wide block ${
                              checkedIngredients.has(index) 
                                ? 'text-emerald-800 line-through opacity-70' 
                                : 'text-slate-800'
                            }`}>
                              {ing.name}
                            </span>
                            {ing.amount && (
                              <span className="text-slate-500 text-lg font-light italic">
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
                    <div className="text-center mb-12">
                      <div className="inline-flex items-center gap-4 px-8 py-4 bg-gradient-to-r from-amber-50/80 to-orange-50/80 backdrop-blur-sm rounded-full border border-amber-200/40">
                        <Timer size={24} className="text-amber-700" />
                        <p className="text-2xl md:text-3xl font-light text-amber-800 tracking-wide">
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
                        className="text-center max-w-4xl"
                      >
                        <div className="bg-gradient-to-br from-white/90 to-amber-50/50 backdrop-blur-sm p-12 md:p-16 rounded-3xl shadow-xl border border-amber-100/60 relative overflow-hidden">
                          <div className="absolute top-0 left-0 w-full h-full opacity-5">
                            <div className="absolute top-8 left-8 w-24 h-24 bg-amber-400 rounded-full blur-2xl"></div>
                            <div className="absolute bottom-8 right-8 w-32 h-32 bg-orange-400 rounded-full blur-3xl"></div>
                          </div>
                          <div className="relative">
                            <p className="text-4xl md:text-5xl lg:text-6xl font-light leading-tight text-slate-800 mb-8 tracking-tight">
                              {instructions[currentStep]}
                            </p>
                            <div className="flex justify-center mb-6">
                              <div className="w-32 h-0.5 bg-gradient-to-r from-amber-300 via-orange-400 to-amber-300 rounded-full opacity-60"></div>
                            </div>
                            
                            {/* Step Action Buttons */}
                            <div className="flex justify-center gap-3">
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => startTimer(5)}
                                className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-full text-sm font-light transition-colors flex items-center gap-2"
                              >
                                <Timer size={16} /> Set 5min
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => startTimer(10)}
                                className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-full text-sm font-light transition-colors flex items-center gap-2"
                              >
                                <Timer size={16} /> Set 10min
                              </motion.button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            {/* Refined Footer Navigation for Instructions */}
            {activeTab === 'instructions' && totalSteps > 0 && (
              <div className="px-8 py-8 bg-gradient-to-t from-slate-50/50 to-white/80 backdrop-blur-sm border-t border-slate-200/50">
                <div className="flex items-center gap-8">
                  <motion.button
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={prevStep}
                    disabled={currentStep === 0}
                    className="px-10 py-5 rounded-2xl bg-white/80 backdrop-blur-sm border border-slate-300/60 text-slate-700 font-light text-xl disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-4 shadow-sm hover:shadow-md transition-all tracking-wide hover:bg-white"
                  >
                    <ChevronLeft size={24} className="opacity-80" /> Previous
                  </motion.button>
                  
                  <div className="flex-1">
                    <div className="w-full bg-slate-200/60 rounded-full h-2 shadow-inner backdrop-blur-sm">
                      <motion.div
                        className="h-2 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-600 rounded-full shadow-sm"
                        animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                      />
                    </div>
                    <div className="flex justify-between mt-4">
                      <span className="text-lg font-light text-slate-600 tracking-wide">Progress</span>
                      <span className="text-lg font-light text-slate-800 tracking-wide">
                        {Math.round(((currentStep + 1) / totalSteps) * 100)}%
                      </span>
                    </div>
                  </div>
                  
                  <motion.button
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={nextStep}
                    disabled={currentStep === totalSteps - 1}
                    className="px-10 py-5 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-700 text-white font-light text-xl disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-4 shadow-lg hover:shadow-xl transition-all tracking-wide"
                  >
                    {currentStep === totalSteps - 1 ? 'Complete' : 'Next'} <ChevronRight size={24} className="opacity-90" />
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
