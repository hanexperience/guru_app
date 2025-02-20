"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Bell, Settings, ChevronRight, Home, User } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";


export default function Dashboard() {
  const router = useRouter();  // ✅ Define router inside the component
  const [userName, setUserName] = useState("");
  const [hoveredFeature, setHoveredFeature] = useState(null);


  useEffect(() => {
    async function fetchSession() {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
        if (response.ok) {
          const data = await response.json();
          setUserName(data.user_id);
        }
      } catch (error) {
        console.error("[ERROR] Fetching session:", error);
      }
    }
    fetchSession();
  }, []);

const features = [
  {
    title: "AI Assistant",
    description: "Your personal AI manager for shopping, health, and finances",
    icon: "✨",
    link: "/ai-chat",
    color: "from-violet-500 to-fuchsia-500"
  },
  {
    title: "Smart Grocery",
    description: "AI-powered meal planning and grocery lists",
    icon: "🥗",
    link: "#",
    color: "from-emerald-500 to-teal-500",
    action: async function () {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });

        if (!response.ok) {
          console.warn("[WARNING] No active session, redirecting to login...");
          router.push("/login");  // ✅ Now router works correctly
          return;
        }

        const data = await response.json();
        console.log("[DEBUG] User Profile Data:", data);

        const profileComplete =
          (data.diet_type?.trim()) ||
          (data.goals?.trim()) ||
          (data.household?.trim()) ||
          (data.grocery_budget?.trim()) ||
          (data.meal_preferences?.trim());

        if (profileComplete) {
          console.log("[DEBUG] Onboarding complete, navigating to Smart Groceries...");
          router.push("/smart_groceries");
        } else {
          console.log("[DEBUG] User hasn't completed onboarding, redirecting...");
          router.push("/grocery-onboarding");
        }
      } catch (error) {
        console.error("[ERROR] Checking user session:", error);
      }
    }
  },
  
  {
    title: "Budget Master",
    description: "Track spending and discover the best deals",
    icon: "💰",
    link: "/features",
    color: "from-blue-500 to-cyan-500"
  },
  {
    title: "Health Hub",
    description: "Personalized meals for your fitness goals",
    icon: "🏃‍♂️",
    link: "/nutrition_dashboard",
    color: "from-rose-500 to-orange-500"
  }
];
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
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
              Dashboard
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
                onClick={() => router.push("/profile")}
                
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
          {/* Welcome Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">
              Welcome{userName ? `, ${userName}` : ""}
            </h1>
            <p className="text-gray-300 text-lg">
              Your personal command center for a smarter lifestyle
            </p>
          </motion.div>

          {/* Features Grid */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12"
          >
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                onHoverStart={() => setHoveredFeature(index)}
                onHoverEnd={() => setHoveredFeature(null)}
                onClick={() => feature.action ? feature.action() : router.push(feature.link)}
                className="relative group cursor-pointer"
              >
                <div className="relative overflow-hidden rounded-2xl bg-black/30 border border-white/10 backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-white/20">
                  <motion.div 
                    className={`absolute inset-0 bg-gradient-to-r ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}
                  />
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-2xl mb-2">{feature.icon}</span>
                      <h3 className="text-xl font-semibold mt-2 mb-2">{feature.title}</h3>
                      <p className="text-gray-300">{feature.description}</p>
                    </div>
                    <ChevronRight 
                      className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      size={20}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Updates Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-black/30 border border-white/10 rounded-2xl p-6 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">
                Recent Updates
              </h2>
              <Bell size={20} className="text-gray-300" />
            </div>
            <p className="text-gray-300">Your dashboard is up to date. Check back later for new updates.</p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}