// /app/components/CookbookPaymentModal.tsx

"use client";

import React, { useState, FormEvent, useEffect } from 'react'; // <-- Add useEffect
import { motion, AnimatePresence } from 'framer-motion';
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface CookbookPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  // --- 1. REMOVE clientSecret prop ---
  // clientSecret: string;
  cookbookName: string;
  onPaymentSuccess: () => void;
}

export default function CookbookPaymentModal({
  isOpen,
  onClose,
  cookbookName,
  onPaymentSuccess
}: CookbookPaymentModalProps) {
  const stripe = useStripe();
  const elements = useElements();

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPaymentElementReady, setIsPaymentElementReady] = useState(false);

  // --- 4. RESET READY STATE WHEN MODAL RE-OPENS ---
  // This ensures if the modal is closed and re-opened,
  // the button is re-disabled until the element is ready again.
  useEffect(() => {
    if (isOpen) {
      setIsPaymentElementReady(false);
    }
  }, [isOpen]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements || !isPaymentElementReady) {
      // Guard against clicks before ready
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { error } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });

    if (error) {
      console.error(error);
      setErrorMessage(error.message || "An unexpected error occurred.");
      setIsLoading(false);
    } else {
      setIsLoading(false);
      toast.success(`Successfully unlocked "${cookbookName}"!`);
      onPaymentSuccess();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center p-6 border-b dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Unlock: {cookbookName}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X size={24} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            
            {/* --- 2. REMOVE THE CONDITIONAL --- */}
            {/* The PaymentElement will get the clientSecret from its parent <Elements> context */}
            <PaymentElement 
              onReady={() => {
                setIsPaymentElementReady(true);
              }}
            />
            
            {errorMessage && (
              <div className="text-red-600 dark:text-red-400 text-sm mt-4">
                {errorMessage}
              </div>
            )}
            
            <button
              type="submit"
              // --- 3. THIS DISABLED LOGIC IS NOW CORRECT ---
              disabled={isLoading || !stripe || !elements || !isPaymentElementReady}
              className="w-full mt-6 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow disabled:opacity-50 flex items-center justify-center"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" />
              ) : (
                'Pay & Unlock'
              )}
            </button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}