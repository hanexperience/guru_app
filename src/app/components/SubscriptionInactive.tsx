// components/SubscriptionInactive.tsx
"use client";

// --- FIX: Import useMemo ---
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Zap, CreditCard } from 'lucide-react';
import { useUserData } from '@/contexts/UserDataContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
// --- FIX START: Import the new platform detection hook ---
// (Assuming this is the correct path from your components folder)
import { usePlatformDetection } from '@/hooks/usePlatformDetection';
// --- FIX END ---

interface SubscriptionInactiveProps {
  handleSubscribe: () => void;
  handleManageSubscription: () => void;
  theme: 'light' | 'dark';
}

export default function SubscriptionInactive({ handleSubscribe, handleManageSubscription, theme }: SubscriptionInactiveProps) {
  const router = useRouter();
  const { subscriptionStatus } = useUserData();
  // --- FIX START: Call the hook to get platform info ---
  const { isIOS, isAndroid } = usePlatformDetection();
  // --- FIX END ---

  const isCanceled = subscriptionStatus === 'canceled' || subscriptionStatus === 'past_due';

  // --- FIX START: Use useMemo to set price based on platform ---
  const subscriptionTitle = "Covered Premium";
  const subscriptionPrice = useMemo(() => {
    if (isIOS) {
      return "$4.99/month (AUD)";
    }
    if (isAndroid) {
      return "$3.99/month (AUD)";
    }
    // Fallback for web/desktop or while platform is being detected
    // Setting Apple as default, you can change this
    return "$3.99/month (AUD)"; 
  }, [isIOS, isAndroid]);
  const subscriptionLength = "Monthly";
  // --- FIX END ---

  return (
    <motion.div
      key="subscription-inactive"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center h-full p-4"
    >
      <div className={`max-w-md w-full text-center p-8 rounded-2xl shadow-xl ${
        theme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6 ${
          theme === 'dark' ? 'bg-red-900/50' : 'bg-red-100'
        }`}>
          <Zap className="w-8 h-8 text-red-500" />
        </div>
        <h2 className={`text-2xl font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          Subscription Inactive
        </h2>
        <p className={`mb-6 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
          Your access to premium features is currently paused. Please update your subscription to continue.
        </p>
        
        {!isCanceled && (
          <div className={`mb-6 p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-100'}`}>
            <h3 className={`font-semibold text-lg ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              {subscriptionTitle}
            </h3>
            {/* --- FIX: This will now show the correct price --- */}
            <p className={`text-xl font-bold my-1 ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>
              {subscriptionPrice}
            </p>
            <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Billed {subscriptionLength}. Cancel anytime.
            </p>
          </div>
        )}
        
        {isCanceled ? (
          <div className="space-y-4">
            <motion.button 
              onClick={handleManageSubscription} 
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white py-3 px-6 rounded-lg flex items-center justify-center w-full shadow-md hover:shadow-lg transition-all duration-300"
            >
              <CreditCard size={18} className="mr-2" />
              <span>Manage Subscription</span>
            </motion.button>
            
            {/* This is the new button you requested */}
            <motion.button 
              onClick={handleSubscribe} 
              className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white py-3 px-6 rounded-lg flex items-center justify-center w-full shadow-md hover:shadow-lg transition-all duration-300"
            >
              <Zap size={18} className="mr-2" />
              <span>Re-subscribe</span>
            </motion.button>
          </div>
        ) : (
          <motion.button 
            onClick={handleSubscribe} 
            className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white py-3 px-6 rounded-lg flex items-center justify-center w-full shadow-md hover:shadow-lg transition-all duration-300"
          >
            <Zap size={18} className="mr-2" />
            <span>Go Premium</span>
          </motion.button>
        )}
        
        <div className={`mt-6 text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
          {/* --- FIX: Updated text to be platform-neutral --- */}
          <p className="mb-2">
            Auto-renewable. Payment will be charged to your Apple or Google Play account. Your subscription will automatically renew unless canceled at least 24 hours before the end of the current period.
          </p>
          <div className="flex justify-center space-x-4">
            <Link href="/privacy" legacyBehavior>
              <a className="underline hover:text-white">Privacy Policy</a>
            </Link>
            <Link href="/terms-of-use" legacyBehavior>
              <a className="underline hover:text-white">Terms of Use (EULA)</a>
            </Link>
          </div>
        </div>
        
        <button
          onClick={() => router.push('/dashboard')}
          className={`mt-4 text-sm font-medium ${
            theme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          {/* This button is still empty from your original file. */}
        </button>
      </div>
    </motion.div>
  );
}