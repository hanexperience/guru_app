"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Bell,
  User,
  Home,
  Heart,
  Settings,
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  BarChart2,
  Calendar as CalendarIcon,
  ChevronDown,
  AlertCircle,
  ShoppingBag,
  MessageCircle,
  // Other icons as needed
} from "lucide-react";
import ChatWindow from "@/components/ChatWindow";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

function AnimatedQuotes({ quotes, interval = 3000 }) {
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentQuoteIndex((prev) => (prev + 1) % quotes.length);
    }, interval);
    return () => clearInterval(timer);
  }, [quotes, interval]);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentQuoteIndex}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <motion.h2 
          className="text-4xl font-bold text-white"
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {quotes[currentQuoteIndex]}
        </motion.h2>
      </motion.div>
    </AnimatePresence>
  );
}

export default function UploadInvoice() {
  const router = useRouter();
  const [showMessage, setShowMessage] = useState(true); // For initial inspirational overlay
  const [showInitialMessage, setShowInitialMessage] = useState(true); // New state for the initial load message
  const [invoices, setInvoices] = useState([]);
  const [newInvoiceText, setNewInvoiceText] = useState("");
  const [newPurchaseDate, setNewPurchaseDate] = useState("");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pendingRequests, setPendingRequests] = useState(0);
  const [userName, setUserName] = useState("");
  const [notificationCount, setNotificationCount] = useState(0);
  const [showOnboardingPrompt, setShowOnboardingPrompt] = useState(false);
  const [showInvoicePrompt, setShowInvoicePrompt] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const quotes = [
    "Processing your invoice... 📝",
    "Matching your purchases with your goals... 🎯",
    "Analyzing your purchases... 📊",
    "Finding patterns in your pantry... 🔍",
    "Calculating your insights... 🔮",
    "Patience is the secret ingredient to smarter shopping... ✨",
    "Good things take time. We're curating your grocery insights... 🛒",
    "Transforming receipts into recommendations... 💡",
    "Your groceries tell a story. We're just writing the next chapter... 📖",
    "Brewing the perfect shopping strategy... ☕",
    "This might take a moment, but the insights will be worth it... ⏰",
    "Cracking the code of your shopping habits... 🧩",
    "Still working... Your next shopping trip is about to get smarter! 🚀",
    "Turning numbers into nourishment... One moment please! 🥑",
    "Almost there... ⏳"
  ];

  // On initial load, show an introductory message for a couple seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowInitialMessage(false);
    }, 4000); // Show for 3 seconds
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    async function fetchSession() {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] Session Data:", data);
          setUserName(data.user_id);
          setShowOnboardingPrompt(!data.onboarding_complete);
          setShowInvoicePrompt(!data.has_invoices);
          setNotificationCount((!data.onboarding_complete ? 1 : 0) + (!data.has_invoices ? 1 : 0));
        } else {
          console.warn("[WARNING] Failed to fetch session.");
        }
      } catch (error) {
        console.error("[ERROR] Fetching session:", error);
      }
    }
    fetchSession();
  }, []);

  const checkAllRequestsComplete = () => {
    if (pendingRequests === 0) {
      console.log("[DEBUG] All API calls complete, navigating to Smart Groceries...");
      setTimeout(() => {
        router.push("/grocery_unwrapped");
      }, 1000);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target.result;
      // Send the base64 string to your backend
      const res = await fetch(`${API_URL}/fetch_invoice_data`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice_text: base64, purchase_date: "2025-03-10" }),
        credentials: "include",
      });
      // Process response...
    };
    reader.readAsDataURL(file);
  };
  
  // Hide the initial inspirational overlay after 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => setShowMessage(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (event.data.action === "invoiceFetched") {
        console.log("[DEBUG] Received invoiceFetched message:", event.data.invoices);
        if (!event.data.invoices || event.data.invoices.length === 0) {
          console.error("[ERROR] No invoices received.");
          setUploading(false);
          return;
        }
        
        // Limit processing to a set number of invoices.
        const INVOICE_LIMIT = 5;
        const limitedInvoices = event.data.invoices.slice(0, INVOICE_LIMIT);
        console.log(`[DEBUG] Processing ${limitedInvoices.length} out of ${event.data.invoices.length} invoices.`);
        
        // Create a single payload with an "invoices" array.
        const payload = {
          invoices: limitedInvoices.map((invoice) => ({
            invoice_url: invoice.invoiceURL,
            cookies: invoice.cookies,
          }))
        };
        console.log("[DEBUG] Sending batch payload to sync endpoint:", JSON.stringify(payload));
        
        try {
          const response = await fetch(`${API_URL}/sync_woolworths_invoices`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            credentials: "include",
          });
          if (!response.ok) {
            const errorText = await response.text();
            console.error("[ERROR] Failed to sync invoice:", errorText);
            setUploading(false);
            return;
          }
          const result = await response.json();
          console.log("[DEBUG] Invoice sync result:", result);
          router.push("/grocery_unwrapped");
        } catch (error) {
          console.error("[ERROR] Invoice syncing failed:", error);
        } finally {
          setUploading(false);
        }
      }
    };
  
    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [router]);
  
  

  const handleWoolworthsSync = async () => {
    setUploading(true);
    console.log("[DEBUG] Sending getFirstInvoice request...");
    window.postMessage({ action: "getFirstInvoice" }, "*");
  };

  const handleUpload = async () => {
    if (invoices.length === 0) {
      setMessage("Please add at least one invoice.");
      return;
    }
    setUploading(true);
    let allSuccess = true;
    for (const invoice of invoices) {
      try {
        setPendingRequests((prev) => prev + 1);
        const response = await fetch(`${API_URL}/sync_woolworths_invoices`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invoice_text: invoice.invoiceText,
            purchase_date: invoice.purchaseDate,
          }),
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error(await response.text());
        }
      } catch (error) {
        console.error("[ERROR] Invoice Submission Failed:", error);
        allSuccess = false;
      } finally {
        setPendingRequests((prev) => prev - 1);
        if (pendingRequests - 1 === 0) checkAllRequestsComplete();
      }
    }
    if (allSuccess) {
      console.log("[SUCCESS] All invoices processed correctly.");
    } else {
      console.warn("[WARNING] Some invoices failed, but process will continue.");
    }
  };

  const addInvoice = () => {
    if (!newInvoiceText || !newPurchaseDate) {
      setMessage("Please enter invoice details and date.");
      return;
    }
    setInvoices([...invoices, { invoiceText: newInvoiceText, purchaseDate: newPurchaseDate }]);
    setNewInvoiceText("");
    setNewPurchaseDate("");
    setMessage("");
  };

  const removeInvoice = (index) => {
    setInvoices(invoices.filter((_, i) => i !== index));
  };

   // Chat submission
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


