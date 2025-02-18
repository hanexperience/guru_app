"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";


const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function Profile() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    diet: "",
    goals: "",
    medical_conditions: "",
    grocery_budget: "",
    meal_preferences: "",
    household_ages: { count: 0, ages: [] }, // ✅ JSON field
    activity_level: "",
    meal_structure: "",
    cooking_time: "",
    food_allergies: [], // ✅ JSON field
  });

  useEffect(() => {
    async function fetchProfile() {
      try {
        console.log("[DEBUG] Fetching user profile...");
  
        const response = await fetch(`${API_URL}/get_user_profile`, {
          method: "GET",
          credentials: "include",
        });
  
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
  
        const data = await response.json();  // ✅ Ensure response is correctly parsed
        console.log("[DEBUG] User Profile Data:", data);
  
        // ✅ Ensure JSON parsing for `household_ages` and `food_allergies`
        setFormData({
          ...data,
          household_ages: typeof data.household_ages === "string" ? JSON.parse(data.household_ages) : data.household_ages,
          food_allergies: typeof data.food_allergies === "string" ? JSON.parse(data.food_allergies) : data.food_allergies,
        });
  
      } catch (error) {
        console.error("[ERROR] Fetching User Profile:", error);
      }
    }
  
    fetchProfile();
  }, []);
  
  const handleChange = (key: string, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      const response = await fetch(`${API_URL}/update_user_profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // ✅ Ensures session-based authentication
        body: JSON.stringify({
          ...formData,
          household_ages: JSON.stringify(formData.household_ages),
          food_allergies: JSON.stringify(formData.food_allergies),
        }),
      });

      if (response.ok) {
        console.log("[DEBUG] Profile updated successfully");
      } else {
        console.error("[ERROR] Failed to update profile");
      }
    } catch (error) {
      console.error("[ERROR] Updating Profile:", error);
    }
  };

  return (

    <>
    {/* Navigation Icons fixed at the top of the viewport */}
    <div className="fixed top-0 left-0 w-full z-50">
      <div className="relative w-full max-w-7xl mx-auto p-4">
        <div className="flex items-center justify-end space-x-4">
          <motion.div 
            whileHover={{ scale: 1.1 }}
            className="backdrop-blur-md bg-white/10 p-2 rounded-xl cursor-pointer"
            onClick={() => router.push("/dashboard")}
          >
            <Image 
              src="/dashboard-icon.png" 
              alt="Dashboard" 
              width={40} 
              height={40} 
              className="rounded-lg"
            />
          </motion.div>

        </div>
      </div>
    </div>
    <div className="flex flex-col items-center justify-center min-h-screen text-white">


      <div className="glass-card p-8 w-full max-w-xl shadow-lg rounded-lg bg-opacity-30 backdrop-blur-md">
        <h1 className="text-3xl font-bold text-center mb-6">Your Profile</h1>

        <div className="space-y-4">
          <label className="block">Diet:
            <input type="text" value={formData.diet} onChange={(e) => handleChange("diet", e.target.value)}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white" />
          </label>

          <label className="block">Health Goals:
            <input type="text" value={formData.goals} onChange={(e) => handleChange("goals", e.target.value)}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white" />
          </label>

          <label className="block">Medical Conditions:
            <input type="text" value={formData.medical_conditions} onChange={(e) => handleChange("medical_conditions", e.target.value)}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white" />
          </label>

          <label className="block">Grocery Budget:
            <input type="text" value={formData.grocery_budget} onChange={(e) => handleChange("grocery_budget", e.target.value)}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white" />
          </label>

          <label className="block">Meal Preferences:
            <input type="text" value={formData.meal_preferences} onChange={(e) => handleChange("meal_preferences", e.target.value)}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white" />
          </label>

          <label className="block">Activity Level:
            <input type="text" value={formData.activity_level} onChange={(e) => handleChange("activity_level", e.target.value)}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white" />
          </label>

          {/* ✅ Household Age Input */}
          <label className="block">Household Ages:
            <input type="text"
              value={formData.household_ages.ages.join(", ")}
              onChange={(e) => handleChange("household_ages", { count: e.target.value.split(",").length, ages: e.target.value.split(",").map(age => age.trim()) })}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white"
            />
          </label>

          <label className="block">Meal Structure:
            <input type="text" value={formData.meal_structure} onChange={(e) => handleChange("meal_structure", e.target.value)}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white" />
          </label>

          <label className="block">Cooking Time:
            <input type="text" value={formData.cooking_time} onChange={(e) => handleChange("cooking_time", e.target.value)}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white" />
          </label>

          {/* ✅ Food Allergies Input */}
          <label className="block">Food Allergies:
            <input type="text"
              value={formData.food_allergies.join(", ")}
              onChange={(e) => handleChange("food_allergies", e.target.value.split(",").map(allergy => allergy.trim()))}
              className="w-full p-2 rounded border border-gray-400 bg-black text-white"
            />
          </label>
        </div>

        <button onClick={handleSave} className="bg-green-500 text-white px-6 py-3 rounded-lg mt-6 w-full">
          Save Profile
        </button>
      </div>
    </div>
    </>
  );
}