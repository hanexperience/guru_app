"use client";

// Levenshtein function (unchanged)
const getLevenshteinDistance = (a: string, b: string): number => {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));
  for (let i = 0; i <= a.length; i++) { matrix[0][i] = i; }
  for (let j = 0; j <= b.length; j++) { matrix[j][0] = j; }
  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j - 1][i] + 1,
        matrix[j][i - 1] + 1,
        matrix[j - 1][i - 1] + cost
      );
    }
  }
  return matrix[b.length][a.length];
};


import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { 
    CheckCircle, 
    Users, 
    MapPin, 
    Heart, 
    Star, 
    ShoppingBag, 
    Sparkles, 
    Store,
    ChevronLeft, 
    ChevronRight,
    Loader2,
    ArrowRight
} from "lucide-react";

import { supabase } from '@/lib/supabaseClient';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { awardPoints } from "@/lib/points";
import AnimatedLogo from "@/components/AnimatedLogo";

interface StoreLocation {
  id: number; // This is the store_row_id from the RPC
  name: string;
  address: string;
  region: string;
  store_id: number; // This is the store_type_id (6 or 7)
  distance: number;
}

// This will be the object we get from the suburb search
interface Suburb {
    id: number;
    locality: string;
    postcode: string;
    state: string;
    lat: number;
    long: number;
    geom: any;
}

interface FormData {
    user_nickname: string;
    location: string; // This will just be the display string (e.g., "BONBEACH, VIC 3196")
    household_ages: { count: number; ages: string[] };
    usual_shops: string[]; // This will store ["Woolworths"], ["Coles"], ["Both"], or ["Other"]
    household_dietary_needs: { needs: string[] }[];
    specials_importance: string;
    food_waste_frequency: string; 
    pillar_choice: string;
}

interface MobileOnboardingScreenProps {
  step: number;
  theme: string;
  formData: FormData;
  onNext: () => void;
  onPrev: () => void;
  onSubmit: () => Promise<void>;
  onChange: (key: keyof FormData, value: any) => void;
  onHouseholdSelection: (count: number) => void;
  onHouseholdAgeUpdate: (index: number, age: string) => void;
  isStepComplete: (stepNum: number) => boolean;
  isLoading: boolean;
  progress: number;
  pointsEarned: number;
  nearbyStores: StoreLocation[];
  onHouseholdDietaryToggle: (memberIndex: number, need: string) => void;
  applyDietaryToAll: (need: string) => void;
  suburbResults: Suburb[];
  onSuburbSelect: (suburb: Suburb) => void;
  // --- UPDATED PROPS ---
  onStoreToggle: (store: StoreLocation | string) => void; // Can be object or "None" string
  selectedStoreObjects: StoreLocation[]; // Pass down for UI highlighting
}

const WelcomeScreen = ({ onStart, userName }: { onStart: () => void; userName: string }) => {
    return (
        <motion.div 
            className="relative h-dvh overflow-hidden flex flex-col items-center justify-center text-center px-4"
            style={{ background: "linear-gradient(180deg, #ff332b 0%, #f1b341 100%)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
        >
            <motion.div
                className="w-32 h-32 md:w-40 md:h-40 mb-12"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.2, type: "spring" }}
            >
                <AnimatedLogo className="w-full h-full" />
            </motion.div>
            
            <motion.h1 
                className="text-4xl md:text-5xl font-bold text-white mb-4"
                style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.3)' }}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.5 }}
            >
                Welcome!
            </motion.h1>

            <motion.div
                className="max-w-lg text-lg md:text-xl text-white/90 mb-10 text-center"
                style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.3)' }}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.7 }}
            >
                <p className="mb-6">
                    A huge welcome from the entire team! You're joining us right at the beginning of our journey to enhance your grocery experience, and we couldn't be more thrilled to have you on board.
                </p>
                <p className="mb-8 font-semibold">
                    Let's get you set up in just a few quick steps!
                </p>
                <p className="text-base italic text-white/80">
                    - Beets and Bren, Founders of Covered
                </p>
            </motion.div>
            
            <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.9 }}
            >
                 <motion.button 
                    onClick={onStart}
                    className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-gray-800 bg-white/90 rounded-2xl shadow-2xl hover:bg-white backdrop-blur-sm"
                    whileHover={{ scale: 1.05 }} 
                    whileTap={{ scale: 0.95 }}
                >
                    <span className="relative flex items-center gap-3">
                        Let's Get Started
                        <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                </motion.button>
            </motion.div>
        </motion.div>
    );
};


