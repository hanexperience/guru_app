"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Bell, Settings, ChevronRight, Home, User, X, Send, MessageCircle, Loader } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";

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
    title: "Health Hub",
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

      <main className="pt-24 px-4 pb-12">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl font-bold text-center mb-8">Welcome, {userName}</h1>

          {showOnboardingPrompt && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-yellow-500/80 text-white p-4 rounded-lg mb-6 relative"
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
              className="bg-blue-500/80 text-white p-4 rounded-lg mb-6 relative"
            >
              🛒 You haven't uploaded any invoices yet!{" "}
              <Link href="/invoices" className="underline ml-2 relative z-10">
                Upload Now →
              </Link>
            </motion.div>
          )}

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12"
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

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsChatOpen(true)}
            className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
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
        </div>
      </main>
    </div>
  );
}