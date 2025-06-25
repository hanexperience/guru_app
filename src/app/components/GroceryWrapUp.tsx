'use client'

import React, { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight,
  TrendingUp,
  Award,
  ShoppingCart,
  PieChart,
  Sparkles,
  Play,
  Pause
} from 'lucide-react'

export interface TopItem {
  item_name: string
  count: number
}

export interface CategoryBreakdown {
  category: string
  spent: number
}

export interface WrapUpData {
  total_spent: number
  average_spent_per_trip: number
  top_items: TopItem[]
  category_breakdown: CategoryBreakdown[]
  diet_score: string
  fun_fact: string
  points: number
}
import useSupabaseSession from "@/lib/useSupabaseSession";

const API_URL = process.env.NEXT_PUBLIC_API_URL!

const slides = [
  { id: 'welcome',     title: 'Your 2024 Grocery Journey' },
  { id: 'spending',    title: 'Money Matters' },
  { id: 'points',      title: 'Points Earned' },
  { id: 'diet',        title: 'Health Score' },
  { id: 'top-items',   title: 'Your Top Items' },
  { id: 'categories',  title: 'Category Breakdown' },
  { id: 'fun-fact',    title: 'Fun Fact' },
  { id: 'summary',     title: 'Year in Review' },
]


export default function GroceryWrapUp() {
  const { session } = useSupabaseSession(); // Assuming you have access to this
  const [data, setData] = useState<WrapUpData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)
  const [summary, setSummary]     = useState<string>('')
  const [dietAlignment, setDietAlignment] = useState<string>('')


  // ✅ 1. Add state to hold your auth token
  const [authToken, setAuthToken] = useState<string | null>(null);

  // ✅ 2. Add an effect to log in to your backend and get the token
  useEffect(() => {
    if (!session?.user?.id) return;

    const loginToBackend = async () => {
      try {
        const response = await fetch(`${API_URL}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: session.user.id })
        });
        if (!response.ok) throw new Error('Backend login failed');
        const data = await response.json();
        setAuthToken(data.token);
      } catch (error) {
        console.error("Backend login error:", error);
        setError("Could not authenticate with the server.");
        setLoading(false); // Stop loading on auth error
      }
    };

    loginToBackend();
  }, [session]);

  // ✅ 3. Update your main data-fetching effect
  useEffect(() => {
    // Wait until you have the token before running
    if (!authToken) return;

    async function generateAndFetchWrapUp() {
      // setLoading(true) is already the default, so no need to set it again
      try {
        // --- THIS IS THE FIX ---
        const res = await fetch(`${API_URL}/generate_wrapup`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`
          }
        });
        // --- END FIX ---

        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.error || 'Failed to generate wrap-up data');
        }

        const wrapUp = await res.json();
        setData(wrapUp);
        setSummary(wrapUp.summary);
        if (wrapUp.diet_alignment) {
          setDietAlignment(wrapUp.diet_alignment);
        }

      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }

  generateAndFetchWrapUp();
  }, [authToken]); // This effect now depends on the authToken

