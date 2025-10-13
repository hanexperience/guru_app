// FILE: page.tsx

"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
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
    Search
} from "lucide-react";
import { supabase } from '@/lib/supabaseClient';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { awardPoints } from "@/lib/points";

interface StoreLocation {
  id: number;
  name: string;
  address: string;
  region: string;
  store_id: number; // 6 for Woolworths, 7 for Coles
}

const MobileOnboardingScreen = ({ 
  step, theme, formData, onNext, onPrev, onSubmit, onChange, onMultiSelectToggle,
  onHouseholdSelection, onHouseholdAgeUpdate,
  isStepComplete, isLoading, progress, pointsEarned,
  nearbyStores, onStoreSelect, onHouseholdDietaryToggle, applyDietaryToAll
}) => {
    const [openAccordion, setOpenAccordion] = useState<number | null>(null);
    
    const toggleAccordion = (index: number) => {
        setOpenAccordion(openAccordion === index ? null : index);
    };

    const TOTAL_STEPS = 9;
    const stepConfig = {
        1: { icon: Sparkles, gradient: 'from-purple-500 via-pink-500 to-red-500', bgGradient: 'from-purple-50 via-pink-50 to-red-50', darkBgGradient: 'from-purple-900 via-pink-900 to-red-900', title: "What should we call you?", subtitle: "Let's personalize your experience", emoji: "👋" },
        2: { icon: Users, gradient: 'from-orange-500 via-amber-500 to-yellow-500', bgGradient: 'from-orange-50 via-amber-50 to-yellow-50', darkBgGradient: 'from-orange-900 via-amber-900 to-yellow-900', title: "How many people live in your home?", subtitle: "We'll tailor recommendations for your household", emoji: "👨‍👩‍👧‍👦" },
        3: { icon: Users, gradient: 'from-blue-500 via-indigo-500 to-purple-500', bgGradient: 'from-blue-50 via-indigo-50 to-purple-50', darkBgGradient: 'from-blue-900 via-indigo-900 to-purple-900', title: "Tell us about your household", subtitle: "Ages help us suggest appropriate products", emoji: "🎂" },
        4: { icon: ShoppingBag, gradient: 'from-cyan-500 via-blue-500 to-indigo-500', bgGradient: 'from-cyan-50 via-blue-50 to-indigo-50', darkBgGradient: 'from-cyan-900 via-blue-900 to-indigo-900', title: "Where do you usually shop?", subtitle: "We'll focus on your favorite stores", emoji: "🛒" },
        5: { icon: MapPin, gradient: 'from-emerald-500 via-teal-500 to-blue-500', bgGradient: 'from-emerald-50 via-teal-50 to-blue-50', darkBgGradient: 'from-emerald-900 via-teal-900 to-blue-900', title: "What's your store's suburb?", subtitle: "Enter the suburb to find nearby stores", emoji: "📍" },
        6: { icon: Store, gradient: 'from-lime-500 via-green-500 to-emerald-500', bgGradient: 'from-lime-50 via-green-50 to-emerald-50', darkBgGradient: 'from-lime-900 via-green-900 to-emerald-900', title: "Select your primary store", subtitle: "This helps us check stock and specials accurately", emoji: "🏪" },
        7: { icon: Heart, gradient: 'from-rose-500 via-pink-500 to-fuchsia-500', bgGradient: 'from-rose-50 via-pink-50 to-fuchsia-50', darkBgGradient: 'from-rose-900 via-pink-900 to-fuchsia-900', title: "Any dietary requirements?", subtitle: "Select requirements for each household member", emoji: "🥗" },
        8: { icon: Star, gradient: 'from-yellow-500 via-orange-500 to-red-500', bgGradient: 'from-yellow-50 via-orange-50 to-red-50', darkBgGradient: 'from-yellow-900 via-orange-900 to-red-900', title: "How important are specials?", subtitle: "Help us prioritize deals for you", emoji: "⭐" },
        9: { icon: Trash2, gradient: 'from-green-500 via-emerald-500 to-teal-500', bgGradient: 'from-green-50 via-emerald-50 to-teal-50', darkBgGradient: 'from-green-900 via-emerald-900 to-teal-900', title: "Food waste frequency?", subtitle: "Let's help reduce waste together", emoji: "♻️" }
    };
    const currentStep = stepConfig[step];

    const dietaryOptions = ["None", "Vegetarian", "Vegan", "FODMAP", "Gluten-Free", "Dairy-Free"];

    return (
        <div className={`fixed inset-0 z-50 bg-gradient-to-br ${theme === 'light' ? currentStep.bgGradient : currentStep.darkBgGradient} overflow-auto`}>
          <div className="absolute inset-0 overflow-hidden">
            <div className={`absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br ${currentStep.gradient} rounded-full opacity-20 animate-pulse`}></div>
            <div className={`absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br ${currentStep.gradient} rounded-full opacity-20 animate-pulse delay-1000`}></div>
          </div>
          <div className="relative z-10 flex flex-col min-h-screen">
            <div className="flex-shrink-0 px-6 pt-12 pb-4">
              <div className="flex items-center justify-between mb-6">
                {step > 1 && (
                  <button onClick={onPrev} disabled={isLoading} className={`p-3 rounded-full ${theme === 'light' ? 'bg-white/80 text-gray-700 hover:bg-white' : 'bg-gray-800/80 text-white hover:bg-gray-800'} backdrop-blur-sm shadow-lg transition-all duration-300 transform hover:scale-110`}>
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                )}
                <div className="flex-1 mx-4">
                  <div className={`flex items-center justify-between mb-2`}>
                    <span className={`text-sm font-medium ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>Step {step} of {TOTAL_STEPS}</span>
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${theme === 'light' ? 'bg-white/80' : 'bg-gray-800/80'} backdrop-blur-sm shadow-lg`}>
                      <span className="text-lg">🌟</span>
                      <span className={`font-bold text-sm ${theme === 'light' ? 'text-orange-600' : 'text-yellow-400'}`}>{pointsEarned}</span>
                    </div>
                  </div>
                  <div className={`w-full h-2 rounded-full ${theme === 'light' ? 'bg-white/50' : 'bg-gray-700/50'} backdrop-blur-sm`}>
                    <div className={`h-2 rounded-full bg-gradient-to-r ${currentStep.gradient} transition-all duration-700 ease-out`} style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <div className="w-12 h-12"></div>
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-center px-6 pb-6">
              <div className="text-center mb-8">
                <div className="relative inline-block mb-4">
                  <div className={`w-20 h-20 rounded-full bg-gradient-to-r ${currentStep.gradient} shadow-2xl flex items-center justify-center mb-4 animate-pulse`}>
                    <span className="text-4xl">{currentStep.emoji}</span>
                  </div>
                </div>
                <h1 className={`text-2xl font-bold mb-3 ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>{currentStep.title}</h1>
                <p className={`text-base ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>{currentStep.subtitle}</p>
              </div>
              <div className={`flex-1 flex justify-center ${step !== 6 && step !== 7 ? 'items-center' : ''}`}>
                 {step === 1 && ( <div className="w-full max-w-sm"><input type="text" placeholder="Enter your preferred name" value={formData.user_nickname} onChange={(e) => onChange("user_nickname", e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`} autoFocus/></div>)}
                 {step === 2 && ( <div className="grid grid-cols-4 gap-4 w-full max-w-xs">{[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (<button key={count} onClick={() => onHouseholdSelection(count)} className={`aspect-square rounded-2xl text-2xl font-bold transition-all duration-300 transform hover:scale-110 shadow-xl ${formData.household_ages.count === count ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-110` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{count}</button>))}</div>)}
                 {step === 3 && ( <div className="w-full max-w-sm space-y-4">{formData.household_ages.ages.map((_, index) => (<div key={index} className="relative"><input type="number" placeholder={`Person ${index + 1} Age`} value={formData.household_ages.ages[index]} onChange={(e) => onHouseholdAgeUpdate(index, e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}/><div className={`absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-r ${currentStep.gradient} text-white text-sm font-bold rounded-full flex items-center justify-center shadow-lg`}>{index+1}</div></div>))}</div>)}
                 {step === 4 && ( <div className="grid grid-cols-2 gap-4 w-full max-w-sm">{["Woolworths", "Coles", "Both", "Other"].map((shop) => (<button key={shop} onClick={() => onMultiSelectToggle('usual_shops', shop)} className={`p-4 rounded-2xl text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.usual_shops.includes(shop) ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{shop}</button>))}</div>)}
                 {step === 5 && ( <div className="w-full max-w-sm"><input type="text" placeholder="e.g., Richmond" value={formData.location} onChange={(e) => onChange("location", e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`} autoFocus/></div>)}
                 {step === 6 && (
                    <div className="w-full max-w-md h-full max-h-[450px] flex flex-col">
                        {nearbyStores.length > 0 ? (
                            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                                {nearbyStores.map(store => (
                                    <button key={store.id} onClick={() => onStoreSelect(store)} className={`w-full p-4 text-left rounded-2xl transition-all duration-300 transform hover:scale-100 shadow-xl ${formData.primary_store?.id === store.id ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-95` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>
                                        <p className="font-bold">{store.name}</p>
                                        <p className="text-sm opacity-80">{store.address}</p>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center p-8 rounded-2xl bg-white/50 dark:bg-gray-800/50">
                                <Search className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                                <p className="font-semibold">No stores found</p>
                                <p className="text-sm">Try a different suburb.</p>
                            </div>
                        )}
                    </div>
                 )}
               {step === 7 && (
                  <div className="w-full max-w-lg space-y-6 self-start pt-4">
                      <div className={`p-4 rounded-2xl ${theme === 'light' ? 'bg-white/80' : 'bg-gray-800/80'} shadow-lg`}>
                          <h3 className="font-bold text-center mb-3">Household Needs (Apply to all)</h3>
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
                          <h3 className={`font-semibold text-center text-sm ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>Customize for individuals (optional)</h3>
                          {formData.household_dietary_needs.map((member, memberIndex) => (
                              <div key={memberIndex} className={`rounded-2xl ${theme === 'light' ? 'bg-white/60' : 'bg-gray-800/60'} shadow-md overflow-hidden`}>
                                  <button onClick={() => toggleAccordion(memberIndex)} className="w-full p-3 text-left flex justify-between items-center">
                                      <span className="font-bold">Person {memberIndex + 1} (Age: {formData.household_ages.ages[memberIndex] || 'N/A'})</span>
                                      <ChevronRight className={`w-5 h-5 transition-transform duration-300 ${openAccordion === memberIndex ? 'rotate-90' : ''}`} />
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
                 {step === 9 && ( <div className="w-full max-w-sm space-y-4">{["Important", "Kind of Important", "Not Important"].map((freq) => (<button key={freq} onClick={() => onChange("food_waste_frequency", freq)} className={`w-full p-4 rounded-2xl text-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.food_waste_frequency === freq ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{freq}</button>))}</div>)}
              </div>
            </div>
            <div className="flex-shrink-0 px-6 pb-8 pt-4">
              <button onClick={step === TOTAL_STEPS ? onSubmit : onNext} disabled={!isStepComplete(step) || isLoading} className={`w-full p-4 rounded-2xl text-lg font-bold transition-all duration-300 transform hover:scale-105 shadow-2xl flex items-center justify-center gap-3 ${(isStepComplete(step) && !isLoading) ? `bg-gradient-to-r ${currentStep.gradient} hover:shadow-3xl text-white` : theme === 'light' ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}>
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
  const [step, setStep] = useState(1);
  const [theme, setTheme] = useState("light");
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const isMobileApp = useIsMobileApp();
  const [allStores, setAllStores] = useState<StoreLocation[]>([]);
  const [nearbyStores, setNearbyStores] = useState<StoreLocation[]>([]);
  const [formData, setFormData] = useState({
    user_nickname: '',
    location: '',
    household_ages: { count: 0, ages: [] as string[] },
    usual_shops: [] as string[],
    primary_store: null as StoreLocation | null,
    household_dietary_needs: [] as { needs: string[] }[],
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
    if (formData.location.trim().length > 2 && allStores.length > 0) {
      const searchTerm = formData.location.toLowerCase();
      const userShops = formData.usual_shops;
      const filtered = allStores.filter(store => {
        const isWoolies = store.store_id === 6;
        const isColes = store.store_id === 7;
        let retailerMatch = false;
        if (userShops.includes("Both")) retailerMatch = isWoolies || isColes;
        else if (userShops.includes("Woolworths")) retailerMatch = isWoolies;
        else if (userShops.includes("Coles")) retailerMatch = isColes;
        if (!retailerMatch) return false;
        return store.name.toLowerCase().includes(searchTerm) || store.address.toLowerCase().includes(searchTerm) || store.region.toLowerCase().includes(searchTerm);
      });
      setNearbyStores(filtered);
    } else {
      setNearbyStores([]);
    }
  }, [formData.location, formData.usual_shops, allStores]);

  useEffect(() => {
    setProgress(Math.round((step / 9) * 100));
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
      const { data: user } = await supabase.from('users').select('onboarding_complete').eq('user_id', session.user.id).single();
      if (user?.onboarding_complete) {
        router.replace('/dashboard');
      }
    }
    checkSession();
  }, [router]);

  const handleChange = useCallback((key: keyof typeof formData, value: any) => {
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
      case 8: return formData.specials_importance !== '';
      case 9: return formData.food_waste_frequency !== '';
      default: return false;
    }
  }, [formData]);

  const nextStep = useCallback(() => {
    setStep(prev => {
        let next = prev + 1;
        if (prev === 5 && !formData.usual_shops.some(s => ['Woolworths', 'Coles', 'Both'].includes(s))) {
            next = 7;
        }
        return Math.min(next, 9);
    });
  }, [formData.usual_shops]);

  const prevStep = useCallback(() => {
    setStep(prev => {
        let previous = prev - 1;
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
        food_waste_frequency: formData.food_waste_frequency,
        trial_ends_at: trialEndDate.toISOString(),
        // --- THIS IS THE FIX: Restore the subscription status ---
        subscription_status: 'trialing',
      };

      const { error } = await supabase.from('users').upsert(onboardingData, { onConflict: 'user_id' });
      if (error) {
        throw new Error(`Supabase error: ${error.message}`);
      }
      
      await awardPoints(supabase, 100, "Completed onboarding profile");

      if (isMobileApp) {
        router.replace('/smart_groceries');
      } else {
        router.replace('/dashboard');
      }
      
    } catch (error: any) {
      console.error('[ERROR] Onboarding submission failed:', error);
      alert(`There was a problem saving your profile: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, formData, isMobileApp, router]);
  
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && isStepComplete(step) && !isLoading) {
        if (step === 9) {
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
      <div className="fixed top-4 right-4 z-[9999]">
        <button onClick={toggleTheme} className="p-3 rounded-full bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm shadow-lg">
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>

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
        pointsEarned={Math.round(progress * 0.5)}
        nearbyStores={nearbyStores}
        onStoreSelect={handleStoreSelect}
        onHouseholdDietaryToggle={handleHouseholdDietaryToggle}
        applyDietaryToAll={applyDietaryToAll}
      />
    </>
  );
}