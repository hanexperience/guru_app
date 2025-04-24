"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Settings, User } from "lucide-react";
import { supabase }              from '@/lib/supabaseClient'
import NavBar from "../components/Header";


const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function GroceryOnboarding() {
  const router = useRouter();
  const [userId, setUserId] = useState<string>('')
  const [step, setStep] = useState(1);
  const [userEmail, setUserEmail] = useState<string>('')
  const [theme, setTheme] = useState("light"); // "dark" or "light"
  
  
  const [formData, setFormData] = useState({
    diet: '',
    goals: '',
    medical_conditions: '',
    user_nickname: '',
    grocery_budget: '',
    meal_preferences: '',
    household_ages: { count: 0, ages: [] as number[] },
    activity_level: '',
    meal_structure: '',
    cooking_time: '',
    food_allergies: [] as string[],
  })

    // Load theme preference from localStorage if available
    useEffect(() => {
      const storedTheme = localStorage.getItem("theme") || "dark";
      setTheme(storedTheme);
    }, []);
  
    // Save theme to localStorage when it changes
    useEffect(() => {
      localStorage.setItem("theme", theme);
    }, [theme]);
  
    const toggleTheme = () => {
      setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    };
    
  useEffect(() => {
    async function checkSession() {
      // 1) Grab the current session
      const {
        data: { session },
        error
      } = await supabase.auth.getSession()

      if (error || !session) {
        // no session → force login
        router.replace('/auth/login')
        return
      }

      // store UID & email for later
      setUserId(session.user.id)
      setUserEmail(session.user.email || '')

      // optional: if they’ve already done onboarding, skip ahead
      const { data: existing, error: eErr } = await supabase
        .from('users')
        .select('diet_type,goals,household,meal_preferences')
        .eq('user_id', session.user.id)
        .maybeSingle()

      if (!eErr && existing && (
        existing.diet_type ||
        existing.goals ||
        existing.household ||
        existing.meal_preferences
      )) {
        router.replace('/dashboard')
      }
    }

    checkSession()
  }, [router])

  const handleSubmit = async () => {
    // re-grab the session to get up-to-date tokens
    const {
      data: { session },
      error: authErr
    } = await supabase.auth.getSession()

    if (authErr || !session) {
      console.error('[ERROR] No Supabase session—cannot submit onboarding')
      router.replace('/auth/login')
      return
    }

    // assemble your upsert payload
    const onboardingData = {
      user_id:            session.user.id,
      email:              session.user.email,
      diet_type:          formData.diet,
      user_nickname:      formData.user_nickname,
      goals:              formData.goals,
      medical_conditions: formData.medical_conditions,
      grocery_budget:     formData.grocery_budget,
      meal_preferences:   formData.meal_preferences,
      household:          formData.household_ages,   // adjust column name if needed
      activity_level:     formData.activity_level,
      meal_structure:     formData.meal_structure,
      cooking_time:       formData.cooking_time,
      food_allergies:     formData.food_allergies,
      onboarding_complete:true
    }

    // upsert into your Supabase `users` table
    const { error: upErr } = await supabase
      .from('users')
      .upsert(onboardingData, { onConflict: 'user_id' })

    if (upErr) {
      console.error('[ERROR] Supabase upsert failed:', upErr.message)
      return
    }

    // success → send them home
    router.replace('/dashboard')
  }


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
        ages: new Array(count).fill("") as string[], // ✅ Explicitly define as string[]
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
        : [...prev.food_allergies, allergy] as string[], // ✅ Ensure correct type
    }));
  };
  


  return (
    <div className="relative min-h-screen bg-gray-900 text-white overflow-hidden">
      {/* Animated Background Gradients */}
      <motion.div
        animate={{ 
          opacity: [0.3, 0.6, 0.3],
          scale: [1, 1.2, 1],
          rotate: [0, 45, 0]
        }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ 
          opacity: [0.2, 0.5, 0.2],
          scale: [1.2, 1, 1.2],
          rotate: [0, -45, 0]
        }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl"
      />

   <NavBar
   theme={theme}
   toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
 /> 
 

      {/* Main Content */}
      <main className="relative pt-24 px-4 pb-12">
        <div className="max-w-7xl mx-auto">
          {/* Progress Steps */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex justify-center items-center space-x-2 mb-4">
              {[...Array(12)].map((_, index) => (
                <div
                  key={index}
                  className={`h-1 w-8 rounded-full transition-all duration-300 ${
                    index + 1 <= step ? 'bg-blue-500' : 'bg-gray-600'
                  }`}
                />
              ))}
            </div>
            <p className="text-center text-gray-400">Step {step} of 12</p>
          </motion.div>

          {/* Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto"
          >
            <div className="bg-black/30 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
              <h1 className="text-3xl font-bold text-center mb-8 bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">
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
                {step === 13 && "Review and Complete Setup"}

                {/* ... (other step titles) */}
              </h1>

              {/* Step Content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                {step === 1 && (
                  <div>
                    <input
                      type="text"
                      placeholder="Enter Name here"
                      value={formData.user_nickname}
                      onChange={(e) => handleChange("user_nickname", e.target.value)}
                      className="w-full p-2 rounded border border-gray-400 bg-black text-white"
                    />
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={nextStep}
                      className="mt-4 px-6 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 text-white"
                    >
                      Next
                    </motion.button>
                  </div>
                )}

                  {step === 2 && (
                    <div className="grid grid-cols-2 gap-4">
                      {["Vegan", "Pescatarian", "Omnivore", "Vegetarian"].map((diet) => (
                        <motion.button
                          key={diet}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            handleChange("diet", diet);
                            nextStep();
                          }}
                          className={`px-6 py-4 rounded-xl border transition-all duration-300 ${
                            formData.diet === diet
                              ? "bg-gradient-to-r from-blue-500 to-violet-500 border-transparent"
                              : "border-white/10 hover:border-white/20 bg-black/20"
                          }`}
                        >
                          {diet}
                        </motion.button>
                      ))}
                    </div>
                  )}

                  {/* Similar styling updates for other steps */}
                  {step === 3 && (
                    <div className="grid grid-cols-2 gap-4">
                      {["Be Healthy", "Lose Weight", "Save Money", "Enjoy Myself"].map((goal) => (
                        <motion.button
                          key={goal}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            handleChange("goals", goal);
                            nextStep();
                          }}
                          className={`px-6 py-4 rounded-xl border transition-all duration-300 ${
                            formData.goals === goal
                              ? "bg-gradient-to-r from-blue-500 to-violet-500 border-transparent"
                              : "border-white/10 hover:border-white/20 bg-black/20"
                          }`}
                        >
                          {goal}
                        </motion.button>
                      ))}
                    </div>
                  )}


                  {step === 4 && (
                    <div className="grid grid-cols-3 gap-4">
                      {[1, 2, 3, 4, 5, 6].map((count) => (
                        <button
                          key={count}
                          onClick={() => { 
                            handleHouseholdSelection(count); 
                            nextStep(); 
                          }}
                          className={`px-4 py-2 rounded-lg border ${
                            formData.household_ages.count === count ? "bg-primary text-white" : "border-gray-400 text-gray-300"
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 5 && (
                    <div>
                      {formData.household_ages.ages.map((_, index) => (
                        <input
                          key={index}
                          type="number"
                          placeholder="Age"
                          value={formData.household_ages.ages[index]}
                          onChange={(e) => updateHouseholdAges(index, e.target.value)}
                          className="w-full p-2 mb-2 rounded border border-gray-400 bg-black text-white"
                        />
                      ))}

                    </div>
                  )}

                  {step === 6 && (
                    <div>
                      <input
                        type="text"
                        placeholder="e.g., Diabetes, Gluten Intolerance"
                        value={formData.medical_conditions}
                        onChange={(e) => handleChange("medical_conditions", e.target.value)}
                        className="w-full p-2 rounded border border-gray-400 bg-black text-white"
                      />

                    </div>
                  )}

                  {step === 7 && (
                    <select
                      className="w-full p-2 rounded border border-gray-400 bg-black text-white"
                      onChange={(e) => { 
                        handleChange("grocery_budget", e.target.value); 
                        nextStep();
                      }}
                      value={formData.grocery_budget}
                    >
                      <option value="">Select Budget</option>
                      <option value="50">$50</option>
                      <option value="100">$100</option>
                      <option value="150">$150</option>
                      <option value="200">$200</option>
                      <option value="250+">$250+</option>
                    </select>
                  )}

                  {step === 8 && (
                    <div className="grid grid-cols-2 gap-4">
                      {["Quick Meals", "Batch Cooking", "Gourmet", "High-Protein"].map((meal) => (
                        <button
                          key={meal}
                          onClick={() => { 
                            handleChange("meal_preferences", meal); 
                            nextStep();
                          }}
                          className={`px-4 py-2 rounded-lg border ${
                            formData.meal_preferences === meal ? "bg-primary text-white" : "border-gray-400 text-gray-300"
                          }`}
                        >
                          {meal}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 9 && (
                    <div className="grid grid-cols-2 gap-4">
                      {["Sedentary", "Light", "Moderate", "Active", "Athlete"].map((level) => (
                        <button
                          key={level}
                          onClick={() => { 
                            handleChange("activity_level", level); 
                            nextStep();
                          }}
                          className={`px-4 py-2 rounded-lg border ${
                            formData.activity_level === level ? "bg-primary text-white" : "border-gray-400 text-gray-300"
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 10 && (
                    <div className="grid grid-cols-2 gap-4">
                      {["3 meals", "3 meals + snacks", "Intermittent fasting"].map((structure) => (
                        <button
                          key={structure}
                          onClick={() => { 
                            handleChange("meal_structure", structure); 
                            nextStep();
                          }}
                          className={`px-4 py-2 rounded-lg border ${
                            formData.meal_structure === structure ? "bg-primary text-white" : "border-gray-400 text-gray-300"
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
                          onClick={() => { 
                            handleChange("cooking_time", time); 
                            nextStep();
                          }}
                          className={`px-4 py-2 rounded-lg border ${
                            formData.cooking_time === time ? "bg-primary text-white" : "border-gray-400 text-gray-300"
                          }`}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  )}

                  {step === 12 && (
                    <div className="grid grid-cols-2 gap-4">
                      {["Nuts", "Dairy", "Gluten", "Soy", "Shellfish", "None"].map((allergy) => (
                        <button
                          key={allergy}
                          onClick={() => { 
                            handleAllergyToggle(allergy); 
                            nextStep();
                          }}
                          className={`px-4 py-2 rounded-lg border ${
                            formData.food_allergies.includes(allergy) ? "bg-primary text-white" : "border-gray-400 text-gray-300"
                          }`}
                        >
                          {allergy}
                        </button>
                      ))}
                    </div>
                  )}


                  {step === 13 && (
                    <div className="space-y-4">
                      {Object.entries(formData).map(([key, value]) => (
                        <div key={key} className="bg-black/20 rounded-lg p-4 border border-white/10">
                          <p className="font-medium text-gray-300 mb-1">{key.replace(/_/g, ' ').toUpperCase()}</p>
                          <p className="text-white">
                            {Array.isArray(value) ? value.join(', ') : 
                             typeof value === 'object' ? JSON.stringify(value) : 
                             value || 'Not specified'}
                          </p>
                        </div>
                      ))}
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleSubmit}
                        className="w-full py-4 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 text-white font-semibold mt-6"
                      >
                        Complete Setup
                      </motion.button>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Navigation Buttons */}
              <div className="flex justify-between mt-8">
                {step > 1 && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={prevStep}
                    className="px-6 py-2 rounded-lg bg-black/30 border border-white/10 hover:border-white/20"
                  >
                    Back
                  </motion.button>
                )}
                {(step === 5 || step === 6 || step === 7) && step < 12 && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={nextStep}
                    className="px-6 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500"
                  >
                    Next
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}