"use client";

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
        matrix[j - 1][i] + 1,      // deletion
        matrix[j][i - 1] + 1,      // insertion
        matrix[j - 1][i - 1] + cost // substitution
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
    Trash2, 
    Sparkles, 
    Store,
    ChevronLeft, 
    ChevronRight,
    Loader2,
    Search,
    ArrowRight
} from "lucide-react";

import { supabase } from '@/lib/supabaseClient';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { awardPoints } from "@/lib/points";
import AnimatedLogo from "@/components/AnimatedLogo";

interface StoreLocation {
  id: number;
  name: string;
  address: string;
  region: string;
  store_id: number; // 6 for Woolworths, 7 for Coles
}

interface FormData {
    user_nickname: string;
    location: string;
    household_ages: { count: number; ages: string[] };
    usual_shops: string[];
    primary_store: StoreLocation | null;
    household_dietary_needs: { needs: string[] }[];
    specials_importance: string;
    food_waste_frequency: string; // Still exists in FormData but won't be collected
}

interface MobileOnboardingScreenProps {
  step: number;
  theme: string;
  formData: FormData;
  onNext: () => void;
  onPrev: () => void;
  onSubmit: () => Promise<void>;
  onChange: (key: keyof FormData, value: any) => void;
  onMultiSelectToggle: (key: 'usual_shops', value: string) => void;
  onHouseholdSelection: (count: number) => void;
  onHouseholdAgeUpdate: (index: number, age: string) => void;
  isStepComplete: (stepNum: number) => boolean;
  isLoading: boolean;
  progress: number;
  pointsEarned: number;
  nearbyStores: StoreLocation[];
  onStoreSelect: (store: StoreLocation) => void;
  onHouseholdDietaryToggle: (memberIndex: number, need: string) => void;
  applyDietaryToAll: (need: string) => void;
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

