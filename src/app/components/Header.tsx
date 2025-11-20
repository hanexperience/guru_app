"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import { useIAP } from '@/contexts/IAPContext';
import {
  Home, Sun, Moon, LogOut, ShoppingCart, Zap,
  ListChecks, Backpack, User, Crown,
  Users, Heart, BookOpen, ShoppingBasket,
  Search, BarChart2, TrendingUp, CookingPot, ArrowRightLeft
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import moment from "moment";
import UpgradePopup from './UpgradePopup';
import { loadStripe } from "@stripe/stripe-js";
import { API_URL } from '@/lib/config';
import { usePlatformDetection } from "@/hooks/usePlatformDetection";
import { useChat } from "@/contexts/ChatContext";
import { Browser } from '@capacitor/browser';
import toast from 'react-hot-toast';
import FeedbackPopup from './FeedbackPopup';
import { purchasePremium, restorePurchases } from "@/services/iapService";
import CustomLoader from '../components/CustomLoader'; 

interface NavBarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  subscriptionStatus: string | null;
  trialEndsAt: string | null;
  title: string;
}

const MobileNavBar = ({ 
  theme, 
  listCount, 
  isSubscriptionActive 
}: { 
  theme: "light" | "dark"; 
  listCount: number; 
  isSubscriptionActive: boolean; 
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams(); // <--- Required to highlight active tab correctly
  
  // Determine active main section
  const isCookSection = pathname.startsWith('/cookbook');
  const isSaveSection = pathname.startsWith('/smart_groceries') || pathname.startsWith('/shopping-lists');
  
  const [activeSection, setActiveSection] = useState<'cook' | 'save'>(isCookSection ? 'cook' : 'save');

  useEffect(() => {
    if (isCookSection) setActiveSection('cook');
    else if (isSaveSection) setActiveSection('save');
  }, [isCookSection, isSaveSection]);

  // Define items for each section
  const cookItems = [
    { href: "/cookbook", label: "Cookbooks", icon: BookOpen },
    { href: "/cookbook/community", label: "Discover", icon: Users },
    { href: "/cookbook/following", label: "Following", icon: Heart },
  ];

  // ⭐️ FIX 1: Updated hrefs to match what page.tsx expects (?view=...)
  // ⭐️ FIX 2: Changed 'for_you' to 'predicted' to match the page state
  const saveItems = [
    { href: "/smart_groceries?view=predicted", label: "For You", icon: TrendingUp }, 
    { href: "/smart_groceries?view=browse", label: "Browse", icon: Search },
    { href: "/smart_groceries?view=compare", label: "Compare", icon: BarChart2 },
  ];

  // Determine the "Switch" button logic
  const switchButton = isCookSection 
    ? { href: "/smart_groceries", label: "Save", icon: ShoppingBasket, colorClass: "text-emerald-500" }
    : { href: "/cookbook", label: "Cook", icon: CookingPot, colorClass: "text-orange-500" };

  const currentItems = activeSection === 'cook' ? cookItems : saveItems;
  
  // Distinct color themes for the bar
  const barBgColor = activeSection === 'cook' 
    ? (theme === 'dark' ? 'rgb(31, 41, 55)' : 'rgba(250, 245, 239, 1)') 
    : (theme === 'dark' ? 'rgb(17, 24, 39)' : 'rgb(236, 253, 245)'); 

  const activeColor = activeSection === 'cook' ? 'text-orange-500' : 'text-emerald-500';

  return (
    <nav className="lg:hidden fixed bottom-0 w-full border-t z-40 safe-area-padding-bottom transition-colors duration-300"
      style={{
        backgroundColor: barBgColor,
        borderColor: theme === 'dark' ? 'rgb(55, 65, 81)' : 'rgb(229, 231, 235)',
      }}
    >
      <div className="flex h-16 relative">
        {/* Left Side: Main Navigation Items */}
        <div className="flex-1 flex justify-around items-center px-2">
          <AnimatePresence mode="wait">
            <motion.div 
              key={activeSection}
              initial={{ x: activeSection === 'cook' ? -20 : 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: activeSection === 'cook' ? -20 : 20, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex w-full justify-around"
            >
              {currentItems.map((item) => {
                // ⭐️ FIX 3: Better Active State Logic
                let isActive = false;
                
                if (activeSection === 'cook') {
                    isActive = pathname === item.href;
                } else {
                    // For Save section, check query params
                    const currentView = searchParams.get('view');
                    const targetView = item.href.includes('view=') ? item.href.split('view=')[1] : null;
                    
                    if (currentView && targetView) {
                        isActive = currentView === targetView;
                    } else {
                        // Default to "For You" if no param exists and we are on the main page
                        isActive = item.label === "For You" && pathname === "/smart_groceries" && !currentView;
                    }
                }

                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      router.push(item.href);
                    }}
                    className={`flex flex-col items-center justify-center w-full h-full transition-colors ${
                      isActive
                        ? activeColor
                        : (theme === 'dark' ? 'text-gray-400' : 'text-gray-600')
                    }`}
                  >
                    <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                    <span className="text-[10px] font-medium mt-1">{item.label}</span>
                  </button>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Divider */}
        <div className="w-px bg-gray-300 dark:bg-gray-600 my-3"></div>

        {/* Right Side: Switcher Button */}
        <button
          onClick={() => router.push(switchButton.href)}
          className={`w-20 flex flex-col items-center justify-center h-full transition-colors ${
             theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-black/5'
          }`}
        >
           <div className="relative">
               {React.createElement(switchButton.icon, { 
                 size: 24, 
                 className: switchButton.colorClass 
               })}
               <div className={`absolute -top-1.5 -right-2 p-0.5 rounded-full border shadow-sm ${
                 theme === 'dark' 
                   ? 'bg-gray-800 border-gray-700 text-gray-300' 
                   : 'bg-white border-gray-200 text-gray-600'
               }`}>
                  <ArrowRightLeft size={10} />
               </div>
           </div>

           <span className={`text-xs font-bold mt-1 ${switchButton.colorClass}`}>
             {switchButton.label}
           </span>
        </button>
      </div>
    </nav>
  );
};

export default function NavBar({ theme, toggleTheme, subscriptionStatus, trialEndsAt, title }: NavBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toggleCart, selectedItems, currentSessionSavings } = useCart();
  const { isIOS, isAndroid } = usePlatformDetection();
  const isMobileApp = isIOS || isAndroid;
  const cartCount = Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0);
  const [cartBounce, setCartBounce] = React.useState(false);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [listCount, setListCount] = useState(0);
  const { toggleChat } = useChat();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [isShowingCheckoutLoader, setIsShowingCheckoutLoader] = useState(false);
  const [showFeedbackPopup, setShowFeedbackPopup] = useState(false);
  const { isIAPReady, isUserIdentified } = useIAP();
  const isSubscribed = subscriptionStatus === 'active';
  const isTrialing = subscriptionStatus === 'trialing';
  const isTrialEnded = isTrialing && daysLeft !== null && daysLeft <= 0;
  const isSubscriptionActive = isSubscribed || (isTrialing && !isTrialEnded);
  const isCookSection = pathname.startsWith('/cookbook');

  const getPremiumTooltip = () => {
    if (isSubscribed) {
      return "Premium User";
    }
    return "Go Premium!";
  };
  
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

  const getStripe = async () => {
      const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
      if (!STRIPE_PUBLISHABLE_KEY) {
        throw new Error("Stripe public key is not set.");
      }
      return await loadStripe(STRIPE_PUBLISHABLE_KEY);
    };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Sign out failed:", error.message);
    } else {
      router.replace("/auth/login");
    }
  };

