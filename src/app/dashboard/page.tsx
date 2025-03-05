"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Bell, User, Heart, Settings, LayoutDashboard, ShoppingCart, Receipt, BarChart2, Calendar, Plus, FileText, DollarSign, ShoppingBag, Gift, MoreHorizontal, ChevronRight, MessageCircle, Clock } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

const ChatWindow = ({ isOpen, onClose, chatInput, setChatInput, chatResponse, chatLoading, handleChatSubmit }) => {
  const chatBoxRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleChatSubmit();
  };


  

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.9 }}
          className="fixed bottom-4 right-4 w-96 bg-gray-900 rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-50"
        >
          <div className="bg-black/30 p-4 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <h3 className="text-lg font-semibold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                AI Assistant
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="h-96 overflow-y-auto p-4 space-y-4" ref={chatBoxRef}>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-blue-500/10 rounded-lg p-4"
            >
              <p className="text-gray-300">
                👋 Hi! I'm your AI assistant. I can help you with meal planning, groceries, and more. What would you like to know?
              </p>
            </motion.div>

            {chatResponse && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-purple-500/10 rounded-lg p-4"
              >
                <p className="text-gray-300">{chatResponse}</p>
              </motion.div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-4 border-t border-white/10">
            <div className="flex space-x-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask me anything..."
                className="flex-1 bg-black/30 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-4 py-2 transition-colors flex items-center justify-center w-12"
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
      )}
    </AnimatePresence>
  );
};

const features = [
  {
    title: "Smart Grocery",
    description: "AI-powered meal planning and grocery lists",
    icon: "🥗",
    link: "#",
    color: "from-emerald-500 to-teal-500",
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
    color: "from-rose-500 to-orange-500"
  }
];

