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
import { useRouter, usePathname } from 'next/navigation' // Added
import toast from 'react-hot-toast' // Added
import moment from 'moment' // Added

// --- Component & Hook Imports ---
import { supabase } from '@/lib/supabaseClient' // Added
import useSupabaseSession from '@/lib/useSupabaseSession'
import Sidebar, { navItems, creatorNavItem } from '../components/Sidebar' // Added
import NavBar from '../components/Header' // Added
import { API_URL } from '@/lib/config' // Added
import CustomLoader from '../components/CustomLoader' // Added

// --- Data Interfaces (unchanged) ---
export interface TopItem {
  name: string;
  count: number;
}

export interface CategoryBreakdown {
  category: string;
  amount: number;
}

export interface WrapUpData {
  total_spent: number;
  total_items: number;
  top_categories: CategoryBreakdown[];
  most_frequent_item: TopItem | null;
}

interface PastWrapUp {
  id: string;
  created_at: string;
  title: string;
  summary: string;
  diet_alignment: string;
  wrapup_data: WrapUpData;
}
// --- End Interfaces ---

const slides = [
  { id: 'welcome',     title: 'Your Latest Grocery Journey' },
  { id: 'spending',    title: 'Money Matters' },
  { id: 'diet',        title: 'Health Score' },
  { id: 'top-items',   title: 'Your Top Item' },
  { id: 'categories',  title: 'Category Breakdown' },
  { id: 'summary',     title: 'Your Summary' },
]

