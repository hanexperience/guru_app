"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function GroceryUnwrapped() {
  const router = useRouter();
  const [insights, setInsights] = useState<Insight[]>([]);
  const [index, setIndex] = useState(0);


  interface Insight {
    title: string;
    value: string;
  }
  
  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const response = await fetch(`${API_URL}/grocery_insights`);
        const data: { frequent_orders: string; spending_trends: string; diet_match: string; fun_facts: string } = await response.json();
        setInsights([
          { title: "🏆 Top Picks of the Year", value: data.frequent_orders || "Exploring new flavors..." },
          { title: "💸 Spending Rhythm", value: data.spending_trends || "Mastering budget harmony..." },
          { title: "🥗 Diet Sync Score", value: data.diet_match || "Perfect harmony achieved!" },
          { title: "🎉 Unexpected Encore", value: data.fun_facts || "Every shop tells a story..." },
        ]);
      } catch (error) {
        console.error("[ERROR] Failed to fetch insights", error);
      }
    };
    

    fetchInsights();
  }, []);

  useEffect(() => {
    if (insights?.length > 1) {
      const interval = setInterval(() => {
        setIndex((prev) => (prev + 1) % insights.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [insights]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Glowing Gradient Circles */}
      <div className="absolute inset-0 flex items-center justify-center">
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.1 }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatType: "mirror",
              delay: i * 0.3
            }}
            className="absolute w-48 h-48 rounded-full blur-xl"
            style={{
              background: `conic-gradient(from ${i * 45}deg, #${Math.floor(Math.random()*16777215).toString(16)}, transparent)`
            }}
          />
        ))}
      </div>

      <motion.h1
        className="text-4xl font-extrabold mb-8 bg-gradient-to-r from-teal-400 to-purple-600 bg-clip-text text-transparent relative z-10"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        🛒 Grocery Unwrapped
      </motion.h1>

      <div className="relative h-[350px] w-full max-w-md z-10">
        <AnimatePresence mode="wait">
          {insights?.map((item: any, i: number) =>
            i === index ? (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="absolute inset-0 flex flex-col items-center justify-center p-6 rounded-2xl shadow-lg backdrop-blur-lg bg-white/10 border border-white/10"
              >
                <motion.h2 className="text-lg font-bold text-center mb-3 text-white">
                  {item.title}
                </motion.h2>
                <motion.p
                  className="text-md text-center font-medium bg-white/10 px-4 py-2 rounded-full backdrop-blur-sm text-white"
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  {item.value}
                </motion.p>
              </motion.div>
            ) : null
          )}
        </AnimatePresence>
      </div>

      {/* Progress Dots */}
      <div className="mt-6 flex gap-2 z-10">
        {insights?.map((_, i) => (
          <motion.div
            key={i}
            className={`h-2 rounded-full transition-all duration-500 ${
              i === index ? "w-6 bg-white" : "w-3 bg-white/30"
            }`}
            onClick={() => setIndex(i)}
            whileHover={{ scale: 1.2 }}
          />
        ))}
      </div>

      {/* "Smart Groceries" Button appears after the last insight */}
      {index === insights?.length - 1 && (
        <motion.button
          onClick={() => router.push("/invoice_summary")}
          className="mt-6 px-6 py-3 bg-green-500 hover:bg-green-600 text-white text-lg font-semibold rounded-lg shadow-lg transition-transform transform hover:scale-105 z-10"
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.2 }}
        >
          Smart Groceries →
        </motion.button>
      )}
    </div>
  );
}
