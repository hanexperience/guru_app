"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, animate } from "framer-motion"; // Added animate
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import GuidedTour from "@/components/OnboardingModal";
import { createPortal } from "react-dom";
import {
  Bell,
  User,
  Award,
  TrendingUp,
  Settings,
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Calendar,
  Plus,
  FileText,
  DollarSign,
  ShoppingBag,
  Gift,
  MoreHorizontal,
  ChevronRight,
  MessageCircle,
  X,
  Send,
  Loader,
  Heart,
  Clock,
  Sun,
  Moon
} from "lucide-react";
import AnimatedLogo from "@/components/AnimatedLogo2";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";
import PriceAlerts from '../components/PriceAlerts';
import { useCart } from "@/contexts/CartContext";
import SideCart from "../smart_groceries/SideCart";
import ChatWindow from "@/components/ChatWindow";
import { FeaturesGrid } from "../components/dashboard/FeaturesGrid";
import { ProfileProgressSection } from "../components/dashboard/ProfileProgressSection";
import { UpcomingTripCard } from "../components/dashboard/UpcomingTripCard";
import RewardsTabs from "../components/rewards/RewardsTabs";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import InvoiceUploader   from "../components/invoices/InvoiceUploader";
import StatsSection from '../components/dashboard/StatsSection';
import type { GroceryItem } from '@/components/types'
import SocialPromo from "../components/SocialPromo";
import useSupabaseSession from '@/lib/useSupabaseSession'
import { supabase }      from '@/lib/supabaseClient'
import WrapUpCard from "../components/WrapUpCard";

// For confetti (optional, if you choose to implement it in SocialPromo or Rewards)
// import Confetti from 'react-confetti';
// import { useWindowSize } from 'react-use'; // if using react-confetti for dimensions

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

// Enhanced features with icon animation (example)
const features = [
  {
    title: "My Grocery Hub",
    description: "Grocery predictions & shopping",
    icon: "🥗", // This can be animated in FeaturesGrid
    color: "from-emerald-300 to-teal-200",
    action: async (router) => {
      // ... (existing action code)
       const {
        data: { session },
        error: authErr
      } = await supabase.auth.getSession()

      if (authErr || !session) {
        console.warn("[WARN] Not signed in—redirecting to login")
        router.push("/auth/login")
        return
      }

      const { data: prefs, error } = await supabase
        .from("users")
        .select("onboarding_complete")
        .eq("user_id", session.user.id)
        .maybeSingle()

      if (error) {
        console.error("[ERROR] loading onboarding status:", error.message)
        return
      }

      if (prefs?.onboarding_complete) {
        router.push("/smart_groceries")
      } else {
        router.push("/grocery-onboarding")
      }
    }
  },
  {
    title: "Prep & Plate",
    description: "Plan meals and prep ingredients",
    icon: "🍽️", // This can be animated in FeaturesGrid
    color: "from-emerald-300 to-teal-200",
    action: async (router) => {
      // ... (existing action code)
      const {
        data: { session },
        error: authErr
      } = await supabase.auth.getSession()

      if (authErr || !session) {
        console.warn("[WARN] Not signed in—redirecting to login")
        router.push("/auth/login")
        return
      }

      const { data: prefs, error } = await supabase
        .from("users")
        .select("onboarding_complete")
        .eq("user_id", session.user.id)
        .maybeSingle()

      if (error) {
        console.error("[ERROR] loading onboarding status:", error.message)
        return
      }

      if (prefs?.onboarding_complete) {
        router.push("/nutrition_dashboard")
      } else {
        router.push("/nutrition_dashboard")
      }
    }
  }
  // …other features…
]


