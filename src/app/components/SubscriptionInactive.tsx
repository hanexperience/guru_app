// components/SubscriptionInactive.tsx
"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Zap, CreditCard } from 'lucide-react';
import { useUserData } from '@/contexts/UserDataContext';
import { useRouter } from 'next/navigation';

interface SubscriptionInactiveProps {
  handleSubscribe: () => void;
  handleManageSubscription: () => void;
  theme: 'light' | 'dark';
}

// This is a minimal version based on your dashboard's buttons
export default function SubscriptionInactive({ handleSubscribe, handleManageSubscription, theme }: SubscriptionInactiveProps) {
  const router = useRouter();
  const { subscriptionStatus } = useUserData();

  const isCanceled = subscriptionStatus === 'canceled' || subscriptionStatus === 'past_due';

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
        
        {isCanceled ? (
          <motion.button 
            onClick={handleManageSubscription} 
            className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white py-3 px-6 rounded-lg flex items-center justify-center w-full shadow-md hover:shadow-lg transition-all duration-300"
          >
            <CreditCard size={18} className="mr-2" />
            <span>Manage Subscription</span>
          </motion.button>
        ) : (
          <motion.button 
            onClick={handleSubscribe} 
            className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white py-3 px-6 rounded-lg flex items-center justify-center w-full shadow-md hover:shadow-lg transition-all duration-300"
          >
            <Zap size={18} className="mr-2" />
            <span>Go Premium</span>
          </motion.button>
        )}
        
        <button
          onClick={() => router.push('/dashboard')}
          className={`mt-4 text-sm font-medium ${
            theme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
        </button>
      </div>
    </motion.div>
  );
}