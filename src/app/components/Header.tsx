// components/Header.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import { useIAP } from '@/contexts/IAPContext';
import {
  Settings, Home, Sun, Moon, LogOut, ShoppingCart, Zap,
  LayoutGrid, ShoppingBasket, CookingPot, Award, BarChart2,
  ListChecks, Salad, Backpack, User, BookOpenText, Crown,
  Megaphone // ✅ ADDED: Import feedback icon
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import moment from "moment";
import UpgradePopup from './UpgradePopup';
import { loadStripe } from "@stripe/stripe-js";
import { API_URL } from '@/lib/config';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
// import { MessageSquare } from 'lucide-react'; // Already imported, just for reference
import { useChat } from "@/contexts/ChatContext";
import { Browser } from '@capacitor/browser';
import toast from 'react-hot-toast';
import FeedbackPopup from './FeedbackPopup'; // ✅ ADDED: Import the new popup
import { purchasePremium } from "@/services/iapService";
import CustomLoader from '../components/CustomLoader'; 


const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = STRIPE_PUBLISHABLE_KEY
  ? loadStripe(STRIPE_PUBLISHABLE_KEY)
  : Promise.resolve(null);

interface NavBarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  subscriptionStatus: string | null;
  trialEndsAt: string | null;
  title: string; // Add this line
}

export default function NavBar({ theme, toggleTheme, subscriptionStatus, trialEndsAt, title }: NavBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toggleCart, selectedItems, currentSessionSavings } = useCart();
  const isMobileApp = useIsMobileApp();
  const cartCount = Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0);
  const [cartBounce, setCartBounce] = React.useState(false);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [listCount, setListCount] = useState(0);
  const { toggleChat } = useChat();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [isShowingCheckoutLoader, setIsShowingCheckoutLoader] = useState(false); // ✅ ADD THIS
  const [showFeedbackPopup, setShowFeedbackPopup] = useState(false);
  const { isIAPReady } = useIAP();

  // ... (the rest of your useEffects and functions remain unchanged)
  useEffect(() => {
    const checkCreatorStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: creatorData, error } = await supabase
          .from('creators')
          .select('is_verified')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) {
          console.error("Header error fetching creator status:", error.message);
        }
        
        setIsCreator(creatorData?.is_verified || false);
      } else {
        setIsCreator(false);
      }
    };

    checkCreatorStatus();
    
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        checkCreatorStatus();
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);


  useEffect(() => {
    const fetchListCount = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { count, error } = await supabase
          .from('shopping_lists')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id);

        if (error) {
          console.error("Error fetching list count:", error);
        } else if (count !== null) {
          setListCount(count);
        }
      }
    };
    
    fetchListCount();
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
            fetchListCount();
        }
    });

    return () => {
        authListener.subscription.unsubscribe();
    };
  }, []);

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

  const getPremiumTooltip = () => {
    if (isSubscribed) {
      return "Premium User";
    }
    return "Go Premium!";
  };

  const handlePremiumClick = async () => {
      if (isSubscribed) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            const response = await fetch(`${API_URL}/create-customer-portal-session`, {
              method: 'POST',
              headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
               },
              body: JSON.stringify({ return_url: window.location.href }),
            });
            const data = await response.json();
            if (response.ok && data.url) {
              window.location.href = data.url;
            } else {
              toast.error(data.error || 'Failed to open billing page.');
            }
          }
        } catch (error) {
          toast.error('Could not connect to billing.');
        }
      } else {
        setShowUpgradePopup(true);
      }
  };

