// components/NavBar.tsx
"use client";

import React, { useState, useEffect } from "react"; // Added useState, useEffect
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import { Bell, Settings, Home, Sun, Moon, LogOut, ShoppingCart, Zap } from "lucide-react"; // Added Zap icon
import { useCart } from "@/contexts/CartContext";
import moment from "moment"; // Import moment for date calculations

interface NavBarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  // --- NEW PROPS FOR SUBSCRIPTION STATUS ---
  subscriptionStatus: string | null; // e.g., 'trialing', 'active', 'canceled'
  trialEndsAt: string | null; // ISO string date
  // -----------------------------------------
}

export default function NavBar({ theme, toggleTheme, subscriptionStatus, trialEndsAt }: NavBarProps) {
  const router = useRouter();
  const { cartOpen, toggleCart, selectedItems } = useCart();

  const cartCount = Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0);
  const [cartBounce, setCartBounce] = React.useState(false);

  // State for trial days left
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  React.useEffect(() => {
    if (cartCount > 0) {
      setCartBounce(true);
      const timeout = setTimeout(() => setCartBounce(false), 500);
      return () => clearTimeout(timeout);
    }
  }, [cartCount]);

  // --- NEW useEffect for Trial Countdown ---
  useEffect(() => {
    if (subscriptionStatus === 'trialing' && trialEndsAt) {
      const trialEndDate = moment(trialEndsAt);
      const now = moment();
      const diffDays = trialEndDate.diff(now, 'days');
      setDaysLeft(diffDays >= 0 ? diffDays : 0); // Ensure it's not negative
    } else {
      setDaysLeft(null); // Reset if not trialing
    }
  }, [subscriptionStatus, trialEndsAt]);
  // -----------------------------------------

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Sign out failed:", error.message);
    } else {
      router.replace("/auth/login");
    }
  };

  const isSubscribed = subscriptionStatus === 'active' || subscriptionStatus === 'trialing';

  // Determine tooltip message for premium icon
  const getPremiumTooltip = () => {
    if (subscriptionStatus === 'trialing' && daysLeft !== null) {
      if (daysLeft > 0) {
        return `Trial ends in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}!`;
      } else {
        return "Trial ended. Subscribe now!";
      }
    } else if (subscriptionStatus === 'active') {
      return "Premium Member";
    } else {
      return "Go Premium - 1 Month Free Trial!";
    }
  };

  const handlePremiumClick = () => {
    // If not subscribed, navigate to dashboard or specific upgrade section
    if (!isSubscribed) {
      router.push("/dashboard"); // or a specific '/upgrade' page if you create one
      // You could also scroll to the premium section on the dashboard
    } else {
      router.push("/dashboard"); // Or a page to manage subscription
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
            className={`relative flex items-center p-2 rounded-full transition-colors group ${
              isSubscribed
                ? "bg-purple-600 hover:bg-purple-700 text-white" // Premium color
                : "bg-emerald-500 hover:bg-emerald-600 text-white" // Call to action color
            }`}
            title={getPremiumTooltip()} // Tooltip on hover
          >
            <Zap size={20} className="text-white" /> {/* Zap icon for premium */}
            {!isSubscribed && ( // Show "New" badge if not subscribed
              <span className="absolute top-0 right-0 -mt-1 -mr-1 px-1.5 py-0.5 text-xs font-semibold rounded-full bg-red-500 text-white group-hover:scale-110 transition-transform">
                New
              </span>
            )}
            {subscriptionStatus === 'trialing' && daysLeft !== null && daysLeft > 0 && (
              <motion.span
                key={daysLeft}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="ml-1 text-sm font-semibold"
              >
                {daysLeft}d
              </motion.span>
            )}
             {/* Tooltip for desktop hover */}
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
    </nav>
  );
}