// The empty dependency array is correct, as we only want this to run on mount.

  // autoplay
  useEffect(() => {
    if (!isAutoPlaying) return
    const id = setInterval(() => {
      setCurrentSlide((s) => (s + 1) % slides.length)
    }, 4000)
    return () => clearInterval(id)
  }, [isAutoPlaying])

  const nextSlide = () => setCurrentSlide((s) => (s + 1) % slides.length)
  const prevSlide = () => setCurrentSlide((s) => (s - 1 + slides.length) % slides.length)

  // GlassCard moved here so it's always defined
  const GlassCard = ({ children, className = '', gradient = '' }: {
    children: React.ReactNode; className?: string; gradient?: string
  }) => (
    <div className={`
      relative backdrop-blur-xl bg-white/20 
      border border-white/30 rounded-3xl 
      shadow-2xl shadow-black/10
      ${gradient} ${className}
    `}>
      <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-white/20 to-transparent rounded-3xl" />
      <div className="relative z-10">{children}</div>
    </div>
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
        <GlassCard className="p-8">
          <p className="text-xl text-gray-600">Loading your wrap-up…</p>
        </GlassCard>
      </div>
    )
  }
  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
        <GlassCard className="p-8">
          <p className="text-xl text-red-500">{error || 'No data available.'}</p>
        </GlassCard>
      </div>
    )
  }

  // safe data references
  const breakdown = data.top_categories || []; // Use the correct key: 'top_categories'
  const maxSpent  = breakdown.length > 0
    ? Math.max(...breakdown.map((c) => c.amount)) // And the correct nested key: 'amount'
    : 0;

  const slideVariants = {
    enter: { opacity: 0, x: 30, scale: 0.98 },
    center: { opacity: 1, x: 0, scale: 1 },
    exit: { opacity: 0, x: -30, scale: 0.98 }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.08, duration: 0.4 }
    })
  };


  const renderSlideContent = () => {
    const slide = slides[currentSlide];
    switch (slide.id) {
      case "welcome":
        return (
          <div className="text-center space-y-12">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", duration: 1.2, delay: 0.2 }}
              className="relative mx-auto w-28 h-28"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-400 rounded-full shadow-2xl shadow-emerald-500/30" />
              <div className="absolute inset-2 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                <ShoppingCart className="w-12 h-12 text-white" />
              </div>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="space-y-6"
            >
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Your 2024
              </h1>
              <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Grocery Journey
              </h2>
              <p className="text-lg text-gray-700 max-w-md mx-auto leading-relaxed">
                Discover your year of mindful shopping and healthy choices ✨
              </p>
            </motion.div>
          </div>
        );

      case "spending":
        return (
          <div className="text-center space-y-10">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
            >
              <GlassCard className="p-8 max-w-md mx-auto" gradient="bg-gradient-to-br from-emerald-500/20 to-teal-500/20">
                <TrendingUp className="w-16 h-16 text-emerald-600 mx-auto mb-6" />
                <h2 className="text-2xl font-semibold text-gray-800 mb-4">Total Spent</h2>
                <div className="relative">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", delay: 0.5 }}
                    className="text-5xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent"
                  >
                    ${data.total_spent.toLocaleString()}
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.8 }}
                    className="absolute -top-2 -right-6 bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-3 py-1 rounded-full text-sm font-semibold transform rotate-12 shadow-lg"
                  >
                    Smart! 💰
                  </motion.div>
                </div>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1 }}
                  className="text-gray-600 mt-4"
                >
                  ${data.average_spent_per_trip.toFixed(2)} average per trip
                </motion.p>
              </GlassCard>
            </motion.div>
          </div>
        );

      case "points":
        return (
          <div className="text-center space-y-10">
            <motion.div
              initial={{ rotate: -90, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", duration: 1 }}
            >
              <GlassCard className="p-8 max-w-md mx-auto" gradient="bg-gradient-to-br from-yellow-500/20 to-orange-500/20">
                <div className="relative w-20 h-20 mx-auto mb-6">
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400 rounded-full shadow-2xl shadow-orange-500/30" />
                  <div className="absolute inset-2 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                    <Award className="w-10 h-10 text-white" />
                  </div>
                </div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-4">Rewards Earned</h2>
                <div className="text-5xl font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent mb-2">
                  {(data.points_earned || 0).toLocaleString()}
                </div>
                <p className="text-gray-600">points collected this year! 🏆</p>
              </GlassCard>
            </motion.div>
          </div>
        );

      case "diet":
        return (
          <div className="text-center space-y-10">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
            >
              <GlassCard className="p-8 max-w-md mx-auto" gradient="bg-gradient-to-br from-green-500/20 to-emerald-500/20">
                <div className="relative w-20 h-20 mx-auto mb-6">
                  <div className="absolute inset-0 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full shadow-2xl shadow-green-500/30" />
                  <div className="absolute inset-2 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                    <Sparkles className="w-10 h-10 text-white" />
                  </div>
                </div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-4">Health Score</h2>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", delay: 0.5 }}
                  className="space-y-3"
                >
                  <div className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                    {dietAlignment || data.diet_score}
                  </div>
                  <div className="inline-block bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-semibold">
                    Keep thriving! 🌱
                  </div>
                </motion.div>
              </GlassCard>
            </motion.div>
          </div>
        );
  

      case "top-items":
        return (
          <div className="space-y-8 max-w-2xl mx-auto">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Your Top 5 Items</h2>
              <p className="text-gray-600">Your grocery hall of fame</p>
            </div>
            <div className="space-y-3">
              {data.top_items.map((item, idx) => (
                <motion.div
                  key={idx}
                  custom={idx}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <GlassCard className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div
                          className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-lg shadow-lg ${
                            idx === 0
                              ? "bg-gradient-to-r from-yellow-400 to-orange-400"
                              : idx === 1
                              ? "bg-gradient-to-r from-gray-400 to-gray-500"
                              : idx === 2
                              ? "bg-gradient-to-r from-amber-500 to-orange-500"
                              : "bg-gradient-to-r from-emerald-400 to-teal-400"
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-800">{item.item_name}</h3>
                          <p className="text-gray-600 text-sm">{item.count} purchases</p>
                        </div>
                      </div>
                      <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                        {item.count}
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          </div>
        );

case "categories":
        return (
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="text-center">
              <PieChart className="w-12 h-12 text-emerald-600 mx-auto mb-4" />
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Spending Breakdown</h2>
              <p className="text-gray-600">Where your grocery budget went</p>
            </div>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {data.top_categories.map((cat, i) => (
                <motion.div
                  key={i}
                  custom={i}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <GlassCard className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-gray-800">{cat.category}</h3>
                      <span className="text-xl font-bold text-gray-800">${(cat.amount || 0).toFixed(0)}</span>
                    </div>
                    <div className="w-full bg-gray-200/50 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${((cat.amount || 0) / (data.total_spent || 1)) * 100}%` }}
                        transition={{ delay: i * 0.1, duration: 0.8 }}
                        className="bg-gradient-to-r from-emerald-400 to-teal-400 h-2 rounded-full shadow-sm"
                      />
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          </div>
        );
      case "fun-fact":
        return (
          <div className="text-center space-y-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
            >
              <GlassCard className="p-8 max-w-lg mx-auto" gradient="bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                <Sparkles className="w-16 h-16 text-purple-600 mx-auto mb-6" />
                <h2 className="text-3xl font-bold text-gray-800 mb-6">Fun Fact</h2>
                <p className="text-lg text-gray-700 leading-relaxed">{data.fun_fact}</p>
              </GlassCard>
            </motion.div>
          </div>
        );

      case "summary":
        return (
          <div className="text-center space-y-8 max-w-2xl mx-auto">
            <GlassCard className="p-8" gradient="bg-gradient-to-br from-indigo-500/20 to-purple-500/20">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Year in Review</h2>
              <p className="text-lg text-gray-700 leading-relaxed whitespace-pre-line">{summary}</p>
            </GlassCard>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 overflow-hidden min-h-screen">
      {/* Enhanced floating elements */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-300/30 rounded-full filter blur-3xl" />
      <div className="absolute top-20 right-[-6rem] w-80 h-80 bg-teal-300/25 rounded-full filter blur-3xl" />
      <div className="absolute bottom-[-4rem] left-1/3 w-96 h-96 bg-cyan-300/20 rounded-full filter blur-3xl" />
      <div className="absolute top-1/2 left-[-2rem] w-64 h-64 bg-purple-300/15 rounded-full filter blur-2xl" />

      <div className="relative z-10 p-6 max-w-5xl mx-auto flex flex-col h-screen">
        {/* Refined header */}
        <header className="flex justify-between items-center mb-8 pt-4">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            Grocery Wrapped ✨
          </h1>
          <div className="flex items-center space-x-4">
            <GlassCard className="px-4 py-2">
              <button
                onClick={() => setIsAutoPlaying(!isAutoPlaying)}
                className="flex items-center space-x-2 text-sm font-medium text-gray-700 hover:text-emerald-600 transition-colors"
              >
                {isAutoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isAutoPlaying ? "Pause" : "Auto"}</span>
              </button>
            </GlassCard>
            <div className="text-sm text-gray-600 font-medium">
              {currentSlide + 1} / {slides.length}
            </div>
          </div>
        </header>

        {/* Slides container */}
        <div className="flex-grow flex items-center justify-center py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={slides[currentSlide].id}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="w-full max-w-4xl"
            >
              {renderSlideContent()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation footer */}
        <footer className="flex items-center justify-center space-x-4 pb-6">
          <button
            onClick={prevSlide}
            className="group p-3 rounded-full backdrop-blur-xl bg-white/20 border border-white/30 shadow-lg hover:bg-white/30 transition-all duration-200"
          >
            <ChevronRight className="w-5 h-5 transform rotate-180 text-emerald-600 group-hover:text-emerald-700" />
          </button>
          
          {/* Slide indicators */}
          <div className="flex space-x-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                className={`w-2 h-2 rounded-full transition-all duration-200 ${
                  idx === currentSlide 
                    ? "bg-emerald-500 w-6" 
                    : "bg-white/50 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
          
          <button
            onClick={nextSlide}
            className="group p-3 rounded-full backdrop-blur-xl bg-white/20 border border-white/30 shadow-lg hover:bg-white/30 transition-all duration-200"
          >
            <ChevronRight className="w-5 h-5 text-emerald-600 group-hover:text-emerald-700" />
          </button>
        </footer>
      </div>
    </div>
  );
}