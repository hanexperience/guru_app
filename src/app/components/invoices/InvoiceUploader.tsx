"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Receipt, ShoppingCart, ArrowRight, X, Loader2, CheckCircle, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { MAX_COLES_INVOICES, MAX_WOOLWORTHS_INVOICES } from "@/config/invoiceConfig";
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
  extensionInstalled: boolean;    // ← new!
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

const quotes = [
  "Processing your invoice... 📝",
  "Matching your purchases with your goals... 🎯",
  "Analyzing your purchases... 📊",
  "Finding patterns in your pantry... 🔍",
  "Calculating your insights... 🔮",
  "Transforming receipts into recommendations... 💡",
  "Cracking the code of your shopping habits... 🧩",
];

// Define the steps for onboarding
const onboardingSteps = [
  { 
    id: 'profile',
    title: 'Complete Your Profile',
    description: 'Tell us about your household and preferences.',
    icon: <MessageCircle className="w-6 h-6" />,
    path: '/profile'
  },
  { 
    id: 'goals',
    title: 'Set Your Goals',
    description: 'What health or budget goals do you want to achieve?',
    icon: <MessageCircle className="w-6 h-6" />,
    path: '/goals'
  },
  { 
    id: 'woolworths',
    title: 'Connect Woolworths',
    description: 'Sync your Woolworths purchase history.',
    icon: <ShoppingCart className="w-6 h-6" />,
    isStore: true
  },
  { 
    id: 'coles',
    title: 'Connect Coles',
    description: 'Sync your Coles purchase history.',
    icon: <Receipt className="w-6 h-6" />,
    isStore: true
  }
];

export default function InvoiceUploader({ onSuccess, completedSteps = {},  }: InvoiceUploaderProps) {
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
  
  // Find the first incomplete step (or null if all are complete)
  const currentStep = onboardingSteps.find(
    step => !completedSteps[step.id as keyof typeof completedSteps]
  );
  
  type ColesQueueItem = { base64PDF: string; invoiceId: string };

  // ——— QUEUE SETUP —————————————————————————————————————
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
      // 1) Tell Flask who we are:
      await fetch(`${API_URL}/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: session.user.id })
      });
      // 2) Now the Flask cookie is set, you can call protected endpoints:
      setSession(session);
    });
  }, [router]);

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
    setUploadingStore("woolworths");
    window.postMessage({ action: "getFirstInvoice" }, "*");
  };

  const handleColesSync = () => {
    setUploading(true);
    setUploadingStore("coles");
    processedInvoices.current = 0;
    window.postMessage({ action: "getColesInvoices" }, "*");
  };
  
  const handleStepClick = (step: typeof onboardingSteps[0]) => {
    if (step.path) {
      router.push(step.path);
    } else if (step.id === 'woolworths') {
      handleWoolworthsSync();
    } else if (step.id === 'coles') {
      handleColesSync();
    }
  };
  const startWoolworths = () => {
    setPromptConfig({
      title: 'Sync Woolworths Invoices',
      message: (
        <>
          We’re about to launch the extension to fetch your Woolworths purchase history.<br/>
          Please make sure you are logged in to Woolworths on another tab before you proceed<br/>
          This may take a minute or two—feel free to navigate away and we’ll notify you when it’s done!
        </>
      ),
      gradientClass: 'bg-gradient-to-br from-green-400 to-emerald-600',
      onConfirm: () => {
        setPromptConfig(null);
        handleWoolworthsSync();
      },
    });
  };
  
  const startColes = () => {
    setPromptConfig({
      title: 'Sync Coles Invoices',
      message: (
        <>
          We’re about to launch the extension to fetch your Coles purchase history.<br/>
          Please make sure you are logged in to Coles on another tab before you proceed<br/>
          This may take a minute or two—feel free to navigate away and we’ll notify you when it’s done!
        </>
      ),
      gradientClass: 'bg-gradient-to-br from-red-400 to-pink-600',
      onConfirm: () => {
        setPromptConfig(null);
        handleColesSync();
      },
    });
  };
  
  const processNextColes = async () => {
    // 1) If already working or nothing to enqueue, bail
    if (processingColes.current || colesQueue.current.length === 0) return;
  
    processingColes.current = true;
    setUploading(true);
    
    totalInvoices.current = colesQueue.current.length;
  
    // 2) Enqueue all collected base64 PDFs, one at a time
    while (colesQueue.current.length > 0) {
      const { base64PDF, invoiceId } = colesQueue.current.shift()!;
      try {
        const syncRes = await fetch(`${API_URL}/sync_coles_invoices`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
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
          method: "POST",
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
        
        processedInvoices.current += 1;
        setProgress(Math.round((processedInvoices.current / totalInvoices.current) * 100));
        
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
        method: "POST",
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
    setUploadingStore(null);
    setProgress(0);
    toast.success("Invoices processed successfully!");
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
          toast.error(`Invoice limit reached (max: ${MAX_COLES_INVOICES})`);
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
        
        if (limitedInvoices.length > 0) {
          // Call API to sync invoices
          fetch(`${API_URL}/sync_woolworths_invoices`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ invoices: limitedInvoices })
          }).then(() => {
            toast.success(`${limitedInvoices.length} Woolworths invoices synced!`);
            if (onSuccess) setTimeout(onSuccess, 1500);
            setUploading(false);
            setUploadingStore(null);
          }).catch(err => {
            toast.error("Failed to sync invoices");
            setUploading(false);
            setUploadingStore(null);
          });
        } else {
          toast.error("No invoices found");
          setUploading(false);
          setUploadingStore(null);
        }
      }
    };
  
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onSuccess]);
  
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.action === "showMessage" && typeof event.data.message === "string") {
        toast(event.data.message);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);
  
  const isDark = theme === "dark";
  
  // Calculate how many steps are completed
  const completedStepCount = Object.values(completedSteps).filter(Boolean).length;
  const totalSteps = onboardingSteps.length;
  const progressPercentage = Math.round((completedStepCount / totalSteps) * 100);
  

  return (
    
    <div className={`flex flex-col items-center justify-center w-full p-8 ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <motion.h1 
        className="text-3xl font-bold mb-4 text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {completedStepCount === totalSteps 
          ? "All Steps Completed! 🎉" 
          : "Set Up Your Shopping Assistant"}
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
      key="uploading"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
    >
      {/* Backdrop blur + modal container */}
      <div className="relative bg-white dark:bg-gray-800 bg-opacity-90 backdrop-blur-md p-6 rounded-2xl shadow-2xl w-full max-w-sm mx-4">
        {/* Close button */}
        <button
          onClick={() => {
            setUploading(false);
            setUploadingStore(null);
          }}
          className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Store Logo */}
        {uploadingStore && (
          <div className="flex justify-center mb-4">
            <img
              src={
                uploadingStore === "woolworths"
                  ? "/logos/woolworths.svg"
                  : "/logos/coles.svg"
              }
              alt={uploadingStore}
              className="h-10 object-contain"
            />
          </div>
        )}

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
            <motion.div
              className="h-full bg-green-500"
              initial={{ width: "0%" }}
              animate={{
                width:
                  uploadingStore === "coles" && progress > 0
                    ? `${progress}%`
                    : "100%",
              }}
              transition={{
                duration: uploadingStore === "coles" ? 0.3 : 1.5,
                repeat: uploadingStore === "woolworths" ? Infinity : 0,
                repeatType: "reverse",
              }}
            />
          </div>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 text-center">
            {uploadingStore === "coles"
              ? `${processedInvoices.current} / ${Math.max(
                  totalInvoices.current,
                  1
                )} invoices processed`
              : "Syncing your Woolworths invoices…"}
          </p>
        </div>

        {/* Spinner */}
        <div className="flex justify-center mb-4">
          <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
        </div>

        {/* Rotating Quotes */}
        <motion.p
          className="text-center text-lg font-medium text-gray-800 dark:text-gray-100"
          key={currentQuote}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
        >
          {quotes[currentQuote]}
        </motion.p>
      </div>
    </motion.div>
  )}
