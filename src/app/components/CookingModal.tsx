import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Timer, Clock, Users, ChefHat, Camera, Loader } from 'lucide-react';
import ImageUploadButton from '../nutrition_dashboard/ImageUploadButton'; // Import the ImageUploadButton
import toast from 'react-hot-toast';

interface Meal {
  id?: string; // Add the meal ID to the interface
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
  session: any; // Add the session prop
  onMealImageUpdate: (mealId: string, newImageUrl: string) => void; // Add the handler prop
}

export default function CookingModal({ meal, onClose, session, onMealImageUpdate }: Props) {
  const [activeTab, setActiveTab] = useState('overview');
  const [currentStep, setCurrentStep] = useState(0);
  const [checkedIngredients, setCheckedIngredients] = useState(new Set<number>());
  const [cookingTimer, setCookingTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isUploading, setIsUploading] = useState(false); // New state for the upload button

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

  const toggleIngredient = (index: number) => {
    const newChecked = new Set(checkedIngredients);
    if (newChecked.has(index)) {
      newChecked.delete(index);
    } else {
      newChecked.add(index);
    }
    setCheckedIngredients(newChecked);
  };

  const nextStep = () => {
    if (currentStep < (meal?.instructions?.length || 0) - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      setActiveTab('complete');
    }
  };

  const prevStep = () => setCurrentStep(prev => Math.max(0, prev - 1));

  if (!meal) return null;

  const instructions = Array.isArray(meal.instructions) ? meal.instructions.filter(step => step && step.trim() !== '') : [];
  const totalSteps = instructions.length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="bg-white/95 backdrop-blur-md w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden border border-white/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="relative p-8 bg-gradient-to-br from-slate-50 to-white border-b border-slate-100">
          <button 
            onClick={onClose} 
            className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X size={20} className="text-slate-400" />
          </button>
          
          <div className="pr-12">
            <h1 className="text-4xl font-light text-slate-800 mb-3 tracking-tight">{meal.name}</h1>
            
            <div className="flex gap-6 text-sm text-slate-500">
              {meal.cookTime && (
                <div className="flex items-center gap-1.5">
                  <Clock size={16} />
                  <span>{meal.cookTime} min</span>
                </div>
              )}
              {meal.servings && (
                <div className="flex items-center gap-1.5">
                  <Users size={16} />
                  <span>{meal.servings} servings</span>
                </div>
              )}
              {meal.difficulty && (
                <div className="flex items-center gap-1.5">
                  <ChefHat size={16} />
                  <span>{meal.difficulty}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Minimal Tab Navigation */}
        <div className="px-8 py-6 border-b border-slate-100">
          <div className="flex gap-1 bg-slate-50 p-1 rounded-xl">
            {['overview', 'ingredients', 'cooking'].map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  if (tab === 'cooking') setCurrentStep(0);
                }}
                className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center"
              >
                <div className="mb-8">
                  <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center">
                    <ChefHat size={32} className="text-orange-600" />
                  </div>
                  <h2 className="text-2xl font-light text-slate-800 mb-4">Ready to create something delicious?</h2>
                  <p className="text-slate-600 leading-relaxed max-w-md mx-auto">
                    This recipe will guide you through each step with care. Take your time, enjoy the process, and create something wonderful.
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto">
                  <div className="text-center">
                    <div className="text-2xl font-light text-slate-800">{meal.ingredients.length}</div>
                    <div className="text-sm text-slate-500">Ingredients</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-light text-slate-800">{totalSteps}</div>
                    <div className="text-sm text-slate-500">Steps</div>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab('ingredients')}
                  className="mt-8 px-8 py-4 bg-slate-800 text-white rounded-2xl font-light hover:bg-slate-700 transition-colors"
                >
                  Let's start cooking
                </motion.button>
              </motion.div>
            )}

            {activeTab === 'ingredients' && (
              <motion.div
                key="ingredients"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="mb-8">
                  <h3 className="text-2xl font-light text-slate-800 mb-2">Ingredients</h3>
                  <p className="text-slate-500 text-sm">Check off items as you gather them</p>
                </div>
                
                <div className="space-y-3">
                  {meal.ingredients.map((ing, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                        checkedIngredients.has(index)
                          ? 'bg-green-50 border-green-200'
                          : 'bg-white/50 border-slate-200 hover:border-slate-300'
                      }`}
                      onClick={() => toggleIngredient(index)}
                    >
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                        checkedIngredients.has(index)
                          ? 'bg-green-500 border-green-500'
                          : 'border-slate-300'
                      }`}>
                        {checkedIngredients.has(index) && (
                          <Check size={12} className="text-white" />
                        )}
                      </div>
                      <div className="flex-1">
                        <span className={`block font-light ${
                          checkedIngredients.has(index) 
                            ? 'text-green-700 line-through' 
                            : 'text-slate-800'
                        }`}>
                          {ing.name}
                        </span>
                        {ing.amount && (
                          <span className="text-sm text-slate-500">{ing.amount}</span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab('cooking')}
                  className="w-full mt-8 py-4 bg-slate-800 text-white rounded-2xl font-light hover:bg-slate-700 transition-colors"
                >
                  Start cooking
                </motion.button>
              </motion.div>
            )}

            {activeTab === 'cooking' && (
              <motion.div
                key="cooking"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex flex-col h-full min-h-[400px]"
              >
                <div className="flex-1 flex flex-col">
                  <div className="text-center mb-8">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full text-sm text-slate-600 mb-6">
                      Step {currentStep + 1} of {totalSteps}
                    </div>
                    
                    <motion.div
                      key={currentStep}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="max-w-lg mx-auto"
                    >
                      <p className="text-xl font-light text-slate-800 leading-relaxed">
                        {instructions[currentStep]}
                      </p>
                    </motion.div>
                  </div>

                  {/* Timer Section */}
                  <div className="text-center mb-8">
                    {cookingTimer > 0 ? (
                      <div className="inline-flex items-center gap-3 px-6 py-3 bg-orange-50 border border-orange-200 rounded-2xl">
                        <Timer size={18} className="text-orange-600" />
                        <span className="text-xl font-light text-orange-700">{formatTime(cookingTimer)}</span>
                      </div>
                    ) : (
                      <div className="flex justify-center gap-3">
                        <button 
                          onClick={() => startTimer(5)} 
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-sm transition-colors"
                        >
                          5 min
                        </button>
                        <button 
                          onClick={() => startTimer(10)} 
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-sm transition-colors"
                        >
                          10 min
                        </button>
                        <button 
                          onClick={() => startTimer(15)} 
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-sm transition-colors"
                        >
                          15 min
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Progress and Navigation */}
                <div className="mt-auto">
                  <div className="mb-6">
                    <div className="w-full bg-slate-100 rounded-full h-1">
                      <motion.div
                        className="h-1 bg-slate-800 rounded-full"
                        animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={prevStep}
                      disabled={currentStep === 0}
                      className="px-6 py-3 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
                    >
                      Previous
                    </button>
                    
                    <button
                      onClick={nextStep}
                      className="flex-1 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors font-light"
                    >
                      {currentStep === totalSteps - 1 ? 'Finish cooking' : 'Next step'}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'complete' && (
              <motion.div
                key="complete"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-8 flex flex-col items-center justify-center text-center"
              >
                <div className="w-20 h-20 mx-auto mb-6 bg-green-100 rounded-full flex items-center justify-center">
                  <Check size={32} className="text-green-600" />
                </div>
                <h3 className="text-3xl font-light text-slate-800 mb-4">Beautiful work!</h3>
                <p className="text-slate-600 mb-8 max-w-md mx-auto leading-relaxed">
                  You've created something wonderful. Take a moment to appreciate your culinary creation.
                </p>
                
                    {meal?.id && session && (
                    <div className="space-y-6 mt-4">
                        <p className="text-xl text-slate-500 font-medium">
                        Got a photo of your masterpiece? Show it off!
                        </p>
                        <div className="flex justify-center">
                            <ImageUploadButton
                            mealId={meal.id}
                            onUploadSuccess={(newImageUrl) => {
                                onMealImageUpdate(meal.id, newImageUrl);
                                toast.success("Photo uploaded successfully!");
                                onClose();
                            }}
                            isLoading={isUploading}
                            setIsLoading={setIsUploading}
                            variant="modal" // <-- Add this prop
                            />
                        </div>
                    </div>
                    )}

              <button
                onClick={onClose}
                className="mt-12 px-8 py-3 bg-slate-800 text-white rounded-2xl hover:bg-slate-700 transition-colors font-light"
                >                    
                Close recipe
                    </button>
                </motion.div>
            )}
         </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}