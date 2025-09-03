// components/Header.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import {
  Settings, Home, Sun, Moon, LogOut, ShoppingCart, Zap,
  LayoutGrid, ShoppingBasket, CookingPot, Award, BarChart2,
  ListChecks, Salad, Backpack, User
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import moment from "moment";
import UpgradePopup from './UpgradePopup';
import { loadStripe } from "@stripe/stripe-js";
import { API_URL } from '@/lib/config';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { MessageSquare } from 'lucide-react';
import { useChat } from "@/contexts/ChatContext";
import { Browser } from '@capacitor/browser';


const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = STRIPE_PUBLISHABLE_KEY
  ? loadStripe(STRIPE_PUBLISHABLE_KEY)
  : Promise.resolve(null);

interface NavBarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  subscriptionStatus: string | null;
  trialEndsAt: string | null;
}

export default function NavBar({ theme, toggleTheme, subscriptionStatus, trialEndsAt }: NavBarProps) {
  console.log("Header component received subscriptionStatus:", subscriptionStatus);

  const router = useRouter();
  const pathname = usePathname();
  const { toggleCart, selectedItems, currentSessionSavings } = useCart(); // MODIFIED
  const isMobileApp = useIsMobileApp();
  const cartCount = Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0);
  const [cartBounce, setCartBounce] = React.useState(false);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [listCount, setListCount] = useState(0);
  const { toggleChat } = useChat();
  const [isRedirecting, setIsRedirecting] = useState(false);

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
    
    // Fetch the count when the component mounts and on login/logout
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
  // If the user has an active subscription, show "Premium User"
  if (isSubscribed) {
    return "Premium User";
  }
  

  // For everyone else (trial ended or never subscribed), show "Go Premium!"
  return "Go Premium!";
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
    // (Implementation unchanged)
  };

