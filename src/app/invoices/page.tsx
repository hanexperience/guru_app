"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, User, Home } from "lucide-react";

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
  const [showMessage, setShowMessage] = useState(true);  // ✅ Show message on load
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
          const onboardingComplete = data.onboarding_complete;
          const invoicesUploaded = data.has_invoices;

          // Set prompts based on user status
          setShowOnboardingPrompt(!onboardingComplete);
          setShowInvoicePrompt(!invoicesUploaded);
          setNotificationCount(
            (!onboardingComplete ? 1 : 0) + (!invoicesUploaded ? 1 : 0)
          );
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
 
      // Hide message after 5 seconds
      useEffect(() => {
        const timer = setTimeout(() => setShowMessage(false), 5000); // 5000 ms = 5 seconds
        return () => clearTimeout(timer); // Cleanup on unmount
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
          // Limit the invoices processed
          const INVOICE_LIMIT = 1;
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
      setUploading(true);  // ✅ Show quotes immediately
      console.log("[DEBUG] Sending getFirstInvoice request...");
      window.postMessage({ action: "getFirstInvoice" }, "*");
  
      const handleMessage = async (event: MessageEvent) => {
          if (event.data.action === "invoiceFetched") {
              console.log("[DEBUG] Received invoiceFetched message:", event.data.invoices);
              if (!event.data.invoices || event.data.invoices.length === 0) {
                  console.error("[ERROR] No invoices received.");
                  setUploading(false);
                  return;
              }
  
              const payload = {
                  invoices: event.data.invoices.map((invoice) => ({
                      invoice_url: invoice.invoiceURL,
                      cookies: invoice.cookies,
                  })),
              };
  
              console.log("[DEBUG] Sending invoice payload to backend:", JSON.stringify(payload));
  
              try {
                  // Save invoices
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
  
                  console.log("[DEBUG] Invoices saved successfully. Processing them now...");
  
                  // Process invoices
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
                  console.log("[DEBUG] Invoice processing result:", result);
  
                  // ✅ Navigate to Smart Groceries after processing
                  router.push("/grocery_unwrapped");
              } catch (error) {
                  console.error("[ERROR] Invoice processing failed:", error);
              } finally {
                  setUploading(false);  // ✅ Ensure quotes stop after completion
              }
          }
      };
  
      window.addEventListener("message", handleMessage);
  
      // Cleanup event listener
      return () => {
          window.removeEventListener("message", handleMessage);
      };
  };
  
  
    // ✅ Updated Manual Upload Process
    const handleUpload = async () => {
      if (invoices.length === 0) {
        setMessage("Please add at least one invoice.");
        return;
      }
  
      setUploading(true);
  
      let allSuccess = true; // ✅ Track if all invoices succeed
  
      for (const invoice of invoices) {
        try {
          setPendingRequests((prev) => prev + 1); // ✅ Increment pending requests
  
          const response = await fetch(`${API_URL}/fetch_invoice_data`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              invoice_text: invoice.invoiceText,
              purchase_date: invoice.purchaseDate
            }),
            credentials: "include",
          });
  
          if (!response.ok) {
            throw new Error(await response.text());
          }
  
        } catch (error) {
          console.error("[ERROR] Invoice Submission Failed:", error);
          allSuccess = false; // ✅ At least one invoice failed
        } finally {
          setPendingRequests((prev) => prev - 1); // ✅ Decrement pending requests
          checkAllRequestsComplete(); // ✅ Check if all requests are done
        }
      }
  
      if (allSuccess) {
        console.log("[SUCCESS] All invoices processed correctly.");
      } else {
        console.warn("[WARNING] Some invoices failed, but process will continue.");
      }
    };
  
    const MAX_INVOICES = 3;
  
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
  
    const quotes = [
  
      "Processing your invoice... 📝",
      "Matching your purchases with your goals... 🎯",
      "Analyzing your purchases... 📊",
      "Finding patterns in your pantry... 🔍",
      "Calculating your insights... 🔮",
      "Patience is the secret ingredient to smarter shopping... ✨",
      "Matching your purchases with your goals... 🎯",
      "Good things take time. We're curating your grocery insights... 🛒",
      "Good things are on the way. Just a little longer... 🤲",
      "Transforming receipts into recommendations... 💡",
      "Your groceries tell a story. We're just writing the next chapter... 📖",
      "Brewing the perfect shopping strategy... ☕",
      "This might take a moment, but the insights will be worth it... ⏰",
      "Cracking the code of your shopping habits... 🧩",
      "Still working... Your next shopping trip is about to get smarter! 🚀",
      "Turning numbers into nourishment... One moment please! 🥑",
      "Almost there... ⏳"
  ];
  
  return (
    <div className="relative min-h-screen bg-gray-900 text-white overflow-hidden">
        {/* Animated Background Gradients */}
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
        

        {/* Top Navigation Bar */}
        <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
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

        {/* Inspirational Message Overlay */}
        <AnimatePresence>
            {showMessage && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/80 backdrop-blur-lg flex flex-col items-center justify-center z-50"
                >
                    <h2 className="text-4xl font-bold text-white mb-4">
                        Let's start understanding you better
                    </h2>
                    <p className="text-lg text-gray-300">
                        One click, and a little wait will go a long way.
                    </p>
                </motion.div>
            )}
        </AnimatePresence>


        {/* Main Content */}
        <main className={`relative pt-24 px-4 pb-12 ${showMessage ? "blur-lg" : ""}`}>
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
                        Let's analyze your shopping habits and help you save
                    </p>
                </motion.div>
                {showOnboardingPrompt && (
      <div className="mb-4 p-4 bg-yellow-500 text-black rounded-lg">
        🚀 Complete your onboarding to unlock smart features!
        <button onClick={() => router.push("/grocery-onboarding")} className="ml-4 underline">
          Start Onboarding
        </button>
      </div>
    )}

    {showInvoicePrompt && (
      <div className="mb-4 p-4 bg-blue-500 text-white rounded-lg">
        📝 Upload at least one invoice to personalize your grocery insights!
      </div>
    )}

    {notificationCount > 0 && (
      <div className="fixed top-4 right-4 bg-red-500 text-white px-3 py-2 rounded-full">
        🔔 {notificationCount} pending tasks!
      </div>
    )}
                {/* Upload Cards */}
                <div className="flex gap-8 p-8 max-w-6xl mx-auto">
                    {/* Manual Upload Card */}
                    <motion.div
                        className="flex-1 p-6 rounded-2xl overflow-hidden relative"
                        whileHover={{ scale: 1.02 }}
                        transition={{ duration: 0.2 }}
                    >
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
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={addInvoice}
                                className="w-full p-3 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 text-white font-semibold"
                            >
                                Add Invoice
                            </motion.button>

                            {/* Invoice List */}
                            {invoices.length > 0 && (
                                <div className="mt-6">
                                    <h3 className="text-white font-semibold mb-2">Added Invoices:</h3>
                                    {invoices.map((invoice, index) => (
                                        <div key={index} className="flex items-center justify-between p-2 mb-2 rounded-lg bg-black/30 border border-white/10">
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
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={handleUpload}
                                        className="w-full p-3 mt-4 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold"
                                    >
                                        Submit All Invoices
                                    </motion.button>
                                </div>
                            )}
                        </div>
                    </motion.div>

                    {/* Woolworths Sync Card */}
                    <motion.div
                        className="flex-1 p-6 rounded-2xl overflow-hidden relative cursor-pointer"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleWoolworthsSync}
                    >
                        <div className="absolute inset-0 bg-black/30 backdrop-blur-xl rounded-2xl border border-white/10" />
                        <div className="relative z-10 h-full flex flex-col items-center justify-center text-center">
                            <h2 className="text-2xl font-bold text-white mb-4">Sync with Woolworths</h2>
                            <p className="text-white/80">
                                Automatically sync your recent Woolworths invoices.
                            </p>
                        </div>
                    </motion.div>
                </div>
            </div>
        </main>
    </div>
);
}
