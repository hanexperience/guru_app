'use client'

import React, { useEffect, useState } from 'react'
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
import useSupabaseSession from '@/lib/useSupabaseSession'


export interface TopItem {
  name: string; // Changed from item_name to match new Python output
  count: number;
}

export interface CategoryBreakdown {
  category: string;
  amount: number; // Changed from spent to match new Python output
}

// This interface now reflects the 'wrapup_data' object
export interface WrapUpData {
  total_spent: number;
  total_items: number;
  points_earned: number;
  top_categories: CategoryBreakdown[];
  most_frequent_item: TopItem | null;
}

// This is the full object returned by our new endpoint
interface PastWrapUp {
  id: string;
  created_at: string;
  title: string;
  summary: string;
  diet_alignment: string;
  wrapup_data: WrapUpData;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL!

const slides = [
  { id: 'welcome',     title: 'Your Latest Grocery Journey' },
  { id: 'spending',    title: 'Money Matters' },
  { id: 'points',      title: 'Points Earned' },
  { id: 'diet',        title: 'Health Score' },
  { id: 'top-items',   title: 'Your Top Item' },
  { id: 'categories',  title: 'Category Breakdown' },
  { id: 'summary',     title: 'Your Summary' },
]

export default function GroceryWrapUp() {
  const [data, setData]           = useState<WrapUpData | null>(null)
  const [summary, setSummary]     = useState<string>('')
  const [dietAlignment, setDietAlignment] = useState<string>('')
  const [title, setTitle]         = useState<string>('Your Wrap-Up')
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)
  const { session } = useSupabaseSession()


  useEffect(() => {
    if (!session) return;
    // This login is still needed for cookie auth
    fetch(`${API_URL}/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: session.user.id }),
    }).catch(console.error);
  }, [session]);

  // --- UPDATED FETCH LOGIC ---
  useEffect(() => {
    async function fetchWrapUp() {
      if (!session) return; // Wait for session
      
      try {
        // We now call the /get_past_wrapups endpoint
        const res = await fetch(`${API_URL}/get_past_wrapups`, { 
          method: "POST", // This endpoint is a POST
          credentials: 'include' 
        })
        
        if (!res.ok) throw new Error('Failed to fetch wrap-up data');
        
        const wrapups: PastWrapUp[] = await res.json();
        
        if (wrapups.length === 0) {
          throw new Error('No wrap-up data found.');
        }

        // Get the MOST RECENT wrap-up (it's the first one)
        const latestWrapUp = wrapups[0];
        
        // Set all our state from this single object
        setData(latestWrapUp.wrapup_data);
        setSummary(latestWrapUp.summary);
        setDietAlignment(latestWrapUp.diet_alignment);
        setTitle(latestWrapUp.title);

      } catch (e: any) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    fetchWrapUp()
  }, [session]) // Depend on session to run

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
          <p className="text-xl text-gray-600">Loading your latest wrap-up…</p>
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
  const breakdown = data.top_categories || [];
  const maxSpent  = breakdown.length > 0
    ? Math.max(...breakdown.map((c) => c.amount))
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
                {title} {/* Use dynamic title */}
              </h1>
              <p className="text-lg text-gray-700 max-w-md mx-auto leading-relaxed">
                Here are your latest grocery insights ✨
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
                    ${data.total_spent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </motion.div>
                </div>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1 }}
                  className="text-gray-600 mt-4"
                >
                  Across {data.total_items} items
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
                  {data.points_earned.toLocaleString()}
                </div>
                <p className="text-gray-600">points from this batch! 🏆</p>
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
  
      case "top-items": // Updated to show only the single most-frequent item
        return (
          <div className="space-y-8 max-w-2xl mx-auto">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Your Top Item</h2>
              <p className="text-gray-600">Your most frequent purchase in this batch</p>
            </div>
            {data.most_frequent_item ? (
              <motion.div
                custom={0}
                variants={itemVariants}
                initial="hidden"
                animate="visible"
              >
                <GlassCard className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-lg shadow-lg bg-gradient-to-r from-yellow-400 to-orange-400"
                      >
                        1
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">{data.most_frequent_item.name}</h3>
                        <p className="text-gray-600 text-sm">{data.most_frequent_item.count} purchases</p>
                      </div>
                    </div>
                    <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                      {data.most_frequent_item.count}
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ) : (
              <p className="text-center text-gray-600">No frequent items found in this batch.</p>
            )}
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
                      <span className="text-xl font-bold text-gray-800">${cat.amount.toFixed(0)}</span>
                    </div>
                    <div className="w-full bg-gray-200/50 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(cat.amount / maxSpent) * 100}%` }}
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

      case "summary":
        return (
          <div className="text-center space-y-8 max-w-2xl mx-auto">
            <GlassCard className="p-8" gradient="bg-gradient-to-br from-indigo-500/20 to-purple-500/20">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Your AI Summary</h2>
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