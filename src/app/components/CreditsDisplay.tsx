// /components/CreditsDisplay.tsx
"use client";

import React, { useState } from 'react';
import { Zap, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { useRouter } from "next/navigation";
import { supabase } from '@/lib/supabaseClient';
import { API_URL } from '@/lib/config';
import { useUserData } from '@/contexts/UserDataContext';
import toast from 'react-hot-toast';
import UpgradePopup from './UpgradePopup'; // Import the popup
import { loadStripe } from '@stripe/stripe-js';
import { purchasePremium, restorePurchases } from "@/services/iapService";

// Initialize Stripe
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

interface CreditsDisplayProps {
  creditCount: number | 'unlimited';
  featureName: string;
  icon: 'meal' | 'recommendation';
}

const CreditsDisplay: React.FC<CreditsDisplayProps> = ({ creditCount, featureName, icon }) => {
  const router = useRouter();
  const { subscriptionStatus } = useUserData();
  const [isLoading, setIsLoading] = useState(false);
  const [showUpgradePopup, setShowUpgradePopup] = useState(false); // State for the popup

  const handleGoPremium = async () => {
    const isSubscribed = subscriptionStatus === 'active' || subscriptionStatus === 'premium';

    if (isSubscribed) {
      setIsLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          toast.error("You must be logged in to manage your subscription.");
          router.push("/auth/login");
          return;
        }

        const response = await fetch(`${API_URL}/create-customer-portal-session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id }),
        });

        const data = await response.json();
        if (response.ok && data.url) {
          window.location.href = data.url; // Redirect to Stripe Customer Portal
        } else {
          toast.error('Failed to open the subscription portal.');
          console.error('Failed to get Stripe Customer Portal URL:', data.error);
        }
      } catch (error) {
        toast.error('An error occurred.');
        console.error("Error creating customer portal session:", error);
      } finally {
        setIsLoading(false);
      }
    } else {
      // If user is on trial, open the upgrade popup instead of redirecting
      setShowUpgradePopup(true);
    }
  };

  // Function to handle the upgrade button click from the popup
  const handleUpgradeNowClick = async () => {
    setShowUpgradePopup(false); // Close the popup immediately
    setIsLoading(true); // Show loading state on the button

    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) {
        throw new Error("User not authenticated. Please log in again.");
      }

      const stripe = await stripePromise;
      if (!stripe) {
        throw new Error("Payment service is not ready. Please try again in a moment.");
      }

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      };

      // FIX: Use the imported API_URL instead of the hardcoded one.
      const response = await fetch(`${API_URL}/create-checkout-session`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({}),
      });

      const data = await response.json();
      
      if (response.ok && data.url) { // FIX: Check for data.url instead of data.sessionId
        if (typeof window !== 'undefined') {
          window.location.href = data.url;
        } else {
          // Handle server-side redirection if necessary, or log a warning
          console.warn('Cannot redirect on server. Checkout URL:', data.url);
        }
      } else {
        throw new Error(data.error || 'Failed to create a checkout session.');
      }
    } catch (error: any) {
      console.error("Error creating Stripe checkout session:", error);
      toast.error(`Failed to start subscription: ${error.message}`);
    } finally {
      setIsLoading(false); // Reset loading state
    }
  };

  if (creditCount === 'unlimited') {
    return null; // Don't show for premium users
  }

  // --- FIX 2: Add this new handler function ---
const handleRestorePurchases = async () => {
  // Only run this on iOS
  if (!isIOS) return;

  // Use isRedirecting to disable buttons and prevent double-clicks
  setIsRedirecting(true);
  try {
    const success = await restorePurchases();
    if (success) {
      // The iapService shows a success toast
      // We can also close the popup
      setShowUpgradePopup(false);
    }
    // The iapService already shows an error toast if it fails
  } catch (error: any) {
    console.error("Restore failed:", error);
    toast.error(error.message || "Failed to restore purchases.");
  } finally {
    // Re-enable buttons
    setIsRedirecting(false);
  }
};

  const IconComponent = icon === 'meal' ? Sparkles : Zap;

  return (
    <>
      {/* --- ⭐️ THIS IS THE MISSING CODE ⭐️ --- */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="p-3 rounded-lg border flex flex-col sm:flex-row items-center justify-between gap-3 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 dark:from-indigo-900/20 dark:via-purple-900/20 dark:to-pink-900/20 border-purple-300 dark:border-purple-800/60"
      >
        <div className="flex items-center gap-2">
          <IconComponent className="w-5 h-5 text-purple-500 dark:text-purple-400" />
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            You have <span className="font-bold text-gray-900 dark:text-white">{creditCount}</span> {featureName} credits left today.
          </p>
        </div>
        <button
          onClick={handleGoPremium}
          disabled={isLoading}
          className="flex-shrink-0 w-full sm:w-auto px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-purple-500 to-indigo-500 rounded-md shadow-sm hover:from-purple-600 hover:to-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 dark:focus:ring-offset-gray-900 disabled:opacity-50"
        >
          {isLoading ? 'Processing...' : (subscriptionStatus === 'active' || subscriptionStatus === 'premium' ? 'Manage Subscription' : 'Go Premium')}
        </button>
      </motion.div>
      {/* --- END OF MISSING CODE --- */}

      <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeNowClick} 
        onRestoreClick={handleRestorePurchases}
        isRedirecting={isLoading}
      />
    </>
  );
};

export default CreditsDisplay;