const handleUpgradeNowClick = async () => {
    setShowUpgradePopup(false);
    setIsRedirecting(true);

    try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
            throw new Error("User not authenticated. Please log in again.");
        }
        
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
        };

        const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/create-checkout-session`, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({}), 
        });

        const data = await response.json();
      
        if (response.ok && data.url) {
            // 2. Check if the app is running on a native mobile platform
            if (Capacitor.isNativePlatform()) {
                // Mobile-specific logic
                await Browser.open({ url: data.url });
            } else {
                // Web-specific logic for desktop browsers
                window.location.href = data.url;
            }
            setIsRedirecting(false);

        } else {
            throw new Error(data.error || 'Failed to create a checkout session.');
        }
    } catch (error: any) {
        console.error("Error creating Stripe checkout session:", error);
        alert(`Failed to start subscription: ${error.message}`);
        setIsRedirecting(false);
    }
};

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
    { href: "/smart_groceries", label: "Grocery Hub", icon: ShoppingBasket },
    { href: "/nutrition_dashboard", label: "Prep", icon: CookingPot },
    { href: "/rewards", label: "Rewards", icon: Award },
    { href: "/profile", label: "Profile", icon: User },
    { href: "/journeypage", label: "Insights", icon: BarChart2 },
  ];

  // 2. Create a new array for mobile navigation
const mobileNavItems = [
  { href: "/smart_groceries", label: "Groceries", icon: ShoppingBasket },
  { href: "/nutrition_dashboard", label: "Prep & Plate", icon: Award },
   { href: "/cookbook", label: "Cookbook", icon: Salad },
  { href: "/shopping-lists", label: "My Lists", icon: ListChecks },
  { href: "/rewards", label: "Rewards", icon: ListChecks },


];
  return (
    <>
      <nav className="fixed top-0 w-full backdrop-blur-md z-40" style={{
        backgroundColor: theme === "dark" ? "rgba(17,24,39,0.75)" : "rgba(255,255,255,0.75)",
      }}>
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="hidden lg:block text-xl font-bold"
          >
            Dashboard
          </motion.div>

          <div className="lg:hidden flex-grow"></div>

          <div className="flex items-center space-x-2 sm:space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={handlePremiumClick}
                // FIX: Simplified class names to always account for text
                className={`relative flex items-center justify-center p-2 px-3 transition-colors group rounded-full ${
                  isSubscribed 
                  ? "bg-purple-600 hover:bg-purple-700" // Style for active subscribers
                  : "bg-emerald-500 hover:bg-emerald-600" // Style for trialing or inactive
                }`}
                title={getPremiumTooltip()}
              >
                {/* This "days left" badge logic remains correct and unchanged */}
                {isTrialing && daysLeft !== null && daysLeft > 0 && (
                    <motion.span
                    key={daysLeft}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="absolute top-7 text-xs font-bold bg-yellow-400 text-gray-900 rounded-full px-2 py-0.5 whitespace-nowrap"
                    >
                    {daysLeft} day{daysLeft !== 1 ? 's' : ''} left
                    </motion.span>
                )}

                <Zap size={20} className="text-white flex-shrink-0" />
                
                {/* FIX: Replaced the text logic to match your new requirements */}
                <span className="ml-1.5 text-sm font-bold text-white whitespace-nowrap">
                  {isSubscribed ? "Premium User" : "Go Premium"}
                </span>

                {/* The tooltip can remain for hover information */}
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-3 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
                  {getPremiumTooltip()}
                </div>
              </motion.button>
            {/* --- Desktop-Only Icons --- */}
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
            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={toggleCart}
              animate={cartBounce ? { boxShadow: "0 0 10px 2px #22c55e" } : { boxShadow: "none" }}
              transition={{ duration: 0.6 }}
              className={`relative flex items-center p-2 rounded-full transition-colors ${
                cartCount > 0 ? "bg-green-500 hover:bg-green-600 text-white" : "hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {isMobileApp ? (
                <ListChecks size={20} className={cartCount > 0 ? "text-white" : theme === "dark" ? "text-gray-300" : "text-gray-700"} />
              ) : (
                <ShoppingCart size={20} className={cartCount > 0 ? "text-white" : theme === "dark" ? "text-gray-300" : "text-gray-700"} />
              )}
              {cartCount > 0 && (
                <motion.span key={cartCount} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.3 }} className="ml-1 text-sm">
                  {cartCount}
                </motion.span>
              )}
              
              {/* NEW: Display current session savings next to cart count on mobile */}
              {isMobileApp && currentSessionSavings > 0 && (
                <motion.span
                  key={`savings-${currentSessionSavings}`}
                  initial={{ x: 10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="absolute -bottom-2 -left-2 bg-yellow-400 text-yellow-900 text-[0.6rem] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap shadow"
                >
                  Save ${currentSessionSavings.toFixed(2)}
                </motion.span>
              )}
            </motion.button>


            <div className="flex items-center">
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-700 mr-2"
                onClick={handleSignOut}
                title="Sign Out"
                style={{ marginLeft: '-2px' }} // Move more to the left
              >
                <LogOut size={20} className={theme === "dark" ? "text-red-400" : "text-red-600"} />
              </motion.button>
            </div>

                      
          </div>
        </div>
        </nav>
      {/* --- 3. Update the Mobile Navigation Bar --- */}
      <nav className="lg:hidden fixed bottom-0 w-full border-t z-40"
        style={{
          backgroundColor: theme === 'dark' ? 'rgb(17, 24, 39)' : 'rgb(255, 255, 255)',
          borderColor: theme === 'dark' ? 'rgb(55, 65, 81)' : 'rgb(229, 231, 235)',
        }}
      >
        <div className="flex justify-start items-center h-16">
          {mobileNavItems.map((item) => {
        const isActive = pathname === item.href;
        const handleClick = item.action ? item.action : () => router.push(item.href);

        const isListsIcon = item.href === '/shopping-lists';
        return (
          <button
            key={item.label}
            onClick={handleClick}
            className={`relative flex flex-col items-center justify-center w-full h-full transition-colors ${
          isActive
            ? 'text-emerald-500'
            : (theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-black')
            }`}
            style={{ maxWidth: '64px', flex: '0 0 64px' }} // Make each icon fixed width
          >
            <item.icon size={24} strokeWidth={isActive ? 2.5 : 2} />
            <span className="text-xs font-medium mt-1">{item.label}</span>
            
            {/* Add the badge to the "My Lists" icon */}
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


      <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeNowClick}
        isTrialEnded={isTrialEnded}
        isRedirecting={isRedirecting}
      />
    </>
  );
}