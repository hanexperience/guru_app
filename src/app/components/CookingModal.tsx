// src/app/components/CookingModal.tsx

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, List, ChefHat, Timer, Check } from 'lucide-react';

// Define the structure of a Meal object
interface Meal {
  name: string;
  ingredients: { name: string }[];
  instructions: string;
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
          className="fixed inset-0 bg-gradient-to-br from-black/70 via-purple-900/30 to-black/70 backdrop-blur-lg z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.85, y: 50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: 50, opacity: 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="bg-gradient-to-br from-white to-gray-50 rounded-3xl shadow-2xl w-full max-w-3xl h-[92vh] flex flex-col overflow-hidden border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Enhanced Header */}
            <div className="relative p-6 bg-gradient-to-r from-orange-400 via-pink-500 to-purple-600 text-white">
              <div className="absolute inset-0 bg-gradient-to-r from-orange-400/90 via-pink-500/90 to-purple-600/90 backdrop-blur-sm" />
              <div className="relative flex items-center justify-between">
                <div className="flex-1 pr-4">
                  <h2 className="text-4xl md:text-5xl font-black leading-tight drop-shadow-lg tracking-tight">{meal.name}</h2>
                  <p className="text-white/95 text-xl md:text-2xl font-bold mt-2 tracking-wide">Let's cook something amazing!</p>
                </div>
                <motion.button 
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose} 
                  className="p-3 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors shadow-lg"
                >
                  <X size={24} className="text-white" />
                </motion.button>
              </div>
            </div>

            {/* Enhanced Tab Navigation */}
            <div className="p-6 bg-gray-50/80 backdrop-blur-sm">
              <div className="flex gap-4 bg-white p-2 rounded-2xl shadow-inner">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab('ingredients')}
                  className={`flex-1 py-5 px-8 rounded-xl text-xl md:text-2xl font-black flex items-center justify-center gap-4 transition-all duration-300 tracking-wide ${
                    activeTab === 'ingredients' 
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg transform translate-y-[-2px]' 
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-800'
                  }`}
                >
                  <List size={24} /> Ingredients
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab('instructions')}
                  className={`flex-1 py-5 px-8 rounded-xl text-xl md:text-2xl font-black flex items-center justify-center gap-4 transition-all duration-300 tracking-wide ${
                    activeTab === 'instructions' 
                      ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg transform translate-y-[-2px]' 
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-800'
                  }`}
                >
                  <ChefHat size={24} /> Cooking Steps
                </motion.button>
              </div>
            </div>

            {/* Enhanced Content Area */}
            <div className="flex-1 overflow-y-auto px-6 pb-6">
              <AnimatePresence mode="wait">
                {activeTab === 'ingredients' && (
                  <motion.div
                    key="ingredients"
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 30 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="mb-8">
                      <h3 className="text-4xl md:text-5xl font-black mb-4 bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent tracking-tight">
                        Shopping List
                      </h3>
                      <p className="text-gray-600 text-2xl font-bold">Check off items as you gather them</p>
                    </div>
                    
                    <div className="space-y-4">
                      {meal.ingredients.map((ing, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className={`flex items-center gap-6 p-6 md:p-8 rounded-2xl border-2 transition-all duration-300 cursor-pointer ${
                            checkedIngredients.has(index)
                              ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-300 shadow-md'
                              : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-md'
                          }`}
                          onClick={() => toggleIngredient(index)}
                        >
                          <motion.div
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            className={`flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all ${
                              checkedIngredients.has(index)
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 border-emerald-500'
                                : 'border-gray-300 hover:border-emerald-500'
                            }`}
                          >
                            {checkedIngredients.has(index) && (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: "spring", damping: 15 }}
                              >
                                <Check size={16} className="text-white" />
                              </motion.div>
                            )}
                          </motion.div>
                          <span className={`text-2xl md:text-3xl font-bold transition-all tracking-wide ${
                            checkedIngredients.has(index) 
                              ? 'text-emerald-700 line-through' 
                              : 'text-gray-800'
                          }`}>
                            {ing.name}
                          </span>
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
                            <div className="flex justify-center">
                              <div className="w-32 h-0.5 bg-gradient-to-r from-amber-300 via-orange-400 to-amber-300 rounded-full opacity-60"></div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            
            {/* Enhanced Footer Navigation for Instructions */}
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