useEffect(() => {
    const handleOpenPopup = () => {
      // This will work because setShowUpgradePopup *does* exist in this file
      setShowUpgradePopup(true);
    };
    
    // Add the listener
    window.addEventListener('openUpgradePopup', handleOpenPopup);
    
    // Return a cleanup function
    return () => {
      window.removeEventListener('openUpgradePopup', handleOpenPopup);
    };
  }, []);

  const handlePremiumClick = async () => {
      setShowUpgradePopup(true);
  };

const handleUpgradeNowClick = async () => {
    setIsShowingCheckoutLoader(true);
    setShowUpgradePopup(false);
    setIsRedirecting(true);

    try {
        if (isIOS) {
            // --- 1. NATIVE iOS FLOW (RevenueCat) ---
            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) {
                localStorage.removeItem('isCheckingPayment');
                throw new Error("Purchase was cancelled or failed.");
            }
            setIsShowingCheckoutLoader(false);
            setIsRedirecting(false);

        } else {
            // WEB FLOW
            const returnUrl = `https://enjoycovered.com/dashboard`;
            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
             if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
               method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: returnUrl }), 
            });
            
             const data = await response.json();
           if (response.ok && data.url) {
                window.location.href = data.url;
           } else {
                throw new Error(data.error || 'Failed to create a checkout session.');
         }
        }
    } catch (error: any) {
        localStorage.removeItem('isCheckingPayment');
        console.error("handleUpgradeClick Error:", error.message);
        if (!error.message.includes("cancelled")) {
          toast.error(`Failed to start subscription: ${error.message}`);
       }
        setIsShowingCheckoutLoader(false);
        setIsRedirecting(false);
    }
};

