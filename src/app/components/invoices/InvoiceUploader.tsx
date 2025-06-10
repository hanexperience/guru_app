"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Receipt, ShoppingCart, ArrowRight, X, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { MAX_COLES_INVOICES } from "@/config/invoiceConfig";
import { toast } from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import ActionPrompt from './ActionPrompt';

interface InvoiceUploaderProps {
  onSuccess?: () => void;
  completedSteps?: {
    profile?: boolean;
    goals?: boolean;
    woolworths?: boolean;
    coles?: boolean;
  };
  extensionInstalled: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

const quotes = [
  "Processing your invoice... 📝",
  "Matching your purchases with your goals... 🎯",
  "Analyzing your purchases... 📊",
  "Finding patterns in your pantry... 🔍",
  "Transforming receipts into recommendations... 💡",
];

export default function InvoiceUploader({ onSuccess, completedSteps = {}, extensionInstalled }: InvoiceUploaderProps) {
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [uploading, setUploading] = useState(false);
  const [uploadingStore, setUploadingStore] = useState<"coles" | "woolworths" | null>(null);
  const [session, setSession] = useState<any>(null);
  const [currentQuote, setCurrentQuote] = useState(0);
  const [progress, setProgress] = useState(0);
  const [promptConfig, setPromptConfig] = useState<{
    title: string;
    message: React.ReactNode;
    gradientClass?: string;
    onConfirm: () => void;
  } | null>(null);

  type ColesQueueItem = { base64PDF: string; invoiceId: string };
  const colesQueue = useRef<ColesQueueItem[]>([]);
  const processingColes = useRef(false);
  const totalInvoices = useRef(0);
  const processedInvoices = useRef(0);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        router.replace('/auth/login');
        return;
      }
      await fetch(`${API_URL}/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: session.user.id })
      });
      setSession(session);
    });

    const storedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    if (storedTheme) setTheme(storedTheme);
  }, [router]);

  useEffect(() => {
    if (uploading) {
      const interval = setInterval(() => {
        setCurrentQuote((prev) => (prev + 1) % quotes.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [uploading]);

  // --- Core Sync Functions ---

  const handleWoolworthsSync = () => {
    if (!extensionInstalled) {
      toast.error("Please install the browser extension to sync your shopping history.");
      return;
    }
    setUploading(true);
    setUploadingStore("woolworths");
    // ✅ CORRECTED: Sending the new action for the scraping flow
    window.postMessage({ action: "syncWoolworthsPastShops" }, "*");
  };

  const handleColesSync = () => {
    if (!extensionInstalled) {
      toast.error("Please install the browser extension to sync your shopping history.");
      return;
    }
    setUploading(true);
    setUploadingStore("coles");
    processedInvoices.current = 0;
    window.postMessage({ action: "getColesInvoices" }, "*");
  };

  // --- UI Handlers for Prompts ---

  const startWoolworths = () => {
    setPromptConfig({
      title: 'Sync Woolworths History',
      message: (
        <>
          <p className="font-bold text-red-500 mb-2">Important: Please log in to Woolworths in another browser tab before continuing.</p>
          <p>This process will open a new tab to securely access your purchase history. If you are not logged in, the sync will fail.</p>
        </>
      ),
      gradientClass: 'bg-gradient-to-br from-green-400 to-emerald-600',
      onConfirm: () => {
        setPromptConfig(null);
        handleWoolworthsSync(); // This function is already correct from our previous fix
      },
    });
  };
  
  const startColes = () => {
    setPromptConfig({
      title: 'Sync Coles History',
      message: (
        <>
          This will open the extension to sync your Coles purchase history.<br/>
          Please make sure you are logged into Coles first.
        </>
      ),
      gradientClass: 'bg-gradient-to-br from-red-400 to-pink-600',
      onConfirm: () => {
        setPromptConfig(null);
        handleColesSync();
      },
    });
  };

  // --- Coles Processing Logic (Unchanged) ---
  const processNextColes = async () => {
    if (processingColes.current || colesQueue.current.length === 0) return;
    processingColes.current = true;
    setUploading(true);
    totalInvoices.current = colesQueue.current.length;

    while (colesQueue.current.length > 0) {
      const { base64PDF, invoiceId } = colesQueue.current.shift()!;
      await fetch(`${API_URL}/sync_coles_invoices`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoices: [{ invoice_base64: base64PDF, invoice_id: invoiceId }] })
      });
    }

    let keepGoing = true;
    while (keepGoing) {
      const procRes = await fetch(`${API_URL}/process_coles_invoices`, { method: "POST", credentials: "include" });
      if (!procRes.ok) break;
      const body = await procRes.json();
      if (!body.invoice_id) {
        keepGoing = false;
        break;
      }
      processedInvoices.current += 1;
      setProgress(Math.round((processedInvoices.current / totalInvoices.current) * 100));
    }

    await fetch(`${API_URL}/process_coles_predictions`, { method: "POST", credentials: "include" });

    onSuccess?.();
    processingColes.current = false;
    setUploading(false);
    setUploadingStore(null);
    setProgress(0);
    toast.success("Coles invoices processed successfully!");
  };

  // ✅ CONSOLIDATED: Single useEffect for all messages from the extension
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== window || !event.data.action) return;
      const { action, status, base64PDF, invoice_id, message } = event.data;

      switch(action) {
        // NEW: Handles the completion signal from the new Woolworths scraping flow
        case "woolworthsSyncComplete":
          console.log("[React] Received Woolworths sync completion status:", status);
          setUploading(false);
          setUploadingStore(null);
          if (status === 'success') {
            toast.success('Woolworths history synced successfully! 🎉');
            if (onSuccess) onSuccess();
          } else {
            toast.error('There was an error syncing your Woolworths history.');
          }
          break;

        // EXISTING: Handles incoming Coles invoice data (base64 PDFs)
        case "colesInvoiceFetched":
          console.log(`[React] Received Coles invoice data for ID: ${invoice_id}`);
          if (!uploading) setUploading(true);
          if (colesQueue.current.length < MAX_COLES_INVOICES) {
            colesQueue.current.push({ base64PDF: base64PDF, invoiceId: invoice_id });
            processNextColes();
          } else {
            toast.error(`Invoice limit reached (max: ${MAX_COLES_INVOICES})`);
          }
          break;

        // EXISTING: Handles generic messages
        case "showMessage":
           if(typeof message === "string") toast(message);
           break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [uploading, onSuccess]); // Dependencies for the hook


  const isDark = theme === "dark";

  return (
    <div className={`flex flex-col items-center justify-center w-full p-8 ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <motion.h1
        className="text-3xl font-bold mb-4 text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        Set Up Your Shopping Assistant
      </motion.h1>
      <motion.p
        className={`text-center mb-10 max-w-xl ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        Connect your shopping accounts to get personalized insights and recommendations based on your purchase history.
      </motion.p>

      {promptConfig && (
        <ActionPrompt
          title={promptConfig.title}
          message={promptConfig.message}
          gradientClass={promptConfig.gradientClass}
          onConfirm={promptConfig.onConfirm}
          onCancel={() => setPromptConfig(null)}
        />
      )}

      {/* Uploading Overlay */}
      <AnimatePresence>
        {uploading && (
          <motion.div
            key="uploading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
          >
            <div className="relative bg-white dark:bg-gray-800 bg-opacity-90 backdrop-blur-md p-6 rounded-2xl shadow-2xl w-full max-w-sm mx-4">
              <button
                onClick={() => { setUploading(false); setUploadingStore(null); }}
                className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              {uploadingStore && (
                <div className="flex justify-center mb-4">
                  <img src={uploadingStore === "woolworths" ? "/logos/woolworths.svg" : "/logos/coles.svg"} alt={uploadingStore} className="h-10 object-contain" />
                </div>
              )}

              <div className="mb-4">
                <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                  <motion.div
                    className="h-full bg-green-500"
                    initial={{ width: "0%" }}
                    animate={{ width: uploadingStore === "coles" && progress > 0 ? `${progress}%` : "100%" }}
                    transition={{
                      duration: uploadingStore === "coles" ? 0.3 : 1.5,
                      repeat: uploadingStore === "woolworths" ? Infinity : 0,
                      repeatType: "reverse",
                    }}
                  />
                </div>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 text-center">
                  {uploadingStore === "coles" ? `${processedInvoices.current} / ${Math.max(totalInvoices.current, 1)} invoices processed`
                    : "Syncing your Woolworths history…"}
                </p>
              </div>

              <div className="flex justify-center mb-4">
                <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
              </div>

              <motion.p className="text-center text-lg font-medium text-gray-800 dark:text-gray-100"
                key={currentQuote} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}
              >
                {quotes[currentQuote]}
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Store Cards */}
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        <StoreCard title="Woolworths" description="Connect your Woolworths account to access your recent purchase history and receipts." icon={<ShoppingCart className="w-8 h-8 text-green-400" />} color="from-green-400 to-emerald-600" onClick={startWoolworths} theme={theme} />
        <StoreCard title="Coles" description="Sync your Coles orders to analyze your shopping patterns and get personalized recommendations." icon={<Receipt className="w-8 h-8 text-blue-400" />} color="from-blue-400 to-indigo-600" onClick={startColes} theme={theme} />
      </div>

      <motion.p className={`mt-12 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} text-center max-w-lg`}
        initial={{ opacity: 0 }} animate={{ opacity: 0.8 }} transition={{ delay: 0.5 }}
      >
        Your data is securely processed and only used to provide you with personalized insights. We never share your shopping information with third parties.
      </motion.p>
    </div>
  );
}

function StoreCard({ title, description, icon, color, onClick, theme }: { title: string; description: string; icon: React.ReactNode; color: string; onClick: () => void; theme: "light" | "dark"; }) {
  const isDark = theme === "dark";
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.02 }} whileTap={{ scale: 0.98 }}
      className={`relative overflow-hidden rounded-2xl ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-100'} shadow-lg backdrop-blur-xl transition-all duration-300 cursor-pointer h-64`}
      onClick={onClick}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-0 hover:opacity-20 transition-opacity duration-300`} />
      <div className={`h-1 w-full bg-gradient-to-r ${color}`} />
      <div className="p-8 flex flex-col h-full">
        <div className="mb-4">{icon}</div>
        <h2 className="text-2xl font-bold mb-3">{title}</h2>
        <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} mb-6 flex-grow`}>{description}</p>
        <div className={`flex items-center mt-auto ${isDark ? 'text-green-400' : 'text-green-600'} font-medium`}>
          <span>Connect Now</span>
          <ArrowRight className="ml-2 w-5 h-5" />
        </div>
      </div>
    </motion.div>
  );
}