"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, usePathname } from "next/navigation";
import {
  Award, ShoppingBasket, CookingPot, Zap, ArrowRight, LayoutDashboard
} from "lucide-react";
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";
import NavBar from "../components/Header";
import PriceAlerts, { type PriceAlert } from "../components/PriceAlerts";
import { useCart } from "@/contexts/CartContext";
import StatsSection from "../components/dashboard/StatsSection";
import type { GroceryItem } from "@/components/types";
import SocialPromo from "../components/SocialPromo";
import useSupabaseSession from "@/lib/useSupabaseSession";
import { supabase } from "@/lib/supabaseClient";
import WrapUpCard from "../components/WrapUpCard";
import moment from "moment";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import GuidedTour, { type TourStep } from "../components/GuidedTour";
import MyCookbookCard from "../components/MyCookbookCard";
import { toast } from "react-hot-toast";
import { useUserData } from "@/contexts/UserDataContext";
import { API_URL } from '@/lib/config';
import { loadStripe } from "@stripe/stripe-js";
import CustomLoader from '../components/CustomLoader'; 
import { purchasePremium } from "@/services/iapService";
import { useIAP } from "@/contexts/IAPContext";
import { Browser } from '@capacitor/browser';
import SubscriptionInactive from "../components/SubscriptionInactive";
import Link from 'next/link'; // Added for Guest Links

const dashboardTourSteps: TourStep[] = [
   { emoji: "👋", title: "Welcome to Your Dashboard!", description: "This is a place where we summarise everything, give us a follow on socials!" },
];

