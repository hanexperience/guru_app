"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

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
  const [invoices, setInvoices] = useState([]);
  const [newInvoiceText, setNewInvoiceText] = useState("");
  const [newPurchaseDate, setNewPurchaseDate] = useState("");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pendingRequests, setPendingRequests] = useState(0); // ✅ Track API requests

  // ✅ Function to check if all API calls are completed
  const checkAllRequestsComplete = () => {
    if (pendingRequests === 0) {
      console.log("[DEBUG] All API calls complete, navigating to Smart Groceries...");
      setTimeout(() => {
        router.push("/grocery_unwrapped");
      }, 1000); // ✅ Add delay for smoother transition
    }
  };

  const handleWoolworthsSync = async () => {
    const INVOICE_LIMIT = 1;  // Set the desired limit for invoices to process

    setUploading(true);
    console.log("[Invoice Page] Sending getFirstInvoice request...");
  
    // Ask the page to extract invoice details.
    window.postMessage({ action: "getFirstInvoice" }, "*");
  
    const handleMessage = async (event: MessageEvent) => {
      if (event.data.action === "invoiceFetched") {
        console.log("[DEBUG] Multiple invoices fetched:", event.data.invoices);
  
        if (!event.data.invoices || event.data.invoices.length === 0) {
          console.error("[ERROR] No invoices received.");
          setUploading(false);
          return;
        }

        // ✅ Limit the number of invoices processed
        const limitedInvoices = event.data.invoices.slice(0, INVOICE_LIMIT);
        console.log(`[DEBUG] Processing ${limitedInvoices.length} out of ${event.data.invoices.length} invoices.`);

        // Build a payload with the limited invoices.
        const payload = {
          invoices: limitedInvoices.map((invoice) => ({
            invoice_url: invoice.invoiceURL,
            cookies: invoice.cookies,
          })),
        };
  
        console.log("[DEBUG] Sending batch invoice payload to backend:", JSON.stringify(payload));
  
        try {
          // ✅ Send the batch payload to save all invoices.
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
  
          // ✅ Now trigger the consolidation endpoint.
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
    <div className="fixed inset-0 flex items-center justify-center bg-black">
      {/* Animated background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/50 to-indigo-900/50" />
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute inset-0 bg-gradient-to-r from-purple-900/30 to-teal-900/30 blur-3xl"
        />
      </div>

      {/* Floating particles */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          animate={{
            y: [0, -20, 0],
            x: [0, 10, 0],
            opacity: [0.2, 0.5, 0.2],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            delay: i * 0.5,
            ease: "easeInOut",
          }}
          className="absolute w-2 h-2 bg-white rounded-full blur-sm"
          style={{
            left: `${20 + i * 10}%`,
            top: `${30 + i * 8}%`,
          }}
        />
      ))}

      {/* Main content */}
      <div className="relative z-10 flex gap-8 p-8 max-w-6xl w-full">
        {/* Manual upload card */}
        <motion.div 
          className="flex-1 p-6 rounded-2xl overflow-hidden relative"
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.2 }}
        >
          <div className="absolute inset-0 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20" />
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
              className="w-full p-3 rounded-lg bg-gradient-to-r from-teal-500 to-teal-600 text-white font-semibold"
            >
              Add Invoice
            </motion.button>

            {/* Invoice list */}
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

        {/* Woolworths sync card */}
        <motion.div
          className="flex-1 p-6 rounded-2xl overflow-hidden relative cursor-pointer"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleWoolworthsSync}
        >
          <div className="absolute inset-0 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20" />
          <div className="relative z-10 h-full flex flex-col items-center justify-center text-center">
            <h2 className="text-2xl font-bold text-white mb-4">Sync with Woolworths</h2>
            <p className="text-white/80">
              Automatically sync your recent Woolworths invoices
            </p>
          </div>
        </motion.div>
      </div>

      {/* Loading overlay */}
      <AnimatePresence>
        {uploading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-50"
          >
            <AnimatedQuotes quotes={quotes} />
            <motion.div
              animate={{
                scale: [1, 1.1, 1],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="w-32 h-32 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl mt-8"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error message */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-8 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-red-500/80 text-white rounded-lg backdrop-blur-sm"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}