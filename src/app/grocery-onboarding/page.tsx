"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Upload, ArrowRightCircle, Users, MapPin, Heart, Star, ShoppingBag, Trash2, Sparkles } from "lucide-react";
import { supabase } from '@/lib/supabaseClient';
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import { API_URL } from '@/lib/config';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";

export default function GroceryOnboarding() {
  const router = useRouter();
  const isMobile = useIsMobileApp(); // Use the hook to check for mobile view

  const [userId, setUserId] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [step, setStep] = useState(1);
  const [theme, setTheme] = useState("light");
  const [progress, setProgress] = useState(0);
  const [pointsEarned, setPointsEarned] = useState(0);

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
  // --- Multi-select handlers ---
  const handleMultiSelectToggle = (key: 'dietary_needs' | 'usual_shops', value: string) => {
    setFormData((prev) => {
      const currentValues = prev[key] as string[];
      const newValues = currentValues.includes(value)
        ? currentValues.filter((v) => v !== value)
        : [...currentValues, value];
      return { ...prev, [key]: newValues };
    });
  };

  // Calculate progress as user completes steps
  useEffect(() => {
    const filledFields = Object.values(formData).filter(val =>
      val !== '' &&
      (typeof val !== 'object' ||
       (Array.isArray(val) && val.length > 0) ||
       (val && typeof val === 'object' && !Array.isArray(val) && (val as any).count > 0))
    ).length;

    const totalFields = Object.keys(formData).length;
    const newProgress = Math.round((filledFields / totalFields) * 100);
    setProgress(newProgress);
    setPointsEarned(newProgress);
  }, [formData]);

  // Load theme preference from localStorage if available
  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "light";
    setTheme(storedTheme);
  }, []);

  // Save theme to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Session check remains the same
  useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/auth/login');
        return;
      }
      setUserId(session.user.id);
      setUserEmail(session.user.email || '');

      const { data: existing } = await supabase
        .from('users')
        .select('onboarding_complete')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (existing && existing.onboarding_complete) {
        router.replace('/dashboard');
      }
    }
    checkSession();
  }, [router]);

  // Updated handleSubmit to send new data
  const handleSubmit = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      console.error('[ERROR] No Supabase session—cannot submit onboarding');
      router.replace('/auth/login');
      return;
    }

    const finalDietaryNeeds = [
      ...formData.dietary_needs.filter(n => n !== 'None'),
      formData.custom_dietary_need.trim()
    ].filter(Boolean); // The filter(Boolean) removes any empty strings from the final array

    const onboardingData = {
      user_id: session.user.id,
      user_nickname: formData.user_nickname,
      location: formData.location,
      household: formData.household_ages,
      dietary_needs: finalDietaryNeeds, // Use the combined list
      specials_importance: formData.specials_importance,
      usual_shops: formData.usual_shops,
      food_waste_frequency: formData.food_waste_frequency,
      onboarding_complete: true
    };

    const { error } = await supabase
      .from('users')
      .upsert(onboardingData, { onConflict: 'user_id' });

    if (error) {
      console.error('[ERROR] Supabase upsert failed:', error.message);
      return;
    }
    router.replace('/dashboard');
  };

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  const handleChange = (key: keyof typeof formData, value: string | number | string[]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleDietaryNeedsToggle = (value: string) => {
    setFormData((prev) => {
      let newNeeds = [...prev.dietary_needs];
      let newCustom = prev.custom_dietary_need;

      if (value === 'None') {
        // If "None" is clicked, it becomes the only selection and clears the custom input.
        // Clicking it again deselects it.
        newNeeds = prev.dietary_needs.includes('None') ? [] : ['None'];
        if (newNeeds.includes('None')) newCustom = '';
      } else {
        // If any other button is clicked, "None" is removed.
        newNeeds = prev.dietary_needs.filter((n) => n !== 'None');
        // Then, the clicked button's value is toggled.
        if (newNeeds.includes(value)) {
          newNeeds = newNeeds.filter((v) => v !== value);
        } else {
          newNeeds.push(value);
        }
      }
      return { ...prev, dietary_needs: newNeeds, custom_dietary_need: newCustom };
    });
  };

  // This new handler manages the custom text input
  const handleCustomDietaryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      custom_dietary_need: value,
      // If the user types anything, automatically deselect "None"
      dietary_needs: value ? prev.dietary_needs.filter(n => n !== 'None') : prev.dietary_needs,
    }));
  };

  const handleHouseholdSelection = (count: number) => {
    setFormData((prev) => ({
      ...prev,
      household_ages: { count, ages: new Array(count).fill("") },
    }));
  };

  const updateHouseholdAges = (index: number, age: string) => {
    setFormData((prev) => ({
      ...prev,
      household_ages: {
        ...prev.household_ages,
        ages: prev.household_ages.ages.map((a, i) => (i === index ? age : a)),
      },
    }));
  };

  const isStepComplete = (stepNum: number) => {
      switch (stepNum) {
          case 1: return formData.user_nickname !== '';
          case 2: return formData.location !== '';
          case 3: return formData.household_ages.count > 0;
          case 4: return formData.household_ages.ages.every(age => age !== '');
          case 5: return formData.dietary_needs.length > 0 || formData.custom_dietary_need !== '';
          case 6: return formData.specials_importance !== '';
          case 7: return formData.usual_shops.length > 0;
          case 8: return formData.food_waste_frequency !== '';
          default: return false;
      }
  };

  const TOTAL_STEPS = 8;

  // Step configurations with icons and colors
  const stepConfig = {
    1: { icon: Sparkles, color: 'from-blue-400 to-cyan-400', title: "What should we call you?", subtitle: "Let's personalize your experience" },
    2: { icon: MapPin, color: 'from-green-400 to-emerald-400', title: "Where are you located?", subtitle: "Help us find the best deals near you" },
    3: { icon: Users, color: 'from-purple-400 to-pink-400', title: "How many people live in your home?", subtitle: "We'll tailor recommendations for your household" },
    4: { icon: Users, color: 'from-orange-400 to-red-400', title: "Tell us about your household", subtitle: "Ages help us suggest appropriate products" },
    5: { icon: Heart, color: 'from-rose-400 to-pink-400', title: "Any dietary requirements?", subtitle: "We'll make sure to include suitable options" },
    6: { icon: Star, color: 'from-yellow-400 to-orange-400', title: "How important are specials?", subtitle: "Help us prioritize deals for you" },
    7: { icon: ShoppingBag, color: 'from-indigo-400 to-purple-400', title: "Where do you usually shop?", subtitle: "We'll focus on your favorite stores" },
    8: { icon: Trash2, color: 'from-emerald-400 to-teal-400', title: "Food waste frequency?", subtitle: "Let's help reduce waste together" }
  };

  return (
    <div className={`min-h-screen ${theme === 'light' 
      ? 'bg-gradient-to-br from-blue-50 via-green-50 to-cyan-50' 
      : 'bg-gradient-to-br from-gray-900 via-blue-900 to-green-900 text-white'
    }`}>
      <NavBar
        theme={theme}
        toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
      />
      <div className="flex h-full pt-16">
        {!isMobile && (
          <Sidebar
            theme={theme}
            userName={formData.user_nickname || userEmail}
          />
        )}
        <main className="flex-1 max-w-7xl mx-auto pt-8 md:pt-12 px-4 pb-32">
          {/* Compact Hero Section */}
          <div className="text-center mb-8">
            <div className="relative inline-block">
              <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-[#00ff9f] to-[#00cc7f] bg-clip-text text-transparent">
                Welcome to Covered
              </h1>
              <div className="absolute -top-2 -right-6 animate-bounce">
                <Sparkles className="w-6 h-6 text-[#00ff9f]" />
              </div>
            </div>
            <p className={`text-lg mb-6 ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>
              Let's set up your personalized shopping experience
            </p>
          </div>

          {/* Compact Progress Bar with Integrated Points */}
          <div className={`max-w-2xl mx-auto rounded-xl p-4 shadow-lg mb-8 ${
            theme === 'light' 
              ? 'bg-white/80 backdrop-blur-sm border border-white/50' 
              : 'bg-gray-800/80 backdrop-blur-sm border border-gray-700/50'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-r ${
                  progress === 100 ? 'from-[#00ff9f] to-[#00cc7f]' : 'from-gray-300 to-gray-400'
                } shadow-md`}>
                  <CheckCircle className={`w-5 h-5 ${progress === 100 ? 'text-white' : 'text-gray-600'}`} />
                </div>
                <div>
                  <h3 className={`text-lg font-bold ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>
                    Complete Your Profile
                  </h3>
                  <p className={`text-sm ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>
                    {progress}% Complete • Step {step} of {TOTAL_STEPS}
                  </p>
                </div>
              </div>
              
              {/* Integrated Points Display */}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                theme === 'light' 
                  ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200' 
                  : 'bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-600/30'
              }`}>
                <span className="text-lg">🌟</span>
                <span className={`font-bold ${theme === 'light' ? 'text-orange-700' : 'text-yellow-400'}`}>
                  {pointsEarned}
                </span>
              </div>
            </div>
            
            {/* Compact Progress Bar */}
            <div className={`w-full h-2 rounded-full ${theme === 'light' ? 'bg-gray-200' : 'bg-gray-700'}`}>
              <div 
                className="h-2 rounded-full bg-gradient-to-r from-[#00ff9f] to-[#00cc7f] transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Onboarding Form - Fits in viewport */}
          {step >= 1 && step <= TOTAL_STEPS && (
            <div className={`max-w-4xl mx-auto rounded-2xl p-6 shadow-xl relative overflow-hidden ${
              theme === 'light' 
                ? 'bg-white/90 backdrop-blur-sm border border-white/50' 
                : 'bg-gray-800/90 backdrop-blur-sm border border-gray-700/50'
            }`}>
              {/* Background Gradient */}
              <div className={`absolute inset-0 bg-gradient-to-br ${stepConfig[step as keyof typeof stepConfig].color} opacity-5`}></div>
              
              <div className="relative z-10">
                {/* Compact Step Header */}
                <div className="text-center mb-6">
                  <div className={`inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-r ${stepConfig[step as keyof typeof stepConfig].color} shadow-lg mb-4`}>
                    {(() => {
                      const IconComponent = stepConfig[step as keyof typeof stepConfig].icon;
                      return <IconComponent className="w-7 h-7 text-white" />;
                    })()}
                  </div>
                  
                  <h2 className={`text-2xl font-bold mb-2 ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>
                    {stepConfig[step as keyof typeof stepConfig].title}
                  </h2>
                  <p className={`text-base ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>
                    {stepConfig[step as keyof typeof stepConfig].subtitle}
                  </p>
                </div>

                {/* Form Content - Compact */}
                <div className="mb-6">
                  {step === 1 && (
                    <div className="max-w-md mx-auto">
                      <input 
                        type="text" 
                        placeholder="Enter your preferred name" 
                        value={formData.user_nickname} 
                        onChange={(e) => handleChange("user_nickname", e.target.value)} 
                        className={`w-full p-3 rounded-lg border-2 text-base font-medium transition-all duration-300 focus:scale-105 ${
                          theme === 'light' 
                            ? 'border-gray-200 bg-white/80 text-gray-800 focus:border-blue-400 focus:bg-white' 
                            : 'border-gray-600 bg-gray-700/80 text-white focus:border-blue-400 focus:bg-gray-700'
                        }`} 
                      />
                    </div>
                  )}

                  {step === 2 && (
                    <div className="max-w-md mx-auto">
                      <input 
                        type="text" 
                        placeholder="e.g., Richmond or 3121" 
                        value={formData.location} 
                        onChange={(e) => handleChange("location", e.target.value)} 
                        className={`w-full p-3 rounded-lg border-2 text-base font-medium transition-all duration-300 focus:scale-105 ${
                          theme === 'light' 
                            ? 'border-gray-200 bg-white/80 text-gray-800 focus:border-green-400 focus:bg-white' 
                            : 'border-gray-600 bg-gray-700/80 text-white focus:border-green-400 focus:bg-gray-700'
                        }`} 
                      />
                    </div>
                  )}

                  {step === 3 && (
                    <div className="grid grid-cols-4 gap-3 max-w-xl mx-auto">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                        <button 
                          key={count} 
                          onClick={() => handleHouseholdSelection(count)} 
                          className={`aspect-square rounded-xl text-xl font-bold transition-all duration-300 transform hover:scale-110 shadow-md ${
                            formData.household_ages.count === count 
                              ? 'bg-gradient-to-r from-purple-400 to-pink-500 text-white shadow-lg scale-105' 
                              : theme === 'light' 
                                ? 'bg-white/80 text-gray-700 hover:bg-white border-2 border-gray-200 hover:border-purple-300' 
                                : 'bg-gray-700/80 text-white hover:bg-gray-600 border-2 border-gray-600 hover:border-purple-400'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 4 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-w-3xl mx-auto">
                      {formData.household_ages.ages.map((_, index) => (
                        <div key={index} className="relative">
                          <input 
                            type="number" 
                            placeholder={`Person ${index + 1} Age`} 
                            value={formData.household_ages.ages[index]} 
                            onChange={(e) => updateHouseholdAges(index, e.target.value)} 
                            className={`w-full p-3 rounded-lg border-2 text-base font-medium transition-all duration-300 focus:scale-105 ${
                              theme === 'light' 
                                ? 'border-gray-200 bg-white/80 text-gray-800 focus:border-orange-400 focus:bg-white' 
                                : 'border-gray-600 bg-gray-700/80 text-white focus:border-orange-400 focus:bg-gray-700'
                            }`} 
                          />
                          <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-orange-400 to-red-400 text-white text-xs font-bold rounded-full flex items-center justify-center">
                            {index + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {step === 5 && (
                    <div className="max-w-3xl mx-auto">
                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                        {["Vegetarian", "Vegan", "FODMAP", "Gluten-Free", "Dairy-Free", "None"].map((need) => (
                          <button 
                            key={need} 
                            // Use the new dedicated handler
                            onClick={() => handleDietaryNeedsToggle(need)} 
                            className={`p-3 rounded-lg text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-md ${
                              formData.dietary_needs.includes(need) 
                                ? 'bg-gradient-to-r from-rose-400 to-pink-500 text-white shadow-lg scale-105' 
                                : theme === 'light' 
                                  ? 'bg-white/80 text-gray-700 hover:bg-white border-2 border-gray-200 hover:border-rose-300' 
                                  : 'bg-gray-700/80 text-white hover:bg-gray-600 border-2 border-gray-600 hover:border-rose-400'
                            }`}
                          >
                            {need}
                          </button>
                        ))}
                      </div>

                      {/* Add the text input field below the buttons */}
                      <div className="mt-6 text-center">
                        <label className={`block text-sm font-medium mb-2 ${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>
                          Or, add one that's not on the list:
                        </label>
                        <input 
                          type="text" 
                          placeholder="e.g., Nut Allergy" 
                          value={formData.custom_dietary_need} 
                          onChange={handleCustomDietaryChange} 
                          className={`max-w-xs mx-auto p-3 rounded-lg border-2 text-base font-medium text-center transition-all duration-300 focus:scale-105 ${
                            theme === 'light' 
                              ? 'border-gray-200 bg-white/80 text-gray-800 focus:border-rose-400 focus:bg-white' 
                              : 'border-gray-600 bg-gray-700/80 text-white focus:border-rose-400 focus:bg-gray-700'
                          }`} 
                        />
                      </div>
                    </div>
                  )}

                  {step === 6 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
                      {["Very", "Somewhat", "Not Important"].map((level) => (
                        <button 
                          key={level} 
                          onClick={() => handleChange("specials_importance", level)} 
                          className={`p-4 rounded-lg text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-md ${
                            formData.specials_importance === level 
                              ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white shadow-lg scale-105' 
                              : theme === 'light' 
                                ? 'bg-white/80 text-gray-700 hover:bg-white border-2 border-gray-200 hover:border-yellow-300' 
                                : 'bg-gray-700/80 text-white hover:bg-gray-600 border-2 border-gray-600 hover:border-yellow-400'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 7 && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-3xl mx-auto">
                      {["Woolworths", "Coles", "Aldi", "IGA"].map((shop) => (
                        <button 
                          key={shop} 
                          onClick={() => handleMultiSelectToggle('usual_shops', shop)} 
                          className={`p-4 rounded-lg text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-md ${
                            formData.usual_shops.includes(shop) 
                              ? 'bg-gradient-to-r from-indigo-400 to-purple-500 text-white shadow-lg scale-105' 
                              : theme === 'light' 
                                ? 'bg-white/80 text-gray-700 hover:bg-white border-2 border-gray-200 hover:border-indigo-300' 
                                : 'bg-gray-700/80 text-white hover:bg-gray-600 border-2 border-gray-600 hover:border-indigo-400'
                          }`}
                        >
                          {shop}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 8 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
                      {["Often", "Sometimes", "Rarely"].map((freq) => (
                        <button 
                          key={freq} 
                          onClick={() => handleChange("food_waste_frequency", freq)} 
                          className={`p-4 rounded-lg text-base font-medium transition-all duration-300 transform hover:scale-105 shadow-md ${
                            formData.food_waste_frequency === freq 
                              ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-white shadow-lg scale-105' 
                              : theme === 'light' 
                                ? 'bg-white/80 text-gray-700 hover:bg-white border-2 border-gray-200 hover:border-emerald-300' 
                                : 'bg-gray-700/80 text-white hover:bg-gray-600 border-2 border-gray-600 hover:border-emerald-400'
                          }`}
                        >
                          {freq}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Navigation Buttons */}
                <div className="flex justify-between items-center">
                  {step > 1 ? (
                    <button 
                      onClick={prevStep} 
                      className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 transform hover:scale-105 ${
                        theme === 'light' 
                          ? 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-2 border-gray-200' 
                          : 'bg-gray-700 text-white hover:bg-gray-600 border-2 border-gray-600'
                      }`}
                    >
                      ← Back
                    </button>
                  ) : (
                    <div></div>
                  )}
                  
                  <button 
                    onClick={step === TOTAL_STEPS ? handleSubmit : nextStep}
                    disabled={!isStepComplete(step)}
                    className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 transform hover:scale-105 shadow-md ${
                      isStepComplete(step)
                        ? 'bg-gradient-to-r from-[#00ff9f] to-[#00cc7f] hover:from-[#00e68f] hover:to-[#00b36b] text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {step === TOTAL_STEPS ? '🎉 Complete Setup' : 'Next →'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}