            {/* START: Updated Founder Welcome Message */}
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
            {/* END: Updated Founder Welcome Message */}
            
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
  step, theme, formData, onNext, onPrev, onSubmit, onChange, onMultiSelectToggle,
  onHouseholdSelection, onHouseholdAgeUpdate,
  isStepComplete, isLoading, progress, pointsEarned,
  nearbyStores, onStoreSelect, onHouseholdDietaryToggle, applyDietaryToAll
}) => {
    const [openAccordion, setOpenAccordion] = useState<number | null>(null);
    
    const toggleAccordion = (index: number) => {
        setOpenAccordion(openAccordion === index ? null : index);
    };

    const TOTAL_STEPS = 8; // UPDATED to 8
    const stepConfig: { [key: number]: any } = {
        1: { icon: Sparkles, gradient: 'from-purple-500 via-pink-500 to-red-500', title: "What should we call you?", subtitle: "Let's personalize your experience", emoji: "👋" },
        2: { icon: Users, gradient: 'from-orange-500 via-amber-500 to-yellow-500', title: "How many people live in your home?", subtitle: "We'll tailor recommendations for your household", emoji: "👨‍👩‍👧‍👦" },
        3: { icon: Users, gradient: 'from-blue-500 via-indigo-500 to-purple-500', title: "Tell us about your household", subtitle: "Ages help us suggest appropriate products", emoji: "🎂" },
        4: { icon: ShoppingBag, gradient: 'from-cyan-500 via-blue-500 to-indigo-500', title: "Where do you usually shop?", subtitle: "We'll focus on your favorite stores", emoji: "🛒" },
        5: { icon: MapPin, gradient: 'from-emerald-500 via-teal-500 to-blue-500', title: "Where's your go-to store?", subtitle: "Enter the suburbs name of your primary grocery store.", emoji: "📍" },
        6: { icon: Store, gradient: 'from-lime-500 via-green-500 to-emerald-500', title: "Select your primary store", subtitle: "This helps us check stock and specials accurately", emoji: "🏪" },
        7: { icon: Heart, gradient: 'from-rose-500 via-pink-500 to-fuchsia-500', title: "Any dietary requirements?", subtitle: "Select requirements for each household member", emoji: "🥗" },
        8: { icon: Star, gradient: 'from-yellow-500 via-orange-500 to-red-500', title: "How important are specials?", subtitle: "Help us prioritize deals for you", emoji: "⭐" },
        // Step 9 is now removed and Step 8 is the final step for this component.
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
          <div className="relative z-10 flex flex-col h-dvh">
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
            <div className="flex-1 flex flex-col justify-center px-6 pb-6 overflow-y-auto">
              <div className="text-center mb-8">
                <div className="relative inline-block mb-4">
                  <div className={`w-20 h-20 rounded-full bg-gradient-to-r ${currentStep.gradient} shadow-2xl flex items-center justify-center mb-4 animate-pulse`}>
                    <span className="text-4xl">{currentStep.emoji}</span>
                  </div>
                </div>
                <h1 className={`text-2xl font-bold mb-3 text-white drop-shadow-md`}>{currentStep.title}</h1>
                <p className={`text-base text-white/90 drop-shadow-sm`}>{currentStep.subtitle}</p>
              </div>
              <div className={`flex-1 flex justify-center ${step !== 6 && step !== 7 ? 'items-center' : ''}`}>
                 {step === 1 && ( <div className="w-full max-w-sm"><input type="text" placeholder="Enter your preferred name" value={formData.user_nickname} onChange={(e) => onChange("user_nickname", e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`} autoFocus/></div>)}
                 {step === 2 && ( <div className="grid grid-cols-4 gap-4 w-full max-w-xs">{[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (<button key={count} onClick={() => onHouseholdSelection(count)} className={`aspect-square rounded-2xl text-2xl font-bold transition-all duration-300 transform hover:scale-110 shadow-xl ${formData.household_ages.count === count ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-110` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{count}</button>))}</div>)}
                 {step === 3 && ( <div className="w-full max-w-sm space-y-4">{formData.household_ages.ages.map((_, index: number) => (<div key={index} className="relative"><input type="number" placeholder={`Person ${index + 1} Age`} value={formData.household_ages.ages[index]} onChange={(e) => onHouseholdAgeUpdate(index, e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}/><div className={`absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-r ${currentStep.gradient} text-white text-sm font-bold rounded-full flex items-center justify-center shadow-lg`}>{index+1}</div></div>))}</div>)}
                 {step === 4 && ( <div className="grid grid-cols-2 gap-4 w-full max-w-sm">{["Woolworths", "Coles", "Both", "Other"].map((shop) => (<button key={shop} onClick={() => onMultiSelectToggle('usual_shops', shop)} className={`p-4 rounded-2xl text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.usual_shops.includes(shop) ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{shop}</button>))}</div>)}
                 {step === 5 && ( <div className="w-full max-w-sm"><input type="text" placeholder="e.g., Richmond" value={formData.location} onChange={(e) => onChange("location", e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`} autoFocus/></div>)}
                 {step === 6 && (
                    <div className="w-full max-w-md h-full max-h-[450px] flex flex-col">
                        {nearbyStores.length > 0 ? (
                            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                                {nearbyStores.map((store: StoreLocation) => (
                                    <button key={store.id} onClick={() => onStoreSelect(store)} className={`w-full p-4 text-left rounded-2xl transition-all duration-300 transform hover:scale-100 shadow-xl ${formData.primary_store?.id === store.id ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-95` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>
                                        <p className="font-bold">{store.name}</p>
                                        <p className="text-sm opacity-80">{store.address}</p>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center p-8 rounded-2xl bg-white/50 dark:bg-gray-800/50 flex flex-col items-center">
                                <Search className="w-12 h-12 mx-auto text-white/80 mb-4" />
                                <p className="font-bold text-white text-lg">No Stores Found in "{formData.location}"</p>
                                <p className="text-sm text-white/80 mt-2 mb-6 max-w-xs">
                                    Please check the spelling or try entering the suburb where your preferred store is located.
                                </p>
                                <button
                                    onClick={onPrev}
                                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/80 text-gray-700 hover:bg-white backdrop-blur-sm shadow-lg transition-all duration-300 transform hover:scale-105"
                                >
                                    <ChevronLeft className="w-5 h-5" />
                                    <span>Try a different suburb</span>
                                </button>
                            </div>
                        )}
                    </div>
                 )}
               {step === 7 && (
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
                 {step === 8 && ( <div className="w-full max-w-sm space-y-4">{["Very", "Somewhat", "Not Important"].map((level) => (<button key={level} onClick={() => onChange("specials_importance", level)} className={`w-full p-4 rounded-2xl text-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.specials_importance === level ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{level}</button>))}</div>)}
              </div>
            </div>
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
          </div>
        </div>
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
  const [allStores, setAllStores] = useState<StoreLocation[]>([]);
  const [nearbyStores, setNearbyStores] = useState<StoreLocation[]>([]);
  const [formData, setFormData] = useState<FormData>({
    user_nickname: '',
    location: '',
    household_ages: { count: 0, ages: [] },
    usual_shops: [],
    primary_store: null,
    household_dietary_needs: [],
    specials_importance: '',
    food_waste_frequency: '',
  });

  useEffect(() => {
    Promise.all([
      fetch('/woolworths.json').then(res => res.json()),
      fetch('/coles.json').then(res => res.json())
    ])
    .then(([wooliesData, colesData]) => {
      setAllStores([...wooliesData, ...colesData]);
    })
    .catch(err => console.error("Failed to load store JSON files", err));
  }, []);

useEffect(() => {
    // We'll search from 3 characters onwards
    if (formData.location.trim().length < 3 || allStores.length === 0) {
      setNearbyStores([]);
      return;
    }

    const searchTerm = formData.location.toLowerCase().trim();
    const userShops = formData.usual_shops;
    
    // Max distance for fuzzy matches (e.g., "Richmnod" vs "Richmond")
    const maxFuzzyDistance = 2; 

    const scoredStores = allStores.map(store => {
      // 1. Filter by selected retailer (same as before)
      const isWoolies = store.store_id === 6;
      const isColes = store.store_id === 7;
      let retailerMatch = false;
      if (userShops.includes("Both")) retailerMatch = isWoolies || isColes;
      else if (userShops.includes("Woolworths")) retailerMatch = isWoolies;
      else if (userShops.includes("Coles")) retailerMatch = isColes;
      
      if (!retailerMatch) return { store, score: 0 };

      // 2. Score the match (Postcode logic removed)
      const storeName = store.name.toLowerCase();
      const storeAddress = store.address.toLowerCase();
      const storeRegion = store.region.toLowerCase();
      let score = 0;

      // Highest score for exact suburb (region) match
      if (storeRegion.includes(searchTerm)) {
        score = 10;
      }
      // High score for exact store name match
      else if (storeName.includes(searchTerm)) {
        score = 8;
      }
      // Medium score for address line match (still helpful for general city names)
      else if (storeAddress.includes(searchTerm)) {
        score = 5;
      }

      // Low score for fuzzy matches (typos)
      // Check fuzzy match against the suburb/region
      if (score === 0 && getLevenshteinDistance(searchTerm, storeRegion) <= maxFuzzyDistance) {
        score = 2;
      }
      // Check fuzzy match against store name
      if (score === 0 && getLevenshteinDistance(searchTerm, storeName) <= maxFuzzyDistance) {
        score = 1;
      }
      
      return { store, score };
    })
    .filter(item => item.score > 0) // Remove all non-matches
    .sort((a, b) => b.score - a.score) // Sort by best score
    .map(item => item.store); // Return just the store objects

    setNearbyStores(scoredStores);

  }, [formData.location, formData.usual_shops, allStores]);

  
  useEffect(() => {
    // Progress calculation is now based on 8 steps (1 through 8)
    if (step > 0) {
        setProgress(Math.round(((step -1) / 8) * 100));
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

useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/auth/login');
        return;
      }
      
      const { data: userProfile } = await supabase.from('users').select('onboarding_complete, user_nickname').eq('user_id', session.user.id).single();
      
      if (userProfile?.onboarding_complete) {
        router.replace('/smart_groceries');
        return;
      }

      if (userProfile?.user_nickname) {
        setUserName(userProfile.user_nickname);
      } else if (session.user.email) {
        const namePart = session.user.email.split('@')[0];
        setUserName(namePart.charAt(0).toUpperCase() + namePart.slice(1));
      }
    }
  checkSession();
  }, []);

  const handleChange = useCallback((key: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleMultiSelectToggle = useCallback((key: 'usual_shops', value: string) => {
    setFormData(prev => {
        const currentValues = prev[key];
        let newValues = currentValues.includes(value) 
            ? currentValues.filter(v => v !== value) 
            : [...currentValues, value];

        if (key === 'usual_shops') {
            if (value === 'Both') {
                newValues = ['Both', 'Woolworths', 'Coles'];
            } else if (value === 'Other') {
                newValues = ['Other'];
            } else if (value === 'Woolworths' || value === 'Coles') {
                newValues = newValues.filter(v => v !== 'Both' && v !== 'Other');
                if (newValues.includes('Woolworths') && newValues.includes('Coles')) {
                    newValues = ['Both', 'Woolworths', 'Coles'];
                }
            }
        }
        return { ...prev, [key]: newValues };
    });
  }, []);

  const isStepComplete = useCallback((stepNum: number): boolean => {
    switch (stepNum) {
      case 1: return formData.user_nickname.trim() !== '';
      case 2: return formData.household_ages.count > 0;
      case 3: return formData.household_ages.ages.every(age => age.trim() !== '' && !isNaN(Number(age)) && Number(age) > 0);
      case 4: return formData.usual_shops.length > 0;
      case 5: return formData.location.trim().length > 2;
      case 6: 
        if (!formData.usual_shops.some(s => ['Woolworths', 'Coles', 'Both'].includes(s))) return true;
        return formData.primary_store !== null;
      case 7: return true;
      case 8: return formData.specials_importance !== ''; // Step 8 is now the final step
      default: return false;
    }
  }, [formData]);

  const nextStep = useCallback(() => {
    setStep(prev => {
        let next = prev + 1;
        // Skip Step 6 (Store Selection) if user only selected 'Other'
        if (prev === 5 && !formData.usual_shops.some(s => ['Woolworths', 'Coles', 'Both'].includes(s))) {
            next = 7;
        }
        // Max step is now 8
        return Math.min(next, 8); 
    });
  }, [formData.usual_shops]);

  const prevStep = useCallback(() => {
    setStep(prev => {
        let previous = prev - 1;
        // Adjust back step if they skipped 6
        if (prev === 7 && !formData.usual_shops.some(s => ['Woolworths', 'Coles', 'Both'].includes(s))) {
            previous = 5;
        }
        return Math.max(previous, 1);
    });
  }, [formData.usual_shops]);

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

  const handleStoreSelect = useCallback((store: StoreLocation) => {
    setFormData(prev => ({ ...prev, primary_store: store }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const now = new Date();
      const trialEndDate = new Date(now.setDate(now.getDate() + 14));
      
      const allNeeds = formData.household_dietary_needs.flatMap(member => member.needs);
      const combinedDietaryNeeds = [...new Set(allNeeds)].filter(need => need !== 'None');

      const onboardingData = {
        user_id: session.user.id,
        onboarding_complete: true,
        user_nickname: formData.user_nickname,
        location: formData.location,
        household: formData.household_ages,
        usual_shops: formData.usual_shops,
        primary_store: formData.primary_store,
        household_dietary_needs: formData.household_dietary_needs,
        dietary_needs: combinedDietaryNeeds,
        specials_importance: formData.specials_importance,
        // food_waste_frequency: formData.food_waste_frequency, // Removed from collection, but leave the field if the DB expects it. Set to a default/empty string if needed.
        trial_ends_at: trialEndDate.toISOString(),
        subscription_status: 'trialing',
      };

      const { error } = await supabase.from('users').upsert(onboardingData, { onConflict: 'user_id' });
      if (error) {
        throw new Error(`Supabase error: ${error.message}`);
      }
      
      await awardPoints(supabase, 100, "Completed onboarding profile");

      router.replace('/verifying-setup');
      
    } catch (error: any) {
      console.error('[ERROR] Onboarding submission failed:', error);
      alert(`There was a problem saving your profile: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, formData, isMobileApp, router]);
  
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      // TOTAL_STEPS is now 8
      if (step > 0 && event.key === 'Enter' && isStepComplete(step) && !isLoading) {
        if (step === 8) {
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

  return (
    <>

      {step === 0 ? (
          <WelcomeScreen onStart={() => setStep(1)} userName={userName} />
      ) : (
        <MobileOnboardingScreen
            step={step}
            theme={theme}
            formData={formData}
            onNext={nextStep}
            onPrev={prevStep}
            onSubmit={handleSubmit}
            onChange={handleChange}
            onMultiSelectToggle={handleMultiSelectToggle}
            onHouseholdSelection={handleHouseholdSelection}
            onHouseholdAgeUpdate={handleHouseholdAgeUpdate}
            isStepComplete={isStepComplete}
            isLoading={isLoading}
            progress={progress}
            pointsEarned={Math.round((progress / 100) * 50)}
            nearbyStores={nearbyStores}
            onStoreSelect={handleStoreSelect}
            onHouseholdDietaryToggle={handleHouseholdDietaryToggle}
            applyDietaryToAll={applyDietaryToAll}
        />
      )}
    </>
  );
}