export default function Dashboard() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [showOnboardingPrompt, setShowOnboardingPrompt] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [hoveredFeature, setHoveredFeature] = useState(null);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [groceries, setGroceries] = useState<GroceriesData | null>(null);


  useEffect(() => {
    async function fetchSession() {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          setUserName(data.user_id);
          setShowOnboardingPrompt(!data.onboarding_complete);
          setShowInvoiceReminder(!data.has_invoices);
          setNotificationCount(
            (!data.onboarding_complete ? 1 : 0) + (!data.has_invoices ? 1 : 0)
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



  return (
    <div className="relative min-h-screen bg-gray-900 text-white overflow-hidden">
      {/* Background effects */}
      <motion.div
        animate={{ 
          opacity: [0.3, 0.6, 0.3],
          scale: [1, 1.2, 1],
          rotate: [0, 45, 0]
        }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ 
          opacity: [0.2, 0.5, 0.2],
          scale: [1.2, 1, 1.2],
          rotate: [0, -45, 0]
        }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl"
      />
  
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
            Dashboard
          </div>
          <div className="flex items-center space-x-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
            >
              <Bell size={20} />
              {notificationCount > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-xs text-white rounded-full px-1.5">
                  {notificationCount}
                </span>
              )}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
              onClick={() => router.push("/profile")}
            >
              <User size={20} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
              onClick={() => router.push("/settings")}
            >
              <Settings size={20} />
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
          className="hidden lg:block w-64 h-full bg-black/20 backdrop-blur-md border-r border-white/10"
        >
          <div className="p-4">
            <div className="flex items-center space-x-3 mb-8 p-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                <User size={24} />
              </div>
              <div>
                <p className="font-medium">{userName}</p>
                <p className="text-xs text-gray-400">Premium Member</p>
              </div>
            </div>
            
            <nav className="space-y-1">
              {[
                { icon: <LayoutDashboard size={18} />, label: "Dashboard", active: true, href: "/dashboard" },
                { icon: <ShoppingCart size={18} />, label: "Groceries", href: "/smart_groceries" },
                { icon: <Heart size={18} />, label: "Meals", active: false, href: "/nutrition_dashboard" },  // Added Health item
                { icon: <Receipt size={18} />, label: "Invoices", href: "/invoices" },
                // { icon: <BarChart2 size={18} />, label: "Analytics", href: "/analytics" },
                { icon: <Calendar size={18} />, label: "Calendar", href: "/calendar" },
              ].map((item, index) => (
                <motion.a
                  key={index}
                  whileHover={{ x: 5 }}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    item.active ? "bg-white/10 text-white" : "text-gray-300 hover:bg-white/5"
                  }`}
                  href={item.href}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.active && (
                    <motion.div 
                      layoutId="activeTab"
                      className="w-1 h-6 bg-gradient-to-b from-blue-400 to-purple-400 rounded-full ml-auto" 
                    />
                  )}
                </motion.a>
              ))}
            </nav>
          </div>
        </motion.div>
  
        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-4 py-6">
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-3xl font-bold">We got you COVERED, {userName}</h1>
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              >
                <Plus size={18} />
                <span>New Report</span>
              </motion.button>
            </div>
  
            {/* Notification banners */}
            <div className="space-y-4 mb-8">
              {showOnboardingPrompt && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-yellow-500/80 text-white p-4 rounded-lg relative"
                >
                  🌟 Help us personalize your experience!{" "}
                  <Link href="/grocery-onboarding" className="underline ml-2 relative z-10">
                    Complete your profile →
                  </Link>
                </motion.div>
              )}
  
              {showInvoiceReminder && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-blue-500/80 text-white p-4 rounded-lg relative"
                >
                  🛒 You haven't uploaded any invoices yet!{" "}
                  <Link href="/invoices" className="underline ml-2 relative z-10">
                    Upload Now →
                  </Link>
                </motion.div>
              )}
            </div>
  
            {/* Stats section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { label: "Total Invoices", value: "128", icon: <FileText size={18} />, color: "from-blue-500 to-cyan-400" },
                { label: "Monthly Savings", value: "$127.84", icon: <DollarSign size={18} />, color: "from-green-500 to-emerald-400" },
                { label: "Grocery Items", value: "354", icon: <ShoppingBag size={18} />, color: "from-amber-500 to-yellow-400" },
                { label: "Reward Points", value: "1,240", icon: <Gift size={18} />, color: "from-rose-500 to-pink-400" },
              ].map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-black/30 border border-white/10 backdrop-blur-md rounded-xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                      {stat.icon}
                    </div>
                    <motion.div 
                      whileHover={{ rotate: 15 }}
                      className="text-gray-400 cursor-pointer"
                    >
                      <MoreHorizontal size={16} />
                    </motion.div>
                  </div>
                  <p className="text-gray-400 text-sm">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </motion.div>
              ))}
            </div>
  
            {/* Main feature cards */}
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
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
                  onClick={() => feature.action ? feature.action(router) : router.push(feature.link)}
                  className="relative group cursor-pointer"
                >
                  <div className="relative overflow-hidden rounded-2xl bg-black/30 border border-white/10 backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-white/20">
                    <motion.div 
                      className={`absolute inset-0 bg-gradient-to-r ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}
                    />
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-2xl mb-2">{feature.icon}</span>
                        <h3 className="text-xl font-semibold mt-2 mb-2">{feature.title}</h3>
                        <p className="text-gray-300">{feature.description}</p>
                      </div>
                      <ChevronRight 
                        className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        size={20}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

  {/* Upcoming Shopping Trip Section */}
<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
  <div className="lg:col-span-2 bg-black/30 border border-white/10 backdrop-blur-md rounded-xl p-4">
    <h3 className="text-lg font-medium mb-4">Upcoming Shopping Trip</h3>
    {groceries ? (() => {
      // Flatten predicted groceries into a single array
      const predictedGroceriesList = Object.values(groceries).flat();
      const today = new Date();
      // Filter items with an estimated next purchase date on or after today
      const upcomingItems = predictedGroceriesList.filter(item => {
        const d = new Date(item.estimated_next_purchase);
        return d >= today;
      });
      if (upcomingItems.length === 0) {
        return <p className="text-sm text-gray-400">No upcoming shopping trip scheduled.</p>;
      }
      // Sort ascending by estimated_next_purchase
      upcomingItems.sort((a, b) => new Date(a.estimated_next_purchase).getTime() - new Date(b.estimated_next_purchase).getTime());
      const upcomingDate = upcomingItems[0].estimated_next_purchase;
      // Take up to 6 items to display
      const itemsForTrip = upcomingItems.slice(0, 6);
      return (
        <>
          <div className="flex items-center mb-4">
            <div className="bg-white/10 w-10 h-10 rounded-lg flex items-center justify-center mr-4">
              <CalendarIcon size={20} />
            </div>
            <div>
              <p className="font-medium">
                {new Date(upcomingDate).toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                })}
              </p>
              <p className="text-sm text-gray-400">
                Upcoming Trip • {upcomingItems.length} items
              </p>
            </div>
            <button className="ml-auto bg-blue-500/20 text-blue-400 px-3 py-1 rounded-lg text-sm">
              View List
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {itemsForTrip.map((item, i) => (
              <div key={i} className="bg-white/5 rounded-lg px-3 py-2 text-sm flex items-center">
                <span className="w-2 h-2 bg-blue-400 rounded-full mr-2"></span>
                {item.item_name}
              </div>
            ))}
            {upcomingItems.length > 6 && (
              <div className="bg-white/5 rounded-lg px-3 py-2 text-sm flex items-center">
                <span className="text-gray-400">+{upcomingItems.length - 6} more</span>
              </div>
            )}
          </div>
        </>
      );
    })() : (
      <p className="text-sm text-gray-400">No upcoming shopping trip data available.</p>
    )}
  </div>
  <div className="bg-black/30 border border-white/10 backdrop-blur-md rounded-xl p-4">
    <h3 className="text-lg font-medium mb-4">Price Alerts</h3>
    {/* You can replace this hard-coded section with dynamic data later */}
    <div className="space-y-3">
      {[
        { product: "Organic Eggs", store: "Whole Foods", currentPrice: "$4.99", targetPrice: "$3.99" },
        { product: "Chicken Breast", store: "Trader Joe's", currentPrice: "$8.99", targetPrice: "$6.99" },
        { product: "Coffee Beans", store: "Costco", currentPrice: "$14.99", targetPrice: "$12.99" },
      ].map((alert, i) => (
        <div key={i} className="bg-white/5 rounded-lg p-3">
          <div className="flex justify-between items-center">
            <p className="font-medium">{alert.product}</p>
            <div className="flex items-center">
              <span className="line-through text-gray-400 text-xs mr-2">{alert.currentPrice}</span>
              <span className="text-green-400 text-sm">{alert.targetPrice}</span>
            </div>
          </div>
          <p className="text-xs text-gray-400">{alert.store}</p>
        </div>
      ))}
    </div>
    <button className="w-full mt-4 bg-white/10 hover:bg-white/15 text-sm py-2 rounded-lg transition-colors">
      Add New Alert
    </button>
  </div>
</div>

            {/* Recent activity section */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Recent Activity</h2>
                <button className="text-blue-400 text-sm hover:underline">View All</button>
              </div>
              <div className="bg-black/30 border border-white/10 backdrop-blur-md rounded-xl overflow-hidden">
                {[
                  { icon: <Receipt size={16} />, title: "Invoice uploaded", time: "2 hours ago", amount: "$34.52", store: "Whole Foods" },
                  { icon: <DollarSign size={16} />, title: "Savings calculated", time: "Yesterday", amount: "$12.88", store: "Trader Joe's" },
                  { icon: <ShoppingCart size={16} />, title: "Grocery list updated", time: "2 days ago", items: "12 items" },
                  { icon: <Clock size={16} />, title: "Monthly report", time: "Last week", status: "Generated" }
                ].map((activity, index) => (
                  <motion.div 
                    key={index}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className={`flex items-center p-4 hover:bg-white/5 transition-colors ${
                      index < 3 ? "border-b border-white/10" : ""
                    }`}
                  >
                    <div className="bg-white/10 w-8 h-8 rounded-full flex items-center justify-center mr-4">
                      {activity.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">{activity.title}</p>
                        <p className="text-xs text-gray-400">{activity.time}</p>
                      </div>
                      <div className="text-sm text-gray-400">
                        {activity.store && <span>{activity.store} • </span>}
                        {activity.amount && <span className="text-green-400">{activity.amount}</span>}
                        {activity.items && <span>{activity.items}</span>}
                        {activity.status && <span>{activity.status}</span>}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
  

      {/* Chat Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-20 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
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
    );
  }