"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
import { supabase } from '@/lib/supabaseClient'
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

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";


const features = [
  {
    title: "My Grocery Hub",
    description: "Grocery predictions & shopping",
    icon: "🥗",
    color: "from-emerald-300 to-teal-200",
    action: async (router) => {
      // 1) make sure there’s a logged-in session
      const {
        data: { session },
        error: authErr
      } = await supabase.auth.getSession()

      if (authErr || !session) {
        console.warn("[WARN] Not signed in—redirecting to login")
        router.push("/auth/login")
        return
      }

      // 2) check if they completed onboarding
      const { data: prefs, error } = await supabase
        .from("users")
        .select("onboarding_complete")
        .eq("user_id", session.user.id)
        .maybeSingle()

      if (error) {
        console.error("[ERROR] loading onboarding status:", error.message)
        return
      }

      // 3) route on that flag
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
    icon: "🍽️",
    color: "from-emerald-300 to-teal-200",
    action: async (router) => {
      // 1) make sure there’s a logged-in session
      const {
        data: { session },
        error: authErr
      } = await supabase.auth.getSession()

      if (authErr || !session) {
        console.warn("[WARN] Not signed in—redirecting to login")
        router.push("/auth/login")
        return
      }

      // 2) check if they completed onboarding
      const { data: prefs, error } = await supabase
        .from("users")
        .select("onboarding_complete")
        .eq("user_id", session.user.id)
        .maybeSingle()

      if (error) {
        console.error("[ERROR] loading onboarding status:", error.message)
        return
      }

      // 3) route on that flag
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
  const [session, setSession] = useState<any>(null)

  const [theme, setTheme] = useState("light"); // "dark" or "light"
  const [userName, setUserName] = useState('')
  const [userId, setUserId] = useState<string | null>(null);
  const [showOnboardingPrompt, setShowOnboardingPrompt] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [groceries, setGroceries] = useState(null);
  const [totalGroceryItems, setTotalGroceryItems] = useState(0);
  const [userNickname, setUserNickname] = useState<string>('')
  const [showCart, setShowCart] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [totalInvoices, setTotalInvoices] = useState(0)
  const invoicesUploaded = totalInvoices > 0
  const [extensionInstalled, setExtensionInstalled] = useState(false)
  const [onboardingComplete, setOnboardingComplete] = useState(false)
  const [isSetupLoading, setIsSetupLoading] = useState(true)
  const [rewardPoints, setReward] = useState<number|null>(null);
  const [loadingPoints, setLoading]= useState(true);
  const [redirectOnComplete, setRedirectOnComplete] = useState(true);
  const setupCompleted = extensionInstalled && invoicesUploaded && onboardingComplete

    // ─── Cart Context ─────────────────────────────────────────────────
    const {
      selectedItems,
      handleQuantityChange,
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
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([])
  const mergedCartItems = [
    ...allProductsForCart,
    ...priceAlerts.map((alert) => ({
      id: parseInt(alert.woolworths_product_id, 10),
      item_name: alert.product_name,
      price: alert.price,
      estimated_next_purchase: '',
      woolworths_product_id: alert.woolworths_product_id,
      coles_product_id: undefined,
      category: 'Price Alerts',
      image_url: alert.image_url,
    })),
  ]    
  
useEffect(() => {
  supabase.auth.getSession().then(({ data }) => {
    if (!data.session) {
      router.replace('/auth/login')
    } else {
      setSession(data.session)
    }
  })
}, [router])

  // ─── Bootstrap on mount ───────────────────────────────────────────

  useEffect(() => {
    async function load() {
      // 1) Get session
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setSession(session);
      if (!session) {
        setIsSetupLoading(false);
        router.replace("/auth/login");
        return;
      }
      setUserId(session.user.id);

      // 2) Fetch user nickname & onboarding flag
      const { data: userData } = await supabase
        .from("users")
        .select("user_nickname,onboarding_complete")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (userData) {
        setUserNickname(userData.user_nickname || "");
        setOnboardingComplete(!!userData.onboarding_complete);
      }

      // 3) Invoice count
      const { count } = await supabase
        .from("invoices")
        .select("id", { head: true, count: "exact" })
        .eq("user_id", session.user.id);
      setTotalInvoices(count ?? 0);

      // 4) finally flip loading off
      setIsSetupLoading(false);
    }
    load();
  }, [router]);
  useEffect(() => {
    function handleExtensionMessage(e: MessageEvent) {
      // only handle messages our window posted
      if (e.source !== window) return
      // match the exact string your content script sends
      if (e.data?.action === "extensionLoaded") {
        console.log("[Page] got extensionLoaded — marking installed")
        setExtensionInstalled(true)
      }
    }
  
    // listen for the extension’s “I’m here!” message
    window.addEventListener("message", handleExtensionMessage)
    // send its ping exactly as the content script expects
    window.postMessage({ action: "pingExtension" }, "*")
  
    return () => {
      window.removeEventListener("message", handleExtensionMessage)
    }
  }, [])

  

  // on mount: load saved theme, else use OS preference, else default to dark
  useEffect(() => {
      const stored = localStorage.getItem("theme") as "light" | "dark" | null;
      setTheme(stored ?? "light");
  }, []);

  // whenever theme changes, persist it
  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  // toggle between light and dark
  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };
  
  useEffect(() => {
    if (!session) return
  
    async function fetchStats() {
      // 1) Invoice count
      const { count: invoiceCount, error: invoiceErr } = await supabase
        .from('invoices')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
  
      if (invoiceErr) {
        console.error('[ERROR] fetching invoice count:', invoiceErr.message)
      } else {
        setTotalInvoices(invoiceCount ?? 0)
      }
  
      // 2) Grocery items count
      const { count: groceryCount, error: groceryErr } = await supabase
        .from('grocery_items')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
  
      if (groceryErr) {
        console.error('[ERROR] fetching grocery count:', groceryErr.message)
      } else {
        setTotalGroceryItems(groceryCount ?? 0)
      }
    }
  
    fetchStats()
  }, [session])
  
  useEffect(() => {
    // grab the logged‐in user ID
    supabase.auth.getSession().then(({ data:{session} }) => {
      const uid = session?.user?.id ?? null;
      setUserId(uid);
      if (!uid) {
        setLoading(false);
        return;
      }

      // 2) fetch their points
      fetch(`${API_URL}/points/get?user_id=${encodeURIComponent(uid)}`)
        .then(r => r.json())
        .then(json => setReward(json.points))
        .catch(console.error)
        .finally(()=> setLoading(false));
    });
  }, []);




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


  
  const clearAllItems = () => {
    const cleared: { [key: number]: SelectedItem } = {};
    Object.keys(selectedItems).forEach(k => {
      const id = Number(k);
      cleared[id] = { quantity: 0, price: selectedItems[id].price };
    });
    setSelectedItems(cleared);
  };

  // Define helper classes for the upcoming shopping section
const upcomingCardClasses =
theme === "dark"
  ? "lg:col-span-2 bg-gray-800 border border-gray-700 shadow-sm backdrop-blur-md rounded-xl p-4"
  : "lg:col-span-2 bg-white border border-gray-200 shadow-sm backdrop-blur-md rounded-xl p-4";

const upcomingHeaderText =
theme === "dark" ? "text-lg font-medium mb-4 text-gray-200" : "text-lg font-medium mb-4 text-slate-800";

const upcomingDetailText =
theme === "dark" ? "text-sm text-gray-400" : "text-sm text-slate-500";

// Define helper classes for the recent activity section
const recentActivityCardClasses =
theme === "dark"
  ? "bg-gray-800 border border-gray-700 shadow-sm backdrop-blur-md rounded-xl overflow-hidden"
  : "bg-white border border-gray-200 shadow-sm backdrop-blur-md rounded-xl overflow-hidden";

const recentActivityTitleClasses =
theme === "dark" ? "font-medium text-gray-200" : "font-medium text-slate-800";

const recentActivityTimeClasses =
theme === "dark" ? "text-xs text-gray-400" : "text-xs text-slate-500";


    // Inside your Dashboard component, after the theme state is defined:
  const statsCardClasses =
  theme === "dark"
    ? "bg-gray-900 text-white border border-gray-800 backdrop-blur-md rounded-xl p-4"
    : "bg-gradient-to-br from-emerald-500/30 to-green-400/20 border border-emerald-200 shadow-sm rounded-xl p-4";

  const statsLabelClasses = theme === "dark" ? "text-gray-400" : "text-gray-600";
  const statsValueClasses = theme === "dark" ? "text-2xl font-bold text-white" : "text-2xl font-bold text-gray-900";
  

  // Define helper classes for main feature cards
const featureCardClasses =
theme === "dark"
  ? "relative overflow-hidden rounded-2xl bg-gray-900 border border-gray-700 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-emerald-400 hover:shadow-md"
  : "relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500/20 to-green-400/10 rounded-2xl shadow-md p-6 h-full backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-emerald-200 hover:shadow-md";

const featureTitleClass =
theme === "dark" ? "text-xl font-semibold mt-2 mb-2 text-emerald-200" : "text-xl font-semibold mt-2 mb-2 text-emerald-700";

const featureDescClass =
theme === "dark" ? "text-gray-300" : "text-slate-600";

    // Choose container classes based on theme
    const containerClasses =
    theme === "dark"
      ? "bg-gray-900 text-white"
      : "bg-gray-50 text-gray-900";


      const allGroceries: GroceryItem[] = Object.values(groceries ?? {}).flat()
 // ─── If no session yet, render nothing (or you could show a full-screen loader) ─
 if (!session) return null

 // ─── While we fetch user/onboarding/invoice data, show spinner ──────────────
 if (isSetupLoading) {
   return (
     <div
       className={`
         ${theme === 'dark'
           ? 'bg-gray-900 text-white'
           : 'bg-gray-50 text-gray-900'
         }
         relative z-0 min-h-screen overflow-hidden
       `}
     >
       {/* Same background effects */}
       <motion.div
         animate={{ opacity:[0.3,0.6,0.3], scale:[1,1.2,1], rotate:[0,45,0] }}
         transition={{ duration:10, repeat:Infinity }}
         className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
         style={{
           background: theme==='dark'
             ? 'linear-gradient(to right,#7dd3fc,#a78bfa)'
             : 'linear-gradient(to right,#d1fae5,#cffafe)',
         }}
       />
       <motion.div
         animate={{ opacity:[0.2,0.5,0.2], scale:[1.2,1,1.2], rotate:[0,-45,0] }}
         transition={{ duration:8, repeat:Infinity }}
         className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
         style={{
           background: theme==='dark'
             ? 'linear-gradient(to right,#60a5fa,#8b5cf6)'
             : 'linear-gradient(to right,#e0f2fe,#c7d2fe)',
         }}
       />

       <NavBar theme={theme} toggleTheme={toggleTheme} />

       <div className="flex h-screen pt-16">
         <Sidebar theme={theme} userName={userNickname}
                  onboardingComplete={onboardingComplete}
                  stats={undefined} />

         <main className="flex-1 flex items-center justify-center">
           <Loader size={48} className="animate-spin text-emerald-500" />
         </main>
       </div>
     </div>
   )
 }

 // ─── Once we have session + data, render either Setup or Dashboard ─────────
 return (
   <>
     <div
       className={`
         ${theme === 'dark'
           ? 'bg-gray-900 text-white'
           : 'bg-gray-50 text-gray-900'
         }
         relative z-0 min-h-screen overflow-hidden
       `}
     >
       {/* Backgrounds, NavBar, Sidebar always present */}
       <motion.div
         animate={{ opacity:[0.3,0.6,0.3], scale:[1,1.2,1], rotate:[0,45,0] }}
         transition={{ duration:10, repeat:Infinity }}
         className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
         style={{
           background: theme==='dark'
             ? 'linear-gradient(to right,#7dd3fc,#a78bfa)'
             : 'linear-gradient(to right,#d1fae5,#cffafe)',
         }}
       />
       <motion.div
         animate={{ opacity:[0.2,0.5,0.2], scale:[1.2,1,1.2], rotate:[0,-45,0] }}
         transition={{ duration:8, repeat:Infinity }}
         className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
         style={{
           background: theme==='dark'
             ? 'linear-gradient(to right,#60a5fa,#8b5cf6)'
             : 'linear-gradient(to right,#e0f2fe,#c7d2fe)',
         }}
       />

       <NavBar theme={theme} toggleTheme={toggleTheme} />

       <div className="flex h-screen pt-16">
         <Sidebar
           theme={theme}
           userName={userNickname}
           onboardingComplete={onboardingComplete}
           stats={{
             totalItems: allProductsForCart.length,
             totalPrice: 0,
             predictedSavings: 0
           }}
         />

         <main className="flex-1 overflow-y-auto">
           <AnimatePresence mode="wait">
             {!setupCompleted ? (
               <motion.div
                 key="setup"
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0 }}
                 transition={{ duration: 0.5 }}
                 className="max-w-4xl mx-auto px-4 py-8"
               >
                 <SmartSetupSteps
                   userId={userId}
                   extensionInstalled={extensionInstalled}
                   invoicesUploaded={invoicesUploaded}
                   onboardingComplete={onboardingComplete}
                   redirectOnComplete
                   onUploadClick={() => {}}
                 />

                 <div className="mt-6 w-full bg-white rounded-xl shadow p-6">
                   <InvoiceUploader
                     extensionInstalled={extensionInstalled}
                     onSuccess={async () => {
                       const { count } = await supabase
                         .from('invoices')
                         .select('id', { head:true, count:'exact' })
                         .eq('user_id', session!.user.id)
                       setTotalInvoices(count ?? 0)
                     }}
                   />
                 </div>
               </motion.div>
             ) : (
               <motion.div
                 key="dashboard"
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0 }}
                 transition={{ duration: 0.5 }}
                 className="max-w-5xl mx-auto px-4 py-6"
               >
                 {/* Dashboard heading */}
                 <div className="flex items-center justify-between mb-8">
                   <h1 className="text-2xl font-bold" style={{ color: '#00E676' }}>
                     We got you COVERED, {userNickname}
                   </h1>
                 </div>

                 <StatsSection
                   totalInvoices={totalInvoices}
                   monthlySavings="TBD"
                   totalGroceryItems={allProductsForCart.length}
                   userId={userId}
                 />

                 <FeaturesGrid
                   features={[]}
                   router={null as any}
                   theme={theme}
                 />

                 <div className="grid grid-cols-1 lg:grid-cols-1 gap-6 mb-8">
                   <PriceAlerts
                     theme={theme}
                     selectedItems={selectedItems}
                     onQuantityChange={handleQuantityChange}
                     onAlertsLoaded={setPriceAlerts}
                   />
                 </div>

      {/* Rewards Section */}
      <section className="p-6">
      <div className="p-6 bg-white rounded-lg shadow">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Reward Experiences</h2>
            <div className="flex items-center">
              <div className="flex items-center mr-4 bg-green-100 px-3 py-2 rounded-lg">
                <Award className="text-green-600 mr-2" size={20} />
                <span className="font-medium text-green-600">
                  {loadingPoints
                    ? '…'
                    : rewardPoints != null
                      ? `${rewardPoints} Points Available`
                      : '0 Points Available'}
                </span>
              </div>
              <button className="bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg flex items-center">
                <TrendingUp size={18} className="mr-2" />
                <span>Boost Savings</span>
              </button>
            </div>
          </div>
              {/* Rewards Tabs */}
              <div className="mt-4"></div>
              <RewardsTabs 
                userPoints={rewardPoints ?? 0} 
                availableExperiences={[]} // Pass an empty array or fetch actual experiences
              />
            </div>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  </main>
</div>

       {/* Chat & SideCart */}
       <motion.button
         whileHover={{ scale: 1.1 }}
         whileTap={{ scale: 0.9 }}
         onClick={() => {}}
         className="fixed bottom-10 right-20 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full p-4 shadow-lg z-50"
       >
         <MessageCircle size={24} />
       </motion.button>

       <ChatWindow /* ... */ />

       <SideCart
         isOpen={cartOpen}
         onClose={toggleCart}
         selectedItems={selectedItems}
         groceryItems={mergedCartItems}
         onQuantityChange={handleQuantityChange}
         onClearAll={clearAll}
         vendorFilter={vendorFilter}
         setVendorFilter={setVendorFilter}
         sendToStore={sendToStore}
         sendToBoth={sendToBoth}
       />
     </div>
   </>
 )
}