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


const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

const ChatWindow = ({ isOpen, onClose, chatInput, setChatInput, chatResponse, chatLoading, handleChatSubmit }) => {
  const chatBoxRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleChatSubmit();
  };

  // Only render if isOpen is true.
  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 100, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 100, scale: 0.9 }}
        className="fixed bottom-4 right-4 w-96 bg-emerald-50 rounded-2xl shadow-2xl border border-emerald-200 overflow-hidden z-50"
      >
        <div className="bg-emerald-100 p-4 flex items-center justify-between border-b border-emerald-200">
          <div className="flex items-center space-x-3">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <h3 className="text-lg font-semibold text-emerald-800">
              AI Assistant
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-emerald-600 hover:text-emerald-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="h-96 overflow-y-auto p-4 space-y-4" ref={chatBoxRef}>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-200/50 rounded-lg p-4"
          >
            <p className="text-emerald-800">
              👋 Hi! I'm your AI assistant. I can help you with meal planning, groceries, and more. What would you like to know?
            </p>
          </motion.div>

          {chatResponse && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-teal-100/50 rounded-lg p-4"
            >
              <p className="text-emerald-800">{chatResponse}</p>
            </motion.div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-emerald-200">
          <div className="flex space-x-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask me anything..."
              className="flex-1 bg-white rounded-lg px-4 py-2 text-emerald-900 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 border border-emerald-200"
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg px-4 py-2 transition-colors flex items-center justify-center w-12"
            >
              {chatLoading ? (
                <Loader className="animate-spin" size={18} />
              ) : (
                <Send size={18} />
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};



const features = [
  {
    title: "Smart Grocery",
    description: "AI-powered meal planning and grocery lists",
    icon: "🥗",
    link: "#",
    color: "from-emerald-300 to-teal-200",
    action: async function (router) {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });

        if (!response.ok) {
          console.warn("[WARNING] No active session, redirecting to login...");
          router.push("/login");
          return;
        }

        const data = await response.json();
        if (data.onboarding_complete) {
          router.push("/smart_groceries");
        } else {
          router.push("/grocery-onboarding");
        }
      } catch (error) {
        console.error("[ERROR] Checking user session:", error);
      }
    }
  },
  {
    title: "Meal Hub",
    description: "Personalized meals for your fitness goals",
    icon: "🏃‍♂️",
    link: "/nutrition_dashboard",
    color: "from-sky-300 to-cyan-200"
  }
];

