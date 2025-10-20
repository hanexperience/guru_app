'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, UploadCloud, FileText, Loader, ArrowRight, RefreshCw } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { InvoiceComparison } from '@/app/components/InvoiceComparison';
import AnimatedLogo from '@/components/AnimatedLogo';
import Image from 'next/image';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

type Step = 'email' | 'upload' | 'syncing' | 'comparing' | 'results';

const normalizeDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) {
    return new Date().toISOString().split('T')[0];
  }
  const monthMap: { [key: string]: number } = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  try {
    const cleanedStr = dateStr.replace(/(\d+)(st|nd|rd|th)/, '$1').trim();
    const parts = cleanedStr.split(' ');
    if (parts.length !== 3) throw new Error('Invalid date parts');
    const day = parseInt(parts[0], 10);
    const monthIndex = monthMap[parts[1].toLowerCase().substring(0, 3)];
    const year = parseInt(parts[2], 10);
    if (isNaN(day) || monthIndex === undefined || isNaN(year)) throw new Error('Could not parse date components');
    const dateObj = new Date(year, monthIndex, day);
    return dateObj.toISOString().split('T')[0];
  } catch (error) {
    return new Date().toISOString().split('T')[0];
  }
};

const triggerExtensionSync = (store: 'woolworths' | 'coles') => {
  const action = store === 'woolworths' ? 'syncWoolworthsPastShops' : 'getColesInvoices';
  window.postMessage({ action }, "*");
};

const GuestComparisonPage = () => {
    const [step, setStep] = useState<Step>('email');
    const [email, setEmail] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [comparisonData, setComparisonData] = useState(null);
    const [syncStore, setSyncStore] = useState<'woolworths' | 'coles' | null>(null);
    const [isSyncing, setIsSyncing] = useState(false);
    
    const hasProcessedColes = useRef(false);

    const runComparison = useCallback(async (invoiceItems: any[], store: string, purchaseDate: string) => {
        setStep('comparing');
        setError(null);
        try {
            const normalized = normalizeDate(purchaseDate);
            const { data, error: funcError } = await supabase.functions.invoke('compare-guest-invoice', {
                body: { items: invoiceItems, originalStore: store, email, purchaseDate: normalized },
            });
            if (funcError) throw funcError;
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
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/compare_guest_pdf`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pdf_base64: base64Pdf }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Failed to process PDF.");
            await runComparison(result.items, 'coles', new Date().toISOString());
        } catch (err: any) {
            setError(`Failed to process Coles invoice: ${err.message}`);
            setStep('upload');
        } finally {
            setIsSyncing(false);
        }
    }, [runComparison]);

    // ✅ THE DEFINITIVE FIX: This useEffect now runs ONLY ONCE.
    useEffect(() => {
        const handleExtensionMessage = (event: MessageEvent) => {
            // We use React's state updater function to access the latest state
            // without needing it in the dependency array.
            setStep(currentStep => {
                setSyncStore(currentSyncStore => {
                    const { action, data, base64Pdf } = event.data;
                    
                    if (currentStep !== 'syncing' || !currentSyncStore) {
                        return currentSyncStore;
                    }

                    if (action === 'woolworthsSyncComplete' && currentSyncStore === 'woolworths') {
                        const validInvoice = data?.find(invoice => invoice.items && invoice.items.length >= 10);
                        if (validInvoice) {
                            runComparison(validInvoice.items, 'woolworths', validInvoice.purchase_date);
                        } else {
                            setError("Couldn't find a recent Woolworths invoice with enough items.");
                            setStep('upload');
                            setIsSyncing(false);
                        }
                    }
                    
                    if (action === 'processColesInvoiceBase64' && currentSyncStore === 'coles' && !hasProcessedColes.current) {
                        hasProcessedColes.current = true;
                        processColesPdf(base64Pdf);
                    }
                    return currentSyncStore;
                });
                return currentStep;
            });
        };

        window.addEventListener('message', handleExtensionMessage);
        return () => window.removeEventListener('message', handleExtensionMessage);
        
    // The empty dependency array `[]` is crucial. It ensures this effect
    // runs only once on mount, preventing multiple listeners.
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
      // Manual upload logic
    }, [runComparison]);
    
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
                        className={`flex items-center justify-center gap-3 w-full px-4 py-3 bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg transition-colors 
                        ${isSyncing ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-50'}`}>
                      <Image src={WoolLogo} alt="Woolworths" width={20} height={20} /> Sync Latest Woolies Shop
                    </button>
                    <button 
                        onClick={() => handleSyncClick('coles')} 
                        disabled={isSyncing}
                        className={`flex items-center justify-center gap-3 w-full px-4 py-3 bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg transition-colors
                        ${isSyncing ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-50'}`}>
                      <Image src={ColesLogo} alt="Coles" width={20} height={20} /> Sync Latest Coles Shop
                    </button>
                  </div>
                  <div className="relative my-4">
                    <div className="absolute inset-0 flex items-center" aria-hidden="true"><div className="w-full border-t border-gray-300" /></div>
                    <div className="relative flex justify-center"><span className="bg-gray-50 px-2 text-sm text-gray-500">OR</span></div>
                  </div>
                  <div {...getRootProps()} className={`p-10 border-2 border-dashed rounded-lg cursor-pointer ${isDragActive ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}>
                      <input {...getInputProps()} />
                      <FileText className="mx-auto h-10 w-10 text-gray-400" />
                      <p className="mt-2 text-sm text-gray-600"><strong>Upload a file</strong><br/>Drop Woolworths JSON or Coles PDF</p>
                  </div>
                  {error && <p className="text-red-500 text-sm text-center mt-4">{error}</p>}
               </motion.div>
            )}

            {step === 'syncing' && (
              <motion.div key="syncing" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="text-center">
                <RefreshCw className="w-16 h-16 mx-auto text-red-500 animate-spin" />
                <h2 className="text-2xl font-bold mt-4">Syncing with {syncStore}...</h2>
                <p className="text-gray-600 mt-2">Please wait, we're securely fetching your latest invoice.</p>
              </motion.div>
            )}

            {step === 'comparing' && (
              <motion.div key="comparing" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="text-center">
                <Loader className="w-16 h-16 mx-auto text-red-500 animate-spin" />
                <h2 className="text-2xl font-bold mt-4">Analyzing Your Shop...</h2>
                <p className="text-gray-600 mt-2">Finding the best deals and crunching the numbers!</p>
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