export default function GroceryWrapUp() {
  // --- Page Content State ---
  const [data, setData]           = useState<WrapUpData | null>(null)
  const [summary, setSummary]     = useState<string>('')
  const [dietAlignment, setDietAlignment] = useState<string>('')
  const [title, setTitle]         = useState<string>('Your Wrap-Up')
  const [loading, setLoading]     = useState(true) // This is now for page content
  const [error, setError]         = useState<string | null>(null)
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)
  
  // --- App Shell State (from journeypage) ---
  const { session, loading: sessionLoading, userId } = useSupabaseSession() // Use sessionLoading for the main loader
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [isCreator, setIsCreator] = useState(false); 
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [pageTitle, setPageTitle] = useState('Grocery Wrapped');
  const router = useRouter();
  const pathname = usePathname();
  const isLeanMode = process.env.NEXT_PUBLIC_APP_MODE === 'lean';
  // --- Theme Management (from journeypage) ---
  useEffect(() => {
    const savedTheme = (localStorage.getItem("theme") as "light" | "dark") || "light";
    setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);
  
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  // --- Creator & Page Title Hooks (from journeypage) ---
  useEffect(() => {
    const checkCreatorStatus = async () => {
      if (userId) {
        const { data } = await supabase
          .from('creators')
          .select('is_verified')
          .eq('user_id', userId)
          .single();
        setIsCreator(data?.is_verified || false);
      }
    };
    checkCreatorStatus();
  }, [userId]);

  useEffect(() => {
    const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
    const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
    setPageTitle(currentPage ? currentPage.label : 'Grocery Wrapped'); // Set title
  }, [pathname, isCreator]);


  // --- Combined Data Fetching (App Shell + Page Content) ---
  useEffect(() => {
    if (!session?.access_token) {
      if (!sessionLoading) setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const token = session.access_token;
        const headers = { 'Authorization': `Bearer ${token}` };

        // 1. Fetch App Shell Data (User info, sub status, etc.)
        const { data: userData, error: userError } = await supabase
            .from('users')
            .select('user_nickname, subscription_status, trial_ends_at, onboarding_complete')
            .eq('user_id', session.user.id)
            .single();

        if (userError) throw new Error(`Failed to fetch user data: ${userError.message}`);
        
        if (userData) {
            setUserName(userData.user_nickname || session.user.email || 'User');
            setSubscriptionStatus(userData.subscription_status);
            setTrialEndsAt(userData.trial_ends_at);
            setOnboardingComplete(userData.onboarding_complete);
        }

        // 2. Fetch Page Content Data (Wrap-up)
        const res = await fetch(`${API_URL}/get_past_wrapups`, { 
          method: "POST",
          credentials: 'omit',
          headers: headers
        });
        
        if (!res.ok) throw new Error('Failed to fetch wrap-up data');
        
        const wrapups: PastWrapUp[] = await res.json();
        
        if (wrapups.length === 0) {
          throw new Error('No wrap-up data found.');
        }

        const latestWrapUp = wrapups[0];
        setData(latestWrapUp.wrapup_data);
        setSummary(latestWrapUp.summary);
        setDietAlignment(latestWrapUp.diet_alignment);
        setTitle(latestWrapUp.title);

      } catch (e: any) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    };
    
    fetchData();
  }, [session, sessionLoading]) // Depend on session

  // --- Subscription & Redirect Logic (from journeypage) ---
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;

  useEffect(() => {
    if (sessionLoading || loading) return; // Wait for *all* data

    if (!onboardingComplete) {
      router.replace('/grocery-onboarding');
      return;
    }

    if (onboardingComplete && !isSubscriptionActive) {
      toast.error("Your subscription is inactive.", { id: "sub-toast" });
      router.replace('/dashboard');
    }
  }, [onboardingComplete, isSubscriptionActive, sessionLoading, loading, router]);

  // --- Autoplay (unchanged) ---
  useEffect(() => {
    if (!isAutoPlaying) return
    const id = setInterval(() => {
      setCurrentSlide((s) => (s + 1) % slides.length)
    }, 4000)
    return () => clearInterval(id)
  }, [isAutoPlaying])

  const nextSlide = () => setCurrentSlide((s) => (s + 1) % slides.length)
  const prevSlide = () => setCurrentSlide((s) => (s - 1 + slides.length) % slides.length)


  // --- GlassCard Component (unchanged) ---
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

  // --- FIXED: Definitions moved to the component scope ---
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

  // --- Slide Content Renderer (now uses the definitions from outside) ---
  const renderSlideContent = () => {
    if (!data) return null; // Guard against null data

    const slide = slides[currentSlide];
    
    // safe data references
    const breakdown = data.top_categories || [];
    const maxSpent  = breakdown.length > 0
      ? Math.max(...breakdown.map((c) => c.amount))
      : 0;

    // The variant definitions are no longer in here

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
                {title}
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
                    {dietAlignment}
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
              <h2 className="text-3xl font-bold text-gray-800 mb-6">Your Insights</h2>
              <p className="text-lg text-gray-700 leading-relaxed whitespace-pre-line">{summary}</p>
            </GlassCard>
          </div>
        );
      default:
        return null;
    }
  };
  // --- NEW: Full Page Loader (for session) ---
  if (sessionLoading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }

  // --- NEW: Full App Shell Layout ---
  return (
    <div className={`min-h-screen ${theme === 'light' ? 'bg-gradient-to-br from-gray-50 to-gray-100' : 'bg-gradient-to-br from-gray-900 to-gray-800'}`}>
      <NavBar 
        theme={theme} 
        toggleTheme={toggleTheme}
        subscriptionStatus={subscriptionStatus}
        trialEndsAt={trialEndsAt}
        title={pageTitle} 
      />



      <div className="flex h-screen pt-16">
        {!isLeanMode && (
                 <div className="hidden lg:block"> 
          <Sidebar theme={theme} userName={userName} />
        </div>
        )}  
        {/* MODIFIED <main> tag:
          - We remove padding and overflow-y-auto.
          - We make it a flex container so the slide show fills it.
          - overflow-hidden prevents any weird double scrollbars.
        */}
        <main className="flex-1 flex flex-col overflow-hidden">
          
          {/* MODIFIED Content Wrapper:
            - This is your original <div> from page.tsx
            - Changed `min-h-screen` to `h-full` to fill the <main> tag.
          */}
          <div className="relative bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 h-full overflow-hidden">
            
            {/* Your decorative blurs (unchanged) */}
            <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-300/30 rounded-full filter blur-3xl" />
            <div className="absolute top-20 right-[-6rem] w-80 h-80 bg-teal-300/25 rounded-full filter blur-3xl" />
            <div className="absolute bottom-[-4rem] left-1/3 w-96 h-96 bg-cyan-300/20 rounded-full filter blur-3xl" />
            <div className="absolute top-1/2 left-[-2rem] w-64 h-64 bg-purple-300/15 rounded-full filter blur-2xl" />

            {/* MODIFIED Loading/Error States:
              - These now show *inside* the <main> content area.
              - Changed to `min-h-full` to center them correctly.
            */}
            {loading ? (
              <div className="flex items-center justify-center min-h-full">
                <GlassCard className="p-8">
                  <p className="text-xl text-gray-600">Loading your latest wrap-up…</p>
                </GlassCard>
              </div>
            ) : error || !data ? (
              <div className="flex items-center justify-center min-h-full">
                <GlassCard className="p-8">
                  <p className="text-xl text-red-500">{error || 'No data available.'}</p>
                </GlassCard>
              </div>
            ) : (
              /* MODIFIED Slide Content Wrapper:
                - Changed `h-screen` to `h-full` to fit inside the <main> tag.
              */
              <div className="relative z-10 p-6 max-w-5xl mx-auto flex flex-col h-full">
                {/* Your original header (unchanged) */}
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

                {/* Your original slides container (unchanged) */}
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

                {/* Your original navigation footer (unchanged) */}
                <footer className="flex items-center justify-center space-x-4 pb-6">
                  <button
                    onClick={prevSlide}
                    className="group p-3 rounded-full backdrop-blur-xl bg-white/20 border border-white/30 shadow-lg hover:bg-white/30 transition-all duration-200"
                  >
                    <ChevronRight className="w-5 h-5 transform rotate-180 text-emerald-600 group-hover:text-emerald-700" />
                  </button>
                  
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
            )}
          </div>
        </main>
      </div>
    </div>
  );
}