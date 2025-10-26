'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, UploadCloud, FileText, Loader, ArrowRight, RefreshCw, TrendingDown, Clock, Shield, Zap, Star } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { InvoiceComparison } from '@/app/components/InvoiceComparison';
import AnimatedLogo from '@/components/AnimatedLogo';
import Image from 'next/image';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import Link from 'next/link';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
const API_URL = process.env.NEXT_PUBLIC_API_URL;
const PYTHON_API_URL = process.env.NEXT_PUBLIC_PYTHON_API_URL;

type Step = 'email' | 'upload' | 'syncing' | 'comparing' | 'results';

const normalizeDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  const monthMap: { [key: string]: number } = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return dateStr;
    }
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
        const parts = dateStr.split('/');
        return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0])).toISOString().split('T')[0];
    }
    const cleanedStr = dateStr.replace(/(\d+)(st|nd|rd|th)/, '$1').trim();
    const parts = cleanedStr.split(' ');
    if (parts.length !== 3) throw new Error('Invalid date parts');
    const day = parseInt(parts[0], 10);
    const monthIndex = monthMap[parts[1].toLowerCase().substring(0, 3)];
    const year = parseInt(parts[2], 10);
    if (isNaN(day) || monthIndex === undefined || isNaN(year)) throw new Error('Could not parse date components');
    return new Date(year, monthIndex, day).toISOString().split('T')[0];
  } catch (error) {
    try {
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0];
        }
    } catch (e) {}
    return new Date().toISOString().split('T')[0];
  }
};

const triggerExtensionSync = (store: 'woolworths' | 'coles') => {
  const action = store === 'woolworths' ? 'syncWoolworthsPastShops' : 'getColesInvoices';
  if (action === 'getColesInvoices') {
    window.postMessage({ action, maxInvoices: 1 }, "*");
  } else {
    window.postMessage({ action }, "*");
  }
};

// New: Trust badges component
const TrustBadges = () => (
  <div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-sm text-gray-600">
    <div className="flex items-center gap-2">
      <Shield className="w-4 h-4 text-green-600" />
      <span>Secure & Private</span>
    </div>
    <div className="flex items-center gap-2">
      <Zap className="w-4 h-4 text-yellow-600" />
      <span>Instant Results</span>
    </div>
    <div className="flex items-center gap-2">
      <Star className="w-4 h-4 text-red-500" />
      <span>100% Free</span>
    </div>
  </div>
);

