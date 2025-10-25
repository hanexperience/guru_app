'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
// ✅ FIX: Import from the installed package, not a URL
import { createClient } from '@supabase/supabase-js';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, UploadCloud, FileText, Loader, ArrowRight, RefreshCw } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
// Your original component imports
import { InvoiceComparison } from '@/app/components/InvoiceComparison';
import AnimatedLogo from '@/components/AnimatedLogo';
import Image from 'next/image';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

// ✅ FIX: Initialize the Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
const API_URL = process.env.NEXT_PUBLIC_API_URL;
const PYTHON_API_URL = process.env.NEXT_PUBLIC_PYTHON_API_URL;

type Step = 'email' | 'upload' | 'syncing' | 'comparing' | 'results';

// ✅ IMPROVEMENT: More robust date normalization
const normalizeDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  const monthMap: { [key: string]: number } = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  try {
    // Check if it's already in ISO format (YYYY-MM-DD)
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return dateStr;
    }
    // Check for "21/10/2025" format
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
        const parts = dateStr.split('/');
        return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0])).toISOString().split('T')[0];
    }
    
    // Handle "21st Oct 2025" format
    const cleanedStr = dateStr.replace(/(\d+)(st|nd|rd|th)/, '$1').trim();
    const parts = cleanedStr.split(' ');
    if (parts.length !== 3) throw new Error('Invalid date parts');
    const day = parseInt(parts[0], 10);
    const monthIndex = monthMap[parts[1].toLowerCase().substring(0, 3)];
    const year = parseInt(parts[2], 10);
    if (isNaN(day) || monthIndex === undefined || isNaN(year)) throw new Error('Could not parse date components');
    return new Date(year, monthIndex, day).toISOString().split('T')[0];
  } catch (error) {
    // Fallback for other JS-parsable formats
    try {
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0];
        }
    } catch (e) {}
    // Final fallback
    return new Date().toISOString().split('T')[0];
  }
};

const triggerExtensionSync = (store: 'woolworths' | 'coles') => {
  const action = store === 'woolworths' ? 'syncWoolworthsPastShops' : 'getColesInvoices';
  
  // --- THIS IS THE FIX ---
  if (action === 'getColesInvoices') {
    // For Coles, send the maxInvoices limit
    window.postMessage({ action, maxInvoices: 1 }, "*");
  } else {
    // For Woolworths, send the normal message
    window.postMessage({ action }, "*");
  }
  // --- END OF FIX ---
};

