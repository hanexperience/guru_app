"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
    Receipt, 
    ShoppingCart, 
    ArrowRight, 
    X, 
    Loader2, 
    PartyPopper, 
    Chrome // Import Chrome icon
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import ActionPrompt from './ActionPrompt';
import { RAILWAY_URL} from '@/lib/config';

interface InvoiceUploaderProps {
  onSuccess?: () => void;
  onSkip?: () => void;
  extensionInstalled: boolean;
}

const quotes = [
  "Processing your invoice...",
  "Matching your purchases with your goals...",
  "Analyzing your purchases...",
  "Finding patterns in your pantry...",
  "Transforming receipts into recommendations...",
];

export default function InvoiceUploader({ onSuccess, onSkip, extensionInstalled }: InvoiceUploaderProps) {
  const router = useRouter();
  const [isSessionReady, setIsSessionReady] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [uploading, setUploading] = useState(false);
  const [uploadingStore, setUploadingStore] = useState<"coles" | "woolworths" | null>(null);
  const [session, setSession] = useState<any>(null);
  const [currentQuote, setCurrentQuote] = useState(0);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [promptConfig, setPromptConfig] = useState<{
    title: string;
    message: React.ReactNode;
    actionLabel?: string;
    gradientClass?: string;
    onConfirm: () => void;
  } | null>(null);

  const [showCompletionPrompt, setShowCompletionPrompt] = useState(false);
  const [completedStore, setCompletedStore] = useState<"coles" | "woolworths" | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [colesTotal, setColesTotal] = useState(0);
  const [colesProcessed, setColesProcessed] = useState(0);
  const totalInvoices = useRef(0);
  const processedInvoices = useRef(0);
  
  const invoiceBatch = useRef<{invoice_id: string; base64Pdf: string}[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
          setAuthToken(session.access_token);
          setSession(session);
          setIsSessionReady(true);
      } else {
          router.replace('/auth/login');
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthToken(session?.access_token ?? null);
      setSession(session);
    });
    const storedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    if (storedTheme) setTheme(storedTheme);
    return () => {
      subscription?.unsubscribe();
    };
  }, [router]);


  useEffect(() => {
    if (uploading) {
      const interval = setInterval(() => {
        setCurrentQuote((prev) => (prev + 1) % quotes.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [uploading]);

  const handleWoolworthsSync = () => {
      if (!extensionInstalled || !session?.user?.id) return;
      window.postMessage({ action: "syncWoolworthsPastShops" }, "*");
  };

  const handleColesSync = () => {
      if (!extensionInstalled || !session?.user?.id) return;
      window.postMessage({ 
          action: "getColesInvoices", 
          userId: session.user.id
      }, "*");
  };
  
  const startWoolworths = () => {
    if (!extensionInstalled) return toast.error("Please install the browser extension first.");
    if (!isSessionReady) return toast.error("Session not ready, please wait.");

    setPromptConfig({
      title: 'Sync Woolworths History',
      message: "Please ensure you are logged into Woolworths in another browser tab before continuing.",
      gradientClass: 'bg-gradient-to-br from-green-400 to-emerald-600',
      onConfirm: () => {
        setPromptConfig(null);
        setUploading(true);
        setUploadingStore("woolworths");
        setStatusText("Connecting to browser extension...");
        setProgress(5);
        handleWoolworthsSync();
      },
    });
  };

  const startColes = () => {
    if (!extensionInstalled) return toast.error("Please install the browser extension first.");
    if (!isSessionReady) return toast.error("Session not ready, please wait.");

    setPromptConfig({
      title: 'Sync Coles History',
      message: "This will open the extension to sync your Coles purchase history. Please ensure you are logged in.",
      gradientClass: 'bg-gradient-to-br from-red-400 to-pink-600',
      onConfirm: () => {
        setPromptConfig(null);
        setUploading(true);
        setUploadingStore("coles");
        setStatusText("Connecting to browser extension...");
        setProgress(5);
        handleColesSync();
      },
    });
  };


  useEffect(() => {
    if (colesTotal > 0 && colesProcessed > 0 && colesProcessed === colesTotal) {
      setStatusText("Analysis complete!");
      setProgress(100);
      toast.success("Coles sync complete!");
      
      setTimeout(() => {
        setUploading(false);
        setCompletedStore("coles");
        setShowCompletionPrompt(true);
      }, 1500);

      setColesTotal(0);
      setColesProcessed(0);
      totalInvoices.current = 0;
      processedInvoices.current = 0;
    }
  }, [colesProcessed, colesTotal, router, onSuccess]);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      console.log("%c[React App] Received message:", "color: lightblue; font-weight: bold;", event.data);

      if (event.source !== window || !event.data.action) return;
      const { action, total, invoice_id, base64Pdf, site, loginUrl, processed, text, data } = event.data;
      
      switch (action) {
        case "startColesBatch":
            totalInvoices.current = total;
            processedInvoices.current = 0;
            invoiceBatch.current = [];
            setColesTotal(total);
            setStatusText(`Found ${total} invoices. Collecting...`);
            setProgress(15);
            break;

case "processColesInvoiceBase64":
    invoiceBatch.current.push({ invoice_id, base64Pdf });
    processedInvoices.current++;
    
    const collectionProgress = 15 + (processedInvoices.current / totalInvoices.current) * 35;
    setProgress(collectionProgress);
    setStatusText(`Collected ${processedInvoices.current} / ${totalInvoices.current} invoices...`);

    if (processedInvoices.current === totalInvoices.current) {
        if (!authToken) {
            // ... (auth error handling remains the same)
            return;
        }
        
        setStatusText("Adding invoices to the processing queue...");
        setProgress(50);

        try {
            const enqueueRes = await fetch(`${RAILWAY_URL}/enqueue_coles_batch`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${authToken}` },
                body: JSON.stringify({ invoices: invoiceBatch.current })
            });

            if (!enqueueRes.ok) {                const errorData = await enqueueRes.json();
                throw new Error(errorData.error || "Failed to add invoices to the queue.");
            }
            
            const enqueueData = await enqueueRes.json();
            const enqueuedCount = enqueueData.enqueued_count || 0;

            if (enqueuedCount === 0) {
                toast.error("No new invoices were found to process.");
                setUploading(false);
                if (onSuccess) onSuccess();
                return;
            }
            
            // --- FIX: Logic is simplified. We no longer loop and call the processing endpoint. ---
            // The backend will now handle this automatically.

            // Set the progress to 100% and show a success message that the sync has STARTED.
            setProgress(100); 
            setStatusText(`Sync started for ${enqueuedCount} invoices!`);
            toast.success("Sync started! This may take a few minutes in the background.");

            // Show the completion prompt.
            setTimeout(() => {
                setUploading(false);
                setCompletedStore("coles");
                setShowCompletionPrompt(true);
            }, 1500);

        } catch (error: any) {
            toast.error(error.message || "An error occurred.");
            setUploading(false);
        }
    }
    break;  

        case "loginRequired":
          setUploading(false);
          setUploadingStore(null);
          setPromptConfig({
            title: `Login Required`,
            message: (<>Please log in to your <strong>{site}</strong> account to continue.<br /><br />We'll open their official website for you in a new tab.</>),
            actionLabel: `Open ${site} Login Page`,
            gradientClass: site === 'Coles' ? 'bg-gradient-to-br from-red-400 to-pink-600' : 'bg-gradient-to-br from-green-400 to-emerald-600',
            onConfirm: () => {
              window.open(loginUrl, '_blank');
              setPromptConfig(null);
            },
          });
          break;

      case "startWoolworthsBatch":
          // --- FIX: Add a check to handle the case where no invoices are found ---
          if (total === 0) {
              toast.success("We connected to your Woolworths account, but found no new invoices to sync.");
              setUploading(false); // Stop the loading animation
              if (onSuccess) onSuccess(); // Call the success handler if it exists
              return; // Stop the process here
          }

          // This code will only run if invoices were found
          setUploading(true);
          setUploadingStore("woolworths");
          totalInvoices.current = total;
          processedInvoices.current = 0;
          setProgress(5); // Start with a small amount of progress
          setStatusText(`Found ${total} invoices. Preparing to sync...`);
          break;

        case "updateWoolworthsProgress":
            processedInvoices.current = processed;
            if (totalInvoices.current > 0) {
              const scrapingProgress = (processed / totalInvoices.current) * 75;
              setProgress(scrapingProgress);
            }
            break;

        case "setWoolworthsStatus":
            setStatusText(text);
            setProgress(75);
            break;

        case "woolworthsSyncComplete":
            try {
                // ✅ FIX: The logic now correctly references event.data instead of the destructured `data` variable.
                if (event.data.status === 'success' && event.data.data) {
                    const { data: { session } } = await supabase.auth.getSession();
        
                    if (!session?.access_token) {
                        toast.error("Authentication error. Your session may have expired. Please refresh.");
                        setUploading(false);
                        return;
                    }
        
                    if (event.data.data.length === 0) {
                        toast.success("We connected to your Woolworths account, but found no new order items to sync.");
                        setUploading(false);
                        if (onSuccess) onSuccess();
                        return;
                    }
        
                    await fetch(`${RAILWAY_URL}/sync_woolworths_past_shops`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${session.access_token}`
                        },
                        body: JSON.stringify({ orders: event.data.data })
                    })
                    .then(res => {
                        if (!res.ok) {
                            return res.json().then(err => Promise.reject(err));
                        }
                        return res.json();
                    })
                    .then(() => {
                        toast.success('Woolworths history synced successfully! ✨');
                        setProgress(100);
                        setStatusText("Analysis complete!");
                        setTimeout(() => {
                            setUploading(false);
                            setCompletedStore("woolworths");
                            setShowCompletionPrompt(true);
                        }, 1000);
                    })
                    .catch(err => {
                        console.error("Woolworths sync finalization failed on server:", err);
                        toast.error(err.error || 'An error occurred during the final sync step.');
                        setUploading(false);
                    });
                } else {
                    toast.error(event.data.message || 'An error occurred during the extension sync process.');
                    setUploading(false);
                }
            } catch (e: any) {
                console.error("A critical client-side error occurred in woolworthsSyncComplete:", e);
                toast.error("A client-side error occurred. Please check the console for details.");
                setUploading(false);
            }
            break;
  
  }

    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onSuccess, router, authToken]);

  const isDark = theme === "dark";
  
  // FIX: Conditionally render based on whether the extension is installed.
  if (!extensionInstalled) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={`text-center max-w-lg mx-auto my-8 p-8 rounded-2xl shadow-xl border ${
                isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
        >
            <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6 ${
                isDark ? 'bg-blue-900/50' : 'bg-blue-100'
            }`}>
                <Chrome className="w-8 h-8 text-blue-500" />
            </div>
            <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                Install Our Browser Extension
            </h3>
            <p className={`mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                To automatically sync your shopping history and unlock insights, you need our free browser extension.<br> Click 'Add to Chrome'</br>
            </p>
            <motion.a
                href="https://chrome.google.com/webstore/detail/memhohcbdglbiihnajdhokkpaimcpkob"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg shadow-md hover:bg-blue-600 transition-all"
            >
                Install for Chrome
                <ArrowRight className="w-5 h-5" />
            </motion.a>
            {onSkip && (
                <motion.div
                    className="mt-8 text-center"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <button
                        onClick={onSkip}
                        className="text-sm font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white transition-colors flex items-center gap-1.5 mx-auto px-4 py-2 rounded-lg hover:bg-gray-200/50 dark:hover:bg-gray-700/50"
                    >
                        <X size={14} />
                        I'll do this later
                    </button>
                </motion.div>
            )}
        </motion.div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center w-full p-8 ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <motion.h1
        className="text-3xl font-bold mb-4 text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        Sync Your Shopping History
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
          actionLabel={promptConfig.actionLabel}
          gradientClass={promptConfig.gradientClass}
          onConfirm={promptConfig.onConfirm}
          onCancel={() => setPromptConfig(null)}
        />
      )}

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
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 text-center h-5">
                  {statusText ? statusText : (
                    totalInvoices.current > 0
                      ? `Processing ${processedInvoices.current} / ${totalInvoices.current} invoices...`
                      : "Initializing sync..."
                  )}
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

      <AnimatePresence>
        {showCompletionPrompt && completedStore && (
          <motion.div
            key="completion-prompt"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="relative bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-2xl w-full max-w-md mx-4 text-center"
            >
              <button
                onClick={() => setShowCompletionPrompt(false)}
                className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              
              <div className="flex justify-center mb-4">
                <div className={`p-3 rounded-full bg-gradient-to-br ${completedStore === 'woolworths' ? 'from-green-400 to-emerald-500' : 'from-red-400 to-pink-500'}`}>
                  <PartyPopper className="w-8 h-8 text-white" />
                </div>
              </div>
              
              <h2 className="text-2xl font-bold mb-2 capitalize dark:text-white">
                {completedStore} Sync Complete!
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Your invoices are being analysed. They will show up in your Grocery Hub in a couple of minutes. What would you like to do next?
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={() => { if (onSuccess) onSuccess(); router.push('/'); }}
                    className="w-full text-center px-6 py-3 font-semibold rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 transition-all transform hover:scale-105"
                  >
                    Check out Dashboard
                  </button>
                  <button
                    onClick={() => { if (onSuccess) onSuccess(); router.push('/smart_groceries'); }}
                    className="w-full text-center px-6 py-3 font-semibold rounded-lg bg-green-500 hover:bg-green-600 text-white transition-all transform hover:scale-105"
                  >
                    Start Shopping
                  </button>              
                </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        <StoreCard 
          title="Woolworths" 
          description="Connect your Woolworths account to access your recent purchase history and receipts." 
          icon={<ShoppingCart className="w-8 h-8 text-green-400" />} 
          color="from-green-400 to-emerald-600" 
          onClick={startWoolworths} 
          theme={theme} 
          disabled={!isSessionReady} 
        />
        <StoreCard 
          title="Coles" 
          description="Sync your Coles orders to analyze your shopping patterns and get personalized recommendations." 
          icon={<Receipt className="w-8 h-8 text-blue-400" />} 
          color="from-blue-400 to-indigo-600" 
          onClick={startColes} 
          theme={theme} 
          disabled={!isSessionReady} 
        />
      </div>

      {onSkip && (
        <motion.div
            className="mt-12 text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
        >
          <button
            onClick={onSkip}
            className="text-sm font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white transition-colors flex items-center gap-1.5 mx-auto px-4 py-2 rounded-lg hover:bg-gray-200/50 dark:hover:bg-gray-700/50"
          >
            <X size={14} />
            I'll do this later
          </button>
        </motion.div>
      )}

      <motion.p className={`mt-12 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} text-center max-w-lg`}
        initial={{ opacity: 0 }} animate={{ opacity: 0.8 }} transition={{ delay: 0.5 }}
      >
        Your data is securely processed and only used to provide you with personalized insights. We never share your shopping information with third parties.
      </motion.p>
    </div>
  );
}

function StoreCard({ title, description, icon, color, onClick, theme, disabled }: { title: string; description: string; icon: React.ReactNode; color: string; onClick: () => void; theme: "light" | "dark"; disabled: boolean; }) {
  const isDark = theme === "dark";
  return (
    <motion.div
      whileHover={!disabled ? { y: -6, scale: 1.02 } : {}}
      whileTap={!disabled ? { scale: 0.98 } : {}}
      className={`relative overflow-hidden rounded-2xl ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-100'} shadow-lg backdrop-blur-xl transition-all duration-300 ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} h-64`}
      onClick={!disabled ? onClick : () => {}}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-0 hover:opacity-20 transition-opacity duration-300`} />
      <div className={`h-1 w-full bg-gradient-to-r ${color}`} />
      <div className="p-8 flex flex-col h-full">
        <div className="mb-4">{icon}</div>
        <h2 className="text-2xl font-bold mb-3">{title}</h2>
        <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'} mb-6 flex-grow`}>{description}</p>
        <div className={`flex items-center mt-auto ${isDark ? 'text-green-400' : 'text-green-600'} font-medium ${disabled ? 'text-gray-400' : ''}`}>
          <span>{disabled ? 'Initializing...' : 'Connect Now'}</span>
          <ArrowRight className="ml-2 w-5 h-5" />
        </div>
      </div>
    </motion.div>
  );
}