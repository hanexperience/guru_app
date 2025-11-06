// components/UpgradePopup.tsx
"use client";

// --- APPLE GUIDELINE 3.1.2 START ---
// Add imports for useMemo (for pricing) and Link (for policies)
import React, { useMemo } from 'react';
import Link from 'next/link';
// --- APPLE GUIDELINE 3.1.2 END ---

import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

// --- CHANGE START ---
// Update the props to be platform-specific
interface UpgradePopupProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgradeClick: () => void;
  onRestoreClick: () => void;
  isTrialEnded: boolean;
  isRedirecting: boolean;
  isIOS: boolean; // Use isIOS instead of isMobileApp
  isIAPReady: boolean;
  isUserIdentified: boolean;
}
// --- CHANGE END ---

export default function UpgradePopup({
  isOpen,
  onClose,
  onUpgradeClick,
  isTrialEnded,
  isRedirecting,
  onRestoreClick,
  isIOS, // Use the new prop
  isIAPReady,
  isUserIdentified,
  // --- CHANGE END ---
}: UpgradePopupProps) {
  // --- APPLE GUIDELINE 3.1.2 START ---
  // Define the subscription details, using the logic from your SubscriptionInactive file
  const subscriptionTitle = "Covered Premium";
  const subscriptionLength = "Monthly";

  // Set price based on the isIOS prop
  const subscriptionPrice = useMemo(() => {
    if (isIOS) {
      // This is the iOS price from your other file
      return "$4.99/month (AUD)"; 
    }
    // Fallback for web (using the non-iOS price from your other file)
    return "$3.99/month (AUD)";
  }, [isIOS]);
  // --- APPLE GUIDELINE 3.1.2 END ---

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed top-0 left-0 w-screen h-screen bg-black bg-opacity-60 flex items-center justify-center z-[9999] overflow-y-auto p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="relative bg-white dark:bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-md transform-gpu max-h-[calc(100vh-2rem)] overflow-y-auto"
            initial={{ scale: 0.9, y: 50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 50, opacity: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
              aria-label="Close popup"
            >
              <X size={24} />
            </button>

            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4 text-center">
              {isTrialEnded ? 'Your Trial Has Ended!' : 'Unlock Premium Features'}
            </h2>
            <p className="text-gray-700 dark:text-gray-300 text-center mb-6">
              {isTrialEnded
                ? 'Continue enjoying all the benefits of your personal grocery assistant.'
                : 'Elevate your grocery management with our exclusive premium features.'}
            </p>

            <div className="space-y-3 mb-8">
               <div className="flex items-center text-gray-800 dark:text-gray-200">
                <span className="text-green-500 mr-2">✓</span> Unlimited Advanced Insights
              </div>
              <div className="flex items-center text-gray-800 dark:text-gray-200">
                <span className="text-green-500 mr-2">✓</span> Personalized Meal Planning
              </div>
              <div className="flex items-center text-gray-800 dark:text-gray-200">
                <span className="text-green-500 mr-2">✓</span> Priority Support
              </div>
              <div className="flex items-center text-gray-800 dark:text-gray-200">
                <span className="text-green-500 mr-2">✓</span> Unlimited Smart Recommendations
              </div>
              <div className="flex items-center text-gray-800 dark:text-gray-200">
                <span className="text-green-500 mr-2">✓</span> Full Historical Data Access
              </div>
            </div>

            {/* --- APPLE GUIDELINE 3.1.2 START --- */}
            {/* Added this block to display Title, Price, and Length */}
            <div className="mb-6 p-4 rounded-lg bg-gray-100 dark:bg-gray-700/50">
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white text-center">
                {subscriptionTitle}
              </h3>
              <p className="text-xl font-bold my-1 text-emerald-600 dark:text-emerald-400 text-center">
                {subscriptionPrice}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-300 text-center">
                Billed {subscriptionLength}.
              </p>
            </div>
            {/* --- APPLE GUIDELINE 3.1.2 END --- */}


            {/* --- CHANGE START --- */}
            {/* The button's disabled and text logic now specifically checks for iOS */}
            <button
                onClick={onUpgradeClick}
                disabled={isRedirecting || (isIOS && (!isIAPReady || !isUserIdentified))}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-md shadow-lg transition-all duration-300 transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {isRedirecting ? (
                    <div className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                    </div>
                ) : (isIOS && (!isIAPReady || !isUserIdentified)) ? (
                    isIAPReady ? 'Identifying User...' : 'Loading Store...'
                ) : (
                    isTrialEnded ? 'Subscribe Now' : 'Go Premium!'
                )}
            </button>
            {isIOS && (
              <button
                onClick={onRestoreClick}
                className="w-full text-center text-sm text-indigo-600 dark:text-indigo-400 font-semibold mt-4 hover:underline disabled:opacity-50"
                disabled={isRedirecting}
              >
                Restore Purchases
              </button>
            )}

            <div className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
              <p className="mb-2">
                Auto-renewable. Payment will be charged to your {isIOS ? 'Apple' : 'Stripe'} account. Your subscription will automatically renew unless canceled at least 24 hours before the end of the current period.
              </p>
<div className="flex justify-center space-x-4">
                <Link href="/privacy" legacyBehavior>
                  <a className="underline hover:text-gray-900 dark:hover:text-white">Privacy Policy</a>
                </Link>
                <Link href="/terms-of-use" legacyBehavior>
                  <a className="underline hover:text-gray-900 dark:hover:text-white">Terms of Use (EULA)</a>
                </Link> 
                {/* --- FIX IS HERE --- */}
              </div>
            </div>
            {/* --- APPLE GUIDELINE 3.1.2 END --- */}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}