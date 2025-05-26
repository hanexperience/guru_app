"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  TrendingUp,
  Award,
  ShoppingCart,
  PieChart,
  Sparkles
} from "lucide-react";

interface TopItem {
  item_name: string;
  count: number;
}

interface CategoryBreakdown {
  category: string;
  spent: number;
}

interface WrapUpData {
  total_spent: number;
  average_spent_per_trip: number;
  top_items: TopItem[];
  category_breakdown: CategoryBreakdown[];
  diet_score: string;
  fun_fact: string;
  points: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

const slides = [
  { id: "welcome", title: "Your 2024 Grocery Journey" },
  { id: "spending", title: "Money Matters" },
  { id: "points", title: "Points Earned" },
  { id: "diet", title: "Health Score" },
  { id: "top-items", title: "Your Top Items" },
  { id: "categories", title: "Category Breakdown" },
  { id: "fun-fact", title: "Fun Fact" },
  { id: "summary", title: "Year in Review" }
];

export default function GroceryWrapUpPage() {
  const [data, setData] = useState<WrapUpData | null>(null);
  const [summary, setSummary] = useState<string>("");
  const [dietAlignment, setDietAlignment] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  // Fetch wrap-up data + AI summary
  useEffect(() => {
    async function fetchWrapUp() {
      try {
        const res = await fetch(`${API_URL}/grocery_wrapup`, { credentials: "include" });
        if (!res.ok) throw new Error("Failed to fetch wrap-up data");
        const wrap: WrapUpData = await res.json();
        setData(wrap);

        const sumRes = await fetch(`${API_URL}/grocery_wrapup_summary`, { credentials: "include" });
        if (sumRes.ok) {
          const { summary, diet_alignment } = await sumRes.json() as { summary: string; diet_alignment?: string };
          setSummary(summary);
          if (diet_alignment) setDietAlignment(diet_alignment);
        }
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    fetchWrapUp();
  }, []);

  // Auto-play slides
  useEffect(() => {
    if (!isAutoPlaying) return;
    const id = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(id);
  }, [isAutoPlaying]);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-xl text-gray-500">Loading your wrap-up...</p>
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-xl text-red-500">{error || "No data available."}</p>
      </div>
    );
  }

  // Pre-calc for category bars
  const maxSpent =
    data.category_breakdown.length > 0
      ? Math.max(...data.category_breakdown.map((c) => c.spent))
      : 0;

  const slideVariants = {
    enter: { opacity: 0, x: 50, scale: 0.95 },
    center: { opacity: 1, x: 0, scale: 1 },
    exit: { opacity: 0, x: -50, scale: 0.95 }
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.1 }
    })
  };

  const renderSlideContent = () => {
    const slide = slides[currentSlide];
    switch (slide.id) {
      case "welcome":
        return (
          <div className="text-center space-y-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", duration: 0.8 }}
              className="w-32 h-32 mx-auto bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-2xl"
            >
              <ShoppingCart className="w-16 h-16 text-white" />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-4"
            >
              <h1 className="text-5xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Your 2024
              </h1>
              <h2 className="text-6xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Grocery Journey
              </h2>
              <p className="text-xl text-gray-600 max-w-md mx-auto">
                Let’s explore your year of smart shopping and healthy choices
              </p>
            </motion.div>
          </div>
        );

      case "spending":
        return (
          <div className="text-center space-y-12">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
              className="space-y-6"
            >
              <TrendingUp className="w-20 h-20 text-emerald-500 mx-auto" />
              <h2 className="text-4xl font-bold text-gray-800">You spent</h2>
              <div className="relative">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", delay: 0.5 }}
                  className="text-8xl font-black bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent"
                >
                  ${data.total_spent.toLocaleString()}
                </motion.div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8 }}
                  className="absolute -top-4 -right-4 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-sm font-semibold transform rotate-12"
                >
                  Smart!
                </motion.div>
              </div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                className="text-xl text-gray-600"
              >
                That’s ${data.average_spent_per_trip.toFixed(2)} per trip on average
              </motion.p>
            </motion.div>
          </div>
        );

      case "points":
        return (
          <div className="text-center space-y-12">
            <motion.div
              initial={{ rotate: -180, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", duration: 1 }}
              className="w-40 h-40 mx-auto bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400 rounded-full flex items-center justify-center shadow-2xl"
            >
              <Award className="w-20 h-20 text-white" />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="space-y-6"
            >
              <h2 className="text-4xl font-bold text-gray-800">Points Earned</h2>
              <div className="text-8xl font-black bg-gradient-to-r from-yellow-500 to-orange-500 bg-clip-text text-transparent">
                {data.points.toLocaleString()}
              </div>
              <p className="text-xl text-gray-600">You’re a grocery rewards champion! 🏆</p>
            </motion.div>
          </div>
        );

      case "diet":
        return (
          <div className="text-center space-y-12">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
              className="space-y-8"
            >
              <div className="w-32 h-32 mx-auto bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-2xl">
                <Sparkles className="w-16 h-16 text-white" />
              </div>
              <h2 className="text-4xl font-bold text-gray-800">Diet Alignment</h2>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.5 }}
                className="relative"
              >
             <div className="text-4xl font-black bg-gradient-to-r from-green-500 to-emerald-500 bg-clip-text text-transparent">
                {dietAlignment || data.diet_score}
                </div>
                <motion.div
                  initial={{ opacity: 0, rotate: -12 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  transition={{ delay: 0.8 }}
                  className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-green-100 text-green-800 px-4 py-2 rounded-full text-lg font-semibold"
                >
                  Keep it up! 🌱
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        );

      case "top-items":
        return (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold text-gray-800 mb-2">Your Top 5 Items</h2>
              <p className="text-xl text-gray-600">The groceries you couldn’t live without</p>
            </div>
            <div className="space-y-4">
              {data.top_items.map((item, idx) => (
                <motion.div
                  key={idx}
                  custom={idx}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-emerald-100"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white ${
                          idx === 0
                            ? "bg-gradient-to-r from-yellow-400 to-orange-400"
                            : idx === 1
                            ? "bg-gradient-to-r from-gray-300 to-gray-400"
                            : idx === 2
                            ? "bg-gradient-to-r from-orange-400 to-red-400"
                            : "bg-gradient-to-r from-emerald-400 to-teal-400"
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-gray-800">{item.item_name}</h3>
                        <p className="text-gray-600">Purchased {item.count} times</p>
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-emerald-600">{item.count}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case "categories":
        return (
          <div className="w-full max-h-[70vh] space-y-8 overflow-y-auto">
            <div className="text-center">
              <PieChart className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
              <h2 className="text-4xl font-bold text-gray-800 mb-2">Category Breakdown</h2>
              <p className="text-xl text-gray-600">Where your money went</p>
            </div>
            <div className="space-y-4">
              {data.category_breakdown.map((cat, i) => (
                <motion.div
                  key={i}
                  custom={i}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-emerald-100"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-semibold text-gray-800">{cat.category}</h3>
                    <span className="text-2xl font-bold text-gray-800">${cat.spent.toFixed(2)}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(cat.spent / maxSpent) * 100}%` }}
                      transition={{ delay: i * 0.2, duration: 1 }}
                      className="bg-gradient-to-r from-emerald-400 to-teal-400 h-3 rounded-full"
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case "fun-fact":
        return (
          <div className="text-center space-y-8">
            <Sparkles className="w-20 h-20 text-emerald-500 mx-auto" />
            <h2 className="text-4xl font-bold text-gray-800">Fun Fact</h2>
            <p className="text-xl text-gray-600 max-w-lg mx-auto">{data.fun_fact}</p>
          </div>
        );

      case "summary":
        return (
          <div className="text-center space-y-8 px-6">
            <h2 className="text-4xl font-bold text-gray-800">Year in Review</h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto whitespace-pre-line">{summary}</p>
          </div>
        );

      default:
        return null;
    }
  };

  
  return (
    // 1) Page wrapper with gradient + overflow-hidden
    <div className="relative bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 overflow-hidden min-h-screen">
      
      {/* 2) Floating “blobs” */}
      <div className="absolute -top-20 -left-20 w-72 h-72 bg-emerald-300 rounded-full filter blur-3xl opacity-50" />
      <div className="absolute top-16 right-[-4rem] w-60 h-60 bg-teal-300 rounded-full filter blur-2xl opacity-40" />
      <div className="absolute bottom-[-2rem] left-1/4 w-80 h-80 bg-cyan-300 rounded-full filter blur-3xl opacity-30" />

      {/* 3) Main content container */}
      <div className="relative z-10 p-6 max-w-4xl mx-auto flex flex-col items-center justify-center h-screen">
        
        {/* 4) Custom header */}
        <header className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            Grocery Wrapped
          </h1>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setIsAutoPlaying(!isAutoPlaying)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors
                ${isAutoPlaying
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-white border border-emerald-100 text-emerald-600 hover:bg-emerald-50"}
              `}
            >
              {isAutoPlaying ? "Pause" : "Auto Play"}
            </button>
            <div className="text-sm text-gray-600">
              {currentSlide + 1} / {slides.length}
            </div>
          </div>
        </header>

        {/* 5) Slides + controls (unchanged logic) */}
        <AnimatePresence exitBeforeEnter>
          <motion.div
            key={slides[currentSlide].id}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5 }}
            className="flex-grow flex items-center justify-center"
          >
            {renderSlideContent()}
          </motion.div>
        </AnimatePresence>

        <footer className="flex items-center justify-center space-x-6 mt-8">
          <button
            onClick={prevSlide}
            className="p-3 bg-white rounded-full shadow hover:shadow-md ring-emerald-200"
          >
            <ChevronRight className="w-6 h-6 transform rotate-180 text-emerald-500" />
          </button>
          <button
            onClick={nextSlide}
            className="p-3 bg-white rounded-full shadow hover:shadow-md ring-emerald-200"
          >
            <ChevronRight className="w-6 h-6 text-emerald-500" />
          </button>
        </footer>
      </div>
    </div>
  );
}