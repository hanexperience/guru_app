"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

// A small component to animate quotes
function AnimatedQuotes({ quotes, interval = 3000 }: { quotes: string[]; interval?: number }) {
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
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1 }}
      >
        <h2 className="text-2xl font-bold text-white">{quotes[currentQuoteIndex]}</h2>
      </motion.div>
    </AnimatePresence>
  );
}

export default function UploadInvoice() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<{ invoiceText: string; purchaseDate: string }[]>([]);
  const [newInvoiceText, setNewInvoiceText] = useState("");
  const [newPurchaseDate, setNewPurchaseDate] = useState("");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchInvoiceFromExtension = async () => {
    console.log("[Invoice Page] Sending getFirstInvoice request...");

    window.postMessage({ action: "getFirstInvoice" }, "*");

    window.addEventListener("message", async (event) => {
        if (event.data.action === "invoiceFetched") {
            console.log("[Invoice Page] Received Invoice URL:", event.data.invoiceURL);

            try {
                const invoicePayload = JSON.stringify({ 
                    invoice_url: event.data.invoiceURL, 
                    cookies: event.data.cookies  // ✅ Include cookies 
                });
                console.log("[Invoice Page] Sending invoice payload:", invoicePayload);

                const response = await fetch(`${API_URL}/fetch_invoice_data`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: invoicePayload,
                    credentials: "include",
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error("[Invoice Page] Failed to fetch invoice. Response:", errorText);
                    return;
                }

                const data = await response.json();
                console.log("[Invoice Page] Processed Invoice:", data);
                router.push("/smart_groceries");
            } catch (error) {
                console.error("[Invoice Page] Invoice fetch failed:", error);
            }
        }
    });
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

  const removeInvoice = (index: number) => {
    setInvoices(invoices.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (invoices.length === 0) {
      setMessage("Please add at least one invoice.");
      return;
    }
  
    setUploading(true);
    console.log("[DEBUG] Uploading Invoices...", invoices);
  
    try {
      // ✅ Step 1: Send invoice directly to fetch_invoice_data
      for (const invoice of invoices) {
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
          const errorText = await response.text();
          console.error("[ERROR] Invoice Upload Failed:", errorText);
          setMessage("Upload failed: " + errorText);
          return;
        }
  
        console.log("[DEBUG] Invoice Upload Successful.");
      }
  
      console.log("[SUCCESS] Invoice Processing Complete. Redirecting...");
      router.push("/smart_groceries");
  
    } catch (error) {
      console.error("[ERROR] Invoice Submission Failed:", error);
      setMessage("An error occurred. Please try again.");
    } finally {
      setUploading(false);
    }
  };
  

  // Define the quotes to cycle through
  const quotes = [
    "Processing your invoice...",
    "Crunching numbers...",
    "Almost there...",
    "Hang tight, analyzing data..."
  ];

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen text-white">
      <motion.div
        animate={{ opacity: [0.2, 1, 0.2] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute w-24 h-24 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl"
      />

      <>
        <h1 className="text-3xl font-bold">Upload Your Invoices</h1>

        {/* New Invoice Input */}
        <textarea
          className="w-96 h-40 p-3 mt-4 bg-gray-800 text-white rounded-lg"
          placeholder="Paste your invoice details..."
          value={newInvoiceText}
          onChange={(e) => setNewInvoiceText(e.target.value)}
        />
        <input
          type="date"
          className="w-96 p-3 mt-4 bg-gray-800 text-white rounded-lg"
          value={newPurchaseDate}
          onChange={(e) => setNewPurchaseDate(e.target.value)}
        />
        <button onClick={addInvoice} className="mt-4 px-6 py-3 bg-green-500 hover:bg-green-600 transition-all text-white rounded-lg">
          Add Invoice
        </button>

        {/* Fetch Invoice Button */}
        <button onClick={fetchInvoiceFromExtension} className="mt-4 px-6 py-3 bg-yellow-500 hover:bg-yellow-600 transition-all text-white rounded-lg">
          Fetch from Woolworths
        </button>

        {/* Display Added Invoices */}
        {invoices.length > 0 && (
          <div className="mt-6 w-96 bg-gray-900 p-4 rounded-lg">
            <h2 className="text-xl font-semibold text-white">Invoices to Upload:</h2>
            {invoices.map((invoice, index) => (
              <div key={index} className="mt-2 p-2 bg-gray-800 rounded-lg flex justify-between items-center">
                <p className="text-white text-sm">
                  {invoice.purchaseDate} - {invoice.invoiceText.substring(0, 50)}...
                </p>
                <button onClick={() => removeInvoice(index)} className="text-red-400 text-sm hover:text-red-500">
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Submit Invoices */}
        <button onClick={handleUpload} className="mt-4 px-6 py-3 bg-blue-500 hover:bg-blue-600 transition-all text-white rounded-lg">
          {uploading ? "Uploading..." : "Submit Invoices"}
        </button>

        {message && <p className="mt-4 text-red-400">{message}</p>}

        {/* Overlay shown while uploading */}
        {uploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-75">
            <AnimatedQuotes quotes={quotes} interval={3000} />
            <p className="mt-4 text-sm text-white">analyzing, please wait</p>
          </div>
        )}
      </>
    </div>
  );
}
