"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function GroceryOnboarding() {
  const router = useRouter();
  const [userId, setUserId] = useState(null); // ✅ Store user ID dynamically
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    diet: "",
    goals: "",
    medical_conditions: "",
    grocery_budget: "",
    meal_preferences: "",
    household_ages: { count: 0, ages: [] },
    activity_level: "",
    meal_structure: "",
    cooking_time: "",
    food_allergies: []
  });

  useEffect(() => {
    async function checkSession() {
      try {
        console.log("[DEBUG] Checking session...");

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/ai_assistant`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query }),
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] User Logged In:", data.user_id);
          setUserId(data.user_id); // ✅ Set the user ID in state

          if (data.has_invoice) {
            router.push("/smart_groceries");
          } else {
            setLoading(false); // ✅ Allow onboarding to continue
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
  }, []);

  // ✅ Ensure user ID is loaded before submitting
  const handleSubmit = async () => {
    if (!userId) {
      console.error("[ERROR] No user ID found. Cannot submit form.");
      return;
    }

    const requestData = {
      user_id: userId,
      diet: formData.diet,
      goals: formData.goals,
      medical_conditions: formData.medical_conditions,
      grocery_budget: formData.grocery_budget,
      meal_preferences: formData.meal_preferences,
      household_ages: JSON.stringify(formData.household_ages),
      activity_level: formData.activity_level,
      meal_structure: formData.meal_structure,
      cooking_time: formData.cooking_time,
      food_allergies: JSON.stringify(formData.food_allergies),
    };

    try {
      const response = await fetch("http://localhost:5000/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
        credentials: "include", // ✅ Make sure session is included
      });

      if (response.ok) {
        console.log("Onboarding data saved successfully");
        router.push("/invoices");
      } else {
        console.error("Failed to save onboarding data");
      }
    } catch (error) {
      console.error("[ERROR] Submitting Onboarding:", error);
    }
  };
  

      // ✅ Check if user already has preferences
      async function checkUserPreferences(userId) {
        try {
          const response = await fetch(`http://127.0.0.1:5000/get_user_profile?user_id=${userId}`);

          if (!response.ok) {
            throw new Error("Failed to check user preferences.");
          }

      const data = await response.json();
      console.log("[DEBUG] User Preferences Data:", data);

      // ✅ Redirect to invoices page if user has preferences
      if (data && Object.keys(data).length > 0) {
        router.push("/invoices");
      } else {
        setLoading(false); // ✅ Continue onboarding if no data
      }
    } catch (error) {
      console.error("[ERROR] Checking User Preferences:", error);
      setLoading(false); // ✅ Allow onboarding to continue if API fails
    }
  }

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleHouseholdSelection = (count) => {
    setFormData((prev) => ({
      ...prev,
      household_ages: { count, ages: new Array(count).fill("") },
    }));
  };

  const updateHouseholdAges = (index, age) => {
    const updatedAges = [...formData.household_ages.ages];
    updatedAges[index] = age;
    setFormData((prev) => ({
      ...prev,
      household_ages: { ...prev.household_ages, ages: updatedAges },
    }));
  };

  const handleAllergyToggle = (allergy) => {
    setFormData((prev) => {
      const updatedAllergies = prev.food_allergies.includes(allergy)
        ? prev.food_allergies.filter((a) => a !== allergy)
        : [...prev.food_allergies, allergy];
      return { ...prev, food_allergies: updatedAllergies };
    });
  };


  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white">
      <div className="glass-card p-8 w-full max-w-xl">
        <h1 className="text-3xl font-bold text-center mb-4">
          {step === 1 && "What’s your preferred diet?"}
          {step === 2 && "What’s your primary goal?"}
          {step === 3 && "How many household members?"}
          {step === 4 && "Enter Household Ages"}
          {step === 5 && "Medical Conditions"}
          {step === 6 && "Your Grocery Budget"}
          {step === 7 && "Meal Preferences"}
          {step === 8 && "How active are you?"}
          {step === 9 && "How do you structure your meals?"}
          {step === 10 && "How much time do you spend cooking?"}
          {step === 11 && "Do you have any food allergies?"}
          {step === 12 && "Confirm Your Preferences"}
        </h1>

        {/** STEP 1: Diet Selection */}
        {step === 1 && (
          <div className="grid grid-cols-2 gap-4">
            {["Vegan", "Pescatarian", "Omnivore", "Vegetarian"].map((diet) => (
              <button
                key={diet}
                onClick={() => handleChange("diet", diet)}
                className={`px-4 py-2 rounded-lg border ${
                  formData.diet === diet
                    ? "bg-primary text-white"
                    : "border-gray-400 text-gray-300"
                }`}
              >
                {diet}
              </button>
            ))}
          </div>
        )}

        {/** STEP 2: Goals */}
        {step === 2 && (
          <div className="grid grid-cols-2 gap-4">
            {["Be Healthy", "Lose Weight", "Save Money", "Enjoy Myself"].map(
              (goal) => (
                <button
                  key={goal}
                  onClick={() => handleChange("goals", goal)}
                  className={`px-4 py-2 rounded-lg border ${
                    formData.goals === goal
                      ? "bg-primary text-white"
                      : "border-gray-400 text-gray-300"
                  }`}
                >
                  {goal}
                </button>
              )
            )}
          </div>
        )}

        {/** STEP 3: Household Count */}
        {step === 3 && (
          <div className="grid grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <button
                key={count}
                onClick={() => handleHouseholdSelection(count)}
                className={`px-4 py-2 rounded-lg border ${
                  formData.household_ages.count === count
                    ? "bg-primary text-white"
                    : "border-gray-400 text-gray-300"
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        )}

        {/** STEP 4: Household Age Inputs */}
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

        {/** STEP 5: Medical Conditions */}
        {step === 5 && (
          <input
            type="text"
            placeholder="e.g., Diabetes, Gluten Intolerance"
            value={formData.medical_conditions}
            onChange={(e) => handleChange("medical_conditions", e.target.value)}
            className="w-full p-2 rounded border border-gray-400 bg-black text-white"
          />
        )}

        {/** STEP 6: Grocery Budget */}
        {step === 6 && (
          <select
            className="w-full p-2 rounded border border-gray-400 bg-black text-white"
            onChange={(e) => handleChange("grocery_budget", e.target.value)}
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

        {/** STEP 7: Meal Preferences */}
        {step === 7 && (
          <div className="grid grid-cols-2 gap-4">
            {["Quick Meals", "Batch Cooking", "Gourmet", "High-Protein"].map(
              (meal) => (
                <button
                  key={meal}
                  onClick={() => handleChange("meal_preferences", meal)}
                  className={`px-4 py-2 rounded-lg border ${
                    formData.meal_preferences === meal
                      ? "bg-primary text-white"
                      : "border-gray-400 text-gray-300"
                  }`}
                >
                  {meal}
                </button>
              )
            )}
          </div>
        )}
        
        {step === 8 && (
          <div className="grid grid-cols-2 gap-4">
            {["Sedentary", "Light", "Moderate", "Active", "Athlete"].map((level) => (
              <button key={level} onClick={() => handleChange("activity_level", level)}
                className={`px-4 py-2 rounded-lg border ${formData.activity_level === level ? "bg-primary text-white" : "border-gray-400 text-gray-300"}`}>
                {level}
              </button>
            ))}
          </div>
        )}

        {step === 9 && (
          <div className="grid grid-cols-2 gap-4">
            {["3 meals", "3 meals + snacks", "Intermittent fasting"].map((structure) => (
              <button key={structure} onClick={() => handleChange("meal_structure", structure)}
                className={`px-4 py-2 rounded-lg border ${formData.meal_structure === structure ? "bg-primary text-white" : "border-gray-400 text-gray-300"}`}>
                {structure}
              </button>
            ))}
          </div>
        )}

                {/** Cooking Time Selection */}
                {step === 10 && (
          <div className="grid grid-cols-2 gap-4">
            {["< 15 min", "15-30 min", "30-45 min", "> 45 min"].map((time) => (
              <button key={time} onClick={() => handleChange("cooking_time", time)}
                className={`px-4 py-2 rounded-lg border ${formData.cooking_time === time ? "bg-primary text-white" : "border-gray-400 text-gray-300"}`}>
                {time}
              </button>
            ))}
          </div>
        )}

                {/** Food Allergies Selection */}
                {step === 11 && (
          <div className="grid grid-cols-2 gap-4">
            {["Nuts", "Dairy", "Gluten", "Soy", "Shellfish"].map((allergy) => (
              <button key={allergy} onClick={() => handleAllergyToggle(allergy)}
                className={`px-4 py-2 rounded-lg border ${formData.food_allergies.includes(allergy) ? "bg-primary text-white" : "border-gray-400 text-gray-300"}`}>
                {allergy}
              </button>
            ))}
          </div>
        )}

{step === 12 && (
          <div>
            <p><strong>Diet:</strong> {formData.diet}</p>
            <p><strong>Goal:</strong> {formData.goals}</p>
            <p><strong>Medical Conditions:</strong> {formData.medical_conditions}</p>
            <p><strong>Grocery Budget:</strong> {formData.grocery_budget}</p>
            <p><strong>Meal Preferences:</strong> {formData.meal_preferences}</p>
            <p><strong>Household Members:</strong> {formData.household_ages.count}</p>
            <p><strong>Household Ages:</strong> {formData.household_ages.ages.join(", ") || "N/A"}</p>
            <p><strong>Activity Level:</strong> {formData.activity_level}</p>
            <p><strong>Meal Structure:</strong> {formData.meal_structure}</p>
            <p><strong>Cooking Time:</strong> {formData.cooking_time}</p>
            <p><strong>Allergies:</strong> {formData.food_allergies.join(", ") || "None"}</p>
            <button onClick={handleSubmit} className="bg-green-500 text-white px-6 py-3 rounded-lg mt-4">
              Complete Setup
            </button>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-6">
          {step > 1 && (
            <button onClick={prevStep} className="text-gray-400 hover:text-white">
              Back
            </button>
          )}
          {step < 12 && (
            <button onClick={nextStep} className="bg-accent text-white px-6 py-3 rounded-lg">
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}