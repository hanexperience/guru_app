"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { MAX_COLES_INVOICES, MAX_WOOLWORTHS_INVOICES } from "@/config/invoiceConfig";
import { toast } from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient'


interface InvoiceUploaderProps {
  onSuccess?: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
// src/config/invoiceConfig.ts


const quotes = [
  "Processing your invoice... 📝",
  "Matching your purchases with your goals... 🎯",
  "Analyzing your purchases... 📊",
  "Finding patterns in your pantry... 🔍",
  "Calculating your insights... 🔮",
  "Transforming receipts into recommendations... 💡",
  "Cracking the code of your shopping habits... 🧩",
];

export default function InvoiceUploader({ onSuccess }: InvoiceUploaderProps) {
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [uploading, setUploading] = useState(false);
  const [session, setSession] = useState<any>(null) 
  const [currentQuote, setCurrentQuote] = useState(0);
    type ColesQueueItem = { base64PDF: string; invoiceId: string };

    // ——— QUEUE SETUP —————————————————————————————————————
    const colesQueue = useRef<ColesQueueItem[]>([]);
    const processingColes = useRef(false);

    useEffect(() => {
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (!session) {
          router.replace('/auth/login')    // your Supabase‐hosted login
          return;
        }
        // 1) Tell Flask who we are:
        await fetch(`${API_URL}/login`, {
          method: 'POST',
          credentials: 'include',                 // <-- so the Set-Cookie comes back
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: session.user.id })
        })
        // 2) Now the Flask cookie is set, you can call protected endpoints:
        setSession(session)
      })
    }, [router])

  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    if (storedTheme) setTheme(storedTheme);
  }, []);

  useEffect(() => {
    if (uploading) {
      const interval = setInterval(() => {
        setCurrentQuote((prev) => (prev + 1) % quotes.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [uploading]);

  

  const handleWoolworthsSync = () => {
    setUploading(true);
    window.postMessage({ action: "getFirstInvoice" }, "*");
  };

  const handleColesSync = () => {
    setUploading(true);
    window.postMessage({ action: "getColesInvoices" }, "*");
  };
  
  const processNextColes = async () => {
    // 1) If already working or nothing to enqueue, bail
    if (processingColes.current || colesQueue.current.length === 0) return;
  
    processingColes.current = true;
    setUploading(true);
  
    // 2) Enqueue all collected base64 PDFs, one at a time
    while (colesQueue.current.length > 0) {
      const { base64PDF, invoiceId } = colesQueue.current.shift()!;
      try {
        const syncRes = await fetch(`${API_URL}/sync_coles_invoices`, {
          method:      "POST",
          credentials: "include",
          headers:     { "Content-Type": "application/json" },
          body: JSON.stringify({
            invoices: [{ invoice_base64: base64PDF, invoice_id: invoiceId }]
          })
        });
        if (!syncRes.ok) {
          console.error("[UI] Enqueue failed:", await syncRes.text());
        } else {
          console.log(`[UI] Enqueued invoice ${invoiceId}`);
        }
      } catch (err) {
        console.error("[UI] Error enqueuing invoice:", err);
      }
    }
  
    // 3) Process each invoice one at a time
    let keepGoing = true;
    while (keepGoing) {
      try {
        const procRes = await fetch(`${API_URL}/process_coles_invoices`, {
          method:      "POST",
          credentials: "include"
        });
        if (!procRes.ok) {
          console.error("[UI] Processing failed:", await procRes.text());
          break;
        }
        const body = await procRes.json();
        // no more pending invoices?
        if (!body.invoice_id) {
          keepGoing = false;
          console.log("[UI] All invoices processed.");
          break;
        }
        console.log(
          `[UI] Processed invoice ${body.invoice_id} — status: ${body.status}`
        );
      } catch (err) {
        console.error("[UI] Error during invoice processing:", err);
        break;
      }
    }
  
    // 4) **Once all invoices are done, kick off predictions**
    try {
      const predRes = await fetch(`${API_URL}/process_coles_predictions`, {
        method:      "POST",
        credentials: "include"
      });
      if (!predRes.ok) {
        console.error("[UI] Predictions failed:", await predRes.text());
      } else {
        console.log("[UI] Prediction process completed!");
      }
    } catch (err) {
      console.error("[UI] Error running predictions:", err);
    }
  
    // 5) Cleanup / callback
    onSuccess?.();
    processingColes.current = false;
    setUploading(false);
  };
  
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (
        event.source === window &&
        event.data.action === "colesInvoiceFetched" &&
        event.data.base64PDF &&
        event.data.invoice_id
      ) {
        if (!uploading) setUploading(true);
  
        // ✅ Only add if under limit
        if (colesQueue.current.length < MAX_COLES_INVOICES) {
          colesQueue.current.push({
            base64PDF: event.data.base64PDF,
            invoiceId: event.data.invoice_id
          });
          processNextColes();
        } else {
          console.warn(`[UI] Skipped invoice ${event.data.invoice_id} — max Coles limit reached.`);
        }
      }
    };
  
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [uploading, onSuccess]);
  
  
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.action === "invoiceFetched") {
        console.log("[React] Invoice sync completed via content script:", event.data.invoices);

        const limitedInvoices = event.data.invoices.slice(0, MAX_WOOLWORTHS_INVOICES);
  
        // Call API to sync invoices
        fetch(`${API_URL}/sync_woolworths_invoices`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invoices: limitedInvoices })
        });
  
        if (onSuccess) setTimeout(onSuccess, 1500);
      }
    };
  
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onSuccess]);
  
  
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.action === "showMessage" && typeof event.data.message === "string") {
        toast(event.data.message); // react-hot-toast call
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);
  
  
  const containerClasses =
    theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900";

  const cardClasses =
    theme === "dark"
      ? "relative overflow-hidden rounded-2xl bg-gray-800 border border-gray-700 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300"
      : "relative overflow-hidden rounded-2xl bg-white border border-slate-100 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300";

  return (
    <div className="flex flex-col items-center justify-center w-full p-4">

      {/* Uploading Spinner + Quotes */}
      <AnimatePresence>
        {uploading && (
          <motion.div
            key="uploading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex flex-col items-center justify-center text-center"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="w-16 h-16 border-4 border-green-400 border-t-transparent rounded-full mb-6"
            />
            <p className="text-xl text-white font-semibold">{quotes[currentQuote]}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Buttons */}
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          whileHover={{ scale: 1.05 }}
          className={`${cardClasses} cursor-pointer group`}
          onClick={handleWoolworthsSync}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-green-300 to-teal-300 opacity-0 group-hover:opacity-30 transition-opacity" />
          <div className="relative z-10 flex flex-col items-center justify-center h-full text-center">
            <h2 className="text-2xl font-bold mb-4">Sync with Woolworths</h2>
            <p className="text-gray-400">Fetch your recent Woolworths receipts automatically.</p>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.05 }}
          className={`${cardClasses} cursor-pointer group`}
          onClick={handleColesSync}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-green-300 to-teal-300 opacity-0 group-hover:opacity-30 transition-opacity" />
          <div className="relative z-10 flex flex-col items-center justify-center h-full text-center">
            <h2 className="text-2xl font-bold mb-4">Sync with Coles</h2>
            <p className="text-gray-400">Fetch your recent Coles orders automatically.</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
