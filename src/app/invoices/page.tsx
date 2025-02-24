"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, User, Home, MessageCircle } from "lucide-react";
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
        // Limit to only one invoice
        const INVOICE_LIMIT = 2;
        const limitedInvoices = event.data.invoices.slice(0, INVOICE_LIMIT);
        console.log(`[DEBUG] Processing ${limitedInvoices.length} out of ${event.data.invoices.length} invoices.`);
    
        const payload = {
          invoices: limitedInvoices.map((invoice) => ({
            invoice_url: invoice.invoiceURL,
            cookies: invoice.cookies,
          })),
        };
    
        console.log("[DEBUG] Sending batch invoice payload to backend:", JSON.stringify(payload));
    
        try {
          const saveResponse = await fetch(`${API_URL}/fetch_invoice_data`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            credentials: "include",
          });
          if (!saveResponse.ok) {
            const errorText = await saveResponse.text();
            console.error("[ERROR] Failed to save invoices:", errorText);
            setUploading(false);
            return;
          }
          console.log("[DEBUG] Invoices saved successfully. Now processing all invoices...");
          const processResponse = await fetch(`${API_URL}/process_all_invoices`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
          });
          if (!processResponse.ok) {
            const errorText = await processResponse.text();
            console.error("[ERROR] Failed to process invoices:", errorText);
            setUploading(false);
            return;
          }
          const result = await processResponse.json();
          console.log("[DEBUG] Consolidated invoice processing result:", result);
          router.push("/grocery_unwrapped");
        } catch (error) {
          console.error("[ERROR] Invoice processing failed:", error);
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
        const response = await fetch(`${API_URL}/fetch_invoice_data`, {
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
      {/* Overlay for Processing: Blurred background with animated quotes */}
      {uploading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/40">
          <AnimatedQuotes quotes={quotes} interval={3000} />
        </div>
      )}
      {/* Initial Load Message Overlay */}
      {showInitialMessage && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center backdrop-blur-sm bg-black/50">
          <motion.h2
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="text-3xl font-bold text-white mb-4"
          >
            Let's analyze your past – you'll only need to do this once.
          </motion.h2>
        </div>
      )}
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent"
            >
              Upload Invoice
            </motion.div>
            <div className="flex items-center space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                onClick={() => router.push("/dashboard")}
              >
                <Bell size={20} />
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
                onClick={() => router.push("/dashboard")}
              >
                <Home size={20} />
              </motion.button>
            </div>
          </div>
        </div>
      </nav>
      {/* Main Content – Blurred when processing */}
      <main className={`relative pt-24 px-4 pb-12 ${uploading ? "blur-sm" : ""}`}>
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
          <div className="flex gap-8 p-8 max-w-6xl mx-auto">
            {/* Manual Upload Card */}
            <div className="flex-1 p-6 rounded-2xl overflow-hidden relative">
              <div className="absolute inset-0 bg-black/30 backdrop-blur-xl rounded-2xl border border-white/10" />
              <div className="relative z-10">
                <h2 className="text-2xl font-bold text-white mb-6">Manual Upload</h2>
                <textarea
                  className="w-full h-32 p-3 mb-4 rounded-lg bg-black/30 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:border-white/40"
                  placeholder="Paste your invoice details..."
                  value={newInvoiceText}
                  onChange={(e) => setNewInvoiceText(e.target.value)}
                />
                <input
                  type="date"
                  className="w-full p-3 mb-4 rounded-lg bg-black/30 border border-white/20 text-white focus:outline-none focus:border-white/40"
                  value={newPurchaseDate}
                  onChange={(e) => setNewPurchaseDate(e.target.value)}
                />
                <button
                  onClick={addInvoice}
                  className="w-full p-3 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 text-white font-semibold"
                >
                  Add Invoice
                </button>
                {invoices.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-white font-semibold mb-2">Added Invoices:</h3>
                    {invoices.map((invoice, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 mb-2 rounded-lg bg-black/30 border border-white/10"
                      >
                        <span className="text-white/80 text-sm truncate mr-2">
                          {invoice.purchaseDate} - {invoice.invoiceText.substring(0, 30)}...
                        </span>
                        <button
                          onClick={() => removeInvoice(index)}
                          className="text-red-400 hover:text-red-300"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={handleUpload}
                      className="w-full p-3 mt-4 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold"
                    >
                      Submit All Invoices
                    </button>
                  </div>
                )}
              </div>
            </div>
            {/* Woolworths Sync Card */}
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
          </div>
        </div>
      </main>
                  {/* Chat Button */}
                  <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsChatOpen(true)}
                className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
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
