"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bell, Settings, Home, Save, MessageCircle, Sun, Moon } from "lucide-react";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function ProfilePage() {
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("light");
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

  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [userName, setUserName] = useState("");
  

  // Load and apply theme
  useEffect(() => {
    const saved = (localStorage.getItem("theme") as "light" | "dark") || "light";
    setTheme(saved);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Fetch profile data
  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch(`${API_URL}/get_user_profile`, { credentials: "include" });
        if (!res.ok) throw new Error(res.statusText);
        const data = await res.json();
        setFormData(data);
      } catch (e) {
        console.error(e);
      }
    }
    fetchProfile();
  }, []);

  const handleChange = (key: string, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      const res = await fetch(`${API_URL}/update_user_profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error(res.statusText);
    } catch (e) {
      console.error(e);
    }
  };

  const handleChatSubmit = async () => {
    if (!chatInput) return;
    setChatLoading(true);
    try {
      const res = await fetch(`${API_URL}/ai_assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ query: chatInput }),
      });
      const data = await res.json();
      setChatResponse(res.ok ? data.reply : "⚠️ Error retrieving response.");
    } catch {
      setChatResponse("⚠️ Network error.");
    } finally {
      setChatLoading(false);
      setChatInput("");
    }
  };

  return (
    <div className={`relative min-h-screen ${theme === 'light' ? 'bg-gray-50 text-gray-900' : 'bg-gray-900 text-white'} overflow-hidden`}>      
      {/* Theme toggle */}
      <button
        onClick={() => setTheme(t => (t === 'light' ? 'dark' : 'light'))}
        className="fixed top-4 right-4 z-50 p-2 rounded-full bg-white dark:bg-gray-800 shadow-lg"
      >
        {theme === 'light' ? <Moon size={20} className="text-gray-700" /> : <Sun size={20} className="text-yellow-400" />}
      </button>

      <NavBar
        theme={theme}
        toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
        />
        
      <div className="flex h-screen pt-16">
        <Sidebar theme={theme} userName={formData.diet || 'User'} />

        {/* Main content area */}
        <main className="flex-1 overflow-y-auto p-8 lg:p-12">
        <h1
                className="text-3xl font-bold dashboard-heading"
                style={{ color: "#00E676" }}
              >
                Your Profile
              </h1>

          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-3xl shadow-lg p-8">
            <form className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.entries(formData).map(([key, value]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </label>
                  <input
                    type="text"
                    value={typeof value === 'object' ? JSON.stringify(value) : (value as string)}
                    onChange={e => handleChange(key, e.target.value)}
                    className="w-full p-3 bg-gray-50 dark:bg-white-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition"
                  />
                </div>
              ))}
            </form>

            <button
              onClick={handleSave}
              className="mt-8 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-md transition"
            >
              <Save size={20} className="inline mr-2" /> Save Changes
            </button>
          </div>
        </main>
      </div>

      {/* Chat trigger */}
      <motion.button
        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-xl z-50"
      >
        <MessageCircle size={24} />
      </motion.button>

      {/* ChatWindow would go here */}
    </div>
  );
}
