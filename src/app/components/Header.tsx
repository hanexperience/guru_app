// components/NavBar.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import { Bell, Settings, Home, Sun, Moon, LogOut, ShoppingCart, Zap } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import moment from "moment";
import UpgradePopup from './UpgradePopup'; // Import the new UpgradePopup component
import { loadStripe, Stripe } from "@stripe/stripe-js"; // ✅ MODIFIED: Import Stripe type

// Make sure to load Stripe.js outside of a component’s render to avoid
// recreating the Stripe object on every render.
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

// Define API_URL here as well, consistent with page.tsx
// Make sure NEXT_PUBLIC_API_URL is correctly set in your .env.local file
// (e.g., NEXT_PUBLIC_API_URL=http://127.0.0.1:5000 or your deployed Flask URL)
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000"; // ✅ Ensure this is correct

interface NavBarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  subscriptionStatus: string | null;
  trialEndsAt: string | null;
}

export default function NavBar({ theme, toggleTheme, subscriptionStatus, trialEndsAt }: NavBarProps) {
  const router = useRouter();
  const { cartOpen, toggleCart, selectedItems } = useCart();

  const cartCount = Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0);
  const [cartBounce, setCartBounce] = React.useState(false);

  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [showUpgradePopup, setShowUpgradePopup] = useState(false); // State for the upgrade popup

  // ✅ REMOVED: No longer need stripeInstance state or the useEffect to manage it
  // const [stripeInstance, setStripeInstance] = useState<Stripe | null>(null);

  React.useEffect(() => {
    if (cartCount > 0) {
      setCartBounce(true);
      const timeout = setTimeout(() => setCartBounce(false), 500);
      return () => clearTimeout(timeout);
    }
  }, [cartCount]);

  useEffect(() => {
    if (subscriptionStatus === 'trialing' && trialEndsAt) {
      const trialEndDate = moment(trialEndsAt);
      const now = moment();
      const diffDays = trialEndDate.diff(now, 'days');
      setDaysLeft(diffDays >= 0 ? diffDays : 0);
    } else {
      setDaysLeft(null);
    }
  }, [subscriptionStatus, trialEndsAt]);

  // ✅ REMOVED: This useEffect is no longer needed as stripePromise is awaited directly
  // useEffect(() => {
  //   console.log("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:", process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
  //   if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
  //       console.error("Stripe Publishable Key is not set. Please check your .env.local file or deployment environment.");
  //       return;
  //   }
  //   const loadStripeClient = async () => {
  //     try {
  //       const stripeClient = await stripePromise;
  //       if (stripeClient) {
  //         setStripeInstance(stripeClient);
  //         console.log("Stripe.js successfully loaded and instance set.");
  //       } else {
  //         console.error("Stripe.js failed to load, stripeClient is null.");
  //       }
  //     } catch (error) {
  //       console.error("Error loading Stripe.js:", error);
  //     }
  //   };
  //   loadStripeClient();
  // }, []);


  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Sign out failed:", error.message);
    } else {
      router.replace("/auth/login");
    }
  };

  const isSubscribed = subscriptionStatus === 'active';
  const isTrialing = subscriptionStatus === 'trialing';
  const isTrialEnded = isTrialing && daysLeft !== null && daysLeft <= 0;
  const isNotSubscribedAndNotTrialing = !isSubscribed && !isTrialing;


  const getPremiumTooltip = () => {
    if (isTrialing && daysLeft !== null) {
      if (daysLeft > 0) {
        return `Trial ends in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}!`;
      } else {
        return "Trial ended. Subscribe now!";
      }
    } else if (isSubscribed) {
      return "Premium Member - Manage Subscription";
    } else {
      return "Go Premium!";
    }
  };

  const handlePremiumClick = async () => {
    if (isSubscribed) {
      // For active subscribers, trigger the customer portal session
      try {
        const currentUser = await supabase.auth.getUser();
        const userId = currentUser.data?.user?.id;
        const userEmail = currentUser.data?.user?.email;

        if (userId) {
          const response = await fetch(`${API_URL}/create-customer-portal-session`, { // ✅ Ensure API_URL is used here
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: userId }),
            credentials: "include",
          });
          const data = await response.json();
          if (response.ok && data.url) {
            window.location.href = data.url; // Redirect to Stripe Customer Portal
          } else {
            console.error('Failed to get Stripe Customer Portal URL:', data.error);
            // Optionally show an error message to the user
          }
        } else {
          console.error("User ID not available for customer portal.");
          router.push("/auth/login");
        }
      } catch (error) {
        console.error("Error creating customer portal session:", error);
      }
    } else {
      setShowUpgradePopup(true);
    }
  };

  // Function to handle the upgrade button click from the popup
  const handleUpgradeNowClick = async () => {
    setShowUpgradePopup(false); // Close the popup immediately

    try {
      const currentUser = await supabase.auth.getUser();
      const userId = currentUser.data?.user?.id;
      const userEmail = currentUser.data?.user?.email;

      if (userId && userEmail) {
        // ✅ NEW: Directly await stripePromise here to ensure Stripe object is ready
        const stripe = await stripePromise;
        if (!stripe) {
            console.error("Stripe.js failed to load. Cannot proceed with checkout.");
            alert("Payment service is not ready. Please try again in a moment.");
            return; // Exit if Stripe is not loaded
        }

        const response = await fetch(`${API_URL}/create-checkout-session`, { // ✅ This is the critical line: make sure API_URL is used
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: userId, userEmail: userEmail }),
          credentials: "include",
        });
        const data = await response.json();
        
        // ✅ NEW: Add logging for debugging
        console.log("Stripe API Response Data (Checkout Session):", data);

        if (response.ok && data.sessionId) {
          console.log("Received sessionId:", data.sessionId);
          
          // ✅ MODIFIED: Use the 'stripe' object directly obtained above
          console.log("Redirecting to Stripe Checkout with sessionId:", data.sessionId);
          stripe.redirectToCheckout({ sessionId: data.sessionId });
        } else {
          console.error('Failed to get Stripe Checkout Session ID:', data.error || data.message || 'Unknown error');
          alert("Failed to start subscription. Please try again later."); // User-friendly alert
        }
      } else {
        console.error("User ID or Email not available for checkout session.");
        router.push("/auth/login"); // Redirect to login
      }
    } catch (error) {
      console.error("Error creating Stripe checkout session:", error);
      alert("Failed to start subscription. Please try again later."); // User-friendly alert
    }
  };

  return (
    <nav className="fixed top-0 w-full backdrop-blur-md z-50" style={{
      backgroundColor:
        theme === "dark"
          ? "rgba(17,24,39,0.75)"
          : "rgba(255,255,255,0.75)",
    }}>
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-xl font-bold">
          Dashboard
        </motion.div>
        <div className="flex items-center space-x-4">
            {/* Premium Icon and Countdown */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={handlePremiumClick}
            className={`relative flex flex-col items-center justify-center p-2 rounded-full transition-colors group text-white ${
              isSubscribed
                ? "bg-purple-600 hover:bg-purple-700"
                : "bg-emerald-500 hover:bg-emerald-600"
            }`}
            title={getPremiumTooltip()}
          >
            {isTrialing && daysLeft !== null && daysLeft > 0 && (
              <motion.span
                key={daysLeft}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute -top-6 text-xs font-bold bg-yellow-400 text-gray-900 rounded-full px-2 py-0.5 whitespace-nowrap"
              >
                {daysLeft} day{daysLeft !== 1 ? 's' : ''} left
              </motion.span>
            )}

            <Zap size={20} className="text-white" />

            {(!isSubscribed && !isTrialing) || isTrialEnded ? ( // Show "New" badge if not subscribed OR if trial has ended
              <span className="absolute top-0 right-0 -mt-2 -mr-1 px-8 py-0.5 text-xs font-semibold rounded-full bg-red-500 text-white group-hover:scale-110 transition-transform">
                Premium
              </span>
            ) : null}
            
             <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-3 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
              {getPremiumTooltip()}
            </div>
          </motion.button>
          {/* Theme toggle */}
          <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
            {theme === "dark" ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-gray-700" />}
          </button>

          {/* Home */}
          <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700" onClick={() => router.push("/dashboard")}>
            <Home size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
          </motion.button>


          {/* Cart Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={toggleCart}
            animate={cartBounce ? { boxShadow: "0 0 10px 2px #22c55e" } : { boxShadow: "none" }}
            transition={{ duration: 0.6 }}
            className={`relative flex items-center p-2 rounded-full transition-colors ${
              cartCount > 0
                ? "bg-green-500 hover:bg-green-600 text-white"
                : "hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            <ShoppingCart size={20} className={cartCount > 0 ? "text-white" : theme === "dark" ? "text-gray-300" : "text-gray-700"} />
            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="ml-1 text-sm"
              >
                {cartCount}
              </motion.span>
            )}
          </motion.button>

          {/* Settings */}
          <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700" onClick={() => router.push("/profile")}>
            <Settings size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
          </motion.button>

          {/* Sign Out */}
          <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-700" onClick={handleSignOut} title="Sign Out">
            <LogOut size={20} className={theme === "dark" ? "text-red-400" : "text-red-600"} />
          </motion.button>
        </div>
      </div>

      {/* Render the Upgrade Popup */}
      <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeNowClick}
        isTrialEnded={isTrialEnded}
      />
    </nav>
  );
}