const GuestComparisonPage = () => {
    const [step, setStep] = useState<Step>('email');
    const [email, setEmail] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [comparisonData, setComparisonData] = useState(null);
    const [syncStore, setSyncStore] = useState<'woolworths' | 'coles' | null>(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const hasProcessedColes = useRef(false);

    // This function is correct. It calls the `compare-guest-invoice`
    // Edge Function (index.ts) to do the *final comparison*.
    const runComparison = useCallback(async (invoiceItems: any[], store: string, purchaseDate: string) => {
        // ... (no changes to this function)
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

    // ✅ FIX: Check for the *new* Python URL variable
    if (!PYTHON_API_URL) {
        setError("Configuration error: The Python API URL is not set. Please set NEXT_PUBLIC_PYTHON_API_URL.");
        setStep('upload');
        setIsSyncing(false);
        return;
    }

    try {
        // ✅ FIX: Call your Python backend using the new variable
        const response = await fetch(`${PYTHON_API_URL}/compare_guest_pdf`, {
            method: 'POST',
            mode: 'cors', // Your app.py has @cross_origin()
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ pdf_base_64: base64Pdf })
        });

        const extractedData = await response.json();

        if (!response.ok) {
            // Throw the error message from the Python backend
            throw new Error(extractedData.error || `Failed to process PDF (HTTP ${response.status})`);
        }

        // Your Python endpoint returns { "items": [...] }
        const items = extractedData.items || [];

        // The `compare-guest-invoice` (index.ts) function needs store and date
        const purchaseDate = extractedData.purchaseDate || new Date().toISOString().split('T')[0];
        const store = "coles"; // This endpoint is only for Coles

        if (items.length > 0) {
            // Now, call the *real* comparison function (index.ts)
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
}, [runComparison, email]);


useEffect(() => {
        const handleExtensionMessage = (event: MessageEvent) => {
            console.log("[compare-guest] Received message from extension:", event.data);
            const { action, data, base64Pdf } = event.data;
            
            // Use the current value of syncStore from state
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
                    
                    console.log(
                        "[compare-guest] Checking 'base64Pdf' variable. Type:", 
                        typeof base64Pdf, 
                        "Value (first 50 chars):", 
                        String(base64Pdf || "").substring(0, 50)
                    );

                    // --- THIS IS THE FIX ---
                    // We must validate the string before using it.
                    const base64String = String(base64Pdf || "");
                    if (!base64Pdf || base64String.trim() === "" || base64String === "undefined" || base64String === "null") {
                        console.error("[compare-guest] VALIDATION FAILED. 'base64Pdf' is empty or invalid. Waiting for next message.");
                        // Ignore this invalid message and wait for the next one.
                        // We DO NOT set hasProcessedColes.current = true here.
                        return currentSyncStore; 
                    }
                    // --- End of Fix ---

                    // If the check passes, we set the ref to stop future messages
                    // and process this valid PDF.
                    hasProcessedColes.current = true;
                    processColesPdf(base64Pdf);
                }
              return currentSyncStore;
            });
        };

        window.addEventListener('message', handleExtensionMessage);
        return () => window.removeEventListener('message', handleExtensionMessage);
    }, [runComparison, processColesPdf]);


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
                        
                        // --- FIX: Add this check ---
                        if (!base64 || base64.trim() === "") {
                            setError("The PDF file is empty or could not be read. Please try another file.");
                            setStep('upload');
                            setIsSyncing(false); // Make sure to reset this if you have it
                            return;
                        }
                        // --- End of Fix ---

                        await processColesPdf(base64);
                    }
                };
                reader.onerror = () => { throw new Error("Failed to read the PDF file."); };
                reader.readAsDataURL(file);
            } else if (file.type === 'application/json') {
                // ... (your JSON logic remains the same)
            } else {
                throw new Error("Unsupported file type. Please upload a PDF or JSON file.");
            }
        } catch (err: any) {
            setError(err.message);
            setStep('upload');
        }
    }, [runComparison, processColesPdf]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'application/pdf': ['.pdf'], 'application/json': ['.json'] }, maxFiles: 1 });
    
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="w-full max-w-lg">
          <AnimatePresence mode="wait">
            {step === 'email' && (
              <motion.div key="email" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="text-center">
                  <AnimatedLogo className="w-24 h-24 mx-auto mb-4" />
                  <h1 className="text-3xl font-bold text-gray-800">Shop Smarter, Not Harder</h1>
                  <p className="mt-2 text-gray-600">Find out if you could have saved on your last grocery shop. We'll email you the results!</p>
                </div>
                <form onSubmit={handleEmailSubmit} className="mt-8 space-y-4">
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email" className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-red-500 focus:border-red-500" required />
                  </div>
                  <button type="submit" className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 transition-colors">
                    See My Savings <ArrowRight size={20} />
                  </button>
                  {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                </form>
              </motion.div>
            )}

            {step === 'upload' && (
               <motion.div key="upload" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="text-center">
                  <UploadCloud className="w-16 h-16 mx-auto text-red-500 mb-4" />
                  <h2 className="text-2xl font-bold">Connect an Invoice</h2>
                  <p className="text-gray-600 mt-2 mb-6">Automatically sync your latest shop or upload an invoice file.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <button 
                        onClick={() => handleSyncClick('woolworths')} 
                        disabled={isSyncing}
                        className="flex items-center justify-center gap-3 w-full px-4 py-3 bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed hover:bg-gray-50">
                      <Image src={WoolLogo} alt="Woolworths" width={20} height={20} /> Sync Latest Woolies Shop
                    </button>
                    <button 
                        onClick={() => handleSyncClick('coles')} 
                        disabled={isSyncing}
                        className="flex items-center justify-center gap-3 w-full px-4 py-3 bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed hover:bg-gray-50">
                      <Image src={ColesLogo} alt="Coles" width={20} height={20} /> Sync Latest Coles Shop
                    </button>
                  </div>
                  <div className="relative my-4">
                    <div className="absolute inset-0 flex items-center" aria-hidden="true"><div className="w-full border-t border-gray-300" /></div>
                    <div className="relative flex justify-center"><span className="bg-gray-50 px-2 text-sm text-gray-500">OR</span></div>
                  </div>
                  <div {...getRootProps()} className={`p-10 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${isDragActive ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}>
                      <input {...getInputProps()} />
                      <FileText className="mx-auto h-10 w-10 text-gray-400" />
                      <p className="mt-2 text-sm text-gray-600"><strong>Upload a file</strong><br/>Drop Woolworths JSON or Coles PDF</p>
                  </div>
                  {error && <p className="text-red-500 text-sm text-center mt-4">{error}</p>}
               </motion.div>
            )}

            {(step === 'syncing' || step === 'comparing') && (
              <motion.div key="processing" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="text-center">
                <Loader className="w-16 h-16 mx-auto text-red-500 animate-spin" />
                <h2 className="text-2xl font-bold mt-4">
                    {step === 'syncing' ? `Syncing with ${syncStore}...` : 'Analyzing Your Shop...'}
                </h2>
                <p className="text-gray-600 mt-2">
                    {step === 'syncing' ? "Please wait, we're securely fetching your latest invoice." : 'Finding the best deals and crunching the numbers!'}
                </p>
              </motion.div>
            )}

            {step === 'results' && comparisonData && (
              <motion.div key="results" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <InvoiceComparison data={comparisonData} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
};

export default GuestComparisonPage;

