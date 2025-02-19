"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Settings, User } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function GroceryUnwrapped() {
  const router = useRouter();
  const [insights, setInsights] = useState([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);

  // Fetch User ID
  useEffect(() => {
    async function fetchUserId() {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          setUserId(data.user_id);
        } else {
          router.push("/login");
        }
      } catch (error) {
        console.error("[ERROR] Fetching User ID:", error);
      }
    }

    fetchUserId();
  }, [router]);

  // Fetch Insights
  useEffect(() => {
    if (!userId) return;

    const fetchInsights = async () => {
      try {
        const response = await fetch(`${API_URL}/grocery_insights`, {
          method: "GET",
          credentials: "include",
        });
    
        const data = await response.json();
        setInsights([
          { 
            title: "Frequent Picks", 
            value: data.frequent_orders || "Exploring new flavors...",
            icon: "🏆",
            color: "from-amber-400 to-yellow-500"
          },
          { 
            title: "Spending Rhythm", 
            value: data.spending_trends || "Mastering budget harmony...",
            icon: "💸",
            color: "from-emerald-400 to-teal-500"
          },
          { 
            title: "Diet Sync Score", 
            value: data.diet_match || "Perfect harmony achieved!",
            icon: "🥗",
            color: "from-purple-400 to-indigo-500"
          },
          { 
            title: "Unexpected Encore", 
            value: data.fun_facts || "Every shop tells a story...",
            icon: "🎉",
            color: "from-pink-400 to-rose-500"
          },
        ]);
      } catch (error) {
        console.error("[ERROR] Failed to fetch insights", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchInsights();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.5, 1, 0.5]
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="text-5xl"
        >
          🛒
        </motion.div>
        <motion.p 
          className="mt-4 text-white text-lg font-medium"
          animate={{
            opacity: [0.5, 1, 0.5]
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          Unwrapping your grocery journey...
        </motion.p>
      </div>
    );
  }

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
        className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-amber-600 to-rose-600 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ 
          opacity: [0.2, 0.5, 0.2],
          scale: [1.2, 1, 1.2],
          rotate: [0, -45, 0]
        }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-emerald-400 to-amber-600 rounded-full blur-3xl"
      />

      {/* Top Navigation Bar */}
      <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-bold bg-gradient-to-r from-amber-400 to-rose-400 bg-clip-text text-transparent"
            >
              Grocery Unwrapped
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
        <motion.div
          className="max-w-4xl mx-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
          <motion.h1
            className="text-6xl sm:text-7xl font-black mb-12 text-center"
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <span className="block bg-gradient-to-r from-amber-300 to-rose-500 bg-clip-text text-transparent">
              Your Shopping Story
            </span>
            <motion.span 
              className="absolute -right-10 -top-8 text-6xl transform rotate-12"
              animate={{ 
                rotate: [12, 20, 12],
                scale: [1, 1.2, 1]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                repeatType: "reverse"
              }}
            >
              🛒
            </motion.span>
          </motion.h1>

          {/* Dynamic Insights Display */}
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6 }}
              className="w-full"
            >
              {insights[index] && (
                <div className="relative rounded-2xl bg-black/30 border border-white/10 backdrop-blur-xl overflow-hidden">
                  <motion.div 
                    className={`absolute inset-0 bg-gradient-to-r ${insights[index].color} opacity-10`}
                    animate={{ 
                      opacity: [0.1, 0.2, 0.1],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      repeatType: "reverse"
                    }}
                  />
                  <div className="p-12 relative">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, duration: 0.5, type: "spring" }}
                      className="text-8xl mb-6 text-center"
                    >
                      {insights[index].icon}
                    </motion.div>
                    
                    <motion.h2
                      className="text-3xl sm:text-4xl font-bold text-center mb-6"
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.3, duration: 0.6 }}
                    >
                      {insights[index].title}
                    </motion.h2>
                    
                    <motion.p
                      className="text-3xl sm:text-4xl text-center font-bold bg-gradient-to-r from-amber-300 to-rose-500 bg-clip-text text-transparent"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.5, duration: 0.7 }}
                    >
                      {insights[index].value}
                    </motion.p>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Dots */}
          <div className="mt-10 flex justify-center items-center gap-4">
            {insights.map((_, i) => (
              <motion.button
                key={i}
                onClick={() => setIndex(i)}
                className={`relative h-4 rounded-full cursor-pointer transition-all duration-300 ${
                  i === index ? "w-16 bg-white" : "w-8 bg-white/30"
                }`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                {i === index && (
                  <motion.div
                    className="absolute inset-0 rounded-full bg-white/80 blur-sm -z-10"
                    layoutId="activeBubble"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </motion.button>
            ))}
          </div>

          {/* Action Button */}
          {index === insights.length - 1 && (
            <motion.button
              onClick={() => router.push("/smart_groceries")}
              className="mt-12 mx-auto block"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
            >
              <span className="relative z-10 px-8 py-4 text-xl font-bold text-white rounded-full bg-gradient-to-r from-green-500 to-emerald-600 flex items-center gap-2">
                Discover Smart Groceries
                <motion.span
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  →
                </motion.span>
              </span>
            </motion.button>
          )}
        </motion.div>
      </main>
    </div>
  );
}