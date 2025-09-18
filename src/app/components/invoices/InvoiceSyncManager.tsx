// src/components/invoices/InvoiceSyncManager.tsx
'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, PartyPopper, X } from 'lucide-react'; // Import X
import { useRouter } from 'next/navigation';
import ActionPrompt from './ActionPrompt';

// ... (quotes array and interface definitions remain the same)

interface ActionPromptConfig {
  title: string;
  message: React.ReactNode;
  actionLabel?: string;
  onConfirm: () => void;
  gradientClass?: string;
}

interface InvoiceSyncManagerProps {
  onSuccess?: () => void;
  isSyncing: boolean;
  progress: number;
  statusText: string | null;
  promptConfig: ActionPromptConfig | null;
  setPromptConfig: (config: ActionPointConfig | null) => void;
  showCompletionPrompt: boolean;
  setShowCompletionPrompt: (show: boolean) => void;
  completedStore: string | null;
  currentQuote: number;
}


export default function InvoiceSyncManager({ 
  onSuccess,
  isSyncing,
  progress,
  statusText,
  promptConfig,
  setPromptConfig,
  showCompletionPrompt,
  setShowCompletionPrompt,
  completedStore,
  currentQuote,
}: InvoiceSyncManagerProps) {
  const router = useRouter();

  const quotes = [
    "Processing your invoice...",
    "Analyzing your purchases...",
    "Transforming receipts into recommendations...",
  ];

  return (
    <>
      {promptConfig && (
        <ActionPrompt 
          {...promptConfig} 
          onCancel={() => setPromptConfig(null)} 
        />
      )}

      {/* --- FIX #1: ADD THE 'IS SYNCING' MODAL --- */}
      <AnimatePresence>
        {isSyncing && (
          <motion.div
            key="syncing-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              className="relative bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-2xl w-full max-w-sm mx-4 text-center"
            >
              <div className="flex justify-center mb-4">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
              </div>
              <h2 className="text-xl font-bold mb-2 dark:text-white">Sync in Progress...</h2>
              
              <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden my-4">
                <motion.div
                  className="h-full bg-emerald-500"
                  initial={{ width: "0%" }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5, ease: "easeInOut" }}
                />
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-300 h-5 mb-4">
                {statusText || 'Initializing...'}
              </p>

              <motion.p 
                className="text-gray-700 dark:text-gray-200"
                key={currentQuote}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                {quotes[currentQuote]}
              </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCompletionPrompt && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="relative bg-white dark:bg-gray-800 p-8 rounded-2xl w-full max-w-md text-center">
              <PartyPopper className="w-8 h-8 text-white mx-auto mb-4 p-3 rounded-full bg-green-500" />
              <h2 className="text-2xl font-bold mb-2 capitalize dark:text-white">Sync Started!</h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">Your invoices are being processed in the background. What's next?</p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => { setShowCompletionPrompt(false); router.push('/'); }} 
                  className="w-full px-6 py-3 font-semibold rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100"
                >
                  Go to Dashboard
                </button>
                {/* --- FIX #2: ADD window.location.reload() --- */}
                <button 
                  onClick={() => {
                    setShowCompletionPrompt(false);
                    window.location.reload(); 
                  }} 
                  className="w-full px-6 py-3 font-semibold rounded-lg bg-green-500 hover:bg-green-600 text-white"
                >
                  See Progress
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}