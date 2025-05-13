"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Upload, ArrowRightCircle } from "lucide-react";
import { supabase } from '@/lib/supabaseClient';
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function GroceryOnboarding() {
  const router = useRouter();
  const [userId, setUserId] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [step, setStep] = useState(1);
  const [theme, setTheme] = useState("light");
  const [progress, setProgress] = useState(0);
  const [pointsEarned, setPointsEarned] = useState(0);
  
  const [formData, setFormData] = useState({
    diet: '',
    goals: '',
    medical_conditions: '',
    user_nickname: '',
    grocery_budget: '',
    meal_preferences: '',
    household_ages: { count: 0, ages: [] as string[] },
    activity_level: '',
    meal_structure: '',
    cooking_time: '',
    food_allergies: [] as string[],
  });

  // Calculate progress as user completes steps
  useEffect(() => {
    const filledFields = Object.values(formData).filter(val => 
      val !== '' && 
      (typeof val !== 'object' || 
       (Array.isArray(val) && val.length > 0) || 
       (val && Object.values(val).some(v => v !== 0 && v.length > 0)))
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

  useEffect(() => {
    async function checkSession() {
      // 1) Grab the current session
      const {
        data: { session },
        error
      } = await supabase.auth.getSession();

      if (error || !session) {
        // no session → force login
        router.replace('/auth/login');
        return;
      }

      // store UID & email for later
      setUserId(session.user.id);
      setUserEmail(session.user.email || '');

      // optional: if they've already done onboarding, skip ahead
      const { data: existing, error: eErr } = await supabase
        .from('users')
        .select('diet_type,goals,household,meal_preferences')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!eErr && existing && (
        existing.diet_type ||
        existing.goals ||
        existing.household ||
        existing.meal_preferences
      )) {
        router.replace('/dashboard');
      }
    }

    checkSession();
  }, [router]);

  const handleSubmit = async () => {
    // re-grab the session to get up-to-date tokens
    const {
      data: { session },
      error: authErr
    } = await supabase.auth.getSession();

    if (authErr || !session) {
      console.error('[ERROR] No Supabase session—cannot submit onboarding');
      router.replace('/auth/login');
      return;
    }

    // assemble your upsert payload
    const onboardingData = {
      user_id: session.user.id,
      email: session.user.email,
      diet_type: formData.diet,
      user_nickname: formData.user_nickname,
      goals: formData.goals,
      medical_conditions: formData.medical_conditions,
      grocery_budget: formData.grocery_budget,
      meal_preferences: formData.meal_preferences,
      household: formData.household_ages,   // adjust column name if needed
      activity_level: formData.activity_level,
      meal_structure: formData.meal_structure,
      cooking_time: formData.cooking_time,
      food_allergies: formData.food_allergies,
      onboarding_complete: true
    };

    // upsert into your Supabase `users` table
    const { error: upErr } = await supabase
      .from('users')
      .upsert(onboardingData, { onConflict: 'user_id' });

    if (upErr) {
      console.error('[ERROR] Supabase upsert failed:', upErr.message);
      return;
    }

    // success → send them home
    router.replace('/dashboard');
  };

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  const handleChange = (key: keyof typeof formData, value: string | number | string[]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleHouseholdSelection = (count: number) => {
    setFormData((prev) => ({
      ...prev,
      household_ages: {
        count,
        ages: new Array(count).fill("") as string[],
      },
    }));
  };

  const updateHouseholdAges = (index: number, age: string) => {
    setFormData((prev) => ({
      ...prev,
      household_ages: {
        ...prev.household_ages,
        ages: prev.household_ages.ages.map((a, i) => (i === index ? age : a)) as string[],
      },
    }));
  };
  
  const handleAllergyToggle = (allergy: string) => {
    setFormData((prev) => ({
      ...prev,
      food_allergies: prev.food_allergies.includes(allergy)
        ? prev.food_allergies.filter((a) => a !== allergy)
        : [...prev.food_allergies, allergy] as string[],
    }));
  };

  // Determine if a step is complete for the progress indicator
  const isStepComplete = (stepNum: number) => {
    switch (stepNum) {
      case 1: return formData.user_nickname !== '';
      case 2: return formData.diet !== '';
      case 3: return formData.goals !== '';
      case 4: return formData.household_ages.count > 0;
      case 5: return formData.household_ages.ages.length > 0 && formData.household_ages.ages.every(age => age !== '');
      case 6: return true; // Medical conditions can be empty
      case 7: return formData.grocery_budget !== '';
      case 8: return formData.meal_preferences !== '';
      case 9: return formData.activity_level !== '';
      case 10: return formData.meal_structure !== '';
      case 11: return formData.cooking_time !== '';
      case 12: return true; // Allergies can be empty
      default: return false;
    }
  };

  return (
    <div className={`min-h-screen ${theme === 'light' ? 'bg-gray-50' : 'bg-gray-900 text-white'}`}>
      <NavBar
        theme={theme}
        toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
      />

      <div className="flex h-full pt-16">
        {/* sidebar on the left */}
        <Sidebar 
          theme={theme} 
          userName={formData.user_nickname || userEmail /* or whatever you want to show */} 
        />
      <main className="flex-1 max-w-5xl mx-auto pt-24 px-4 pb-12">
        <div className="text-center mb-10">
          <h1 className={`text-4xl font-bold mb-6 ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>
            Start your journey in <span className="text-green-500">three easy steps</span>
          </h1>
          
          <div className="flex items-center justify-center gap-2 mb-8">
            <span className="text-yellow-500">☀️</span>
            <span className={`text-xl font-semibold ${theme === 'light' ? 'text-gray-700' : 'text-gray-200'}`}>
              {pointsEarned} Points Earned
            </span>
          </div>
        </div>

        {/* The three step cards */}
        <div className="space-y-6 mb-12">
          {/* Step 1: Complete Onboarding */}
          <div className={`rounded-lg p-6 shadow-sm ${theme === 'light' ? 'bg-white' : 'bg-gray-800 border border-gray-700'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isStepComplete(step) ? 'bg-green-100' : 'bg-gray-100'}`}>
                  <CheckCircle className={`w-6 h-6 ${isStepComplete(step) ? 'text-green-500' : 'text-gray-400'}`} />
                </div>
                <div>
                  <h2 className={`text-xl font-semibold ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>
                    1. Complete Onboarding
                  </h2>
                  <p className={`${theme === 'light' ? 'text-gray-600' : 'text-gray-300'}`}>
                    Answer a few quick questions to personalize your experience.
                  </p>
                </div>
              </div>
              
              <button 
                onClick={() => setStep(1)}
                className="px-6 py-2 rounded-md bg-green-500 hover:bg-green-600 text-white font-medium transition-colors"
              >
                {isStepComplete(step) ? 'Edit' : 'Start'}
              </button>
            </div>

            {/* Progress bar for step 1 */}
            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className="bg-green-500 h-2.5 rounded-full" 
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          </div>

         
        </div>

        {/* Onboarding Questions Form */}
        {step >= 1 && step <= 12 && (
          <div className={`rounded-lg p-8 shadow-md mb-8 ${theme === 'light' ? 'bg-white' : 'bg-gray-800 border border-gray-700'}`}>
            <div className="mb-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className={`text-2xl font-bold ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>
                  {step === 1 && "How would you like us to call you?"}
                  {step === 2 && "What's your preferred diet?"}
                  {step === 3 && "What's your primary goal?"}
                  {step === 4 && "How many household members?"}
                  {step === 5 && "Enter Household Ages"}
                  {step === 6 && "Medical Conditions"}
                  {step === 7 && "Your Grocery Budget"}
                  {step === 8 && "Meal Preferences"}
                  {step === 9 && "How active are you?"}
                  {step === 10 && "How do you structure your meals?"}
                  {step === 11 && "How much time do you spend cooking?"}
                  {step === 12 && "Do you have any food allergies?"}
                </h2>
                <span className={`text-sm font-medium ${theme === 'light' ? 'text-gray-500' : 'text-gray-300'}`}>
                  Step {step} of 12
                </span>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-1.5 mb-6">
                <div 
                  className="bg-green-500 h-1.5 rounded-full" 
                  style={{ width: `${(step / 12) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="mb-8">
              {step === 1 && (
                <div>
                  <input
                    type="text"
                    placeholder="Enter Name here"
                    value={formData.user_nickname}
                    onChange={(e) => handleChange("user_nickname", e.target.value)}
                    className={`w-full p-3 rounded-md border ${theme === 'light' ? 'border-gray-300 bg-white text-gray-800' : 'border-gray-600 bg-gray-700 text-white'}`}
                  />
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-2 gap-4">
                  {["Vegan", "Pescatarian", "Omnivore", "Vegetarian"].map((diet) => (
                    <button
                      key={diet}
                      onClick={() => handleChange("diet", diet)}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.diet === diet 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {diet}
                    </button>
                  ))}
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-2 gap-4">
                  {["Be Healthy", "Lose Weight", "Save Money", "Enjoy Myself"].map((goal) => (
                    <button
                      key={goal}
                      onClick={() => handleChange("goals", goal)}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.goals === goal 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {goal}
                    </button>
                  ))}
                </div>
              )}

              {step === 4 && (
                <div className="grid grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((count) => (
                    <button
                      key={count}
                      onClick={() => handleHouseholdSelection(count)}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.household_ages.count === count 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              )}

              {step === 5 && (
                <div className="grid grid-cols-2 gap-4">
                  {formData.household_ages.ages.map((_, index) => (
                    <input
                      key={index}
                      type="number"
                      placeholder={`Person ${index + 1} Age`}
                      value={formData.household_ages.ages[index]}
                      onChange={(e) => updateHouseholdAges(index, e.target.value)}
                      className={`p-3 rounded-md border ${theme === 'light' ? 'border-gray-300 bg-white text-gray-800' : 'border-gray-600 bg-gray-700 text-white'}`}
                    />
                  ))}
                </div>
              )}

              {step === 6 && (
                <div>
                  <input
                    type="text"
                    placeholder="e.g., Diabetes, Gluten Intolerance (leave blank if none)"
                    value={formData.medical_conditions}
                    onChange={(e) => handleChange("medical_conditions", e.target.value)}
                    className={`w-full p-3 rounded-md border ${theme === 'light' ? 'border-gray-300 bg-white text-gray-800' : 'border-gray-600 bg-gray-700 text-white'}`}
                  />
                </div>
              )}

              {step === 7 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {["$50", "$100", "$150", "$200", "$250+"].map((budget) => (
                    <button
                      key={budget}
                      onClick={() => handleChange("grocery_budget", budget.replace('$', ''))}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.grocery_budget === budget.replace('$', '') 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {budget}
                    </button>
                  ))}
                </div>
              )}

              {step === 8 && (
                <div className="grid grid-cols-2 gap-4">
                  {["Quick Meals", "Batch Cooking", "Gourmet", "High-Protein"].map((meal) => (
                    <button
                      key={meal}
                      onClick={() => handleChange("meal_preferences", meal)}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.meal_preferences === meal 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {meal}
                    </button>
                  ))}
                </div>
              )}

              {step === 9 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {["Sedentary", "Light", "Moderate", "Active", "Athlete"].map((level) => (
                    <button
                      key={level}
                      onClick={() => handleChange("activity_level", level)}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.activity_level === level 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              )}

              {step === 10 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {["3 meals", "3 meals + snacks", "Intermittent fasting"].map((structure) => (
                    <button
                      key={structure}
                      onClick={() => handleChange("meal_structure", structure)}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.meal_structure === structure 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {structure}
                    </button>
                  ))}
                </div>
              )}

              {step === 11 && (
                <div className="grid grid-cols-2 gap-4">
                  {["< 15 min", "15-30 min", "30-45 min", "> 45 min"].map((time) => (
                    <button
                      key={time}
                      onClick={() => handleChange("cooking_time", time)}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.cooking_time === time 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              )}

              {step === 12 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {["Nuts", "Dairy", "Gluten", "Soy", "Shellfish", "None"].map((allergy) => (
                    <button
                      key={allergy}
                      onClick={() => handleAllergyToggle(allergy)}
                      className={`px-4 py-3 rounded-md transition-colors ${
                        formData.food_allergies.includes(allergy) 
                          ? 'bg-green-500 text-white' 
                          : theme === 'light' 
                            ? 'bg-gray-100 text-gray-800 hover:bg-gray-200' 
                            : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {allergy === "None" && formData.food_allergies.length === 0 ? "✓ None" : allergy}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between">
              {step > 1 && (
                <button
                  onClick={prevStep}
                  className={`px-6 py-2 rounded-md ${
                    theme === 'light' 
                      ? 'bg-gray-200 text-gray-800 hover:bg-gray-300' 
                      : 'bg-gray-700 text-white hover:bg-gray-600'
                  }`}
                >
                  Back
                </button>
              )}
              <button
                onClick={step === 12 ? handleSubmit : nextStep}
                className="px-6 py-2 rounded-md bg-green-500 hover:bg-green-600 text-white ml-auto"
              >
                {step === 12 ? "Complete Setup" : "Next"}
              </button>
            </div>
          </div>
        )}

        {/* Review and Submit */}
        {step > 12 && (
          <div className={`rounded-lg p-8 shadow-md ${theme === 'light' ? 'bg-white' : 'bg-gray-800 border border-gray-700'}`}>
            <h2 className={`text-2xl font-bold mb-6 ${theme === 'light' ? 'text-gray-800' : 'text-white'}`}>
              Review Your Information
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {Object.entries(formData).map(([key, value]) => (
                <div key={key} className={`p-4 rounded-lg ${theme === 'light' ? 'bg-gray-50' : 'bg-gray-700'}`}>
                  <h3 className={`font-medium mb-1 ${theme === 'light' ? 'text-gray-700' : 'text-gray-200'}`}>
                    {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </h3>
                  <p className={theme === 'light' ? 'text-gray-800' : 'text-white'}>
                    {Array.isArray(value) 
                      ? value.join(', ') || 'None'
                      : typeof value === 'object' && value !== null 
                        ? `${value.count} person${value.count !== 1 ? 's' : ''}`
                        : value || 'Not specified'}
                  </p>
                </div>
              ))}
            </div>
            
            <div className="flex justify-between">
              <button
                onClick={prevStep}
                className={`px-6 py-2 rounded-md ${
                  theme === 'light' 
                    ? 'bg-gray-200 text-gray-800 hover:bg-gray-300' 
                    : 'bg-gray-700 text-white hover:bg-gray-600'
                }`}
              >
                Back
              </button>
              <button
                onClick={handleSubmit}
                className="px-8 py-3 rounded-md bg-green-500 hover:bg-green-600 text-white font-medium"
              >
                Complete Setup
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
    </div>
  );
}