export default function Dashboard() {
  const router = useRouter();
  const { session, userId, loading } = useSupabaseSession()
  const [isSetupLoading, setIsSetupLoading] = useState(true)
  const [theme, setTheme] = useState("light");
  const [userName, setUserName] = useState('') // userName seems unused, userNickname is used
  const [userNickname, setUserNickname] = useState<string>('')
  // ... (other state variables remain the same)
  const [showOnboardingPrompt, setShowOnboardingPrompt] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [groceries, setGroceries] = useState(null);
  const [totalGroceryItems, setTotalGroceryItems] = useState(0); // This is fetched again below, ensure consistency
  const [showCart, setShowCart] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true); // Consider if this conflicts with `onboarding_complete`
  const [totalInvoices, setTotalInvoices] = useState(0)
  const invoicesUploaded = totalInvoices > 0
  const [extensionInstalled, setExtensionInstalled] = useState(false)
  const [onboardingComplete, setOnboardingComplete] = useState(false)
  const [rewardPoints, setReward] = useState<number|null>(null); // This is fetched in StatsSection, and also here for RewardsTabs
  const [loadingPoints, setLoadingPointsState]= useState(true); // Renamed to avoid conflict with `loading` from useSupabaseSession
  const [redirectOnComplete, setRedirectOnComplete] = useState(true); // This seems to be a prop for SmartSetupSteps
  const setupCompleted = extensionInstalled && invoicesUploaded && onboardingComplete
  const currentURL = typeof window !== "undefined" ? window.location.href : "";

  // For interactive background (conceptual)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  // ─── Cart Context ─────────────────────────────────────────────────
  const {
    selectedItems,
    handleQuantityChange, // This is passed to PriceAlerts
    setSelectedItems, // Added this to implement clearAllItems if not already available from context
    clearAll,
    cartOpen,
    toggleCart,
    allProductsForCart,
    vendorFilter,
    setVendorFilter,
    sendToStore,
    sendToBoth,
  } = useCart()

  // ─── Price Alerts for SideCart merge ──────────────────────────────
  const [priceAlertsData, setPriceAlertsData] = useState<PriceAlert[]>([]) // Renamed to avoid conflict if PriceAlert type is also named PriceAlerts
  const mergedCartItems = [
    ...allProductsForCart,
    ...priceAlertsData.map((alert) => ({
      id: parseInt(alert.woolworths_product_id, 10),
      item_name: alert.product_name,
      price: alert.price, // Ensure this is a number if used for calculations
      estimated_next_purchase: '',
      woolworths_product_id: alert.woolworths_product_id,
      coles_product_id: undefined,
      category: 'Price Alerts',
      image_url: alert.image_url,
      // Add other GroceryItem fields if necessary for SideCart
      quantity: selectedItems[parseInt(alert.woolworths_product_id, 10)]?.quantity || 0, 
    })),
  ]    
  
  // ─── Bootstrap on mount ───────────────────────────────────────────
  useEffect(() => {
    if (!userId) return

    async function loadDashboardData() {
      setIsSetupLoading(true); // Ensure loading state is true at the start
      // 1) nickname & onboarding flag
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('user_nickname, onboarding_complete')
        .eq('user_id', userId)
        .maybeSingle()

      if (userError) console.error('[ERROR] loading user data:', userError.message);
      if (userData) {
        setUserNickname(userData.user_nickname || '')
        setOnboardingComplete(!!userData.onboarding_complete)
      }

      // 2) invoice count (already fetched in fetchStats, consider centralizing)
      const { count, error: invoiceError } = await supabase
        .from('invoices')
        .select('id', { head: true, count: 'exact' })
        .eq('user_id', userId)
      
      if (invoiceError) console.error('[ERROR] loading invoice count:', invoiceError.message);
      setTotalInvoices(count ?? 0)

      // 3) Fetch reward points (centralized here for RewardsTabs)
      setLoadingPointsState(true);
      try {
        const response = await fetch(`${API_URL}/points/get?user_id=${encodeURIComponent(userId)}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to fetch points');
        setReward(data.points);
      } catch (err) {
        console.error('Error fetching points for RewardsTabs:', err);
        setReward(null);
      } finally {
        setLoadingPointsState(false);
      }
    }

    loadDashboardData()
    .catch(console.error)
    .finally(() => {
      setIsSetupLoading(false)
    })
  }, [userId])

  useEffect(() => {
    function handleExtensionMessage(e: MessageEvent) {
      if (e.source !== window) return
      if (e.data?.action === "extensionLoaded") {
        console.log("[Page] got extensionLoaded — marking installed")
        setExtensionInstalled(true)
      }
    }
    window.addEventListener("message", handleExtensionMessage)
    window.postMessage({ action: "pingExtension" }, "*")
    return () => {
      window.removeEventListener("message", handleExtensionMessage)
    }
  }, [])
  
  useEffect(() => {
      const stored = localStorage.getItem("theme") as "light" | "dark" | null;
      setTheme(stored ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? "dark" : "light"));
  }, []);

  useEffect(() => {
    localStorage.setItem("theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };
  
  // Fetch total grocery items (consider centralizing with other initial fetches)
  useEffect(() => {
    if (!session?.user?.id) return
  
    async function fetchGroceryItemsCount() {
      const { count: groceryCount, error: groceryErr } = await supabase
        .from('grocery_items')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
  
      if (groceryErr) {
        console.error('[ERROR] fetching grocery count:', groceryErr.message)
      } else {
        setTotalGroceryItems(groceryCount ?? 0) // This state is for StatsSection
      }
    }
    fetchGroceryItemsCount();
  }, [session])
  

  const handleChatSubmit = async () => {
    // ... (existing chat submit logic)
  };

  // Variants for page title animation
  const sentenceVariants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        delay: 0.3, // Start after main page transition
        staggerChildren: 0.04,
      },
    },
  };

  const letterVariants = {
    hidden: { opacity: 0, y: 20, filter: "blur(5px)" },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { type: "spring", stiffness: 100, damping: 12 },
    },
  };
  
  // Clear all items in cart (ensure useCart provides setSelectedItems or similar)
  const clearAllItems = () => {
    if (setSelectedItems) { // Assuming setSelectedItems is from useCart
      const cleared: Record<number, { quantity: number; price: number }> = {};
      Object.keys(selectedItems).forEach(k => {
        const id = Number(k);
        if (selectedItems[id]) { // Check if item exists
             cleared[id] = { quantity: 0, price: selectedItems[id].price };
        }
      });
      setSelectedItems(cleared);
    } else {
        console.warn("setSelectedItems function is not available from useCart context for clearAllItems");
        // Fallback to clearAll if it behaves as expected
        clearAll();
    }
  };
  
  // Helper classes (condensed for brevity, assuming they are correct)
  const upcomingCardClasses = theme === "dark" ? "lg:col-span-2 bg-gray-800 ..." : "...";
  const featureCardClasses = theme === "dark" ? "relative overflow-hidden rounded-2xl bg-gray-900 ..." : "...";
  const containerClasses = theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900";

  // For interactive background (conceptual - mouse move handler)
  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setMousePosition({ x: event.clientX, y: event.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const calculateTransform = (axis: 'x' | 'y', factor: number) => {
    if (typeof window === "undefined") return 'translate${axis.toUpperCase()}(0px)';
    const position = axis === 'x' ? mousePosition.x : mousePosition.y;
    const windowSize = axis === 'x' ? window.innerWidth : window.innerHeight;
    return `translate${axis.toUpperCase()}(${(position / windowSize - 0.5) * factor}px)`;
  };


  // ─── If no session yet, render nothing (or you could show a full-screen loader) ─
  if (loading) return (
    // Basic full screen loader, can be styled further
    <div className={`fixed inset-0 flex items-center justify-center ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
        {/* You might want a loader here too if session loading takes time, or keep AnimatedLogo if preferred for this initial loading */}
        <Loader size={48} className="animate-spin text-emerald-500" />
    </div>
  );
  // ─── While we fetch user/onboarding/invoice data, show ENHANCED spinner ──────────
  if (isSetupLoading) {
    return (
      <div className={`${containerClasses} relative z-0 min-h-screen overflow-hidden`}>
        {/* Background Blobs (these can stay for visual consistency) */}
        <motion.div
          className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
          style={{
            background: theme === 'dark' ? 'linear-gradient(to right,#7dd3fc,#a78bfa)' : 'linear-gradient(to right,#d1fae5,#cffafe)',
          }}
          animate={{ 
            opacity: [0.3, 0.6, 0.3], 
            scale: [1, 1.05, 1],
            rotate:[0,15,0],
            // x: calculateTransform('x', 20).replace('translateX(', '').replace('px)', ''), // Optional: remove if too distracting during load
            // y: calculateTransform('y', 20).replace('translateY(', '').replace('px)', ''),
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
          style={{
            background: theme === 'dark' ? 'linear-gradient(to right,#60a5fa,#8b5cf6)' : 'linear-gradient(to right,#e0f2fe,#c7d2fe)',
          }}
          animate={{ 
            opacity: [0.2, 0.5, 0.2], 
            scale: [1.05, 1, 1.05],
            rotate:[0,-15,0],
            // x: calculateTransform('x', -20).replace('translateX(', '').replace('px)', ''), // Optional: remove if too distracting
            // y: calculateTransform('y', -20).replace('translateY(', '').replace('px)', ''),
           }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />

        <NavBar theme={theme} toggleTheme={toggleTheme} />
        <div className="flex h-screen pt-16">
          <Sidebar 
            theme={theme} 
            userName={userNickname}
            onboardingComplete={onboardingComplete}
            stats={{ totalItems: 0, totalPrice: 0, predictedSavings: 0 }}
          />
          {/* Main content area now just shows the centered loader */}
          <main className="flex-1 flex items-center justify-center">
            <Loader size={48} className="animate-spin text-emerald-500" />
          </main>
        </div>
      </div>
    );
  }

  // ─── Once we have session + data, render either Setup or Dashboard ─────────
  return (
    <>
      <div className={`${containerClasses} relative z-0 min-h-screen overflow-hidden`}>
        {/* Backgrounds, NavBar, Sidebar always present */}
        {/* Re-using the interactive background blobs from loading state */}
        <motion.div
          className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
          style={{
            background: theme === 'dark' ? 'linear-gradient(to right,#7dd3fc,#a78bfa)' : 'linear-gradient(to right,#d1fae5,#cffafe)',
          }}
          animate={{ 
            opacity: [0.3, 0.6, 0.3], scale: [1, 1.05, 1], rotate:[0,25,0],
            x: calculateTransform('x', 30).replace('translateX(', '').replace('px)', ''),
            y: calculateTransform('y', 30).replace('translateY(', '').replace('px)', ''),
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }} // Linear for smoother continuous motion
        />
        <motion.div
          className="pointer-events-none absolute z-[-10] top-1/3 right-1/4 w-80 h-80 rounded-full blur-3xl" // Adjusted size/pos
          style={{
            background: theme === 'dark' ? 'linear-gradient(to right,#60a5fa,#8b5cf6)' : 'linear-gradient(to right,#e0f2fe,#c7d2fe)',
          }}
          animate={{ 
            opacity: [0.2, 0.5, 0.2], scale: [1.05, 1, 1.05], rotate:[0,-25,0],
            x: calculateTransform('x', -30).replace('translateX(', '').replace('px)', ''),
            y: calculateTransform('y', -30).replace('translateY(', '').replace('px)', ''),
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
        />

        <NavBar theme={theme} toggleTheme={toggleTheme} />

        <div className="flex h-screen pt-16">
          <Sidebar
            theme={theme}
            userName={userNickname}
            onboardingComplete={onboardingComplete}
            stats={{
              totalItems: allProductsForCart.length, // Using actual data
              totalPrice: 0, // Calculate this if needed
              predictedSavings: 0 // Calculate this if needed
            }}
          />

          <main className="flex-1 overflow-y-auto p-1"> {/* Added small padding */}
            <AnimatePresence mode="wait">
              {!setupCompleted ? (
                <motion.div
                  key="setup"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5, type: "spring", stiffness:100 }}
                  className="max-w-4xl mx-auto px-4 py-8"
                >
                  <SmartSetupSteps
                    userId={userId as string} // Added 'as string' assuming userId is defined by now
                    extensionInstalled={extensionInstalled}
                    invoicesUploaded={invoicesUploaded}
                    onboardingComplete={onboardingComplete}
                    redirectOnComplete={redirectOnComplete} // Pass the state
                    onUploadClick={() => { /* Define this handler if needed */ }}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, filter: "blur(5px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: "blur(5px)" }}
                  transition={{ duration: 0.7, ease: "easeInOut" }}
                  className="max-w-5xl mx-auto px-4 py-6"
                >
                  {/* Dashboard heading with "pop" animation */}
                  <div className="flex items-center justify-between mb-8">
                    <motion.h1
                      className="text-3xl font-bold" // Slightly larger
                      style={{ color: '#00E676' }}
                      variants={sentenceVariants}
                      initial="hidden"
                      animate="visible"
                    >
                      {("Welcome back, " + (userNickname || "Explorer") + "!").split("").map((char, index) => (
                        <motion.span key={char + "-" + index} variants={letterVariants}>
                          {char}
                        </motion.span>
                      ))}
                    </motion.h1>
                  </div>

                  <StatsSection
                    totalInvoices={totalInvoices}
                    // monthlySavings="TBD" // This prop is not in StatsSection's definition
                    totalGroceryItems={totalGroceryItems} // Use the fetched state
                    // userId={userId as string} // userId is fetched within StatsSection
                  />
                  
                  {/* Features Grid with animated icons (see FeaturesGrid component suggestion) */}
                  <FeaturesGrid
                    features={features} // Pass your features array
                    router={router} // Pass router
                    theme={theme}
                  />
                  
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 my-8 items-start"> {/* Changed items-center to items-start */}
                    <div className="lg:col-span-2">
                      <PriceAlerts
                        theme={theme}
                        selectedItems={selectedItems}
                        onQuantityChange={handleQuantityChange}
                        onAlertsLoaded={setPriceAlertsData} // Use the renamed state setter
                      />
                    </div>
                    <div className="lg:col-span-1 flex flex-col justify-start items-center space-y-6"> {/* Added space-y-6 for spacing */}
                      <SocialPromo
                      followLink="https://twitter.com/YourBrand" // Update with actual link
                      shareUrl={currentURL}
                      followPoints={50}
                      sharePoints={50}
                      />
                      <WrapUpCard />
                    </div>
                  </div>
              
                  {/* Rewards Section - with animated points display (see RewardsTabs) */}
                  <section className={`p-6 rounded-xl shadow-lg ${theme === 'dark' ? 'bg-gray-800/80 backdrop-blur-md' : 'bg-white/80 backdrop-blur-md'}`}>
                    <div className="flex items-center justify-between mb-6">
                      <h2 className={`text-2xl font-bold ${theme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
                        Reward Experiences
                      </h2>
                      <div className="flex items-center">
                        <motion.div 
                          className={`flex items-center mr-4 ${theme === 'dark' ? 'bg-emerald-700/50' : 'bg-emerald-100'} px-3 py-2 rounded-lg shadow`}
                          whileHover={{ scale: 1.05 }}
                        >
                          <Award className="text-emerald-500 mr-2" size={20} />
                          <span className={`font-medium ${theme === 'dark' ? 'text-emerald-300' : 'text-emerald-600'}`}>
                            {loadingPoints ? '…' : rewardPoints != null ? `${rewardPoints} Points` : '0 Points'}
                          </span>
                        </motion.div>
                        <motion.button 
                          className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white py-2 px-4 rounded-lg flex items-center shadow-md hover:shadow-lg transition-all duration-300"
                          whileHover={{ scale: 1.05, y: -2 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <TrendingUp size={18} className="mr-2" />
                          <span>Boost Savings</span>
                        </motion.button>
                      </div>
                    </div>
                    <div className="mt-4"></div>
                    <RewardsTabs 
                      userPoints={rewardPoints ?? 0} 
                      availableExperiences={[]} // Pass actual experiences
                      theme={theme} // Pass theme if RewardsTabs uses it
                    />
                  </section>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>

        {/* Chat & SideCart */}
        <motion.button
          whileHover={{ scale: 1.15, rotate: 5, backgroundColor: theme === 'dark' ? "rgb(22 163 74)" : "rgb(16 185 129)" }} // Darker emerald on hover
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsChatOpen(prev => !prev)} // Assuming this toggles ChatWindow
          className="fixed bottom-10 right-20 bg-emerald-500 text-white rounded-full p-4 shadow-lg z-50"
          drag // Make it draggable
          dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} // Constrain to viewport
          dragElastic={0.7}
        >
          <MessageCircle size={28} />
        </motion.button>

        {/* Conditionally render ChatWindow or ensure it handles its own visibility */}
        {isChatOpen && (
          <ChatWindow
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            // Pass other necessary props like theme, chatInput, setChatInput, handleChatSubmit, chatResponse, chatLoading
            theme={theme}
            chatInput={chatInput}
            setChatInput={setChatInput}
            handleChatSubmit={handleChatSubmit}
            chatResponse={chatResponse}
            chatLoading={chatLoading}
          />
        )}

        <SideCart
          isOpen={cartOpen}
          onClose={toggleCart}
          selectedItems={selectedItems}
          groceryItems={mergedCartItems} // Use the merged list
          onQuantityChange={handleQuantityChange}
          onClearAll={clearAllItems} // Use the new clearAllItems
          vendorFilter={vendorFilter}
          setVendorFilter={setVendorFilter}
          sendToStore={sendToStore}
          sendToBoth={sendToBoth}
          // Pass theme if SideCart needs it for styling
          theme={theme} 
        />
      </div>
    </>
  )
}