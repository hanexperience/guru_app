// src/components/invoices/InvoiceSyncManager.tsx
'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, PartyPopper } from 'lucide-react';
import { useRouter } from 'next/navigation';
import ActionPrompt from './ActionPrompt';

const quotes = [
  "Processing your invoice...",
  "Analyzing your purchases...",
  "Transforming receipts into recommendations...",
];

// Define the shape of the props we expect from the parent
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
  setPromptConfig: (config: ActionPromptConfig | null) => void;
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

  return (
    <>
      {promptConfig && (
        <ActionPrompt 
          {...promptConfig} 
          onCancel={() => setPromptConfig(null)} 
        />
      )}
      <AnimatePresence>
        {showCompletionPrompt && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="relative bg-white dark:bg-gray-800 p-8 rounded-2xl w-full max-w-md text-center">
              <PartyPopper className="w-8 h-8 text-white mx-auto mb-4 p-3 rounded-full bg-green-500" />
              {/* This title can be more generic now */}
              <h2 className="text-2xl font-bold mb-2 capitalize dark:text-white">Sync Started!</h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">Your invoices are being processed in the background. What's next?</p>
              <div className="flex flex-col sm:flex-row gap-4">
                {/* FIX: Changed button text and onClick to go to the dashboard */}
                <button 
                  onClick={() => router.push('/')} 
                  className="w-full px-6 py-3 font-semibold rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100"
                >
                  Check out Dashboard
                </button>
                {/* This button is already correct */}
                <button 
                  onClick={() => setShowCompletionPrompt(false)} 
                  className="w-full px-6 py-3 font-semibold rounded-lg bg-green-500 hover:bg-green-600 text-white"
                >
                  Start Shopping
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}