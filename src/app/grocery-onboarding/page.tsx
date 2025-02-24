"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Settings, User } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function GroceryOnboarding() {
  const router = useRouter();
  const [userId, setUserId] = useState(null);
  const [step, setStep] = useState(1);
  
  const [formData, setFormData] = useState({
    diet: "",
    goals: "",
    medical_conditions: "",
    grocery_budget: "",
    meal_preferences: "",
    household_ages: { count: 0, ages: [] as string[] },
    activity_level: "",
    meal_structure: "",
    cooking_time: "",
    food_allergies: [] as string[],
  });
  const handleSubmit = async () => {
    if (!userId) {
      console.error("[ERROR] No user ID found. Cannot submit form.");
      return;
    }
  
    const requestData = {
      diet: formData.diet,
      goals: formData.goals,
      medical_conditions: formData.medical_conditions,
      grocery_budget: formData.grocery_budget,
      meal_preferences: formData.meal_preferences,
      household_ages: formData.household_ages, // ✅ Directly send array
      activity_level: formData.activity_level,
      meal_structure: formData.meal_structure,
      cooking_time: formData.cooking_time,
      food_allergies: formData.food_allergies // ✅ Directly send array
    };
  
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/onboarding`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
        credentials: "include",  // ✅ Ensures session cookies are sent
      });
  
      if (!res.ok) {
        throw new Error("Failed to save onboarding data");
      }
  
      const data = await res.json();
      console.log("Onboarding data saved successfully", data);
      router.push("/smart_groceries");
  
    } catch (error) {
      console.error("[ERROR] Submitting Onboarding:", error);
    }
  };
  
  useEffect(() => {
    async function checkSession() {
      console.log("[DEBUG] Checking session...");
      console.log("[DEBUG] API_URL:", API_URL);
  
      if (!API_URL) {
        console.error("[ERROR] API URL is not set.");
        return;
      }
  
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include", // Ensures cookies are sent for session authentication
        });
  
        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] Full Session Data:", data);
          console.log("[DEBUG] User Logged In:", data.user_id);
          setUserId(data.user_id);
  
          // Check if any profile field (besides user_id) is non-empty after trimming.
          const profileComplete =
            (data.diet_type && data.diet_type.trim() !== "") ||
            (data.goals && data.goals.trim() !== "") ||
            (data.household && typeof data.household === "string" && data.household.trim() !== "") ||
            (data.household && typeof data.household === "object" && Object.keys(data.household).length > 0) ||
            (data.medical_conditions && data.medical_conditions.trim() !== "") ||
            (data.grocery_budget && data.grocery_budget.trim() !== "") ||
            (data.meal_preferences && data.meal_preferences.trim() !== "");
  
          console.log("[DEBUG] Profile Complete:", profileComplete);
  
          if (profileComplete) {
            console.log("[DEBUG] Profile complete, redirecting to smart_groceries");
            router.push("/smart_groceries");
          }
        } else {
          console.warn("[WARNING] No active session, redirecting to login...");
          router.push("/login");
        }
      } catch (error) {
        console.error("[ERROR] Checking Session:", error);
      }
    }
  
    checkSession();
  }, [router]);
  
  
  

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

      {/* Top Navigation Bar */}
      <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent"
            >
              Profile Setup
            </motion.div>
            <div className="flex items-center space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                onClick={() => router.push("/dashboard")}
              >
                <Bell size={20} />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                onClick={() => router.push("/profile")}
              >
                <User size={20} />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                onClick={() => router.push("/settings")}
              >
                <Settings size={20} />
              </motion.button>
            </div>
          </div>
        </div>
      </nav>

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
                {step === 1 && "What's your preferred diet?"}
                {step === 2 && "What's your primary goal?"}
                {step === 3 && "How many household members?"}
                {step === 4 && "Enter Household Ages"}
                {step === 5 && "Medical Conditions"}
                {step === 6 && "Your Grocery Budget"}
                {step === 7 && "Meal Preferences"}
                {step === 8 && "How active are you?"}
                {step === 9 && "How do you structure your meals?"}
                {step === 10 && "How much time do you spend cooking?"}
                {step === 11 && "Do you have any food allergies?"}
                {step === 12 && "Review and Complete Setup"}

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
                  {step === 2 && (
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


                  {step === 3 && (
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

                  {step === 4 && (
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

                  {step === 5 && (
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

                  {step === 6 && (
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

                  {step === 7 && (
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

                  {step === 8 && (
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

                  {step === 9 && (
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

                  {step === 10 && (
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

                  {step === 11 && (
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


                  {step === 12 && (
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
                {(step === 4 || step === 5) && step < 12 && (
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