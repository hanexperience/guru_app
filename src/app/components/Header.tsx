"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import { useIAP } from '@/contexts/IAPContext';
import {
  Settings, Home, Sun, Moon, LogOut, ShoppingCart, Zap,
  LayoutGrid, ShoppingBasket, CookingPot, Award, BarChart2,
  ListChecks, Salad, Backpack, User, BookOpenText, Crown,
  Megaphone, Users, Heart, BookOpen, Search, TrendingUp, Sparkles,
  ArrowRightLeft
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import moment from "moment";
import UpgradePopup from './UpgradePopup';
import { loadStripe } from "@stripe/stripe-js";
import { API_URL } from '@/lib/config';
import { usePlatformDetection } from "@/hooks/usePlatformDetection";
import { useChat } from "@/contexts/ChatContext";
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core'; 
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

export default function NavBar({ theme, toggleTheme, subscriptionStatus, trialEndsAt, title }: NavBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toggleCart, selectedItems, currentSessionSavings } = useCart();
  const { isIOS, isAndroid, isDesktop } = usePlatformDetection();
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

  // --- NEW LOGIC: Determine current "Main Section" ---
  const isCookSection = pathname.startsWith('/cookbook');
  const isSaveSection = pathname.startsWith('/smart_groceries');
  
  // Default to 'Save' if on home/dashboard, or specific logic
  const currentSection = isCookSection ? 'cook' : 'save';
  
  // For Save Section, we check the URL param to see which tab is active
  const currentSaveView = searchParams.get('view') || 'predicted'; 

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
      setShowUpgradePopup(true);
    };
    window.addEventListener('openUpgradePopup', handleOpenPopup);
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
            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) {
                localStorage.removeItem('isCheckingPayment');
                throw new Error("Purchase was cancelled or failed.");
            }
            setIsShowingCheckoutLoader(false);
            setIsRedirecting(false);

        } else if (isAndroid) {
            const returnUrl = `https://enjoycovered.com/payment-return`;
            let pageLoadedListener: any = null;
            let finishedListener: any = null;
            const cleanupListeners = () => {
                if (pageLoadedListener) pageLoadedListener.remove();
                if (finishedListener) finishedListener.remove();
            };
            
            pageLoadedListener = await Browser.addListener('browserPageLoaded', (info) => {
                if (info.url.startsWith(returnUrl)) {
                    cleanupListeners(); 
                    const url = new URL(info.url);
                    if (url.searchParams.get('session_id')) { 
                        toast.success('Purchase successful! Verifying...');
                        localStorage.setItem('isCheckingPayment', 'true');
                    } else {
                        toast.error('Purchase was cancelled.');
                        localStorage.removeItem('isCheckingPayment');
                    }
                    Browser.close();
                }
            });

            finishedListener = await Browser.addListener('browserFinished', () => {
                cleanupListeners();
                localStorage.removeItem('isCheckingPayment');
               setIsShowingCheckoutLoader(false);
                setIsRedirecting(false);
            });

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
                await Browser.open({ url: data.url });
            } else {
               cleanupListeners();
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        
        } else {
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

  // --- DYNAMIC NAV ITEMS ---
  
  // Definition for Cook Section Items
  const cookNavItems = [
    { href: "/cookbook", label: "Cookbooks", icon: BookOpen },
    { href: "/cookbook/community", label: "Discover", icon: Users },
    { href: "/cookbook/following", label: "Following", icon: Heart },
  ];

  // Definition for Save Section Items (Uses Query Params for internal state)
  const saveNavItems = [
    { href: "/smart_groceries?view=browse", view: "browse", label: "Browse", icon: Search },
    { href: "/smart_groceries?view=compare", view: "compare", label: "Compare", icon: BarChart2 },
    { href: "/smart_groceries?view=predicted", view: "predicted", label: "For You", icon: TrendingUp },
  ];

  // Determine which set to show based on current section
  const activeNavItems = isCookSection ? cookNavItems : saveNavItems;

  // Determine the "Switch" button logic
  const switchButton = isCookSection 
    ? { href: "/smart_groceries", label: "Save", icon: ShoppingBasket, colorClass: "text-emerald-500" }
    : { href: "/cookbook", label: "Cook", icon: CookingPot, colorClass: "text-orange-500" };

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
          // Dynamic Gradient based on section
          background: isCookSection 
            ? 'linear-gradient(to right, rgba(251, 146, 60, 0.6), rgba(239, 68, 68, 0.6))' // Orange/Red for Cook
            : 'linear-gradient(to right, rgba(16, 185, 129, 0.6), rgba(59, 130, 246, 0.6))', // Green/Blue for Save
          borderBottom: `1px solid rgba(255, 255, 255, 0.1)`
        }}>
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="hidden lg:block text-xl font-bold"
            style={{ color: '#fff', textShadow: '0px 1px 2px rgba(0,0,0,0.2)' }}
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
                  : "bg-white/20 hover:bg-white/30 backdrop-blur-md"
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

      {/* --- NEW DYNAMIC MOBILE BOTTOM BAR --- */}
      <nav className="lg:hidden fixed bottom-0 w-full border-t z-40 safe-area-padding-bottom"
        style={{
          backgroundColor: theme === 'dark' ? 'rgb(17, 24, 39)' : 'rgb(255, 255, 255)',
          borderColor: theme === 'dark' ? 'rgb(55, 65, 81)' : 'rgb(229, 231, 235)',
        }}
      >
        <div className="flex h-16">
          {/* LEFT SECTION: Children Tabs (75% width) */}
          <div className="flex-grow flex justify-around items-center border-r border-gray-200 dark:border-gray-700 pr-1">
             {activeNavItems.map((item: any) => {
                // Check active state: 
                // For Cook: precise path match
                // For Save: check query param 'view'
                let isActive = false;
                if (isCookSection) {
                    isActive = pathname === item.href;
                } else if (isSaveSection) {
                    isActive = currentSaveView === item.view;
                }

                const isDisabled = !isSubscriptionActive && item.view !== 'browse'; // Example restriction if needed

                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      if (isDisabled && isSaveSection && item.view !== 'browse') { 
                           // Relaxed restriction logic for nav, keeping specific checks for buttons
                      }
                      // Navigation Logic
                      router.push(item.href);
                    }}
                    className={`relative flex flex-col items-center justify-center w-full h-full transition-colors ${
                      isActive
                        ? (isCookSection ? 'text-orange-500' : 'text-emerald-500')
                        : (theme === 'dark' ? 'text-gray-400' : 'text-gray-600')
                    } ${
                      theme === 'dark' ? 'hover:text-white' : 'hover:text-black'
                    }`}
                  >
                    <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                    <span className="text-[0.65rem] font-medium mt-1">{item.label}</span>
                  </button>
                );
             })}
          </div>

          {/* RIGHT SECTION: Switch Main Section (25% width) */}
          <div className="w-1/4 flex items-center justify-center bg-gray-50/50 dark:bg-gray-800/50">
              <button
                onClick={() => router.push(switchButton.href)}
                className={`flex flex-col items-center justify-center w-full h-full ${switchButton.colorClass} font-bold`}
              >
                 <div className={`p-2 rounded-full ${isCookSection ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-orange-100 dark:bg-orange-900/30'}`}>
                    <switchButton.icon size={20} />
                 </div>
                 <span className="text-[0.65rem] mt-1">{switchButton.label}</span>
                 <ArrowRightLeft size={10} className="mt-0.5 opacity-50" />
              </button>
          </div>
        </div>
      </nav>
      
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