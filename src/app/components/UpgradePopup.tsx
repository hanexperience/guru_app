// components/UpgradePopup.tsx
"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

// ✅ STEP 1: Update the props interface
interface UpgradePopupProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgradeClick: () => void;
  isTrialEnded: boolean;
  isRedirecting: boolean;
  isMobileApp: boolean; // Add this
  isIAPReady: boolean;  // Add this
  isUserIdentified: boolean;
}

export default function UpgradePopup({
  isOpen,
  onClose,
  onUpgradeClick,
  isTrialEnded,
  isRedirecting,
  isMobileApp,
  isIAPReady,
  isUserIdentified,
}: UpgradePopupProps) {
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

            {/* ✅ STEP 3: Update the button's disabled state and text */}
              <button
                  onClick={onUpgradeClick}
                  // This is the crucial logic: the button is disabled while processing OR if it's a mobile app and the user hasn't been identified by RevenueCat yet.
                  disabled={isRedirecting || (isMobileApp && !isUserIdentified)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-md shadow-lg transition-all duration-300 transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                  {/* First, check if a purchase is actively being processed */}
                  {isRedirecting ? (
                      <div className="flex items-center justify-center">
                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Processing...
                      </div>
                  // Next, check if it's a mobile app and we're waiting for user identification to complete.
                  ) : (isMobileApp && !isUserIdentified) ? (
                      'Identifying User...'
                  // If neither of the above is true, show the standard button text.
                  ) : (
                      isTrialEnded ? 'Subscribe Now' : 'Go Premium!'
                  )}
              </button>
            <p className="text-center text-gray-500 dark:text-gray-400 text-sm mt-4">
              Cancel anytime. No commitments.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}