return (
  <div className="relative min-h-screen bg-gray-900 text-white overflow-hidden">
    {/* Background Animated Gradients */}
    <motion.div
      animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
      transition={{ duration: 10, repeat: Infinity }}
      className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full blur-3xl"
    />
    <motion.div
      animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
      transition={{ duration: 8, repeat: Infinity }}
      className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl"
    />

        {/* While uploading, show the AnimatedQuotes overlay */}
        {uploading && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <AnimatedQuotes quotes={quotes} interval={3000} />
      </div>
    )}
    
    {/* Top Navigation (not blurred) */}
    <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
          Dashboard
        </div>
        <div className="flex items-center space-x-4">
          <motion.button
            whileHover={{ scale: 1.05 }}
            className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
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
          <motion.button
            whileHover={{ scale: 1.05 }}
            className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
            onClick={() => router.push("/dashboard")}
          >
            <Bell size={20} />
            {notificationCount > 0 && (
              <span className="absolute top-0 right-0 bg-red-500 text-xs text-white rounded-full px-1.5">
                {notificationCount}
              </span>
            )}
          </motion.button>
        </div>
      </div>
    </nav>

    {/* Main Layout with Sidebar */}
    <div className="flex h-screen pt-16">
      {/* Sidebar (not blurred) */}
        <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="hidden lg:block w-64 h-full bg-black/20 backdrop-blur-md border-r border-white/10 z-60"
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
              { icon: <LayoutDashboard size={18} />, label: "Dashboard", active: false, href: "/dashboard" },
              { icon: <ShoppingCart size={18} />, label: "Groceries", active: false, href: "/smart_groceries" },
              { icon: <Heart size={18} />, label: "Meals", active: false, href: "/nutrition_dashboard" },  // Added Health item
              { icon: <Receipt size={18} />, label: "Invoices", active: true, href: "/upload_invoice" },
              //{ icon: <BarChart2 size={18} />, label: "Analytics", active: false, href: "/analytics" },
              { icon: <CalendarIcon size={18} />, label: "Calendar", active: false, href: "/calendar" },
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

      {/* Main Content – Only this part gets blurred when processing */}
      <main className={`relative pt-24 px-4 pb-12 flex-1 ${uploading ? "blur-sm" : ""}`}>
        <div className="max-w-7xl mx-auto">
          {/* Welcome Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">
              Upload Your Invoices
            </h1>
            <p className="text-gray-300 text-lg">
              Let's analyze your shopping habits and help you save.
            </p>
          </motion.div>
          {/* Upload Cards */}
          <div className="flex flex-col md:flex-row gap-8 p-8 max-w-6xl mx-auto">
            <div
              className="flex-1 p-6 rounded-2xl overflow-hidden relative cursor-pointer"
              onClick={handleWoolworthsSync}
            >
              <div className="absolute inset-0 bg-black/30 backdrop-blur-xl rounded-2xl border border-white/10" />
              <div className="relative z-10 h-full flex flex-col items-center justify-center text-center">
                <h2 className="text-2xl font-bold text-white mb-4">Sync with Woolworths</h2>
                <p className="text-white/80">
                  Automatically sync your recent Woolworths invoices.
                </p>
              </div>
            </div>
            <div
              className="flex-1 p-6 rounded-2xl overflow-hidden relative cursor-pointer"
              onClick={() => {
                setUploading(true);
                window.postMessage({ action: "getColesInvoice" }, "*");
              }}
            >
              <div className="absolute inset-0 bg-black/30 backdrop-blur-xl rounded-2xl border border-white/10" />
              <div className="relative z-10 h-full flex flex-col items-center justify-center text-center">
                <h2 className="text-2xl font-bold text-white mb-4">Sync with Coles</h2>
                <p className="text-white/80">
                  Automatically sync your recent Coles orders.
                </p>
              </div>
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
