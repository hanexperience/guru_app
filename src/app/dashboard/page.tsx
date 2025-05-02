"use client";
import React, { useState, useEffect, useRef } from "react";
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


const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";



const features = [
  {
    title: "Smart Grocery",
    description: "AI-powered meal planning and grocery lists",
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
  // …other features…
]


export default function Dashboard() {
  const router = useRouter();
  const [session, setSession] = useState<any>(null)

  const [theme, setTheme] = useState("light"); // "dark" or "light"
  const [userName, setUserName] = useState('')
  const [showOnboardingPrompt, setShowOnboardingPrompt] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [groceries, setGroceries] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [totalGroceryItems, setTotalGroceryItems] = useState(0);
  const [userNickname, setUserNickname] = useState<string>('')
  const { selectedItems, setSelectedItems } = useCart();
  const [showCart, setShowCart] = useState(false);
  const [setupCompleted, setSetupCompleted] = useState(false); // ✅ for switching SmartSetupSteps
  
  useEffect(() => {
    if (!session) return;
  
    async function checkIfSetupComplete() {
      const { data: prefs } = await supabase
        .from("users")
        .select("onboarding_complete")
        .eq("user_id", session.user.id)
        .maybeSingle();
  
      const { count: invoiceCount } = await supabase
        .from('invoices')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', session.user.id);
  
      const onboardingComplete = prefs?.onboarding_complete ?? false;
      const hasInvoices = (invoiceCount ?? 0) > 0;
      const extensionInstalled = true; // Assume extension installed ✅
  
      if (onboardingComplete && extensionInstalled && hasInvoices) {
        setSetupCompleted(true);
      }
    }
  
    checkIfSetupComplete();
  }, [session]);


  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/auth/login')
      } else {
        setSession(data.session)
      }
    })
  }, [router])


  // Load theme preference from localStorage if available
  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "dark";
    setTheme(storedTheme);
  }, []);

  // Save theme to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };
  
  useEffect(() => {
    if (!session) return;       // don’t run until session is ready
    const user_id = session.user.id;
  
    async function loadPrefs() {
      // 1) Load onboarding flags
      const { data: u, error: uErr } = await supabase
        .from('users')
        .select('onboarding_complete,onboarding_intro_complete')
        .eq('user_id', user_id)
        .maybeSingle();
  
      if (uErr) {
        console.error('Error loading onboarding flags:', uErr.message);
        return;
      }
  
      
      const onboardingComplete       = u?.onboarding_complete       ?? false;
      const introComplete            = u?.onboarding_intro_complete ?? false;
  
      // 2) Load the invoice count
      const { count: invoiceCount, error: iErr } = await supabase
        .from('invoices')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user_id);
  
      if (iErr) {
        console.error('Error loading invoice count:', iErr.message);
        return;
      }
  
      // **Declare hasInvoices before you use it!**
      const hasInvoices = (invoiceCount ?? 0) > 0;
  
      // 3) Now update your state in one place
      setShowOnboardingPrompt(!onboardingComplete);
      setShowInvoiceReminder(!hasInvoices);
      setNotificationCount(
        (introComplete ? 0 : 1) +
        (hasInvoices   ? 0 : 1)
      );
    }
  
    loadPrefs();
  }, [session]);
  
  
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

      useEffect(() => {
        if (!session) return
      
        async function checkOnboardingStatus() {
          const { data: prefs, error } = await supabase
            .from('users')
            .select('onboarding_complete')
            .eq('user_id', session.user.id)
            .maybeSingle()
      
          if (error) {
            console.error('[ERROR] loading onboarding status:', error.message)
          } else {
            // show the tour if they haven’t completed onboarding
            setShowOnboarding(!prefs?.onboarding_complete)
          }
        }
      
        checkOnboardingStatus()
      }, [session])
      

  if (!session) return null  // or a loading spinner
  
  return (
    <>
      {showOnboarding && (
        <GuidedTour
          steps={[
            {
              title: "Welcome to your Dashboard!",
              description:
                "This is your personal dashboard where you can track your groceries, meals, and much more to come!. Let's take a quick tour to get you started.",
              targetSelector: ".dashboard-heading",
              position: "bottom",
            },
            {
              title: "Complete your Profile",
              description:
                "Start by completing your profile to get personalized recommendations and insights.",
              targetSelector: ".notification-banner",
              position: "bottom",
            },
            {
              title: "Upload your Invoices",
              description:
                "Our easy one step process connects to Woolworths and Coles and analyze and predict your shopping patterns to save you money and make shopping easier.",
              targetSelector: ".invoice-section",
              position: "bottom",
            },
            {
              title: "Smart Grocery Planning",
              description:
                "Our aim is to make your shopping experience fit your goals, with less waste, and more savings",
              targetSelector: ".feature-smart-grocery",
              position: "top",
            },
            {
              title: "Meal Recommendations",
              description:
                "Get meal recommendations based on what's in your pantry with your preferences and nutritional goals.",
              targetSelector: ".feature-meal-hub",
              position: "top",
            }
          ]}
          onFinish={() => {
            // Update the onboarding_intro_complete flag in the backend
            fetch(`${API_URL}/update_onboarding_intro`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ onboarding_intro_complete: true }),
            })
              .then((res) => {
                if (!res.ok) {
                  throw new Error("Failed to update onboarding status");
                }
                return res.json();
              })
              .then(() => {
                setShowOnboarding(false);
                router.push("/grocery-onboarding");
              })
              .catch((error) => {
                console.error("[ERROR] Updating onboarding_intro_complete:", error);
              });
            
            
          }}
          
                   
          onSkip={() => setShowOnboarding(false)}
        />
      )}
  
  <div
    className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"
      } relative z-0 min-h-screen overflow-hidden`}
  >
    {/* Background Effects (non‑interactive, behind everything) */}
    <motion.div
      animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
      transition={{ duration: 10, repeat: Infinity }}
      className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(to right, #7dd3fc, #a78bfa)"
            : "linear-gradient(to right, #d1fae5, #cffafe)",
      }}
    />
    <motion.div
      animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
      transition={{ duration: 8, repeat: Infinity }}
      className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(to right, #60a5fa, #8b5cf6)"
            : "linear-gradient(to right, #e0f2fe, #c7d2fe)",
      }}
    />
  
<NavBar
  
  theme={theme}
  toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
/>
        {/* Main layout with sidebar */}
       <div className="flex h-screen pt-16">
  <Sidebar theme={theme} userName={userNickname} />

  <main className="flex-1 overflow-y-auto">
    <AnimatePresence mode="wait">
      {!setupCompleted ? (
        <motion.div
          key="setup"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col items-center justify-center py-20"
        >
          <SmartSetupSteps
            extensionInstalled={false}
            invoicesUploaded={totalInvoices > 0}
            onboardingComplete={false}
            redirectOnComplete={false}
          />
        </motion.div>
      ) : (
        <motion.div
          key="dashboard"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-5xl mx-auto px-4 py-6"
        >
          {/* Dashboard content after setup is complete */}
          <div className="flex items-center justify-between mb-8">
            <h1
              className="text-2xl font-bold dashboard-heading"
              style={{ color: "#00E676" }}
            >
              We got you COVERED {userNickname}
            </h1>
          </div>

          <ProfileProgressSection ProfileProgressSection={ProfileProgressSection} router={router} theme={theme} />

          {/* Stats Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: "Total Invoices",
                value: totalInvoices,
                icon: <FileText size={18} />,
                color: "from-blue-500 to-cyan-400",
              },
              {
                label: "Monthly Savings",
                value: "TBD",
                icon: <DollarSign size={18} />,
                color: "from-green-500 to-emerald-400",
              },
              {
                label: "Grocery Items",
                value: totalGroceryItems,
                icon: <ShoppingBag size={18} />,
                color: "from-amber-500 to-yellow-400",
              },
              {
                label: "Reward Points",
                value: "100",
                icon: <Gift size={18} />,
                color: "from-rose-500 to-pink-400",
              },
            ].map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`${statsCardClasses} ${stat.className || ""}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                    {stat.icon}
                  </div>
                  <motion.div whileHover={{ rotate: 15 }} className="text-gray-400 cursor-pointer">
                    <MoreHorizontal size={16} />
                  </motion.div>
                </div>
                <p className={`${statsLabelClasses} text-sm`}>{stat.label}</p>
                <p className={statsValueClasses}>{stat.value}</p>
              </motion.div>
            ))}
          </div>

          {/* Features Section */}
          <FeaturesGrid features={features} router={router} theme={theme} />

          {/* Upcoming Shopping Trip Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <UpcomingTripCard UpcomingTripCard={UpcomingTripCard} router={router} theme={theme} />
            <PriceAlerts theme={theme} />
          </div>

          {/* Rewards Section */}
          <section className="p-6">
            <div className="p-6 bg-white rounded-lg shadow">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Reward Experiences</h2>
                <div className="flex items-center">
                  <div className="flex items-center mr-4 bg-green-100 px-3 py-2 rounded-lg">
                    <Award className="text-green-600 mr-2" size={20} />
                    <span className="font-medium text-green-600">100 Points Available</span>
                  </div>
                  <button className="bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg flex items-center">
                    <TrendingUp size={18} className="mr-2" />
                    <span>Boost Savings</span>
                  </button>
                </div>
              </div>

              {/* Rewards Tabs */}
              <RewardsTabs userPoints={100} />
            </div>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  </main>
</div>

{/* ---- Now add your floating global UI elements ---- */}
<motion.button
  whileHover={{ scale: 1.1 }}
  whileTap={{ scale: 0.9 }}
  onClick={() => setIsChatOpen(true)}
  className="fixed bottom-10 right-20 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full p-4 shadow-lg z-50 chat-button"
>
  <MessageCircle size={24} />
</motion.button>

<ChatWindow
  isOpen={isChatOpen}
  onClose={() => setIsChatOpen(false)}
  chatInput={chatInput}
  setChatInput={setChatInput}
  chatResponse={chatResponse}
  chatLoading={chatLoading}
  handleChatSubmit={handleChatSubmit}
/>

<SideCart
  isOpen={showCart}
  onClose={() => setShowCart(false)}
  selectedItems={selectedItems}
/>
              
      </div>
    </>
  );
}  