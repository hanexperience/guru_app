"use client";

import React, { useState, useEffect, Suspense, useMemo, useTransition } from "react"; 
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import { useIAP } from '@/contexts/IAPContext';
import {
  Home, Sun, Moon, LogOut, ShoppingCart, Zap,
  ListChecks, Backpack, User, Crown,
  Users, Heart, BookOpen, ShoppingBasket,
  Search, BarChart2, TrendingUp, CookingPot, ArrowRightLeft, Calendar, ChefHat, List,
  LogIn // --- 🟢 ADDED: LogIn Icon
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import moment from "moment";
import UpgradePopup from './UpgradePopup';
import { loadStripe } from "@stripe/stripe-js";
import { API_URL } from '@/lib/config';
import { usePlatformDetection } from "@/hooks/usePlatformDetection";
import { useChat } from "@/contexts/ChatContext";
import toast from 'react-hot-toast';
import FeedbackPopup from './FeedbackPopup';
import { purchasePremium, restorePurchases } from "@/services/iapService";
import CustomLoader from '../components/CustomLoader'; 

// --- INTERFACES ---
interface NavBarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  subscriptionStatus: string | null;
  trialEndsAt: string | null;
  title: string;
}

// 1. HELPER FUNCTION
const checkIsCookSection = (path: string) => {
  return path.startsWith('/cookbook') || 
         path.startsWith('/user') || 
         path.startsWith('/recipe') || 
         path.startsWith('/creator'); 
};

