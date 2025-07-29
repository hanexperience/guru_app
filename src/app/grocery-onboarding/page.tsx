"use client";
import React, { useState, useEffect } from "react";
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
    ChevronLeft, 
    ChevronRight,
    Loader2
} from "lucide-react";
import { supabase } from '@/lib/supabaseClient';
import { API_URL } from '@/lib/config';

// --- UI Component ---
// This is the beautiful, full-screen mobile design you liked.
// It is a "dumb" component that just displays data and calls functions passed to it.

const MobileOnboardingScreen = ({ 
  step, 
  theme, 
  formData, 
  onNext, 
  onPrev, 
  onSubmit, 
  onChange, 
  onMultiSelectToggle,
  onDietaryToggle,
  onCustomDietaryChange,
  onHouseholdSelection,
  onHouseholdAgeUpdate,
  isStepComplete,
  isLoading,
  progress,
  pointsEarned
}) => {
  const TOTAL_STEPS = 8;

  const stepConfig = {
    1: { icon: Sparkles, gradient: 'from-purple-500 via-pink-500 to-red-500', bgGradient: 'from-purple-50 via-pink-50 to-red-50', darkBgGradient: 'from-purple-900 via-pink-900 to-red-900', title: "What should we call you?", subtitle: "Let's personalize your experience", emoji: "👋" },
    2: { icon: MapPin, gradient: 'from-emerald-500 via-teal-500 to-blue-500', bgGradient: 'from-emerald-50 via-teal-50 to-blue-50', darkBgGradient: 'from-emerald-900 via-teal-900 to-blue-900', title: "Where are you located?", subtitle: "Help us find the best deals near you", emoji: "📍" },
    3: { icon: Users, gradient: 'from-orange-500 via-amber-500 to-yellow-500', bgGradient: 'from-orange-50 via-amber-50 to-yellow-50', darkBgGradient: 'from-orange-900 via-amber-900 to-yellow-900', title: "How many people live in your home?", subtitle: "We'll tailor recommendations for your household", emoji: "👨‍👩‍👧‍👦" },
    4: { icon: Users, gradient: 'from-blue-500 via-indigo-500 to-purple-500', bgGradient: 'from-blue-50 via-indigo-50 to-purple-50', darkBgGradient: 'from-blue-900 via-indigo-900 to-purple-900', title: "Tell us about your household", subtitle: "Ages help us suggest appropriate products", emoji: "🎂" },
    5: { icon: Heart, gradient: 'from-rose-500 via-pink-500 to-fuchsia-500', bgGradient: 'from-rose-50 via-pink-50 to-fuchsia-50', darkBgGradient: 'from-rose-900 via-pink-900 to-fuchsia-900', title: "Any dietary requirements?", subtitle: "We'll make sure to include suitable options", emoji: "🥗" },
    6: { icon: Star, gradient: 'from-yellow-500 via-orange-500 to-red-500', bgGradient: 'from-yellow-50 via-orange-50 to-red-50', darkBgGradient: 'from-yellow-900 via-orange-900 to-red-900', title: "How important are specials?", subtitle: "Help us prioritize deals for you", emoji: "⭐" },
    7: { icon: ShoppingBag, gradient: 'from-cyan-500 via-blue-500 to-indigo-500', bgGradient: 'from-cyan-50 via-blue-50 to-indigo-50', darkBgGradient: 'from-cyan-900 via-blue-900 to-indigo-900', title: "Where do you usually shop?", subtitle: "We'll focus on your favorite stores", emoji: "🛒" },
    8: { icon: Trash2, gradient: 'from-green-500 via-emerald-500 to-teal-500', bgGradient: 'from-green-50 via-emerald-50 to-teal-50', darkBgGradient: 'from-green-900 via-emerald-900 to-teal-900', title: "Food waste frequency?", subtitle: "Let's help reduce waste together", emoji: "♻️" }
  };

  const currentStep = stepConfig[step];

  return (
    <div className={`fixed inset-0 z-50 bg-gradient-to-br ${
      theme === 'light' ? currentStep.bgGradient : currentStep.darkBgGradient
    } overflow-auto`}>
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
          <div className="flex-1 flex items-center justify-center">
             {/* Form content for each step */}
             {step === 1 && ( <div className="w-full max-w-sm"><input type="text" placeholder="Enter your preferred name" value={formData.user_nickname} onChange={(e) => onChange("user_nickname", e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`} autoFocus/></div>)}
             {step === 2 && ( <div className="w-full max-w-sm"><input type="text" placeholder="e.g., Richmond or 3121" value={formData.location} onChange={(e) => onChange("location", e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`} autoFocus/></div>)}
             {step === 3 && ( <div className="grid grid-cols-4 gap-4 w-full max-w-xs">{[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (<button key={count} onClick={() => onHouseholdSelection(count)} className={`aspect-square rounded-2xl text-2xl font-bold transition-all duration-300 transform hover:scale-110 shadow-xl ${formData.household_ages.count === count ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-110` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{count}</button>))}</div>)}
             {step === 4 && ( <div className="w-full max-w-sm space-y-4">{formData.household_ages.ages.map((_, index) => (<div key={index} className="relative"><input type="number" placeholder={`Person ${index + 1} Age`} value={formData.household_ages.ages[index]} onChange={(e) => onHouseholdAgeUpdate(index, e.target.value)} className={`w-full p-4 rounded-2xl border-0 text-lg font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}/><div className={`absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-r ${currentStep.gradient} text-white text-sm font-bold rounded-full flex items-center justify-center shadow-lg`}>{index+1}</div></div>))}</div>)}
             {step === 5 && ( <div className="w-full max-w-lg space-y-6"><div className="grid grid-cols-2 gap-3">{["Vegetarian", "Vegan", "FODMAP", "Gluten-Free", "Dairy-Free", "None"].map((need) => (<button key={need} onClick={() => onDietaryToggle(need)} className={`p-4 rounded-2xl text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.dietary_needs.includes(need) ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{need}</button>))}</div><div className="text-center"><label className={`block text-sm font-medium mb-3 ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>Or, add one that's not on the list:</label><input type="text" placeholder="e.g., Nut Allergy" value={formData.custom_dietary_need} onChange={onCustomDietaryChange} className={`w-full max-w-xs p-4 rounded-2xl border-0 text-base font-medium text-center transition-all duration-300 focus:scale-105 shadow-xl ${theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}/></div></div>)}
             {step === 6 && ( <div className="w-full max-w-sm space-y-4">{["Very", "Somewhat", "Not Important"].map((level) => (<button key={level} onClick={() => onChange("specials_importance", level)} className={`w-full p-4 rounded-2xl text-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.specials_importance === level ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{level}</button>))}</div>)}
             {step === 7 && ( <div className="grid grid-cols-2 gap-4 w-full max-w-sm">{["Woolworths", "Coles", "Aldi", "IGA"].map((shop) => (<button key={shop} onClick={() => onMultiSelectToggle('usual_shops', shop)} className={`p-4 rounded-2xl text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.usual_shops.includes(shop) ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{shop}</button>))}</div>)}
             {step === 8 && ( <div className="w-full max-w-sm space-y-4">{["Often", "Sometimes", "Rarely"].map((freq) => (<button key={freq} onClick={() => onChange("food_waste_frequency", freq)} className={`w-full p-4 rounded-2xl text-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-xl ${formData.food_waste_frequency === freq ? `bg-gradient-to-r ${currentStep.gradient} text-white shadow-2xl scale-105` : theme === 'light' ? 'bg-white/90' : 'bg-gray-800/90'}`}>{freq}</button>))}</div>)}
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


// --- Main Page Component ---
// This is the "smart" component that holds all the state and logic.
// It uses the MobileOnboardingScreen component for its UI.

export default function GroceryOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [theme, setTheme] = useState("light");
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [formData, setFormData] = useState({
    user_nickname: '',
    location: '',
    household_ages: { count: 0, ages: [] as string[] },
    dietary_needs: [] as string[],
    custom_dietary_need: '', 
    specials_importance: '',
    usual_shops: [] as string[],
    food_waste_frequency: '',
  });
  
  // Recalculate progress whenever form data changes
  useEffect(() => {
    const totalFields = Object.keys(formData).length;
    let filledFields = 0;
    if (formData.user_nickname) filledFields++;
    if (formData.location) filledFields++;
    if (formData.household_ages.count > 0 && formData.household_ages.ages.every(age => age)) filledFields += 2; // Count as 2 fields
    else if (formData.household_ages.count > 0) filledFields++;
    if (formData.dietary_needs.length > 0 || formData.custom_dietary_need) filledFields++;
    if (formData.specials_importance) filledFields++;
    if (formData.usual_shops.length > 0) filledFields++;
    if (formData.food_waste_frequency) filledFields++;
    
    setProgress(Math.round((step / 8) * 100));
  }, [step, formData]);

  // Load theme from localStorage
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

  // Check user session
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

  // --- Data Handlers ---

  const handleChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };
  
  const handleMultiSelectToggle = (key, value) => {
    setFormData(prev => {
      const currentValues = prev[key];
      const newValues = currentValues.includes(value) ? currentValues.filter(v => v !== value) : [...currentValues, value];
      return { ...prev, [key]: newValues };
    });
  };

  const handleDietaryNeedsToggle = (value) => {
    setFormData(prev => {
      let newNeeds = [...prev.dietary_needs];
      let newCustom = prev.custom_dietary_need;
      if (value === 'None') {
        newNeeds = prev.dietary_needs.includes('None') ? [] : ['None'];
        if (newNeeds.includes('None')) newCustom = '';
      } else {
        newNeeds = prev.dietary_needs.filter(n => n !== 'None');
        newNeeds.includes(value) ? newNeeds = newNeeds.filter(v => v !== value) : newNeeds.push(value);
      }
      return { ...prev, dietary_needs: newNeeds, custom_dietary_need: newCustom };
    });
  };

  const handleCustomDietaryChange = (e) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      custom_dietary_need: value,
      dietary_needs: value ? prev.dietary_needs.filter(n => n !== 'None') : prev.dietary_needs,
    }));
  };

  const handleHouseholdSelection = (count) => {
    setFormData(prev => ({ ...prev, household_ages: { count, ages: new Array(count).fill("") } }));
    nextStep();
  };

  const handleHouseholdAgeUpdate = (index, age) => {
    setFormData(prev => ({ ...prev, household_ages: { ...prev.household_ages, ages: prev.household_ages.ages.map((a, i) => (i === index ? age : a)) } }));
  };

  const isStepComplete = (stepNum) => {
    switch (stepNum) {
      case 1: return formData.user_nickname.trim() !== '';
      case 2: return formData.location.trim() !== '';
      case 3: return formData.household_ages.count > 0;
      case 4: return formData.household_ages.ages.every(age => age.trim() !== '');
      case 5: return formData.dietary_needs.length > 0 || formData.custom_dietary_need.trim() !== '';
      case 6: return formData.specials_importance !== '';
      case 7: return formData.usual_shops.length > 0;
      case 8: return formData.food_waste_frequency !== '';
      default: return false;
    }
  };

  const nextStep = () => setStep(prev => Math.min(prev + 1, 8));
  const prevStep = () => setStep(prev => Math.max(prev - 1, 1));

  // --- Form Submission Logic ---
  const handleSubmit = async () => {
    if (isLoading) return;
    setIsLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert("Your session has expired. Please log in again.");
        router.replace('/auth/login');
        return;
      }

      const finalDietaryNeeds = [...formData.dietary_needs.filter(n => n !== 'None'), formData.custom_dietary_need.trim()].filter(Boolean);

      const onboardingData = {
        user_id: session.user.id,
        onboarding_complete: true,
        user_nickname: formData.user_nickname,
        location: formData.location,
        household: formData.household_ages,
        dietary_needs: finalDietaryNeeds,
        specials_importance: formData.specials_importance,
        usual_shops: formData.usual_shops,
        food_waste_frequency: formData.food_waste_frequency,
      };

      const { error } = await supabase.from('users').upsert(onboardingData, { onConflict: 'user_id' });

      if (error) throw new Error(`Supabase error: ${error.message}`);

      // Award points
      await fetch(`${API_URL}/points/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: session.user.id, points: 100, reason: "Completed onboarding profile" })
      });

      // Redirect to the dashboard
      router.replace('/dashboard');

    } catch (error: any) {
      console.error('[ERROR] Onboarding submission failed:', error);
      alert(`There was a problem saving your profile: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Theme toggle for demo purposes, can be removed */}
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
        onDietaryToggle={handleDietaryNeedsToggle}
        onCustomDietaryChange={handleCustomDietaryChange}
        onHouseholdSelection={handleHouseholdSelection}
        onHouseholdAgeUpdate={handleHouseholdAgeUpdate}
        isStepComplete={isStepComplete}
        isLoading={isLoading}
        progress={progress}
        pointsEarned={Math.round(progress * 0.5)} // Example points calculation
      />
    </>
  );
}