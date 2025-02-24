"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bell, Settings, Home, User, Save, MessageCircle } from "lucide-react";
import ChatWindow from "@/components/ChatWindow";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function ProfilePage() {
    const router = useRouter();

    // Profile state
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
        food_allergies: [],
    });

    // Chat state
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatInput, setChatInput] = useState("");
    const [chatResponse, setChatResponse] = useState("");
    const [chatLoading, setChatLoading] = useState(false);

    // Fetch profile data
    useEffect(() => {
        async function fetchProfile() {
            try {
                const response = await fetch(`${API_URL}/get_user_profile`, {
                    method: "GET",
                    credentials: "include",
                });
                if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
                const data = await response.json();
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

    // Handle form changes
    const handleChange = (key, value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    // Save profile data
    const handleSave = async () => {
        try {
            const response = await fetch(`${API_URL}/update_user_profile`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    ...formData,
                    household_ages: JSON.stringify(formData.household_ages),
                    food_allergies: JSON.stringify(formData.food_allergies),
                }),
            });
            if (response.ok) {
                console.log("[DEBUG] Profile updated successfully.");
            } else {
                console.error("[ERROR] Failed to update profile.");
            }
        } catch (error) {
            console.error("[ERROR] Updating Profile:", error);
        }
    };

    // Chat submission
    const handleChatSubmit = async () => {
        if (!chatInput.trim()) return;
        setChatLoading(true);

        try {
            const response = await fetch(`${API_URL}/ai_assistant`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ query: chatInput }),
                credentials: "include",
            });

            const data = await response.json();
            if (response.ok) {
                setChatResponse(data.reply);
            } else {
                setChatResponse("⚠️ Failed to get a response. Please try again.");
            }
        } catch (error) {
            setChatResponse("⚠️ Network error. Please try again.");
        } finally {
            setChatLoading(false);
            setChatInput("");
        }
    };

    return (
        <div className="relative min-h-screen bg-gray-900 text-white overflow-hidden">
            {/* Animated Background Gradients */}
            <motion.div
                animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
                transition={{ duration: 10, repeat: Infinity }}
                className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full blur-3xl"
            />
            <motion.div
                animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
                transition={{ duration: 8, repeat: Infinity }}
                className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl"
            />

            {/* Navigation Bar */}
            <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
                <div className="max-w-7xl mx-auto px-4 py-3">
                    <div className="flex items-center justify-between">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent"
                        >
                            Profile
                        </motion.div>
                        <div className="flex items-center space-x-4">
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                                onClick={() => router.push("/dashboard")}
                            >
                                <Home size={20} />
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                            >
                                <Bell size={20} />
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                            >
                                <Settings size={20} />
                            </motion.button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="relative pt-24 px-4 pb-6">
                <div className="max-w-2xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-black/30 border border-white/10 rounded-2xl backdrop-blur-xl p-8"
                    >
                        <h1 className="text-3xl font-bold mb-8 bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent text-center">
                            Your Profile
                        </h1>

                        {/* Profile Form */}
                        <div className="space-y-4">
                            {Object.entries(formData).map(([key, value]) => (
                                <motion.div key={key} className="group" whileHover={{ scale: 1.01 }}>
                                    <label className="block text-gray-300 text-sm font-medium mb-2">
                                        {key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}:
                                    </label>
                                    <input
                                        type="text"
                                        value={
                                            key === "household_ages"
                                                ? value.ages.join(", ")
                                                : key === "food_allergies"
                                                ? value.join(", ")
                                                : value
                                        }
                                        onChange={(e) =>
                                            handleChange(
                                                key,
                                                key === "household_ages"
                                                    ? { count: e.target.value.split(",").length, ages: e.target.value.split(",") }
                                                    : key === "food_allergies"
                                                    ? e.target.value.split(",").map((a) => a.trim())
                                                    : e.target.value
                                            )
                                        }
                                        className="w-full p-3 rounded-lg bg-black/50 border border-white/10 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
                                    />
                                </motion.div>
                            ))}
                        </div>

                        {/* Save Button */}
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleSave}
                            className="w-full mt-8 p-4 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 text-white font-medium flex items-center justify-center space-x-2 hover:from-blue-600 hover:to-purple-600 transition-all duration-200"
                        >
                            <Save size={20} />
                            <span>Save Profile</span>
                        </motion.button>
                    </motion.div>
                </div>
            </main>

            {/* Chat Button */}
            <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsChatOpen(true)}
                className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
            >
                <MessageCircle size={24} />
            </motion.button>

            {/* Chat Window */}
            <ChatWindow
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatResponse={chatResponse}
                chatLoading={chatLoading}
                handleChatSubmit={handleChatSubmit}
            />
        </div>
    );
}
