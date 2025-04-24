"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Bell,
  User,
  Home,
  Heart,
  Sun, Moon,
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
import AnimatedLogo from "@/components/AnimatedLogo2";
import ProgressBar from "../components/ProgressBar";
import Layout from "../components/Layout";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";
import { supabase } from '@/lib/supabaseClient'


const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

async function getSupabaseToken() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token;
}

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
    const [session, setSession] = useState<any>(null)
    const [userId,  setUserId]  = useState<string>('')
  const [theme, setTheme] = useState("light");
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
  const [userNickname, setUserNickname] = useState<string>(''); // Initial empty
  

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


    // A) Load & guard the session on mount
    useEffect(() => {
      async function loadSession() {
        const { data, error } = await supabase.auth.getSession()
        if (error || !data.session) {
          router.replace('/auth/login')
          return
        }
        setSession(data.session)
        setUserId(data.session.user.id)
      }
  
      loadSession()
  
      // Optional: listen for future changes (e.g. sign out in another tab)
      const { data: listener } = supabase.auth.onAuthStateChange((_, s) => {
        setSession(s)
        setUserId(s?.user.id || '')
      })
      return () => {
        listener?.subscription.unsubscribe()
      }
    }, [router])
  

    useEffect(() => {
      async function syncSessionWithBackend() {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.id) {
          await fetch(`${API_URL}/set_session`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ user_id: session.user.id }),
            credentials: "include"
          });
        }
      }
    
      syncSessionWithBackend();
    }, []);
    
  // On initial load, show an introductory message for a couple seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowInitialMessage(false);
    }, 4000); // Show for 3 seconds
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    async function fetchUserNickname() {
      const { data: { session }, error } = await supabase.auth.getSession();
  
      if (session) {
        const userId = session.user.id;
  
        const { data, error } = await supabase
          .from('users')
          .select('user_nickname')
          .eq('user_id', userId)
          .single();
  
        if (error || !data?.user_nickname) {
          console.warn('No nickname found, falling back to email.');
          
        } else {
          setUserNickname(data.user_nickname);
        }
      } else {
        console.warn('Session not found');
      }
    }
  
    fetchUserNickname();
  }, []);
  

  useEffect(() => {
    async function fetchSession() {
      const { data: { session }, error } = await supabase.auth.getSession();
  
      if (session) {
        const userId = session.user.id;
        const { data: userData } = await supabase
          .from('users')
          .select('onboarding_complete')
          .eq('user_id', userId)
          .single();
  
        const { count: invoiceCount } = await supabase
          .from('invoices')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId);
  
        setUserName(userId);
        setShowOnboardingPrompt(!userData?.onboarding_complete);
        setShowInvoicePrompt((invoiceCount ?? 0) === 0);
        setNotificationCount(
          (!userData?.onboarding_complete ? 1 : 0) +
          ((invoiceCount ?? 0) === 0 ? 1 : 0)
        );
      } else {
        console.warn("[WARNING] Failed to fetch session:", error);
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
        const invoices = event.data.invoices || [];
  
        const payload = {
          invoices: invoices.map((invoice) => ({
            invoice_url: invoice.invoiceURL,
            cookies: invoice.cookies, // optional
          })),
        };
  
        try {
          const response = await fetch(`${API_URL}/sync_woolworths_invoices`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(payload),
            credentials: "include"
          });
  
          if (!response.ok) {
            const errorText = await response.text();
            console.error("[ERROR] Failed to sync invoice:", errorText);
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
    return () => window.removeEventListener("message", handleMessage);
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
            invoice_base64: invoice.invoiceBase64,  // or `invoice_url`
            // optional: cookies: invoice.cookies
          }),
          credentials: "include"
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
    const token = await getSupabaseToken();
  
    try {
      const response = await fetch(`${API_URL}/ai_assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ query: chatInput }),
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
  

  // Load theme from localStorage (default to dark)
  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "dark";
    setTheme(storedTheme);
  }, []);

  // Save theme to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === "dark" ? "light" : "dark"));
  };

  // Container classes based on theme
  const containerClasses =
    theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900";

  // Background gradient styles (light mode mimics your preferred design)
  const gradientOneStyle = {
    background: theme === "dark"
      ? "linear-gradient(to right, #7dd3fc, #a78bfa)"
      : "linear-gradient(to right, #d1fae5, #cffafe)"
  };

  const gradientTwoStyle = {
    background: theme === "dark"
      ? "linear-gradient(to right, #60a5fa, #8b5cf6)"
      : "linear-gradient(to right, #e0f2fe, #c7d2fe)"
  };


// Card background for upload cards
const cardBgClass = theme === "dark" ? "bg-black/30" : "bg-white/30";

const featureCardClasses =
  theme === "dark"
    ? "relative overflow-hidden rounded-2xl bg-gray-800 border border-gray-700 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300"
    : "relative overflow-hidden rounded-2xl bg-white border border-slate-100 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300";

// Text colors
const textPrimary = theme === "dark" ? "text-white" : "text-gray-900";
const textSecondary = theme === "dark" ? "text-gray-300" : "text-gray-600";

  return (
    <div className={`${containerClasses} relative min-h-screen overflow-hidden`}>
      {/* Background Animated Gradients */}
      <motion.div
        animate={{
          opacity: [0.3, 0.6, 0.3],
          scale: [1, 1.2, 1],
          rotate: [0, 45, 0]
        }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
        style={gradientOneStyle}
      />
      <motion.div
        animate={{
          opacity: [0.2, 0.5, 0.2],
          scale: [1.2, 1, 1.2],
          rotate: [0, -45, 0]
        }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
        style={gradientTwoStyle}
      />

      {/* Overlay during uploading */}
      {uploading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          {/* Replace with your AnimatedQuotes component if desired */}
          <div className="text-center text-4xl font-bold">{quotes[0]}</div>
        </div>
      )}

      <NavBar
        theme={theme}
        toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
      />    
      {/* Main Layout with Sidebar */}
    <div className="flex h-screen pt-16">
     {/* Sidebar */}
     <Sidebar theme={theme} userName={userName} />

      {/* Main Content – Only this part gets blurred when processing */}
      <main className={`relative pt-24 px-4 pb-12 flex-1 ${uploading ? "blur-sm" : ""}`}>
        <div className="max-w-7xl mx-auto">
          {/* Welcome Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1
              className="text-5xl font-bold dashboard-heading"
              style={{ color: "#00E676" }}
            >
              Let's analyze your past{userNickname ? `, ${userNickname}` : ''}
            </h1>
            <p className={`${textSecondary} text-lg`}>
              Let's analyze your shopping habits and help you save.
            </p>
          </motion.div>

      {/* …profile header */}
      <ProgressBar orderCount={3} target={5} />


          <div className="flex flex-col md:flex-row gap-8 p-8 max-w-6xl mx-auto">
          {/* Woolworths Sync Card */}
          <div
            className={`${featureCardClasses} cursor-pointer group`}
            onClick={handleWoolworthsSync}
          >
            {/* Overlay that appears on hover */}
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-300 to-teal-200 opacity-0 group-hover:opacity-30 transition-opacity duration-300" />
            <div className="relative z-10 flex flex-col items-center justify-center text-center h-full">
              <h2 className={`${theme === "dark" ? "text-white" : "text-gray-900"} text-2xl font-bold mb-4`}>
                Sync with Woolworths
              </h2>
              <p className={`${theme === "dark" ? "text-white/80" : "text-gray-600"}`}>
                Automatically sync your recent Woolworths invoices.
              </p>
            </div>
          </div>
          {/* Coles Sync Card */}
          <div
    className={`${featureCardClasses} cursor-pointer group`}
    onClick={() => {
      setUploading(true);
      window.postMessage({ action: "getColesInvoice" }, "*");
    }}
  >
    {/* Overlay that appears on hover */}
    <div className="absolute inset-0 bg-gradient-to-r from-emerald-300 to-teal-200 opacity-0 group-hover:opacity-30 transition-opacity duration-300" />
    <div className="relative z-10 flex flex-col items-center justify-center text-center h-full">
      <h2 className={`${theme === "dark" ? "text-white" : "text-gray-900"} text-2xl font-bold mb-4`}>
        Sync with Coles
      </h2>
      <p className={`${theme === "dark" ? "text-white/80" : "text-gray-600"}`}>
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