const MobileOnboardingScreen: React.FC<MobileOnboardingScreenProps> = ({ 
  step, theme, formData, onNext, onPrev, onSubmit, onChange,
  onHouseholdSelection, onHouseholdAgeUpdate,
  isStepComplete, isLoading, progress, pointsEarned,
  nearbyStores, onHouseholdDietaryToggle, applyDietaryToAll, 
  suburbResults, onSuburbSelect,
  // --- UPDATED PROPS ---
  onStoreToggle,
  selectedStoreObjects
}) => {
    const [openAccordion, setOpenAccordion] = useState<number | null>(null);
    
    const toggleAccordion = (index: number) => {
        setOpenAccordion(openAccordion === index ? null : index);
    };

    const TOTAL_STEPS = 8; 
    
const stepConfig: { [key: number]: any } = {
        1: { icon: Sparkles, gradient: 'from-purple-500 via-pink-500 to-red-500', title: "What should we call you?", subtitle: "Let's personalize your experience", emoji: "👋" },
        2: { icon: Users, gradient: 'from-orange-500 via-amber-500 to-yellow-500', title: "How many people live in your home?", subtitle: "We'll tailor recommendations for your household", emoji: "👨‍👩‍👧‍👦" },
        3: { icon: Users, gradient: 'from-blue-500 via-indigo-500 to-purple-500', title: "Tell us about your household", subtitle: "Ages help us suggest appropriate products", emoji: "🎂" },
        4: { icon: MapPin, gradient: 'from-emerald-500 via-teal-500 to-blue-500', title: "What suburb do you live in?", subtitle: "This helps us give you more precise recommendations and deals.", emoji: "📍" },
        5: { icon: ShoppingBag, gradient: 'from-cyan-500 via-blue-500 to-indigo-500', title: "Where do you usually shop?", subtitle: "Select your go-to stores from the closest options.", emoji: "🛒" },
        6: { icon: Heart, gradient: 'from-rose-500 via-pink-500 to-fuchsia-500', title: "Any dietary requirements?", subtitle: "Select requirements for each household member", emoji: "🥗" },
        7: { icon: Star, gradient: 'from-yellow-500 via-orange-500 to-red-500', title: "How important are specials?", subtitle: "Help us prioritize deals for you", emoji: "⭐" },
        8: { icon: Star, gradient: 'from-yellow-500 via-orange-500 to-red-500', title: "Covered's 3 Pillars", subtitle: "Choose what interests you the most?", emoji: "🎯" },
      };
    const currentStep = stepConfig[step];

    const dietaryOptions = ["None", "Vegetarian", "Vegan", "FODMAP", "Gluten-Free", "Dairy-Free"];
return (
        <div 
        className="fixed inset-0 z-50 overflow-hidden transition-colors duration-500 overscroll-none"
            style={{ 
              background: theme === 'light'
                ? 'linear-gradient(180deg, #ff332b 0%, #f1b341 100%)'
                : 'linear-gradient(180deg, #2D0A0A 0%, #4A2E0C 100%)' 
            }}
        >
          <div className="absolute inset-0 overflow-hidden">
            <div className={`absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br ${currentStep.gradient} rounded-full opacity-20 animate-pulse`}></div>
            <div className={`absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br ${currentStep.gradient} rounded-full opacity-20 animate-pulse delay-1000`}></div>
          </div>
          
          {/* This is the main container that holds the header, content, and footer button */}
          <div className="relative z-10 flex flex-col h-dvh">
            
            {/* 1. HEADER (Progress Bar) */}
            <div className="flex-shrink-0 px-6 pt-12 pb-4">
              <div className="flex items-center justify-between mb-6">
                {step > 1 && (
                  <button onClick={onPrev} disabled={isLoading} className={`p-3 rounded-full ${theme === 'light' ? 'bg-white/80 text-gray-700 hover:bg-white' : 'bg-gray-800/80 text-white hover:bg-gray-800'} backdrop-blur-sm shadow-lg transition-all duration-300 transform hover:scale-110`}>
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                )}
                <div className="flex-1 mx-4">
                  <div className={`flex items-center justify-between mb-2`}>
                    <span className={`text-sm font-medium ${theme === 'light' ? 'text-white/90' : 'text-gray-300'}`}>Step {step} of {TOTAL_STEPS}</span>
                  </div>
                  <div className={`w-full h-2 rounded-full ${theme === 'light' ? 'bg-white/50' : 'bg-gray-700/50'} backdrop-blur-sm`}>
                    <div className={`h-2 rounded-full bg-gradient-to-r ${currentStep.gradient} transition-all duration-700 ease-out`} style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <div className="w-12 h-12"></div>
              </div>
            </div>
            
            {/* 2. MAIN CONTENT (Scrollable area for steps) */}
            <div className="flex-1 flex flex-col px-6 pb-6 overflow-y-auto">
              <div className="text-center mb-8">
                <div className="relative inline-block mb-4">
                  <div className={`w-20 h-20 rounded-full bg-gradient-to-r ${currentStep.gradient} shadow-2xl flex items-center justify-center mb-4 animate-pulse`}>
                    <span className="text-4xl">{currentStep.emoji}</span>
                  </div>
                </div>
                <h1 className={`text-2xl font-bold mb-3 text-white drop-shadow-md`}>{currentStep.title}</h1>
                <p 
                    className={`text-base text-white/90 drop-shadow-sm`}
                    style={{ textShadow: '1px 1px 3px rgba(0,0,0,0.4)' }}
                >
                    {currentStep.subtitle}
                </p>
              </div>
              
              {/* Wrapper for all the step content */}
              <div className={`flex w-full justify-center ${step !== 5 && step !== 6 ? 'items-center' : ''}`}>
                 {step === 1 && ( <div className="w-full max-w-sm"><input type="text" placeholder="Enter your preferred name" value={formData.user_nickname} onChange={(e) => onChange("user_nickname", e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`} autoFocus/></div>)}
                 {step === 2 && ( <div className="grid grid-cols-4 gap-4 w-full max-w-xs">{[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (<button key={count} onClick={() => onHouseholdSelection(count)} className={`aspect-square rounded-2xl text-2xl font-bold transition-all duration-300 transform hover:scale-110 shadow-xl ${formData.household_ages.count === count ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-110` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{count}</button>))}</div>)}
                 {step === 3 && ( <div className="w-full max-w-sm space-y-4">{formData.household_ages.ages.map((_, index: number) => (<div key={index} className="relative"><input type="number" placeholder={`Person ${index + 1} Age`} value={formData.household_ages.ages[index]} onChange={(e) => onHouseholdAgeUpdate(index, e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}/><div className={`absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-r ${currentStep.gradient} text-white text-sm font-bold rounded-full flex items-center justify-center shadow-lg`}>{index+1}</div></div>))}</div>)}
                 
                 {/* --- STEP 4: SUBURB SEARCH --- */}
                 {step === 4 && (
                    <div className="w-full max-w-sm">
                      <input 
                        type="text" 
                        placeholder="e.g., Richmond or 3121" 
                        value={formData.location} 
                        onChange={(e) => onChange("location", e.target.value)} 
                        className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`} 
                        autoFocus
                      />
                      
                      {suburbResults.length > 0 && (
                        <div className="mt-4 w-full max-w-sm max-h-60 overflow-y-auto rounded-2xl shadow-lg backdrop-blur-sm">
                          {suburbResults.map((suburb) => (
                            <button
                              key={suburb.id}
                              onClick={() => onSuburbSelect(suburb)}
                              className={`w-full p-4 text-left first:rounded-t-2xl last:rounded-b-2xl transition-all duration-150 ${theme === 'light' ? 'bg-white/80 hover:bg-white' : 'bg-gray-900/80 hover:bg-gray-900'}`}
                            >
                              <span className="font-bold">{suburb.locality}</span>, {suburb.state} {suburb.postcode}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                 {/* --- STEP 5: NEW STORE SELECTOR --- */}
                 {step === 5 && (
                    <div className="w-full max-w-md flex flex-col">
                        {nearbyStores.length > 0 ? (
                            <>
                                <div className="space-y-3 pr-2">
                                    {nearbyStores.map((store: StoreLocation) => {
                                        const isSelected = selectedStoreObjects.some(s => s.id === store.id);
                                        return (
                                            <button 
                                                key={store.id} 
                                                onClick={() => onStoreToggle(store)} 
                                                className={`w-full p-4 text-left rounded-2xl transition-all duration-300 transform hover:scale-100 shadow-xl ${isSelected ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-95` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}
                                            >
                                                <p className="font-bold">{store.name}</p>
                                                <p className="text-sm opacity-80">{store.address}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                                <button 
                                    onClick={() => onStoreToggle('None of these shops')}
                                    className={`w-full p-4 text-center rounded-2xl transition-all duration-300 transform hover:scale-100 shadow-xl mt-3 ${formData.usual_shops.includes('Other') ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-95` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}
                                >
                                    <p className="font-bold">None of these shops</p>
                                </button>
                            </>
                        ) : (
                            <div className="text-center p-8 rounded-2xl bg-white/50 dark:bg-gray-800/50 flex flex-col items-center">
                                <Loader2 className="w-12 h-12 mx-auto text-white/80 mb-4 animate-spin" />
                                <p className="font-bold text-white text-lg">Finding nearby stores...</p>
                                <p className="text-sm text-white/80 mt-2 mb-6 max-w-xs">
                                    Based on the suburb you selected, we're finding the closest stores.
                                </p>
                            </div>
                        )}
                    </div>
                 )}


               {/* --- STEP 6: DIETARY (SYNTAX FIXED) --- */}
               {step === 6 && (
                  <div className="w-full max-w-lg space-y-6 self-start pt-4">
                      <div className={`p-4 rounded-2xl ${theme === 'light' ? 'bg-white/80' : 'bg-gray-800/80'} shadow-lg`}>
                          <h3 className={`font-bold text-center mb-3 ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>Household Needs (Apply to all)</h3>
                          <div className="grid grid-cols-3 gap-2">
                              {dietaryOptions.map(need => {
                                  const isSelected = formData.household_dietary_needs.length > 0 && formData.household_dietary_needs.every(m => m.needs.includes(need));
                                  return (
                                      <button 
                                          key={`all-${need}`} 
                                          onClick={() => applyDietaryToAll(need)} 
                                          className={`p-3 rounded-xl text-sm font-medium transition-all duration-200 ${isSelected ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-lg` : theme === 'light' ? 'bg-white/50' : 'bg-gray-700/50'}`}
                                      >
                                          {need}
                                      </button>
                                  );
                              })}
                          </div>
                      </div>
                      {/* The extra closing brace was removed from here */}
                      <div className="space-y-2">
                          <h3 className={`font-semibold text-center text-sm text-white/90`}>Customize for individuals (optional)</h3>
                          {formData.household_dietary_needs.map((member, memberIndex: number) => (
                              <div key={memberIndex} className={`rounded-2xl ${theme === 'light' ? 'bg-white/60' : 'bg-gray-800/60'} shadow-md overflow-hidden`}>
                                  <button onClick={() => toggleAccordion(memberIndex)} className="w-full p-3 text-left flex justify-between items-center">
                                      <span className={`font-bold ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>Person {memberIndex + 1} (Age: {formData.household_ages.ages[memberIndex] || 'N/A'})</span>
                                      <ChevronRight className={`w-5 h-5 transition-transform duration-300 ${theme === 'light' ? 'text-gray-800' : 'text-white'}`} />
                                  </button>
                                  {openAccordion === memberIndex && (
                                      <div className="p-4 border-t border-gray-200/50 dark:border-gray-700/50">
                                          <div className="grid grid-cols-3 gap-2">
                                              {dietaryOptions.map(need => (
                                                  <button 
                                                      key={need} 
                                                      onClick={() => onHouseholdDietaryToggle(memberIndex, need)} 
                                                      className={`p-3 rounded-xl text-sm font-medium transition-all duration-200 ${member.needs.includes(need) ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-lg` : theme === 'light' ? 'bg-white/50' : 'bg-gray-700/50'}`}
                                                  >
                                                      {need}
                                                  </button>
                                              ))}
                                          </div>
                                      </div>
                                  )}
                              </div>
                          ))}
                      </div>
                  </div>
               )}

               {/* --- STEP 7: SPECIALS --- */}
               {step === 7 && ( <div className="w-full max-w-sm space-y-4">{["Very", "Somewhat", "Not Important"].map((level) => (<button key={level} onClick={() => onChange("specials_importance", level)} className={`w-full p-4 rounded-2xl text-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.specials_importance === level ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{level}</button>))}</div>)}
               
               {/* --- STEP 8: PILLAR CHOICE --- */}
               {step === 8 && ( 
                    <div className="w-full max-w-sm space-y-4">
                        {[
                            { key: "Save", title: "Save", subtitle: "Grocery shopping tools to help you save" },
                            //{ key: "Cook", title: "Cook", subtitle: "Create meals based on your preferences" },
                            { key: "Share", title: "Share", subtitle: "Follow, Learn and Share with the best cooks out there" },
                        ].map((pillar) => (
                            <button 
                                key={pillar.key} 
                                onClick={() => onChange("pillar_choice", pillar.key)} 
                                className={`w-full p-4 rounded-2xl text-left transition-all duration-300 transform hover:scale-105 shadow-xl ${
                                    formData.pillar_choice === pillar.key 
                                        ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` 
                                        : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'
                                }`}
                            >
                                <p className="font-bold text-lg">{pillar.title}</p>
                                <p className="text-sm opacity-80">{pillar.subtitle}</p>
                            </button>
                        ))}
                    </div>
               )}
              </div> {/* Closes the steps wrapper */}
            </div> {/* Closes the main content scrollable area */}

            {/* 3. FOOTER (Continue Button) - MOVED TO CORRECT POSITION */}
            <div className="flex-shrink-0 px-6 pb-8 pt-4">
              <button onClick={step === TOTAL_STEPS ? onSubmit : onNext} disabled={!isStepComplete(step) || isLoading} className={`w-full p-4 rounded-2xl text-lg font-bold transition-all duration-300 transform hover:scale-105 shadow-2xl flex items-center justify-center gap-3 ${(isStepComplete(step) && !isLoading) ? `bg-gradient-to-r ${currentStep.gradient} hover:shadow-3xl text-white` : 'bg-white/50 text-gray-800/60 cursor-not-allowed'}`}>
                {isLoading && step === TOTAL_STEPS ? (
                  <><Loader2 className="w-6 h-6 animate-spin" /> Saving...</>
                ) : step === TOTAL_STEPS ? (
                  <><span className="text-xl">🎉</span>Complete Setup<CheckCircle className="w-6 h-6" /></>
                ) : (
                  <>Continue<ChevronRight className="w-6 h-6" /></>
                )}
              </button>
            </div>
            
          </div> {/* Closes the main h-dvh container */}
        </div> // Closes the root fixed inset-0 wrapper
    );
};

export default function GroceryOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0); // Start at step 0 for the welcome screen
  const [userName, setUserName] = useState('');
  const [theme, setTheme] = useState("light");
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const isMobileApp = useIsMobileApp();
  
  // --- UPDATED STATE ---
  const [suburbResults, setSuburbResults] = useState<Suburb[]>([]);
  const [selectedSuburb, setSelectedSuburb] = useState<Suburb | null>(null); // Store the selected suburb object
  const [selectedCoords, setSelectedCoords] = useState<{lat: number, lon: number} | null>(null);
  const [nearbyStores, setNearbyStores] = useState<StoreLocation[]>([]);
  const [selectedStoreObjects, setSelectedStoreObjects] = useState<StoreLocation[]>([]); // Store the selected store objects

  const getDistanceInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  const handleSuburbSelect = (suburb: Suburb) => {
    // Save the full object
    setSelectedSuburb(suburb);
    // Save the coordinates for the next step
    setSelectedCoords({ lat: suburb.lat, lon: suburb.long });
    // Save the display string for the form
    handleChange("location", `${suburb.locality}, ${suburb.state} ${suburb.postcode}`);
    
    setSuburbResults([]);
    setNearbyStores([]); // Clear old stores
    nextStep();
  };

  const [formData, setFormData] = useState<FormData>({
    user_nickname: '',
    location: '',
    household_ages: { count: 0, ages: [] },
    usual_shops: [], // This will now store ["Woolworths"], ["Coles"], ["Other"]
    household_dietary_needs: [],
    specials_importance: '',
    food_waste_frequency: '',
    pillar_choice: '',
  });

  // --- REMOVED: useEffect for loading allStores (woolworths.json/coles.json) ---

  // useEffect for Suburb Search (Step 4)
  useEffect(() => {
    if (step !== 4) {
      setSuburbResults([]);
      return;
    }
    const searchTerm = formData.location.trim();
    if (searchTerm.length < 3) {
      setSuburbResults([]);
      return;
    }
    const fetchSuburbs = async () => {
      const { data, error } = await supabase.rpc('fuzzy_search_suburbs', { 
          search_term: searchTerm
      });
      if (error) {
          console.error('RPC Error:', error);
          setSuburbResults([]);
      } else {
          setSuburbResults(data || []); 
      }
    };
    const timer = setTimeout(() => {
        fetchSuburbs();
    }, 300); 
    return () => clearTimeout(timer);
  }, [formData.location, step, supabase]);

  // useEffect for finding closest stores (Step 5)
  useEffect(() => {
    if (selectedCoords && step === 5) {
      const fetchClosestStores = async () => {
        const { data, error } = await supabase.rpc('find_closest_stores_by_suburb_name', { 
            user_lat: selectedCoords.lat,
            user_lon: selectedCoords.lon
        });

        if (error) {
            console.error('Error finding closest stores:', error);
            setNearbyStores([]);
        } else {
            const formattedStores = data.map((store: any) => ({
                id: store.store_row_id,
                name: store.store_name,
                store_id: store.store_type_id,
                address: store.address,
                region: '',
                distance: store.distance_meters,
            }));
            setNearbyStores(formattedStores);
        }
      };
      fetchClosestStores();
    }
  }, [selectedCoords, step, supabase]);
  
  
  useEffect(() => {
    if (step > 0) {
        setProgress(Math.round(((step -1) / 7) * 100));
    } else {
        setProgress(0);
    }
  }, [step]);

  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "light";
    setTheme(storedTheme);
    document.documentElement.classList.toggle('dark', storedTheme === 'dark');
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const handleChange = useCallback((key: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  }, []);
  
useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/auth/login');
        return;
      }
      
      // --- ADDED: Check for name from OAuth (Apple, Google, etc.) ---
      const providerName = session.user.user_metadata?.full_name;
      if (providerName) {
        // Automatically fill the form data with the provider name
        handleChange("user_nickname", providerName); 
      }
      // --- END ADDED ---

      const { data: userProfile } = await supabase.from('users').select('onboarding_complete, user_nickname').eq('user_id', session.user.id).single();
      
      if (userProfile?.onboarding_complete) {
        router.replace('/smart_groceries');
        return;
      }

      // --- UPDATED: Prioritize provider name for the welcome message ---
      if (providerName) {
        setUserName(providerName);
      } else if (userProfile?.user_nickname) {
        setUserName(userProfile.user_nickname);
      } else if (session.user.email) {
        const namePart = session.user.email.split('@')[0];
        setUserName(namePart.charAt(0).toUpperCase() + namePart.slice(1));
      }
      // --- END UPDATED ---
    }
    checkSession();
  }, [router, handleChange]);



  // --- NEW: Function to handle multi-select store logic ---
  const handleUsualStoreToggle = useCallback((store: StoreLocation | string) => {
    let newSelectedStores: StoreLocation[] = [];
    let newShopBrands: string[] = [];

    if (store === 'None of these shops') {
        // Toggle 'None' exclusively
        const isNoneSelected = selectedStoreObjects.length === 0 && formData.usual_shops.includes('Other');
        if (isNoneSelected) {
            newSelectedStores = [];
            newShopBrands = [];
        } else {
            newSelectedStores = []; // Clear any selected stores
            newShopBrands = ['Other'];
        }
    } else if (typeof store === 'object') {
        // Handle a store object toggle
        const storeExists = selectedStoreObjects.some(s => s.id === store.id);
        
        if (storeExists) {
            // Remove the store
            newSelectedStores = selectedStoreObjects.filter(s => s.id !== store.id);
        } else {
            // Add the store
            newSelectedStores = [...selectedStoreObjects, store];
        }

        // Now, derive the brands from the new list of store objects
        const brands = new Set<string>();
        newSelectedStores.forEach(s => {
            if (s.store_id === 6) brands.add('Woolworths');
            if (s.store_id === 7) brands.add('Coles');
        });
        
        const brandArray = Array.from(brands);
        if (brandArray.length === 2) {
            newShopBrands = ['Both', 'Woolworths', 'Coles']; // Store all 3 as per old logic
        } else {
            newShopBrands = brandArray;
        }
    }

    setSelectedStoreObjects(newSelectedStores);
    setFormData(prev => ({ ...prev, usual_shops: newShopBrands }));
  }, [selectedStoreObjects, formData.usual_shops]);


  // --- UPDATED: isStepComplete for 7-step flow ---
const isStepComplete = useCallback((stepNum: number): boolean => {
    switch (stepNum) {
      case 1: return formData.user_nickname.trim() !== '';
      case 2: return formData.household_ages.count > 0;
      case 3: return formData.household_ages.ages.every(age => age.trim() !== '' && !isNaN(Number(age)) && Number(age) > 0);
      case 4: return formData.location.trim().length > 2 && selectedSuburb !== null; // Step 4 is suburb
      case 5: return formData.usual_shops.length > 0 || selectedStoreObjects.length > 0; // Step 5 is stores
      case 6: return true; // Step 6 is dietary
      
      // --- THIS LOGIC WAS SWAPPED ---
      case 7: return formData.specials_importance !== ''; // Step 7 is specials
      case 8: return formData.pillar_choice !== ''; // Step 8 is pillar
      
      default: return false;
    }
  }, [formData, selectedSuburb, selectedStoreObjects]);

  const nextStep = useCallback(() => {
    setStep(prev => Math.min(prev + 1, 8));
  }, []);

  const prevStep = useCallback(() => {
    setStep(prev => Math.max(prev - 1, 1));
  }, []);

  const handleHouseholdSelection = useCallback((count: number) => {
    setFormData(prev => ({ 
      ...prev, 
      household_ages: { count, ages: new Array(count).fill("") },
      household_dietary_needs: new Array(count).fill(0).map(() => ({ needs: [] }))
    }));
    nextStep();
  }, [nextStep]);

  const handleHouseholdAgeUpdate = useCallback((index: number, age: string) => {
    setFormData(prev => ({ 
        ...prev, 
        household_ages: { 
            ...prev.household_ages, 
            ages: prev.household_ages.ages.map((a, i) => (i === index ? age : a)) 
        } 
    }));
  }, []);
  
  const handleHouseholdDietaryToggle = useCallback((memberIndex: number, need: string) => {
    setFormData(prev => {
        const newHouseholdNeeds = [...prev.household_dietary_needs];
        const currentNeeds = newHouseholdNeeds[memberIndex].needs;
        let newNeeds: string[];

        if (need === 'None') {
            newNeeds = currentNeeds.includes('None') ? [] : ['None'];
        } else {
            let updatedNeeds = currentNeeds.filter(n => n !== 'None');
            if (updatedNeeds.includes(need)) {
                updatedNeeds = updatedNeeds.filter(n => n !== need);
            } else {
                updatedNeeds.push(need);
            }
            newNeeds = updatedNeeds;
        }

        newHouseholdNeeds[memberIndex] = { needs: newNeeds };
        return { ...prev, household_dietary_needs: newHouseholdNeeds };
    });
  }, []);

  const applyDietaryToAll = useCallback((need: string) => {
    setFormData(prev => {
        if (need === 'None') {
            const allCurrentlyHaveNone = prev.household_dietary_needs.every(m => m.needs.length === 1 && m.needs[0] === 'None');
            const newHouseholdNeeds = prev.household_dietary_needs.map(() => ({
                needs: allCurrentlyHaveNone ? [] : ['None']
            }));
            return { ...prev, household_dietary_needs: newHouseholdNeeds };
        }
        
        const allHaveIt = prev.household_dietary_needs.every(m => m.needs.includes(need));
        const newHouseholdNeeds = prev.household_dietary_needs.map(member => {
            let newNeeds = member.needs.filter(n => n !== 'None'); 
            if (allHaveIt) {
                newNeeds = newNeeds.filter(n => n !== need);
            } else if (!newNeeds.includes(need)) {
                newNeeds.push(need);
            }
            return { needs: newNeeds };
        });
        return { ...prev, household_dietary_needs: newHouseholdNeeds };
    });
  }, []);

  // --- UPDATED: handleSubmit to save all new data ---
  const handleSubmit = useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Your session has expired. Please log in again.");
      }
      
      const userId = session.user.id;
      const now = new Date();
      const trialEndDate = new Date(now.setDate(now.getDate() + 14));
      
      const allNeeds = formData.household_dietary_needs.flatMap(member => member.needs);
      const combinedDietaryNeeds = [...new Set(allNeeds)].filter(need => need !== 'None');

      // 1. Prepare data for 'users' table update
      const onboardingData = {
        user_id: userId,
        onboarding_complete: true,
        user_nickname: formData.user_nickname,
        location: formData.location, // The display string
        suburb: selectedSuburb ? { // The new JSONB object
            name: selectedSuburb.locality,
            postcode: selectedSuburb.postcode,
            state: selectedSuburb.state,
            lat: selectedSuburb.lat,
            long: selectedSuburb.long
        } : null,
        household: formData.household_ages,
        usual_shops: formData.usual_shops, // The cleaned array of brands
        household_dietary_needs: formData.household_dietary_needs,
        dietary_needs: combinedDietaryNeeds,
        specials_importance: formData.specials_importance,
        pillar_choice: formData.pillar_choice,
        trial_ends_at: trialEndDate.toISOString(),
        subscription_status: 'trialing',
      };

      // 2. Upsert data into 'users' table
      const { error: userError } = await supabase.from('users').upsert(onboardingData, { onConflict: 'user_id' });
      if (userError) {
        throw new Error(`Supabase user update error: ${userError.message}`);
      }
      
      // 3. Prepare data for 'shop_location' table insert
      if (selectedStoreObjects.length > 0) {
        const newShopLocations = selectedStoreObjects.map(store => ({
            user_id: userId,
            store_id: store.id // 'id' from StoreLocation is the store's primary key
        }));
        
        // 4. Insert into 'shop_location' table
        // We use 'upsert' with 'ignoreDuplicates: true' just in case
        const { error: shopError } = await supabase.from('shop_location').upsert(
            newShopLocations,
            { onConflict: 'user_id, store_id', ignoreDuplicates: true }
        );
        
        if (shopError) {
            // Note: We don't throw an error here, just log it.
            // The main onboarding is complete, saving shops is secondary.
            console.error('Failed to save shop locations:', shopError.message);
        }
      }
      
      // 5. Award points and redirect
      await awardPoints(supabase, 100, "Completed onboarding profile");
      router.replace('/verifying-setup');
      
    } catch (error: any) {
      console.error('[ERROR] Onboarding submission failed:', error);
      alert(`There was a problem saving your profile: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, formData, router, supabase, selectedSuburb, selectedStoreObjects]); // Added new dependencies

useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (step > 0 && event.key === 'Enter' && isStepComplete(step) && !isLoading) {
        if (step === 8) { // <-- Change 7 to 8
          handleSubmit();
        } else {
          nextStep();
        }
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [step, isLoading, isStepComplete, nextStep, handleSubmit]);

const handleStartOnboarding = () => {
    // Check if the user_nickname is already filled (from our updated useEffect)
    if (formData.user_nickname.trim() !== '') {
      // Name exists! Skip step 1 and go directly to step 2.
      setStep(2);
    } else {
      // No name found (e.g., email/password user), start at step 1.
      setStep(1);
    }
  };
  
  
return (
    <>
      {step === 0 ? (
          // --- UPDATED: Use the new handler function for the onStart prop ---
          <WelcomeScreen onStart={handleStartOnboarding} userName={userName} />
      ) : (
        <MobileOnboardingScreen
            step={step}
            theme={theme}
            formData={formData}
            onNext={nextStep}
            onPrev={prevStep}
            onSubmit={handleSubmit}
            onChange={handleChange}
            onHouseholdSelection={handleHouseholdSelection}
            onHouseholdAgeUpdate={handleHouseholdAgeUpdate}
            isStepComplete={isStepComplete}
            isLoading={isLoading}
            progress={progress}
            pointsEarned={Math.round((progress / 100) * 50)}
            nearbyStores={nearbyStores}
            onHouseholdDietaryToggle={handleHouseholdDietaryToggle}
            applyDietaryToAll={applyDietaryToAll}
            suburbResults={suburbResults}
            onSuburbSelect={handleSuburbSelect}
            onStoreToggle={handleUsualStoreToggle}
            selectedStoreObjects={selectedStoreObjects}
        />
      )}
    </>
  );
}