// --- OPTIMIZED MOBILE NAV BAR ---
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
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  
  const isLeanMode = process.env.NEXT_PUBLIC_APP_MODE === 'lean';

  // 1. DETERMINE ACTIVE SECTIONS
  const isDashboard = pathname === '/' || pathname.startsWith('/nutrition_dashboard'); 
  const isRecipeSection = isLeanMode ? false : checkIsCookSection(pathname);
  
  // 2. DEFINE ITEM GROUPS
  const dashboardItems = [
    { href: "/nutrition_dashboard?view=plan", label: "Meal Plan", icon: Calendar, viewId: 'plan' },
    { href: "/nutrition_dashboard?view=shopping", label: "Shopping", icon: List, viewId: 'shopping' },
    { href: "/nutrition_dashboard?view=pantry", label: "Pantry", icon: ChefHat, viewId: 'pantry' },
  ];

  const recipeItems = [
    { href: "/cookbook", label: "Cookbooks", icon: BookOpen },
    { href: "/cookbook/community", label: "Discover", icon: Users },
    { href: "/cookbook/following", label: "Following", icon: Heart },
  ];

  const saveItems = [
    { href: "/smart_groceries?view=predicted", label: "For You", icon: TrendingUp }, 
    { href: "/smart_groceries?view=browse", label: "Browse", icon: Search },
    { href: "/smart_groceries?view=specials", label: "Specials", icon: BarChart2 },
    { href: "/smart_groceries?view=compare", label: "Compare", icon: BarChart2 },
  ];

  // 3. SELECT ITEMS BASED ON ACTIVE SECTION
  let currentItems;
  let activeSectionColor = 'text-emerald-500';
  let barBgColor = (theme === 'dark' ? 'rgb(17, 24, 39)' : 'rgb(236, 253, 245)'); 

  if (isDashboard) {
    currentItems = dashboardItems;
    activeSectionColor = 'text-orange-500';
    barBgColor = (theme === 'dark' ? 'rgb(31, 41, 55)' : 'rgba(250, 245, 239, 1)');
  } else if (isRecipeSection) {
    currentItems = recipeItems;
    activeSectionColor = 'text-orange-500';
    barBgColor = (theme === 'dark' ? 'rgb(31, 41, 55)' : 'rgba(250, 245, 239, 1)');
  } else {
    currentItems = saveItems;
  }
  
  const isCookContext = isDashboard || isRecipeSection;
  
  const switchButton = isCookContext
    ? { href: "/smart_groceries?view=browse", label: "Save", icon: ShoppingBasket, colorClass: "text-emerald-500" } 
    : { href: "/nutrition_dashboard", label: "Cook", icon: ChefHat, colorClass: "text-orange-500" };

  const handleNavigation = (href: string) => {
      startTransition(() => {
          router.push(href);
      });
  };

  return (
    <nav className="lg:hidden fixed bottom-0 w-full border-t z-40 safe-area-padding-bottom transition-colors duration-300"
      style={{
        backgroundColor: barBgColor,
        borderColor: theme === 'dark' ? 'rgb(55, 65, 81)' : 'rgb(229, 231, 235)',
      }}
    >
      <div className="flex h-16 relative">
        <div className="flex-1 flex justify-around items-center px-2">
          <div className="flex w-full justify-around">
              {currentItems.map((item) => {
                let isActive = false;
                
                if (isDashboard) {
                   const currentView = searchParams.get('view') || 'plan';
                   const targetView = (item as any).viewId;
                   isActive = currentView === targetView;
                } else if (isRecipeSection) {
                   if (item.href === '/cookbook/community') isActive = pathname.startsWith('/cookbook/community');
                   else if (item.href === '/cookbook/following') isActive = pathname.startsWith('/cookbook/following');
                   else isActive = pathname.startsWith('/cookbook') && !pathname.includes('community') && !pathname.includes('following');
                } else {
                   const currentView = searchParams.get('view');
                   const targetView = item.href.includes('view=') ? item.href.split('view=')[1] : null;
                   isActive = (currentView === targetView) || (item.label === "For You" && !currentView);
                }

                return (
                  <button
                    key={item.label}
                    onClick={() => handleNavigation(item.href)}
                    disabled={isPending}
                    className={`flex flex-col items-center justify-center w-full h-full transition-colors ${
                      isActive ? activeSectionColor : (theme === 'dark' ? 'text-gray-400' : 'text-gray-600')
                    } ${isPending ? 'opacity-70' : ''}`}
                  >
                    <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                    <span className="text-[10px] font-medium mt-1">{item.label}</span>
                  </button>
                );
              })}
            </div>
        </div>
        
        {!isLeanMode && (
          <>
            <div className="w-px bg-gray-300 dark:bg-gray-600 my-3"></div>
            <button
              onClick={() => handleNavigation(switchButton.href)}
              className={`w-20 flex flex-col items-center justify-center h-full transition-colors ${
                theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-black/5'
              }`}
            >
              <div className="relative">
                   {React.createElement(switchButton.icon, { size: 24, className: switchButton.colorClass })}
                   <div className={`absolute -top-1.5 -right-2 p-0.5 rounded-full border shadow-sm ${
                     theme === 'dark' ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-white border-gray-200 text-gray-600'
                   }`}>
                      <ArrowRightLeft size={10} />
                   </div>
               </div>
               <span className={`text-xs font-bold mt-1 ${switchButton.colorClass}`}>
                 {switchButton.label}
               </span>
            </button>
          </>
        )}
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
  
  const cartCount = useMemo(() => Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0), [selectedItems]);
  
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
  
  // --- 🟢 ADDED: Guest State ---
  const [isGuest, setIsGuest] = useState(false);

  const isLeanMode = process.env.NEXT_PUBLIC_APP_MODE === 'lean';
  
  const isCookSection = isLeanMode ? false : checkIsCookSection(pathname);
  
  const isSaveActive = pathname.startsWith('/smart_groceries');

  const isSubscribed = subscriptionStatus === 'active';
  const isTrialing = subscriptionStatus === 'trialing';
  const isTrialEnded = isTrialing && daysLeft !== null && daysLeft <= 0;
  const isSubscriptionActive = isSubscribed || (isTrialing && !isTrialEnded);

  const getPremiumTooltip = () => isSubscribed ? "Premium User" : "Go Premium!";
  
  // --- DATA FETCHING & LISTENERS ---
  useEffect(() => {
    const checkUserStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // --- 🟢 CHECK GUEST ---
      if (!user) {
          setIsGuest(true);
          setIsCreator(false);
          setListCount(0);
          return;
      }
      setIsGuest(false);
      // ---------------------

      const { data: creatorData } = await supabase.from('creators').select('is_verified').eq('user_id', user.id).maybeSingle();
      setIsCreator(creatorData?.is_verified || false);
      
      const { count } = await supabase.from('shopping_lists').select('id', { count: 'exact', head: true }).eq('user_id', user.id);
      if (count !== null) setListCount(count);
    };
    
    checkUserStatus();

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') checkUserStatus();
    });
    return () => { authListener.subscription.unsubscribe(); };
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
      if (!STRIPE_PUBLISHABLE_KEY) throw new Error("Stripe public key is not set.");
      return await loadStripe(STRIPE_PUBLISHABLE_KEY);
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Sign out failed:", error.message);
    else router.replace("/auth/login");
  };

  useEffect(() => {
    const handleOpenPopup = () => setShowUpgradePopup(true);
    window.addEventListener('openUpgradePopup', handleOpenPopup);
    return () => window.removeEventListener('openUpgradePopup', handleOpenPopup);
  }, []);

  const handlePremiumClick = async () => setShowUpgradePopup(true);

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
             if (response.ok && data.url) window.location.href = data.url;
             else throw new Error(data.error || 'Failed to create a checkout session.');
           }
      } catch (error: any) {
          localStorage.removeItem('isCheckingPayment');
          console.error("handleUpgradeClick Error:", error.message);
          if (!error.message.includes("cancelled")) toast.error(`Failed to start subscription: ${error.message}`);
          setIsShowingCheckoutLoader(false);
          setIsRedirecting(false);
      }
  };

  const handleRestorePurchases = async () => {
    if (!isIOS) return;
    setIsRedirecting(true);
    try {
      const success = await restorePurchases();
      if (success) setShowUpgradePopup(false);
    } catch (error: any) {
      console.error("Restore failed:", error);
      toast.error(error.message || "Failed to restore purchases.");
    } finally {
      setIsRedirecting(false);
    }
  };

  const NavFallback = () => (
      <nav className="lg:hidden fixed bottom-0 w-full border-t z-40 safe-area-padding-bottom"
      style={{
        backgroundColor: theme === 'dark' ? 'rgb(31, 41, 55)' : 'rgba(250, 245, 239, 1)',
        borderColor: theme === 'dark' ? 'rgb(55, 65, 81)' : 'rgb(229, 231, 235)',
      }}>
      <div className="flex h-16 relative">
        <div className="flex-1 flex justify-around items-center px-2">
           <div className="flex flex-col items-center justify-center w-full h-full text-gray-400"><BookOpen size={22} /><span className="text-[10px] font-medium mt-1">Cookbooks</span></div>
           <div className="flex flex-col items-center justify-center w-full h-full text-gray-400"><Users size={22} /><span className="text-[10px] font-medium mt-1">Discover</span></div>
           <div className="flex flex-col items-center justify-center w-full h-full text-gray-400"><Heart size={22} /><span className="text-[10px] font-medium mt-1">Following</span></div>
        </div>
        <div className="w-px bg-gray-300 dark:bg-gray-600 my-3"></div>
        <div className="w-20 flex flex-col items-center justify-center h-full">
           <CookingPot size={24} className="text-orange-500 opacity-50" />
        </div>
      </div>
    </nav>
  );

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
          <p className="mt-4 text-white font-semibold text-lg">Connecting to secure payment...</p>
        </motion.div>
      )}
    </AnimatePresence>
    
    {/* TOP NAVIGATION */}
    <nav className="fixed top-0 w-full backdrop-blur-md z-40 safe-area-padding-top"
        style={{
          background: isCookSection 
            ? 'linear-gradient(to right, rgba(251, 146, 60, 0.85), rgba(239, 68, 68, 0.85))' 
            : 'linear-gradient(to right, rgba(16, 185, 129, 0.85), rgba(59, 130, 246, 0.85))', 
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
                  isSubscribed ? "bg-purple-600 hover:bg-purple-700" : "bg-emerald-500 hover:bg-emerald-600"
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
              
              <motion.button 
                whileHover={{ scale: 1.05 }} 
                className="p-2 rounded-full hover:bg-white/20" 
                onClick={() => router.push("/dashboard")} 
                title="Dashboard"
              >
                  <Home size={20} className="text-white drop-shadow-sm" />
              </motion.button>
              
              <motion.button 
                whileHover={{ scale: 1.05 }} 
                className={`p-2 rounded-full transition-colors ${isSaveActive ? 'bg-white/20 shadow-inner' : 'hover:bg-white/20'}`} 
                onClick={() => router.push("/smart_groceries?view=browse")} 
                title="Save"
              >
                  <ShoppingBasket size={20} className={`${isSaveActive ? 'text-white' : 'text-white/90'} drop-shadow-sm`} />
              </motion.button>

              
              {!isMobileApp && (
                  <>
                      <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-white/20" title="Toggle theme">
                          {theme === "dark" ? <Sun size={20} className="text-yellow-300 drop-shadow-sm" /> : <Moon size={20} className="text-white drop-shadow-sm" />}
                      </button>
                      
                      {/* 🟢 HIDE PROFILE FOR GUESTS */}
                      {!isGuest && (
                        <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={() => router.push("/profile")} title="Profile">
                            <User size={20} className="text-white drop-shadow-sm" />
                        </motion.button>
                      )}
                  </>
              )}
            
            {/* 🟢 HIDE PROFILE FOR GUESTS ON MOBILE */}
            {isMobileApp && !isGuest && (
              <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={() => router.push("/profile")}>
                <User size={20} className="text-white drop-shadow-sm" />
              </motion.button>
            )}
            
            {/* 🟢 HIDE JOURNEY FOR GUESTS ON MOBILE */}
            {isMobileApp && !isGuest && (
              <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={() => router.push("/journeypage")}>
                <Backpack size={20} className="text-white drop-shadow-sm" />
              </motion.button>
            )}
            
            {isMobileApp && isCreator && !isLeanMode && !isGuest && (
              <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={() => router.push("/creator")} title="Creator Hub">
                <Crown size={20} className="text-yellow-300 drop-shadow-sm" />
              </motion.button>
            )}
            
            {/* 🟢 HIDE LISTS FOR GUESTS ON MOBILE */}
            {isMobileApp && !isGuest && (
              <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={() => router.push("/shopping-lists")}>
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
            
            {/* 🟢 GUEST LOGIC FOR LOGOUT/LOGIN */}
            {isGuest ? (
               <motion.button 
                  whileHover={{ scale: 1.05 }} 
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-full transition-colors" 
                  onClick={() => router.push("/auth/login")} 
                  title="Sign In"
               >
                  <LogIn size={16} className="text-white drop-shadow-sm" />
                  <span className="text-L font-bold text-white hidden sm:inline">Sign In/ Sign Up</span>
               </motion.button>
            ) : (
               <motion.button whileHover={{ scale: 1.05 }} className="p-2 rounded-full hover:bg-white/20" onClick={handleSignOut} title="Sign Out">
                  <LogOut size={20} className="text-white drop-shadow-sm" />
               </motion.button>
            )}

          </div>
        </div>
      </nav>

      {/* BOTTOM NAVIGATION (Wrapped in Suspense) */}
      <Suspense fallback={<NavFallback />}>
        <MobileNavBar theme={theme} listCount={listCount} isSubscriptionActive={isSubscriptionActive} />
      </Suspense>
      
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
      <FeedbackPopup isOpen={showFeedbackPopup} onClose={() => setShowFeedbackPopup(false)} />
    </>
  );
}