export default function Dashboard() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const { isIAPReady, isUserIdentified } = useIAP();
  const {
    isLoading: isUserDataLoading,
    userNickname,
    onboardingComplete: initialOnboardingComplete,
    subscriptionStatus,
    trialEndsAt,
    theme,
    toggleTheme
  } = useUserData();

  // --- 🟢 NEW: GUEST LOGIC ---
  const isGuest = !sessionLoading && !userId;

  useEffect(() => {
    // Wait for both session and user data to stop loading
    if (sessionLoading || isUserDataLoading) {
      return; 
    }

    // --- 🟢 MODIFIED: Allow Guests ---
    // If not guest and no user, redirect. If guest, stay.
    if (!isGuest && !userId) {
      router.replace('/auth/login');
      return;
    }

    // If registered user is not onboarded
    if (userId && !initialOnboardingComplete) {
      router.replace('/grocery-onboarding');
    }
    
  }, [sessionLoading, isUserDataLoading, userId, initialOnboardingComplete, router, isGuest]);

  const [isSetupLoading, setIsSetupLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(initialOnboardingComplete);
  const [totalGroceryItems, setTotalGroceryItems] = useState(0);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [rewardPoints, setRewardPoints] = useState(null);
  const [loadingPoints, setLoadingPoints] = useState(true);
  const trialActivatedRef = useRef(false);
  const pathname = usePathname();
  const [experiences, setExperiences] = useState([]);
  const [showGuidedTour, setShowGuidedTour] = useState(false);
  const [hasSeenTour, setHasSeenTour] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [postOnboardingSkipped, setPostOnboardingSkipped] = useState(false);
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const [isCreator, setIsCreator] = useState(false);
  const [isRedirectingToCheckout, setIsRedirectingToCheckout] = useState(false); 
  const setupCompleted = onboardingComplete;
  const { allProductsForCart, selectedItems, handleQuantityChange, addDynamicProducts } = useCart();
  const isLeanMode = process.env.NEXT_PUBLIC_APP_MODE === 'lean';

  const loadDashboardData = useCallback(async () => {
    if (!userId || isGuest) return; // 🟢 Skip for guests
    setIsSetupLoading(true);
    try {
      const [userDataRes, invoicesRes, rewardsRes, groceryCountRes, experiencesRes] = await Promise.all([
        supabase.from("users").select("has_seen_tour, location, onboarding_complete, skipped_post_onboarding").eq("user_id", userId).single(),
        supabase.rpc('get_invoices_with_details', { p_user_id: userId }),
        supabase.from("rewards").select("*").eq("user_id", userId),
        supabase.from("grocery_items").select("id", { count: "exact", head: true }).eq("user_id", userId),
        supabase.from('experiences').select('*')
      ]);

      if (userDataRes.data) {
        setHasSeenTour(userDataRes.data.has_seen_tour || false);
        setUserLocation(userDataRes.data.location);
        setOnboardingComplete(userDataRes.data.onboarding_complete || false);
        setPostOnboardingSkipped(userDataRes.data.skipped_post_onboarding || false);
      }
      if (invoicesRes.data) { setTotalInvoices(invoicesRes.data.length); }
      if (rewardsRes.data) { setRewardPoints(rewardsRes.data.reduce((sum, r) => sum + r.points, 0)); }
      if (groceryCountRes.count !== null) { setTotalGroceryItems(groceryCountRes.count); }
      if (experiencesRes.data) { setExperiences(experiencesRes.data); }

    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoadingPoints(false);
      setIsSetupLoading(false);
    }
  }, [userId, isGuest]);


  const handleSetupSkipped = async () => {
    if (!userId) return;
    const toastId = "skipping-toast";
    toast.loading("Saving your preference...", { id: toastId });
    try {
      const { error } = await supabase
        .from('users')
        .update({ skipped_post_onboarding: true })
        .eq('user_id', userId);
      if (error) throw error;
      
      toast.success("Preference saved!", { id: toastId, duration: 2000 });
      
      await loadDashboardData();
    } catch (error: any) {
      toast.error(`Error: ${error.message}`, { id: toastId });
      console.error("Error skipping setup:", error);
    }
  };


  useEffect(() => {
    if (sessionLoading) return;
    
    // 🟢 Guest Check
    if (isGuest) {
        setIsSetupLoading(false);
        return;
    }

    if (!userId) {
      setIsSetupLoading(true);
      return;
    }
    loadDashboardData();
  }, [userId, sessionLoading, loadDashboardData, isGuest]);

 

  useEffect(() => {
    if (setupCompleted && !hasSeenTour && !isSetupLoading && !isGuest) {
        setShowGuidedTour(true);
    }
  }, [setupCompleted, hasSeenTour, isSetupLoading, isGuest]);

  const handleTourComplete = useCallback(async () => {
    setShowGuidedTour(false);
    setHasSeenTour(true);
    if (!userId) return;
    try {
      await supabase.from('users').update({ has_seen_tour: true }).eq('user_id', userId);
    } catch (error) {
      console.error('An error occurred while saving the tour completion status:', error);
    }
  }, [userId]);

useEffect(() => {
    if (isSetupLoading || !userId || !session?.user?.email || isGuest) return;
    
    const hasEverHadSubscription = subscriptionStatus !== null && subscriptionStatus !== undefined;

    if (setupCompleted && !hasEverHadSubscription && !trialActivatedRef.current) {
        trialActivatedRef.current = true;
        const activateTrial = async () => {
            try {
                const { data: { session: currentSession } } = await supabase.auth.getSession();
                if (!currentSession) throw new Error("User session not found.");
                await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/activate-free-trial`, {
                    method: "POST",
                    headers: { 'Authorization': `Bearer ${currentSession.access_token}` },
                });
            } catch (error) {
                console.error("Error activating free trial:", error);
            }
        };
        activateTrial();
    }
  }, [isSetupLoading, userId, session, setupCompleted, subscriptionStatus, isGuest]);

  useEffect(() => {
    const checkCreatorStatus = async () => {
      if (userId) {
        const { data } = await supabase
          .from('creators')
          .select('is_verified')
          .eq('user_id', userId)
          .single();
        setIsCreator(data?.is_verified || false);
      }
    };
    checkCreatorStatus();
  }, [userId]);

  useEffect(() => {
    const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
    const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
    setPageTitle(currentPage ? currentPage.label : 'Dashboard');
  }, [pathname, isCreator]);

  useEffect(() => {
    if (isMobileApp) {
      setExtensionInstalled(true);
      return;
    }
    function handleExtensionMessage(e) {
      if (e.source === window && e.data?.action === "extensionLoaded") {
        setExtensionInstalled(true);
      }
    }
    window.addEventListener("message", handleExtensionMessage);
    window.postMessage({ action: "pingExtension" }, "*");
    return () => window.removeEventListener("message", handleExtensionMessage);
  }, [isMobileApp]);

const getStripe = async () => {
    const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!STRIPE_PUBLISHABLE_KEY) {
      throw new Error("Stripe public key is not set.");
    }
    return await loadStripe(STRIPE_PUBLISHABLE_KEY);
  };

const handleSubscribe = () => {
    window.dispatchEvent(new Event('openUpgradePopup'));
  };

 
const handleManageSubscription = async () => {
    if (!userId) {
      toast.error("You must be logged in.");
      return;
    }

    const toastId = toast.loading("Checking subscription...");
    
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('subscription_provider')
      .eq('user_id', userId)
      .single();

    if (userError || !userData) {
      toast.error("Could not find your subscription data. Please try again.", { id: toastId });
      return;
    }

    const provider = userData.subscription_provider; 

    if (provider === 'apple') {
      toast.success("Opening App Store subscription settings...", { id: toastId });
      await Browser.open({ url: 'https://apps.apple.com/account/subscriptions' });
      
      } else if (provider === 'stripe') {
      toast.loading("Opening billing portal...", { id: toastId });
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("User not authenticated.");

        const returnUrl = `https://enjoycovered.com/dashboard`;

        const response = await fetch(`${API_URL}/create-customer-portal-session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
          body: JSON.stringify({ return_url: returnUrl }),
        });
        const data = await response.json();
        if (response.ok && data.url) {
          toast.dismiss(toastId);
          if (isMobileApp) {
            await Browser.open({ url: data.url });
          } else {
            window.location.href = data.url;
          }
        } else {
          throw new Error(data.error || 'Failed to open the billing page.');
        }
      } catch (error: any) {
        toast.error(error.message, { id: toastId });
      }
    } else {
      toast.error("No active subscription found to manage.", { id: toastId });
    }
  };


  const handleAlertsLoaded = useCallback((alerts) => {
      const newProducts = alerts.map(alert => {
        const priceNum = parseFloat(alert.price);
        return {
            id: alert.id,
            item_name: alert.product_name,
            price: priceNum,
            vendor: alert.vendor,
            image_url: alert.image_url,
            woolworths_product_id: alert.vendor === 'woolworths' ? alert.product_id : undefined,
            coles_product_id: alert.vendor === 'coles' ? alert.product_id : undefined,
            prices: {
                woolworths: alert.vendor === 'woolworths' ? [{ price: priceNum, source: 'woolworths' }] : [],
                coles: alert.vendor === 'coles' ? [{ price: priceNum, source: 'coles' }] : [],
            },
            category: 'Specials',
        };
    });
    if (newProducts.length > 0) addDynamicProducts(newProducts);
  }, [addDynamicProducts]);

const isTrialActive = () => {
    if (subscriptionStatus === 'trialing' && trialEndsAt) {
      return moment(trialEndsAt).isAfter(moment());
    }
    return false;
  };
  const isSubscriptionActive = subscriptionStatus === 'active' || isTrialActive();



  if (sessionLoading || isSetupLoading || isUserDataLoading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }


  return (
  <>
    <GuidedTour
      steps={dashboardTourSteps}
      isOpen={showGuidedTour}
      onClose={handleTourComplete}
      onComplete={handleTourComplete}
    />
    <AnimatePresence>
      {isRedirectingToCheckout && (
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
    <div className={`min-h-screen ${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>
      <NavBar
        theme={theme}
        toggleTheme={toggleTheme}
        subscriptionStatus={subscriptionStatus}
        trialEndsAt={trialEndsAt}
        title={pageTitle} 
      />
      <div className="flex h-screen">

        {!isLeanMode && (
           <div className="hidden lg:block"> 
              <Sidebar
                theme={theme}
                userName={userNickname}
                onboardingComplete={onboardingComplete}
                stats={{
                  totalItems: allProductsForCart.length,
                  totalPrice: 0,
                  predictedSavings: 0,
                }}
                subscriptionStatus={subscriptionStatus}
                trialEndsAt={trialEndsAt}
              />
            </div>
         )}  
        <main className="flex-1 overflow-y-auto main-content-padding">
          <AnimatePresence mode="wait">
        {/* 🟢 MODIFIED: Bypass this check if Guest */}
        {!isSubscriptionActive && !isGuest ? (
          <motion.div
            key="inactive"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-4xl mx-auto p-4 sm:p-6 h-full"
          >
            <SubscriptionInactive
              handleSubscribe={handleSubscribe}
              handleManageSubscription={handleManageSubscription}
              theme={theme}
            />
          </motion.div>
        ) : (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-5xl mx-auto p-4 sm:p-6"
          >
                {/* REVISED HEADER SECTION START */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
                  <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: "#2bff88" }}>
                    Welcome back, {isGuest ? "Guest" : (userNickname || "Explorer")}!
                  </h1>
                  
                  {/* Show "Go Premium" for Guests too */}
                  {!isSubscriptionActive || isGuest ? (
                    <motion.button onClick={handleSubscribe} className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white py-2 px-4 rounded-lg flex items-center justify-center shadow-md hover:shadow-lg transition-all duration-300">
                      <Zap size={18} className="mr-2" />
                      <span>Go Premium ( 2 weeks free trial!)</span>
                    </motion.button>
                  ) : (
                    <div className={`flex items-center justify-end sm:justify-start gap-2 px-3 py-1 rounded-md ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'}`}>
                      <Zap size={16} className={`hidden md:block ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
                      <span className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                        {isTrialActive() ? `Trial ends ${moment(trialEndsAt).format("MMM D")}` : "Premium"}
                      </span>
                      <motion.button
                        onClick={handleManageSubscription}
                        className="text-xs bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white px-2 py-1 rounded shadow"
                      >
                        Manage
                      </motion.button>
                    </div>
                  )}
                </div>
                {/* REVISED HEADER SECTION END */}
                
                {/* 🟢 MODIFIED: GUEST VIEW vs USER VIEW */}
{/* 🟢 MODIFIED: GUEST VIEW vs USER VIEW */}
                {isGuest ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-8">
                        {/* Guest Prompt Cards */}
                        <Link href="/nutrition_dashboard" className="block group">
                            <motion.div 
                                whileHover={{ scale: 1.02, y: -4 }}
                                transition={{ duration: 0.2 }}
                                className={`relative overflow-hidden p-8 rounded-2xl border-2 transition-all ${
                                    theme === 'dark' 
                                        ? 'bg-gradient-to-br from-orange-900/20 via-gray-800 to-gray-800 border-orange-700/50 hover:border-orange-500' 
                                        : 'bg-gradient-to-br from-orange-50 via-white to-white border-orange-200 hover:border-orange-400 hover:shadow-2xl'
                                }`}
                            >
                                {/* Decorative Background Pattern */}
                                <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
                                    <div className={`w-full h-full rounded-full ${theme === 'dark' ? 'bg-orange-400' : 'bg-orange-300'} blur-3xl`}></div>
                                </div>
                                
                                <div className="relative">
                                    <div className="flex items-start justify-between mb-6">
                                        <div className={`p-4 rounded-2xl shadow-lg ${
                                            theme === 'dark' 
                                                ? 'bg-gradient-to-br from-orange-500 to-orange-600' 
                                                : 'bg-gradient-to-br from-orange-400 to-orange-500'
                                        }`}>
                                            <CookingPot size={36} className="text-white" />
                                        </div>
                                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                                            theme === 'dark' 
                                                ? 'bg-orange-500/20 text-orange-300' 
                                                : 'bg-orange-100 text-orange-700'
                                        }`}>
                                            FREE
                                        </div>
                                    </div>
                                    
                                    <h3 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                                        Prep & Plate
                                    </h3>
                                    <p className={`text-sm mb-4 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                                        Plan delicious meals, track nutrition, and cook with AI-powered recipe suggestions
                                    </p>
                                    
                                    <div className="space-y-2 mb-6">
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                                            <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Meal planning tools</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                                            <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Nutrition tracking</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                                            <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>AI recipe assistant</span>
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center justify-between pt-4 border-t border-orange-200/20">
                                        <span className={`text-sm font-semibold ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'} group-hover:text-orange-500`}>
                                            Start Cooking
                                        </span>
                                        <ArrowRight size={20} className={`${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'} group-hover:translate-x-1 transition-transform`} />
                                    </div>
                                </div>
                            </motion.div>
                        </Link>

                        <Link href="/smart_groceries" className="block group">
                            <motion.div 
                                whileHover={{ scale: 1.02, y: -4 }}
                                transition={{ duration: 0.2 }}
                                className={`relative overflow-hidden p-8 rounded-2xl border-2 transition-all ${
                                    theme === 'dark' 
                                        ? 'bg-gradient-to-br from-blue-900/20 via-gray-800 to-gray-800 border-blue-700/50 hover:border-blue-500' 
                                        : 'bg-gradient-to-br from-blue-50 via-white to-white border-blue-200 hover:border-blue-400 hover:shadow-2xl'
                                }`}
                            >
                                {/* Decorative Background Pattern */}
                                <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
                                    <div className={`w-full h-full rounded-full ${theme === 'dark' ? 'bg-blue-400' : 'bg-blue-300'} blur-3xl`}></div>
                                </div>
                                
                                <div className="relative">
                                    <div className="flex items-start justify-between mb-6">
                                        <div className={`p-4 rounded-2xl shadow-lg ${
                                            theme === 'dark' 
                                                ? 'bg-gradient-to-br from-blue-500 to-blue-600' 
                                                : 'bg-gradient-to-br from-blue-400 to-blue-500'
                                        }`}>
                                            <ShoppingBasket size={36} className="text-white" />
                                        </div>
                                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                                            theme === 'dark' 
                                                ? 'bg-blue-500/20 text-blue-300' 
                                                : 'bg-blue-100 text-blue-700'
                                        }`}>
                                            FREE
                                        </div>
                                    </div>
                                    
                                    <h3 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                                        My Grocery Hub
                                    </h3>
                                    <p className={`text-sm mb-4 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                                        Compare prices, find deals, and save money on your weekly grocery shopping
                                    </p>
                                    
                                    <div className="space-y-2 mb-6">
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                            <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Price comparison</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                            <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Smart shopping lists</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                            <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Deal notifications</span>
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center justify-between pt-4 border-t border-blue-200/20">
                                        <span className={`text-sm font-semibold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'} group-hover:text-blue-500`}>
                                            Start Saving
                                        </span>
                                        <ArrowRight size={20} className={`${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'} group-hover:translate-x-1 transition-transform`} />
                                    </div>
                                </div>
                            </motion.div>
                        </Link>
                        
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className={`col-span-1 md:col-span-2 p-10 rounded-2xl text-center border-2 relative overflow-hidden ${
                                theme === 'dark' 
                                    ? 'bg-gradient-to-br from-purple-900/30 via-gray-800 to-gray-900 border-purple-700/50' 
                                    : 'bg-gradient-to-br from-purple-50 via-white to-indigo-50 border-purple-200'
                            }`}
                        >
                            {/* Animated Background */}
                            <div className="absolute inset-0 opacity-5">
                                <div className={`absolute top-10 left-10 w-40 h-40 rounded-full ${theme === 'dark' ? 'bg-purple-500' : 'bg-purple-400'} blur-3xl animate-pulse`}></div>
                                <div className={`absolute bottom-10 right-10 w-40 h-40 rounded-full ${theme === 'dark' ? 'bg-indigo-500' : 'bg-indigo-400'} blur-3xl animate-pulse`} style={{ animationDelay: '1s' }}></div>
                            </div>
                            
                            <div className="relative">
                                <div className={`inline-block p-4 rounded-2xl mb-4 ${
                                    theme === 'dark' 
                                        ? 'bg-gradient-to-br from-purple-500 to-indigo-600' 
                                        : 'bg-gradient-to-br from-purple-400 to-indigo-500'
                                }`}>
                                    <Award className="w-14 h-14 text-white" />
                                </div>
                                <h3 className={`text-3xl font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                                    Unlock Your Full Potential
                                </h3>
                                <p className={`text-base max-w-md mx-auto mb-8 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                                    Create a free account to save your progress, sync across devices, and get personalized AI recommendations tailored just for you.
                                </p>
                                <Link href="/auth/signup">
                                    <motion.button 
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        className="px-10 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all"
                                    >
                                        Create Free Account
                                    </motion.button>
                                </Link>
                            </div>
                        </motion.div>
                    </div>                ) : (
                    /* Existing User Content */
                    <>
                        <div id="stats-section">
                          <StatsSection totalInvoices={totalInvoices} totalGroceryItems={totalGroceryItems} />
                        </div>
                        <div className="my-8">
                          <PriceAlerts
                            theme={theme}
                            onAlertsLoaded={handleAlertsLoaded}
                            selectedItems={selectedItems}
                            onQuantityChange={handleQuantityChange}
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-8 items-start">
                          <div className="flex flex-col gap-6">
                            <WrapUpCard />
                          </div>
                          <div>
                            <SocialPromo userId={userId} followLinkTwitter="https://twitter.com/wideawakebeets" shareLinkTwitter="https://x.com/WideawakeBeets/status/1881718401514471586" shareLinkFacebook="https://www.facebook.com/share/v/16R1UCVNat/" followLinkInstagram="https://www.instagram.com/enjoycovered/" followPointsTwitter={50} followPointsInstagram={75} sharePointsFacebook={60} sharePointsTwitterShare={70} />
                          </div>
                        </div>
                    </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  </>
);
}