export default function Dashboard() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [theme, setTheme] = useState("dark"); // "dark" or "light"
  const [showOnboardingPrompt, setShowOnboardingPrompt] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [hoveredFeature, setHoveredFeature] = useState(null);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [groceries, setGroceries] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [totalGroceryItems, setTotalGroceryItems] = useState(0);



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
    async function fetchSession() {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
    
        if (response.ok) {
          const data = await response.json();
          console.log("Session data:", data);
          setUserName(data.user_id);
          // Use the new flag for the introductory onboarding
          setShowOnboardingPrompt(!data.onboarding_intro_complete);
          setShowInvoiceReminder(!data.has_invoices);
          setNotificationCount(
            (!data.onboarding_intro_complete ? 1 : 0) + (!data.has_invoices ? 1 : 0)
          );
        } else {
          console.error("[ERROR] Failed to fetch session");
        }
      } catch (error) {
        console.error("[ERROR] Fetching session:", error);
      }
    }
  
    fetchSession();
  }, []);
  
  useEffect(() => {
    async function fetchStats() {
      try {
        // Fetch invoices
        const invoiceRes = await fetch(`${API_URL}/get_user_invoices`, {
          method: "GET",
          credentials: "include",
        });
        if (invoiceRes.ok) {
          const invoiceData = await invoiceRes.json();
          // Assuming the endpoint returns an object with "invoices" as an array
          setTotalInvoices(invoiceData.invoices ? invoiceData.invoices.length : 0);
        } else {
          console.error("[ERROR] Failed to fetch invoices");
        }
        
        // Fetch ordered groceries
        const groceryRes = await fetch(`${API_URL}/get_ordered_groceries`, {
          method: "GET",
          credentials: "include",
        });
        if (groceryRes.ok) {
          const groceryData = await groceryRes.json();
          // The endpoint returns "ordered_groceries" as an object keyed by category
          let count = 0;
          if (groceryData.ordered_groceries) {
            Object.values(groceryData.ordered_groceries).forEach((group: any[]) => {
              count += group.length;
            });
          }
          setTotalGroceryItems(count);
        } else {
          console.error("[ERROR] Failed to fetch grocery items");
        }
      } catch (error) {
        console.error("[ERROR] Fetching stats:", error);
      }
    }
    fetchStats();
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
    ? "bg-black/30 border border-white/10 backdrop-blur-md rounded-xl p-4"
    : "bg-white/80 border border-gray-200 shadow-sm rounded-xl p-4";

  const statsLabelClasses = theme === "dark" ? "text-gray-400" : "text-gray-600";
  const statsValueClasses = theme === "dark" ? "text-2xl font-bold text-white" : "text-2xl font-bold text-gray-900";
  

  // Define helper classes for main feature cards
const featureCardClasses =
theme === "dark"
  ? "relative overflow-hidden rounded-2xl bg-gray-800 border border-gray-700 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-emerald-400 hover:shadow-md"
  : "relative overflow-hidden rounded-2xl bg-white border border-slate-100 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-emerald-200 hover:shadow-md";

const featureTitleClass =
theme === "dark" ? "text-xl font-semibold mt-2 mb-2 text-emerald-200" : "text-xl font-semibold mt-2 mb-2 text-emerald-700";

const featureDescClass =
theme === "dark" ? "text-gray-300" : "text-slate-600";

    // Choose container classes based on theme
    const containerClasses =
    theme === "dark"
      ? "bg-gray-900 text-white"
      : "bg-gray-50 text-gray-900";

  // This effect simulates checking the session or API response
  useEffect(() => {
    async function checkOnboardingStatus() {

        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
      if (response.ok) {
        const data = await response.json();
        // Show the tour if onboarding is not complete
        setShowOnboarding(!data.onboarding_complete);
      }
    }
    checkOnboardingStatus();
  }, []);


  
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
  
      <div className={`${containerClasses} relative min-h-screen overflow-hidden`}>
        {/* Background effects */}
        <motion.div
          animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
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
          className="absolute top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(to right, #60a5fa, #8b5cf6)"
                : "linear-gradient(to right, #e0f2fe, #c7d2fe)",
          }}
        />
  
        {/* Navigation */}
        <nav
          className="fixed top-0 w-full backdrop-blur-lg border-b z-50"
          style={{
            backgroundColor:
              theme === "dark" ? "rgba(17, 24, 39, 0.7)" : "rgba(255, 255, 255, 0.7)",
            borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
          }}
        >
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            {/* Left side: Logo + title */}
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10">
                <AnimatedLogo />
              </div>
              <div className="text-xl font-bold">Dashboard</div>
            </div>
            {/* Right side: Theme toggle, notifications, etc. */}
            <div className="flex items-center space-x-4">
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-full transition-colors ${
                  theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"
                }`}
              >
                {theme === "dark" ? (
                  <Sun size={20} className="text-yellow-500" />
                ) : (
                  <Moon size={20} className="text-gray-700" />
                )}
              </button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className={`relative p-2 rounded-full transition-colors ${
                  theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"
                }`}
              >
                <Bell
                  size={20}
                  className={theme === "dark" ? "text-gray-300" : "text-gray-700"}
                />
                {notificationCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-xs text-white rounded-full px-1.5">
                    {notificationCount}
                  </span>
                )}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className={`p-2 rounded-full transition-colors ${
                  theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"
                }`}
                onClick={() => router.push("/profile")}
              >
                <User
                  size={20}
                  className={theme === "dark" ? "text-gray-300" : "text-gray-700"}
                />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className={`p-2 rounded-full transition-colors ${
                  theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"
                }`}
                onClick={() => router.push("/settings")}
              >
                <Settings
                  size={20}
                  className={theme === "dark" ? "text-gray-300" : "text-gray-700"}
                />
              </motion.button>
            </div>
          </div>
        </nav>
  
        {/* Main layout with sidebar */}
        <div className="flex h-screen pt-16">
          {/* Sidebar */}
          <motion.div
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="hidden lg:block w-64 h-full backdrop-blur-md border-r"
            style={{
              backgroundColor:
                theme === "dark" ? "rgba(17, 24, 39, 0.7)" : "rgba(255,255,255,0.7)",
              borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
            }}
          >
            <div className="p-4">
              <div className="flex items-center space-x-3 mb-8 p-2">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{
                    background:
                      theme === "dark"
                        ? "linear-gradient(to right, #3b82f6, #8b5cf6)"
                        : "linear-gradient(to right, #86efac, #6ee7b7)",
                  }}
                >
                  <User
                    size={24}
                    className={theme === "dark" ? "text-white" : "text-gray-900"}
                  />
                </div>
                <div>
                  <p className="font-medium">{userName}</p>
                  <p className="text-xs">
                    {theme === "dark" ? "Premium Member" : "Member"}
                  </p>
                </div>
              </div>
              <nav className="space-y-1">
                {[
                  {
                    icon: <LayoutDashboard size={18} />,
                    label: "Dashboard",
                    active: true,
                    href: "/dashboard",
                  },
                  {
                    icon: <ShoppingCart size={18} />,
                    label: "Groceries",
                    href: "/smart_groceries",
                  },
                  {
                    icon: <Heart size={18} />,
                    label: "Meals",
                    href: "/nutrition_dashboard",
                  },
                  {
                    icon: <Receipt size={18} />,
                    label: "Invoices",
                    href: "/invoices",
                    className: "invoice-section",
                  },
                  {
                    icon: <Calendar size={18} />,
                    label: "Calendar",
                    href: "/calendar",
                  },
                ].map((item, index) => (
                  <motion.a
                    key={index}
                    whileHover={{ x: 5 }}
                    className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                      item.active
                        ? theme === "dark"
                          ? "bg-gray-700"
                          : "bg-gray-200"
                        : theme === "dark"
                        ? "hover:bg-gray-700"
                        : "hover:bg-gray-100"
                    }`}
                    href={item.href}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </motion.a>
                ))}
              </nav>
            </div>
          </motion.div>
  
            {/* Main content */}
            <main className="flex-1 overflow-y-auto">
            <div className="max-w-5xl mx-auto px-4 py-6">
              <div className="flex items-center justify-between mb-8">
              <h1
                className="text-3xl font-bold dashboard-heading"
                style={{ color: "#00E676" }}
              >
                We got you COVERED, {userName}
              </h1>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              >
                <Plus size={18} />
                <span>New Report</span>
              </motion.button>
              </div>
        
              {showOnboardingPrompt && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-100 text-amber-800 p-4 rounded-lg relative notification-banner mb-4"
              >
                🌟 Help us personalize your experience!{" "}
                <Link
                href="/grocery-onboarding"
                className="underline ml-2 relative z-10 text-amber-900 font-medium"
                >
                Complete your profile →
                </Link>
              </motion.div>
              )}
            
              {showInvoiceReminder && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-sky-100 text-sky-800 p-4 rounded-lg relative mb-4"
              >
                🛒 You haven't uploaded any invoices yet!{" "}
                <Link
                href="/invoices"
                className="underline ml-2 relative z-10 text-sky-900 font-medium invoice-section"
                >
                Upload Now →
                </Link>
              </motion.div>
              )}
        
              {/* Stats section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {[
                  {
                    label: "Total Invoices",
                    value: totalInvoices, // Use state value
                    icon: <FileText size={18} />,
                    color: "from-blue-500 to-cyan-400",
                  },
                  {
                    label: "Monthly Savings",
                    value: "$127.84", // Leave this as dummy for now or use monthlySavings if available
                    icon: <DollarSign size={18} />,
                    color: "from-green-500 to-emerald-400",
                  },
                  {
                    label: "Grocery Items",
                    value: totalGroceryItems, // Use state value
                    icon: <ShoppingBag size={18} />,
                    color: "from-amber-500 to-yellow-400",
                  },
                  {
                    label: "Reward Points",
                    value: "1,240", // Leave as dummy for now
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

  
              {/* Main feature cards */}
              <h2 className="text-xl font-semibold mb-4 text-emerald-800">
                Quick Actions
              </h2>
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8"
              >
                {features.map((feature, index) => (
                  <motion.div
                    key={index}
                    variants={itemVariants}
                    onHoverStart={() => setHoveredFeature(index)}
                    onHoverEnd={() => setHoveredFeature(null)}
                    onClick={() =>
                      feature.action ? feature.action(router) : router.push(feature.link)
                    }
                    className={`relative group cursor-pointer ${
                      feature.title === "Smart Grocery"
                        ? "feature-smart-grocery"
                        : feature.title === "Meal Hub"
                        ? "feature-meal-hub"
                        : ""
                    }`}
                  >
                    <div className={featureCardClasses}>
                      <motion.div
                        className={`absolute inset-0 bg-gradient-to-r ${feature.color} opacity-0 group-hover:opacity-30 transition-opacity duration-300`}
                      />
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-2xl mb-2">{feature.icon}</span>
                          <h3 className={featureTitleClass}>{feature.title}</h3>
                          <p className={featureDescClass}>{feature.description}</p>
                        </div>
                        <ChevronRight
                          className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-emerald-500"
                          size={20}
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
  
              {/* Upcoming Shopping Trip Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                <div className={upcomingCardClasses}>
                  <h3 className={upcomingHeaderText}>Upcoming Shopping Trip</h3>
                  {groceries ? (
                    (() => {
                      const predictedGroceriesList = Object.values(groceries).flat();
                      const today = new Date();
                      const upcomingItems = predictedGroceriesList.filter((item) => {
                        const d = new Date(item.estimated_next_purchase);
                        return d >= today;
                      });
                      if (upcomingItems.length === 0) {
                        return (
                          <p className={upcomingDetailText}>
                            No upcoming shopping trip scheduled.
                          </p>
                        );
                      }
                      upcomingItems.sort(
                        (a, b) =>
                          new Date(a.estimated_next_purchase) -
                          new Date(b.estimated_next_purchase)
                      );
                      const upcomingDate = upcomingItems[0].estimated_next_purchase;
                      const itemsForTrip = upcomingItems.slice(0, 6);
                      return (
                        <>
                          <div className="flex items-center mb-4">
                            <div className="w-10 h-10 rounded-lg flex items-center justify-center mr-4 bg-gray-700">
                              <Calendar size={20} className="text-gray-300" />
                            </div>
                            <div>
                              <p
                                className={
                                  theme === "dark"
                                    ? "font-medium text-gray-200"
                                    : "font-medium text-slate-800"
                                }
                              >
                                {new Date(upcomingDate).toLocaleDateString(undefined, {
                                  weekday: "long",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </p>
                              <p className={upcomingDetailText}>
                                Upcoming Trip • {upcomingItems.length} items
                              </p>
                            </div>
                            <button className="ml-auto bg-green-100 text-green-700 px-3 py-1 rounded-lg text-sm hover:bg-green-200 transition-colors">
                              View List
                            </button>
                          </div>
                          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {itemsForTrip.map((item, i) => (
                              <div
                                key={i}
                                className="bg-green-50 rounded-lg px-3 py-2 text-sm flex items-center"
                              >
                                <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                                {item.item_name}
                              </div>
                            ))}
                            {upcomingItems.length > 6 && (
                              <div className="bg-green-50 rounded-lg px-3 py-2 text-sm flex items-center">
                                <span className="text-slate-500">
                                  +{upcomingItems.length - 6} more
                                </span>
                              </div>
                            )}
                          </div>
                        </>
                      );
                    })()
                  ) : (
                    <p className={upcomingDetailText}>
                      No upcoming shopping trip data available.
                    </p>
                  )}
                </div>
  
                <div
                  className={
                    theme === "dark"
                      ? "bg-gray-800 border border-gray-700 shadow-sm backdrop-blur-md rounded-xl p-4"
                      : "bg-white border border-gray-200 shadow-sm backdrop-blur-md rounded-xl p-4"
                  }
                >
                  <h3
                    className={
                      theme === "dark"
                        ? "text-lg font-medium mb-4 text-gray-200"
                        : "text-lg font-medium mb-4 text-slate-800"
                    }
                  >
                    Price Alerts
                  </h3>
                  <div className="space-y-3">
                    {[
                      {
                        product: "Organic Eggs",
                        store: "Whole Foods",
                        currentPrice: "$4.99",
                        targetPrice: "$3.99",
                      },
                      {
                        product: "Chicken Breast",
                        store: "Trader Joe's",
                        currentPrice: "$8.99",
                        targetPrice: "$6.99",
                      },
                      {
                        product: "Coffee Beans",
                        store: "Costco",
                        currentPrice: "$14.99",
                        targetPrice: "$12.99",
                      },
                    ].map((alert, i) => (
                      <div
                        key={i}
                        className={
                          theme === "dark"
                            ? "bg-gray-700 rounded-lg p-3"
                            : "bg-slate-50 rounded-lg p-3"
                        }
                      >
                        <div className="flex justify-between items-center">
                          <p
                            className={
                              theme === "dark"
                                ? "font-medium text-gray-300"
                                : "font-medium text-slate-800"
                            }
                          >
                            {alert.product}
                          </p>
                          <div className="flex items-center">
                            <span
                              className={
                                theme === "dark"
                                  ? "line-through text-gray-500 text-xs mr-2"
                                  : "line-through text-slate-400 text-xs mr-2"
                              }
                            >
                              {alert.currentPrice}
                            </span>
                            <span
                              className={
                                theme === "dark"
                                  ? "text-teal-400 text-sm"
                                  : "text-emerald-600 text-sm"
                              }
                            >
                              {alert.targetPrice}
                            </span>
                          </div>
                        </div>
                        <p
                          className={
                            theme === "dark"
                              ? "text-xs text-gray-500"
                              : "text-xs text-slate-500"
                          }
                        >
                          {alert.store}
                        </p>
                      </div>
                    ))}
                  </div>
                  <button
                    className={
                      theme === "dark"
                        ? "w-full mt-4 bg-gray-700 hover:bg-gray-600 text-teal-400 text-sm py-2 rounded-lg transition-colors"
                        : "w-full mt-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm py-2 rounded-lg transition-colors"
                    }
                  >
                    Add New Alert
                  </button>
                </div>
              </div>
  
              {/* Chat Button */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsChatOpen(true)}
                className="fixed bottom-10 right-20 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full p-4 shadow-lg z-50 chat-button"
              >
                <MessageCircle size={24} />
              </motion.button>
  
              {/* Chat Window */}
              <ChatWindow
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatResponse={chatResponse}
                chatLoading={chatLoading}
                handleChatSubmit={handleChatSubmit}
              />
            </div>
          </main>
        </div>
      </div>
    </>
  );
}  