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

  const Icon = icon === 'meal' ? Sparkles : Zap;

  return (
    <>
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-blue-50 to-indigo-100 border border-blue-200 text-blue-800 rounded-lg p-3 text-sm flex items-center justify-between shadow-sm mb-4"
      >
        <div className="flex items-center gap-2">
          <Icon size={16} className="text-blue-500" />
          <p>
            You have <strong>{creditCount}</strong> {featureName} credits left today.
          </p>
        </div>
        <button 
          onClick={handleGoPremium}
          disabled={isLoading}
          className="font-semibold text-blue-600 hover:underline text-xs disabled:opacity-50 disabled:cursor-wait"
        >
          {isLoading ? 'Redirecting...' : 'Go Premium'}
        </button>
      </motion.div>

      <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeNowClick} // FIX: Correct prop name
        isRedirecting={isLoading}
      />
    </>
  );
};

export default CreditsDisplay;
