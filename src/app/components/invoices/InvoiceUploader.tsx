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
  const [colesTotal, setColesTotal] = useState(0);
  const [colesProcessed, setColesProcessed] = useState(0);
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
    if (!extensionInstalled) return toast.error("Please install the browser extension first.");
    setUploading(true);
    setUploadingStore("woolworths");
    window.postMessage({ action: "syncWoolworthsPastShops" }, "*");
  };

  const handleColesSync = () => {
    if (!extensionInstalled) return toast.error("Please install the browser extension first.");
    setUploading(true);
    setUploadingStore("coles");
    window.postMessage({ action: "getColesInvoices" }, "*");
  };

  // --- UI Handlers ---

  const startWoolworths = () => setPromptConfig({
    title: 'Sync Woolworths History',
    message: "Please ensure you are logged into Woolworths in another browser tab before continuing.",
    gradientClass: 'bg-gradient-to-br from-green-400 to-emerald-600',
    onConfirm: () => { setPromptConfig(null); handleWoolworthsSync(); },
  });
  
  const startColes = () => setPromptConfig({
    title: 'Sync Coles History',
    message: "This will open the extension to sync your Coles purchase history. Please ensure you are logged in.",
    gradientClass: 'bg-gradient-to-br from-red-400 to-pink-600',
    onConfirm: () => { setPromptConfig(null); handleColesSync(); },
  });

  useEffect(() => {
    // Check if a batch was started and if all invoices have been processed
    if (colesTotal > 0 && colesProcessed > 0 && colesProcessed === colesTotal) {
      console.log("[React] Coles batch processing complete. Navigating...");
      toast.success("Coles sync complete!");

      // Reset component state and navigate to the results page
      setUploading(false);
      setUploadingStore(null);
      setColesTotal(0);
      setColesProcessed(0);
      totalInvoices.current = 0;
      processedInvoices.current = 0;
      
      router.push('/smart_groceries'); // Navigate to the desired page
    }
  }, [colesProcessed, colesTotal, router, onSuccess]);



  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== window || !event.data.action) return;

      const {
        action,
        status,
        message,
        invoice_id,
        base64Pdf,
        total,
        site, // from our new loginRequired message
        loginUrl // from our new loginRequired message
      } = event.data;

      switch (action) {
        // <<< NEW: Handle the login required message using the ActionPrompt component >>>
        case "loginRequired":
          console.log(`[React] Login required for ${site}.`);
          setUploading(false); // Stop the loading spinner
          setUploadingStore(null);
          
          // Use the existing ActionPrompt component for a seamless UI
          setPromptConfig({
            title: `Login Required`, // The title for the prompt
            message: ( // The message content for the prompt
              <>
                Please log in to your <strong>{site}</strong> account to continue.
                <br />
                <br />
                We'll open their official website for you in a new tab.
              </>
            ),
            actionLabel: `Open ${site} Login Page`, // The text for the main button
            gradientClass: site === 'Coles' 
              ? 'bg-gradient-to-br from-red-400 to-pink-600'
              : 'bg-gradient-to-br from-green-400 to-emerald-600',
            onConfirm: () => { // The action for the main button
              window.open(loginUrl, '_blank'); // Open login page in new tab
              setPromptConfig(null); // Close the prompt
            },
          });
          break;

        case "startColesBatch":
            console.log(`[React] Coles batch started. Total invoices: ${total}`);
            setUploading(true);
            setUploadingStore("coles");
            totalInvoices.current = total;
            processedInvoices.current = 0;
            setProgress(0);
            setColesTotal(total);
            setColesProcessed(0);
            break;
        
        case "processColesInvoiceBase64":
          fetch(`${API_URL}/process_coles_base64`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                invoice_id: invoice_id,
                pdf_base64: base64Pdf
            })
          }).then(res => {
            if (res.ok) {
              console.log(`[React] Successfully processed invoice ${invoice_id}.`);
              setColesProcessed(prev => prev + 1);
              processedInvoices.current += 1;
              setProgress(p => p + (100 / totalInvoices.current));
            } else {
              setColesProcessed(prev => prev + 1);
              processedInvoices.current += 1;
              setProgress(p => p + (100 / totalInvoices.current));
              toast.error(`Error with invoice ${invoice_id}.`);
            }
          });
          break;

        case "woolworthsSyncComplete":
          console.log("[React] Received Woolworths sync completion status:", status);
          setUploading(false);
          setUploadingStore(null);
          if (status === 'success') {
            toast.success('Woolworths history synced successfully! 🎉');
            if (onSuccess) onSuccess();
            router.push('/smart_groceries');
          } else {
            toast.error(message || 'An error occurred during Woolworths sync.');
          }
          break;

        case "showMessage":
           if(typeof message === "string") toast.error(message);
           break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    
  }, [onSuccess, router]);
  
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