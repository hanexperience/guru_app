"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";


export default function Profile() {
  const router = useRouter();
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
    async function fetchProfile() {
      try {
        const response = await fetch(`${API_URL}/get_user_profile?user_id=beets`);
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
  
        const data = await response.json();
        setFormData({
          ...data,
          household_ages: data.household_ages || { count: 0, ages: [] },
          food_allergies: data.food_allergies || [],
        });
      } catch (error) {
        console.error("[ERROR] Fetching User Profile:", error);
      }
    }
  
    fetchProfile();
  }, []);
  
  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    const response = await fetch("http://127.0.0.1:5000/update_user_profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...formData,
        household_ages: JSON.stringify(formData.household_ages),
        food_allergies: JSON.stringify(formData.food_allergies),
      }),
    });
    if (response.ok) {
      console.log("Profile updated successfully");
    } else {
      console.error("Failed to update profile");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white">
      <div className="absolute top-4 right-4 flex items-center space-x-4">
        {/* Dashboard Icon */}
        <div className="cursor-pointer" onClick={() => router.push("/dashboard")}> 
          <Image 
            src="/dashboard-icon.png" 
            alt="Dashboard" 
            width={40} 
            height={40} 
            className="rounded-full border border-gray-300 shadow-md hover:shadow-lg transition"
          />
        </div>
      </div>
      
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
        </div>
        
        <button onClick={handleSave} className="bg-green-500 text-white px-6 py-3 rounded-lg mt-6 w-full">
          Save Profile
        </button>
      </div>
    </div>
  );
}