const GuestComparisonPage = () => {
    const [step, setStep] = useState<Step>('email');
    const [email, setEmail] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [comparisonData, setComparisonData] = useState(null);
    const [syncStore, setSyncStore] = useState<'woolworths' | 'coles' | null>(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const hasProcessedColes = useRef(false);
    
    // --- 1. ADDED EXTENSION DETECTION STATE ---
    const [isExtensionInstalled, setIsExtensionInstalled] = useState(false);

    const runComparison = useCallback(async (invoiceItems: any[], store: string, purchaseDate: string) => {
        setStep('comparing');
        setError(null);
        try {
            const normalizedDate = normalizeDate(purchaseDate);
            const { data, error: funcError } = await supabase.functions.invoke('compare-guest-invoice', {
                body: { items: invoiceItems, originalStore: store, email, purchaseDate: normalizedDate },
            });
            if (funcError) throw funcError;
            if (data.error) throw new Error(data.error);
            setComparisonData(data);
            setStep('results');
        } catch (err: any) {
            setError(`Failed to run comparison: ${err.message}`);
            setStep('upload'); 
        } finally {
            setIsSyncing(false);
        }
    }, [email]);

    const processColesPdf = useCallback(async (base64Pdf: string) => {
        setStep('comparing');
        setError(null);

        if (!PYTHON_API_URL) {
            setError("Configuration error: The Python API URL is not set. Please set NEXT_PUBLIC_PYTHON_API_URL.");
            setStep('upload');
            setIsSyncing(false);
            return;
        }

        try {
            const response = await fetch(`${PYTHON_API_URL}/compare_guest_pdf`, {
                method: 'POST',
                mode: 'cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pdf_base_64: base64Pdf })
            });

            const extractedData = await response.json();
            if (!response.ok) {
                throw new Error(extractedData.error || `Failed to process PDF (HTTP ${response.status})`);
            }

            const items = extractedData.items || [];
            const purchaseDate = extractedData.purchaseDate || new Date().toISOString().split('T')[0];
            const store = "coles";

            if (items.length > 0) {
                await runComparison(items, store, purchaseDate);
            } else {
                throw new Error("No items could be extracted from the invoice PDF.");
            }
        } catch (err: any) {
            setError(`Failed to process Coles invoice: ${err.message}`);
            setStep('upload');
        } finally {
            setIsSyncing(false);
        }
    }, [runComparison]);

    useEffect(() => {
        const handleExtensionMessage = (event: MessageEvent) => {
            const { action, data, base64Pdf } = event.data;
            setSyncStore(currentSyncStore => {
                if (action === 'woolworthsSyncComplete' && currentSyncStore === 'woolworths') {
                    const validInvoice = data?.find((invoice:any) => invoice.items && invoice.items.length >= 10);
                    if (validInvoice) {
                        runComparison(validInvoice.items, 'woolworths', validInvoice.purchase_date);
                    } else {
                        setError("Couldn't find a recent Woolworths invoice with enough items.");
                        setStep('upload');
                        setIsSyncing(false);
                    }
                } else if (action === 'processColesInvoiceBase64' && currentSyncStore === 'coles' && !hasProcessedColes.current) {
                    const base64String = String(base64Pdf || "");
                    if (!base64Pdf || base64String.trim() === "" || base64String === "undefined" || base64String === "null") {
                        return currentSyncStore; 
                    }
                    hasProcessedColes.current = true;
                    processColesPdf(base64Pdf);
                }
                return currentSyncStore;
            });
        };

        window.addEventListener('message', handleExtensionMessage);
        return () => window.removeEventListener('message', handleExtensionMessage);
    }, [runComparison, processColesPdf]);

    // --- 2. ADDED USEEFFECT FOR EXTENSION DETECTION ---
    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        // 1. Listen for the response from the content script
        const handleMessage = (event: MessageEvent) => {
          if (event.source === window && event.data?.action === "extensionLoaded") {
            console.log("Covered App: Extension detected.");
            setIsExtensionInstalled(true);
            if (timeoutId) clearTimeout(timeoutId);
          }
        };

        window.addEventListener("message", handleMessage);

        // 2. Ping the extension (via the content script)
        timeoutId = setTimeout(() => {
          console.log("Covered App: Ping timeout. Extension not detected.");
          setIsExtensionInstalled(false); // Ensure it's false
        }, 1500); // 1.5 second timeout

        console.log("Covered App: Pinging for extension...");
        window.postMessage({ action: "pingExtension" }, "*");

        // 3. Cleanup
        return () => {
          window.removeEventListener("message", handleMessage);
          if (timeoutId) clearTimeout(timeoutId);
        };
    }, []); // Runs once on component mount

    const handleEmailSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setStep('upload');
    };

    const handleSyncClick = (store: 'woolworths' | 'coles') => {
        if (isSyncing) return;
        setError(null);
        hasProcessedColes.current = false;
        setSyncStore(store);
        setStep('syncing');
        setIsSyncing(true);
        triggerExtensionSync(store);
    };

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file) return;

        setError(null);
        setStep('comparing');

        try {
            if (file.type === 'application/pdf') {
                const reader = new FileReader();
                reader.onload = async (event) => {
                    if (event.target?.result) {
                        const base64 = (event.target.result as string).split(',')[1];
                        if (!base64 || base64.trim() === "") {
                            setError("The PDF file is empty or could not be read. Please try another file.");
                            setStep('upload');
                            setIsSyncing(false);
                            return;
                        }
                        await processColesPdf(base64);
                    }
                };
                reader.onerror = () => { throw new Error("Failed to read the PDF file."); };
                reader.readAsDataURL(file);
            } else if (file.type === 'application/json') {
                // JSON logic here
            } else {
                throw new Error("Unsupported file type. Please upload a PDF or JSON file.");
            }
        } catch (err: any) {
            setError(err.message);
            setStep('upload');
        }
    }, [processColesPdf]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
        onDrop, 
        accept: { 'application/pdf': ['.pdf'], 'application/json': ['.json'] }, 
        maxFiles: 1 
    });
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50">
        {/* Hero section with floating elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-red-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
          <div className="absolute top-40 right-10 w-72 h-72 bg-orange-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-8 left-1/2 w-72 h-72 bg-red-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>

        <div className="relative flex flex-col items-center justify-center min-h-screen p-4">
          <div className="w-full max-w-2xl">
            <AnimatePresence mode="wait">
              {step === 'email' && (
                <motion.div 
                  key="email" 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  exit={{ opacity: 0, y: -20 }}
                  className="text-center"
                >
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {/* --- FIX: Apply size to a wrapper div --- */}
                  <div className="w-28 h-28 mx-auto mb-6"> {/* <-- Apply your size here */}
                    <AnimatedLogo /> {/* <-- Remove the className from the logo */}
                  </div>
                </motion.div>
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                  >
                    <h1 className="text-5xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent mb-3">
                      Was it Cheaper?
                    </h1>
                    <p className="text-xl text-gray-700 mb-2">
                      Compare your last grocery shop instantly
                    </p>
                    <p className="text-lg text-gray-600">
                      See if shopping at the other store would have been cheaper 💰
                    </p>
                  </motion.div>

                  <motion.form 
                    onSubmit={handleEmailSubmit} 
                    className="mt-10 space-y-4"
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                  >
                    <div className="relative max-w-md mx-auto">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={22} />
                      <input
                        type="email" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email for results" 
                        className="w-full pl-12 pr-4 py-4 text-lg border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all shadow-sm" 
                        required 
                      />
                    </div>
                    <button 
                      type="submit" 
                      className="max-w-md mx-auto w-full flex items-center justify-center gap-3 py-4 px-6 bg-gradient-to-r from-red-500 to-red-600 text-white text-lg font-bold rounded-xl hover:from-red-600 hover:to-red-700 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                      Check My Savings Now <ArrowRight size={22} />
                    </button>
                    {error && (
                      <motion.p 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-red-600 text-sm text-center font-medium"
                      >
                        {error}
                      </motion.p>
                    )}
                  </motion.form>

                  <TrustBadges />

                 
                </motion.div>
              )}

              {step === 'upload' && (
                <motion.div 
                  key="upload" 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  exit={{ opacity: 0, y: -20 }}
                >
                  <div className="text-center mb-8">
                    <UploadCloud className="w-20 h-20 mx-auto text-red-500 mb-4" />
                    <h2 className="text-3xl font-bold text-gray-800">Choose Your Method</h2>
                    <p className="text-gray-600 mt-2 text-lg">Quick sync or manual upload—your choice!</p>
                  </div>

                  {/* --- 4. ADDED CONDITIONAL RENDER FOR SYNC BUTTONS --- */}
                  <AnimatePresence mode="wait">
                    {isExtensionInstalled ? (
                      <motion.div
                        key="sync-buttons"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 mb-6"
                      >
                        <p className="text-sm font-semibold text-gray-700 mb-4 text-center">⚡ FASTEST: Auto-sync your latest shop</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <button 
                            onClick={() => handleSyncClick('woolworths')} 
                            disabled={isSyncing}
                            className="group flex items-center justify-center gap-3 w-full px-6 py-4 bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-200 text-gray-800 font-semibold rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed hover:shadow-lg hover:scale-105 hover:border-green-300"
                          >
                            <Image src={WoolLogo} alt="Woolworths" width={24} height={24} /> 
                            <span>Sync Woolworths</span>
                          </button>
                          <button 
                            onClick={() => handleSyncClick('coles')} 
                            disabled={isSyncing}
                            className="group flex items-center justify-center gap-3 w-full px-6 py-4 bg-gradient-to-br from-red-50 to-red-100 border-2 border-red-200 text-gray-800 font-semibold rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed hover:shadow-lg hover:scale-105 hover:border-red-300"
                          >
                            <Image src={ColesLogo} alt="Coles" width={24} height={24} /> 
                            <span>Sync Coles</span>
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="download-prompt"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 mb-6"
                      >
                        <p className="text-sm font-semibold text-gray-700 mb-3 text-center">⚡ FASTEST: Auto-sync your latest shop</p>
                        <p className="text-center text-gray-600 text-sm mb-4">To use the 1-click sync, you'll need our free browser extension.</p>
                        <a 
                          href="https://chrome.google.com/webstore/detail/memhohcbdglbiihnajdhokkpaimcpkob"
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-3 w-full max-w-xs mx-auto px-6 py-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:scale-105"
                        >
                          Get Chrome Extension
                        </a>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {/* --- END OF CONDITIONAL RENDER --- */}

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                      <div className="w-full border-t border-gray-300" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-gradient-to-br from-red-50 via-white to-orange-50 px-4 text-sm font-medium text-gray-500">
                        OR UPLOAD MANUALLY
                      </span>
                    </div>
                  </div>

                  {/* Upload zone */}
                  <div 
                    {...getRootProps()} 
                    className={`p-12 border-3 border-dashed rounded-2xl cursor-pointer transition-all bg-white/80 backdrop-blur ${
                      isDragActive 
                        ? 'border-red-500 bg-red-50 shadow-lg scale-105' 
                        : 'border-gray-300 hover:border-red-400 hover:bg-red-50/50'
                    }`}
                  >
                    <input {...getInputProps()} />
                    <FileText className="mx-auto h-16 w-16 text-gray-400 mb-4" />
                    <p className="text-center">
                      <span className="text-lg font-semibold text-gray-700">Drop your file here</span>
                      <br/>
                      <span className="text-sm text-gray-600">Woolworths JSON or Coles PDF</span>
                    </p>
                  </div>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl"
                    >
                      <p className="text-red-700 text-sm text-center font-medium">{error}</p>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {(step === 'syncing' || step === 'comparing') && (
                <motion.div 
                  key="processing" 
                  initial={{ opacity: 0, scale: 0.9 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="text-center bg-white/80 backdrop-blur rounded-3xl p-12 shadow-2xl border border-gray-100"
                >
                  <div className="relative w-24 h-24 mx-auto mb-6">
                    <Loader className="w-24 h-24 text-red-500 animate-spin" />
                    <div className="absolute inset-0 bg-red-500/20 rounded-full animate-ping"></div>
                  </div>
                  <h2 className="text-3xl font-bold mb-3">
                    {step === 'syncing' ? `Syncing ${syncStore}...` : 'Crunching the Numbers...'}
                  </h2>
                  <p className="text-gray-600 text-lg">
                    {step === 'syncing' 
                      ? "Securely fetching your latest invoice" 
                      : 'Comparing prices across stores in real-time'}
                  </p>
                  <div className="mt-8 flex items-center justify-center gap-2 text-sm text-gray-500">
                    <Clock className="w-4 h-4" />
                    <span>This usually takes less than 1 minute</span>
                  </div>
                </motion.div>
              )}

              {step === 'results' && comparisonData && (
                <motion.div 
                  key="results" 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <InvoiceComparison data={comparisonData} />
                  
                  {/* CTA for Covered */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-gradient-to-br from-red-500 to-orange-500 rounded-2xl p-8 shadow-2xl text-white text-center"
                  >
                    <h3 className="text-2xl font-bold mb-3">Want to Save on Every Shop?</h3>
                    <p className="text-lg mb-6 text-red-50">
                      Covered automatically finds you the best deals before you shop and thats just the start!
                    </p>
                    <Link 
                      href="https://enjoycovered.com/auth/login"
                      className="bg-white text-red-600 font-bold text-lg px-8 py-4 rounded-xl hover:bg-gray-100 transition-all shadow-lg hover:shadow-xl transform hover:scale-105 inline-flex items-center gap-2"
                    >
                      Start Your Free 2-Week Trial <ArrowRight size={20} />
                    </Link>
                    <p className="text-sm text-red-100 mt-4">No credit card required • Cancel anytime</p>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <style jsx>{`
          @keyframes blob {
            0%, 100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(30px, -50px) scale(1.1); }
            66% { transform: translate(-20px, 20px) scale(0.9); }
          }
          .animate-blob {
            animation: blob 7s infinite;
          }
          .animation-delay-2000 {
            animation-delay: 2s;
          }
          .animation-delay-4000 {
            animation-delay: 4s;
          }
        `}</style>
      </div>
    );
};

export default GuestComparisonPage;