"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function GroceryUnwrapped() {
  const router = useRouter();
  const [insights, setInsights] = useState<Insight[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  interface Insight {
    title: string;
    value: string;
    icon: string;
    color: string;
  }

  // ✅ Step 1: Fetch User ID Before Making API Calls
  useEffect(() => {
    async function fetchUserId() {
      try {
        console.log("[DEBUG] Fetching user ID...");
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] User Logged In:", data.user_id);
          setUserId(data.user_id);
        } else {
          console.warn("[WARNING] No active session, redirecting to login...");
          router.push("/login");
        }
      } catch (error) {
        console.error("[ERROR] Fetching User ID:", error);
      }
    }

    fetchUserId();
  }, [router]);

  // ✅ Step 2: Fetch Grocery Insights When User ID Is Available
  useEffect(() => {
    if (!userId) return; // ✅ Wait until userId is available

    const fetchInsights = async () => {
      try {
        console.log("[DEBUG] Fetching insights for user...");
        const response = await fetch(`${API_URL}/grocery_insights`, {
          method: "GET",
          credentials: "include",
        });
    
        const responseText = await response.text(); // ✅ Read response as text to debug
        console.log("[DEBUG] Raw API Response:", responseText);
    
        if (!response.ok) {
          throw new Error(`API Error: ${response.status} - ${responseText}`);
        }
    
        const data = JSON.parse(responseText); // ✅ Convert JSON after debugging
        setInsights([
          { 
            title: "Top Picks of the Year", 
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
  }, [userId]); // ✅ Ensure it only runs when userId is available

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black flex flex-col items-center justify-center">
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
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Animated Glassmorphic Bubbles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ 
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
              scale: Math.random() * 0.5 + 0.5 
            }}
            animate={{ 
              x: [
                Math.random() * window.innerWidth,
                Math.random() * window.innerWidth
              ],
              y: [
                Math.random() * window.innerHeight,
                Math.random() * window.innerHeight
              ],
              scale: [
                Math.random() * 0.5 + 0.5,
                Math.random() * 0.8 + 0.8
              ]
            }}
            transition={{
              duration: 20 + (i * 5),
              repeat: Infinity,
              repeatType: "reverse",
              ease: "easeInOut"
            }}
            className="absolute rounded-full blur-xl backdrop-blur-sm bg-white/5"
            style={{
              width: `${Math.random() * 200 + 100}px`,
              height: `${Math.random() * 200 + 100}px`,
              border: '1px solid rgba(255,255,255,0.1)'
            }}
          />
        ))}
      </div>

      {/* Warm Gradients Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-amber-900/20 to-transparent mix-blend-overlay"></div>

      {/* Main Content */}
      <motion.div
        className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <motion.h1
          className="text-6xl sm:text-7xl font-black mb-12 text-center relative"
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <span className="block bg-gradient-to-r from-amber-300 to-rose-500 bg-clip-text text-transparent">
            Grocery Unwrapped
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
            className="w-full relative"
          >
            {insights[index] && (
              <div className="relative overflow-hidden rounded-3xl backdrop-blur-xl bg-white/10 border border-white/20 shadow-2xl">
                <div className={`absolute inset-0 bg-gradient-to-br ${insights[index].color} opacity-20`}></div>
                <div className="p-12 relative z-10">
                  {/* Icon with Glow */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, duration: 0.5, type: "spring" }}
                    className="text-8xl mb-6 mx-auto"
                  >
                    <span className="relative inline-block">
                      {insights[index].icon}
                      <span className={`absolute inset-0 rounded-full blur-xl bg-gradient-to-r ${insights[index].color} opacity-30 transform scale-150`}></span>
                    </span>
                  </motion.div>
                  
                  {/* Title with Animated Underline */}
                  <motion.h2
                    className="text-3xl sm:text-4xl font-extrabold text-center mb-6 text-white relative"
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.6 }}
                  >
                    {insights[index].title}
                    <motion.span
                      className={`block h-1 mx-auto mt-2 bg-gradient-to-r ${insights[index].color} rounded-full`}
                      initial={{ width: 0 }}
                      animate={{ width: "40%" }}
                      transition={{ delay: 0.7, duration: 0.8 }}
                    />
                  </motion.h2>
                  
                  {/* Value with Dynamic Animation */}
                  <motion.div
                    className="relative"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5, duration: 0.7 }}
                  >
                    <motion.p
                      className="text-3xl sm:text-5xl text-center font-bold px-4 py-6 block bg-gradient-to-r from-amber-300 to-rose-500 bg-clip-text text-transparent"
                      initial={{ scale: 0.9 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.6, duration: 0.5 }}
                    >
                      {insights[index].value}
                    </motion.p>
                    <motion.div 
                      className={`absolute -inset-1 rounded-full blur-xl bg-gradient-to-r ${insights[index].color} opacity-10 -z-10`}
                      animate={{ 
                        scale: [1, 1.05, 1],
                        opacity: [0.1, 0.2, 0.1],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        repeatType: "reverse"
                      }}
                    />
                  </motion.div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Interactive Navigation */}
        <div className="mt-10 flex justify-center items-center gap-2 sm:gap-4 z-10">
          {insights.map((_, i) => (
            <motion.button
              key={i}
              onClick={() => setIndex(i)}
              className={`relative h-3 sm:h-4 rounded-full cursor-pointer transition-all duration-300 ${
                i === index ? "w-12 sm:w-16 bg-white" : "w-6 sm:w-8 bg-white/30"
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

        {/* Animated Button */}
        {index === insights.length - 1 && (
          <motion.button
            onClick={() => router.push("/smart_groceries")}
            className="mt-12 relative overflow-hidden"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
          >
            <span className="relative z-10 px-8 py-4 text-xl font-bold text-white rounded-full bg-gradient-to-r from-green-500 to-emerald-600 flex items-center gap-2 shadow-lg">
              Discover Smart Groceries
              <motion.span
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1, repeat: Infinity }}
              >
                →
              </motion.span>
            </span>
            <motion.div
              className="absolute inset-0 rounded-full blur-md bg-green-400 opacity-30"
              animate={{ 
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                repeatType: "reverse"
              }}
            />
          </motion.button>
        )}
      </motion.div>
    </div>
  );
}