// components/UpgradePopup.tsx
"use client";

// --- APPLE GUIDELINE 3.1.2 START ---
import React, { useMemo } from 'react';
import Link from 'next/link';
// --- APPLE GUIDELINE 3.1.2 END ---

import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, Settings } from 'lucide-react'; // Added Settings icon

interface UpgradePopupProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgradeClick: () => void;
  onRestoreClick: () => void;
  isTrialEnded: boolean;
  isRedirecting: boolean;
  isIOS: boolean;
  isIAPReady: boolean;
  isUserIdentified: boolean;
  isPremiumUser: boolean; // The new prop
}

export default function UpgradePopup({
  isOpen,
  onClose,
  onUpgradeClick,
  isTrialEnded,
  isRedirecting,
  onRestoreClick,
  isIOS,
  isIAPReady,
  isUserIdentified,
  isPremiumUser,
}: UpgradePopupProps) {
  
  const subscriptionTitle = "Covered Premium";
  const subscriptionLength = "Monthly";

  const subscriptionPrice = useMemo(() => {
    if (isIOS) {
      return "$4.99/month (AUD)";
    }
    return "$3.99/month (AUD)";
  }, [isIOS]);

  if (!isOpen) return null;

  // Logic: If user is premium, hide purchase buttons
  const isPurchaseSectionVisible = !isPremiumUser;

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

            {/* Header Text */}
            <h2 className={`text-3xl font-bold mb-4 text-center ${isPremiumUser ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-900 dark:text-white'}`}>
              {isPremiumUser ? 'Premium Active' : isTrialEnded ? 'Your Trial Has Ended!' : 'Unlock Premium Features'}
            </h2>
            <p className="text-gray-700 dark:text-gray-300 text-center mb-6">
              {isPremiumUser
                ? 'Thank you for being a Covered Premium user! You currently have access to all exclusive features.'
                : isTrialEnded
                ? 'Continue enjoying all the benefits of your personal grocery assistant.'
                : 'Elevate your grocery management with our exclusive premium features.'}
            </p>

            {/* Feature List (Always Visible) */}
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

            {isPurchaseSectionVisible ? (
              <>
                {/* --- NON-PREMIUM VIEW (Purchase Buttons) --- */}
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
              </>
            ) : (
              // --- PREMIUM ACTIVE VIEW (Success State) ---
              <div className="text-center py-4">
                <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                
                {/* CRITICAL ADDITION FOR APPLE:
                   This ensures the reviewer doesn't hit a "dead end" when they test
                   "Go Premium" but the sandbox says they are already active.
                */}
                {isIOS && (
                    <button
                        onClick={() => {
                            const link = document.createElement('a');
                            link.href = "https://apps.apple.com/account/subscriptions";
                            link.click();
                        }}
                        className="w-full flex items-center justify-center bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-md transition-colors mb-3"
                    >
                        <Settings className="mr-2" size={18} />
                        Manage Subscription
                    </button>
                 )}

                <button
                  onClick={onClose}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-md shadow-lg transition-all duration-300 transform hover:scale-105"
                >
                  Close
                </button>
              </div>
            )}

            <div className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
              {isPurchaseSectionVisible && (
                <p className="mb-2">
                  Auto-renewable. Payment will be charged to your {isIOS ? 'Apple' : 'Stripe'} account. Your subscription will automatically renew unless canceled at least 24 hours before the end of the current period.
                </p>
              )}
              <div className="flex justify-center space-x-4">
                <Link href="/privacy" className="underline hover:text-gray-900 dark:hover:text-white">
                  Privacy Policy
                </Link>
                <Link href="/terms-of-use" className="underline hover:text-gray-900 dark:hover:text-white">
                  Terms of Use (EULA)
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}