const handleUpgradeNowClick = async () => {

  setIsShowingCheckoutLoader(true); // ✅ Show loader immediately
    setShowUpgradePopup(false);
    setIsRedirecting(true);
  if (isMobileApp) {
    setIsRedirecting(true); // Shows a loading state in your UI
    try {
      // 1. Call the iapService to trigger the native Apple payment screen
      const receiptData = await purchasePremium();

      if (!receiptData) {
        // This case is handled if the user cancels or an error occurs in the service file.
        // We throw an error here to stop execution and go to the finally block.
        throw new Error("Purchase was cancelled or failed.");
      }

      // 2. Get the user's current session token for secure backend communication
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("User not authenticated.");
      }

      // 3. Send the receipt to your Supabase function for server-side validation
      const response = await fetch(`${API_URL}/verify-apple-receipt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ receipt_data: receiptData }),
      });

      const verificationData = await response.json();

      if (!response.ok) {
        // If the server function returns an error, display it
        throw new Error(verificationData.error || "Failed to verify receipt with the server.");
      }

      // 4. Success!
      toast.success("Subscription activated! Please restart the app to see all changes.");
      setShowUpgradePopup(false);
      // It's a good practice to also call a function here to refresh the user's subscription status from the database.

    } catch (error: any) {
      // The service file already shows toasts for user cancellation,
      // so we just log other potential errors here.
      console.error("handleUpgradeNowClick Error:", error.message);
    } finally {
      setIsRedirecting(false); // Hides the loading state
    }

  } else {
    // --- WEB & ANDROID FLOW (Stripe Checkout) ---
    // This is your original, unmodified Stripe logic.
    setShowUpgradePopup(false);
    setIsRedirecting(true); // Shows loading state

    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) {
        throw new Error("User not authenticated. Please log in again.");
      }

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      };

      const response = await fetch(`${API_URL}/create-checkout-session`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          // Pass the current page's URL to Stripe so it knows where to return the user
          returnUrl: window.location.href
        }),
      });

      const data = await response.json();

      if (response.ok && data.url) {
        // Redirect the user to the Stripe checkout page
        window.location.href = data.url;
      } else {
        throw new Error(data.error || 'Failed to create a checkout session.');
      }
    } catch (error: any) {
      toast.error(`Failed to start subscription: ${error.message}`);
      setIsRedirecting(false);
      setIsShowingCheckoutLoader(false); // Ensure loading state is turned off on error
    }
    // Note: setIsRedirecting(false) is not in a `finally` block here because
    // a successful redirect means the user leaves the page anyway.
  }
};
  const mobileNavItems = [
    { href: "/smart_groceries", label: "Groceries", icon: ShoppingBasket },
    { href: "/nutrition_dashboard", label: "Prep & Plate", icon: Salad },
    { href: "/cookbook", label: "Cookbook", icon: BookOpenText },
    { href: "/shopping-lists", label: "My Lists", icon: ListChecks },
  ];

  return (
    <>
    <AnimatePresence>
      {isShowingCheckoutLoader && (
        <motion.div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <CustomLoader size={64} />
          <p className="mt-4 text-white font-semibold text-lg">
            Connecting to secure payment...
          </p>
        </motion.div>
      )}
    </AnimatePresence>
    
      <nav className="fixed top-0 w-full backdrop-blur-md z-40 safe-area-padding" style={{
        backgroundColor: theme === "dark" ? "rgba(17,24,39,0.75)" : "rgba(255,255,255,0.75)",
        borderBottom: `1px solid ${theme === 'dark' ? 'rgba(55, 65, 81, 0.5)' : 'rgba(229, 231, 235, 0.75)'}`
      }}>
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="hidden lg:block text-xl font-bold"
            style={{ color: '#2bff88' }}
          >
            {title || 'Dashboard'}
          </motion.div>
          <div className="lg:hidden flex-grow"></div>

          <div className="flex items-center space-x-2 sm:space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={handlePremiumClick}
                className={`relative flex items-center justify-center p-2 px-3 transition-colors group rounded-full ${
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
                      className="absolute -top-2 -right-2 text-xs font-bold bg-yellow-400 text-gray-900 rounded-full px-1.5 py-0.5"
                    >
                      {daysLeft}
                    </motion.span>
                )}
                <Zap size={20} className="text-white flex-shrink-0" />
                <span className="hidden sm:inline ml-1.5 text-sm font-bold text-white whitespace-nowrap">
                  {isSubscribed ? "Premium" : "Go Premium"}
                </span>
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-3 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  {getPremiumTooltip()}
                </div>
              </motion.button>
                          {/* ✅ ADDED: Feedback button for all views */}
            <motion.button 
              whileHover={{ scale: 1.05 }} 
              className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700" 
              onClick={() => setShowFeedbackPopup(true)} 
              title="Submit Feedback"
            >
              <Megaphone size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
            </motion.button>

            {!isMobileApp && (
                <div className="hidden lg:flex items-center space-x-2 sm:space-x-4">
                    <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                        {theme === "dark" ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-gray-700" />}
                    </button>
                    <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700" onClick={() => router.push("/dashboard")}>
                        <Home size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
                    </motion.button>
                    <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700" onClick={() => router.push("/profile")}>
                        <User size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
                    </motion.button>
                </div>
            )}
            
            {isMobileApp && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={() => router.push("/dashboard")}
              >
                <Home size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
              </motion.button>
            )}
            {isMobileApp && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={() => router.push("/profile")}
              >
                <User size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
              </motion.button>
            )}
            {isMobileApp && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={() => router.push("/journeypage")}
              >
                <Backpack size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
              </motion.button>
            )}

            {isMobileApp && isCreator && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={() => router.push("/creator")}
                title="Creator Hub"
              >
                <Crown size={20} className={theme === "dark" ? "text-amber-300" : "text-amber-500"} />
              </motion.button>
            )}
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={toggleCart}
              animate={cartBounce ? { y: -2 } : { y: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 15 }}
              className={`relative p-2 rounded-full transition-colors ${
                cartCount > 0 ? "bg-green-500 hover:bg-green-600 text-white" : "hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              <ShoppingCart size={20} className={cartCount > 0 ? "text-white" : theme === "dark" ? "text-gray-300" : "text-gray-700"} />
              {cartCount > 0 && (
                <motion.span 
                  key={cartCount} 
                  initial={{ scale: 0 }} 
                  animate={{ scale: 1 }} 
                  className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full"
                >
                  {cartCount}
                </motion.span>
              )}
              {isMobileApp && currentSessionSavings > 0 && (
                <motion.span
                  key={`savings-${currentSessionSavings}`}
                  initial={{ x: 10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="absolute -bottom-2 -left-2 bg-yellow-400 text-yellow-900 text-[0.6rem] font-bold px-1.5 py-0.5 rounded-full shadow"
                >
                  Save ${currentSessionSavings.toFixed(2)}
                </motion.span>
              )}
            </motion.button>

            <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-700" onClick={handleSignOut} title="Sign Out">
              <LogOut size={20} className={theme === "dark" ? "text-red-400" : "text-red-600"} />
            </motion.button>
          </div>
        </div>
      </nav>

      {/* ... (your bottom nav bar remains unchanged) */}
      <nav className="lg:hidden fixed bottom-0 w-full border-t z-40 safe-area-padding"
        style={{
          backgroundColor: theme === 'dark' ? 'rgb(17, 24, 39)' : 'rgb(255, 255, 255)',
          borderColor: theme === 'dark' ? 'rgb(55, 65, 81)' : 'rgb(229, 231, 235)',
        }}
      >
        <div className="flex justify-around items-center h-16">
          {mobileNavItems.map((item) => {
            const isActive = pathname === item.href;
            const isListsIcon = item.href === '/shopping-lists';
            return (
              <button
                key={item.label}
                onClick={() => router.push(item.href)}
                className={`relative flex flex-col items-center justify-center w-full h-full transition-colors ${
                  isActive
                    ? 'text-emerald-500'
                    : (theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-black')
                }`}
              >
                <item.icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-xs font-medium mt-1">{item.label}</span>
                
                {isListsIcon && listCount > 0 && (
                  <motion.div
                    key={listCount}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="absolute top-2 right-4 flex items-center justify-center w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full"
                  >
                    {listCount}
                  </motion.div>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="lg:hidden fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] w-full flex justify-center items-center pointer-events-none">
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full pointer-events-auto shadow-md">
          We are currenlty in Beta
        </span>
      </div>

      <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeNowClick}
        isTrialEnded={isTrialEnded}
        isRedirecting={isRedirecting}
        isIAPReady={isIAPReady}
      />

      {/* ✅ ADDED: Render the feedback popup */}
      <FeedbackPopup
        isOpen={showFeedbackPopup}
        onClose={() => setShowFeedbackPopup(false)}
      />
    </>
  );
}