</AnimatePresence>

      {/* Store Cards */}
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        <StoreCard 
          title="Woolworths"
          description="Connect your Woolworths account to access your recent purchase history and receipts."
          icon={<ShoppingCart className="w-8 h-8 text-green-400" />}
          color="from-green-400 to-emerald-600"
          onClick={startWoolworths}   // ← here
          theme={theme}
        />

        <StoreCard 
          title="Coles"
          description="Sync your Coles orders to analyze your shopping patterns and get personalized recommendations."
          icon={<Receipt className="w-8 h-8 text-blue-400" />}
          color="from-blue-400 to-indigo-600"
          onClick={startColes}         // ← and here
          theme={theme}
        />
      </div>
            
      <motion.p 
        className={`mt-12 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} text-center max-w-lg`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.8 }}
        transition={{ delay: 0.5 }}
      >
        Your data is securely processed and only used to provide you with personalized insights.
        We never share your shopping information with third parties.
      </motion.p>
    </div>
  );
}

// Extracted Store Card Component
function StoreCard({ 
  title, 
  description, 
  icon, 
  color, 
  onClick, 
  theme 
}: { 
  title: string; 
  description: string;
  icon: React.ReactNode;
  color: string;
  onClick: () => void;
  theme: "light" | "dark";
}) {
  const isDark = theme === "dark";
  
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`relative overflow-hidden rounded-2xl ${
        isDark 
          ? 'bg-gray-800 border border-gray-700' 
          : 'bg-white border border-gray-100'
      } shadow-lg backdrop-blur-xl transition-all duration-300 cursor-pointer h-64`}
      onClick={onClick}
    >
      {/* Background gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-0 hover:opacity-20 transition-opacity duration-300`} />
      
      {/* Top decoration line */}
      <div className={`h-1 w-full bg-gradient-to-r ${color}`} />
      
      <div className="p-8 flex flex-col h-full">
        <div className="mb-4">
          {icon}
        </div>
        
        <h2 className="text-2xl font-bold mb-3">{title}</h2>
        
        <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} mb-6 flex-grow`}>
          {description}
        </p>
        
        <div className={`flex items-center mt-auto ${isDark ? 'text-green-400' : 'text-green-600'} font-medium`}>
          <span>Connect Now</span>
          <ArrowRight className="ml-2 w-5 h-5" />
        </div>
      </div>
    </motion.div>
  );
}