const handleRestorePurchases = async () => {
  if (!isIOS) return;
  setIsRedirecting(true);
  try {
    const success = await restorePurchases();
    if (success) {
      setShowUpgradePopup(false);
    }
  } catch (error: any) {
    console.error("Restore failed:", error);
    toast.error(error.message || "Failed to restore purchases.");
  } finally {
    setIsRedirecting(false);
  }
};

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
    
        <nav 
        className="fixed top-0 w-full backdrop-blur-md z-40 safe-area-padding-top"
        style={{
          background: isCookSection 
            ? 'linear-gradient(to right, rgba(251, 146, 60, 0.85), rgba(239, 68, 68, 0.85))' // Cook: Orange/Red
            : 'linear-gradient(to right, rgba(16, 185, 129, 0.85), rgba(59, 130, 246, 0.85))', // Save: Green/Blue
          borderBottom: `1px solid rgba(255, 255, 255, 0.1)`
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
              </motion.button>
                      <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={() => router.push("/dashboard")} title="Dashboard">
                          <Home size={20} className="text-white drop-shadow-sm" />
                      </motion.button>
         
              {!isMobileApp && (
                  <>
                      <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-white/20" title="Toggle theme">
                          {theme === "dark" ? <Sun size={20} className="text-yellow-300 drop-shadow-sm" /> : <Moon size={20} className="text-white drop-shadow-sm" />}
                      </button>

                      <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={() => router.push("/profile")} title="Profile">
                          <User size={20} className="text-white drop-shadow-sm" />
                      </motion.button>
                  </>
              )}

            {isMobileApp && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/20"
                onClick={() => router.push("/profile")}
              >
                <User size={20} className="text-white drop-shadow-sm" />
              </motion.button>
            )}
            {isMobileApp && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/20"
                onClick={() => router.push("/journeypage")}
              >
                <Backpack size={20} className="text-white drop-shadow-sm" />
              </motion.button>
            )}

            {isMobileApp && isCreator && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/20"
                onClick={() => router.push("/creator")}
                title="Creator Hub"
              >
                <Crown size={20} className="text-yellow-300 drop-shadow-sm" />
              </motion.button>
            )}

                        {isMobileApp && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/20"
                onClick={() => router.push("/shopping-lists")}
              >
                <ListChecks size={20} className="text-white drop-shadow-sm" />
              </motion.button>
            )}

            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={toggleCart}
              animate={cartBounce ? { y: -2 } : { y: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 15 }}
              className={`relative p-2 rounded-full transition-colors ${
                cartCount > 0 ? "bg-green-500 hover:bg-green-600 text-white" : "hover:bg-white/20"
              }`}
            >
              <ShoppingCart size={20} className="text-white drop-shadow-sm" />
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

            <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={handleSignOut} title="Sign Out">
              <LogOut size={20} className="text-white drop-shadow-sm" />
            </motion.button>
          </div>
        </div>
      </nav>

      {/* --- Use the new MobileNavBar --- */}
      <MobileNavBar 
        theme={theme} 
        listCount={listCount} 
        isSubscriptionActive={isSubscriptionActive} 
      />
      
      <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeNowClick}
        onRestoreClick={handleRestorePurchases}
        isTrialEnded={isTrialEnded}
        isRedirecting={isRedirecting}
        isIOS={isIOS}
        isIAPReady={isIAPReady}
        isUserIdentified={isUserIdentified}
        isPremiumUser={isSubscribed} 
      />

      <FeedbackPopup
        isOpen={showFeedbackPopup}
        onClose={() => setShowFeedbackPopup(false)}
      />
    </>
  );
}