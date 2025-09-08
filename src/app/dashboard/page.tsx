// page.tsx (Dashboard file)
// FIX 1: Import useCallback from React
"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Award, ShoppingBasket, CookingPot, Loader, Zap
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";
import PriceAlerts, { type PriceAlert } from "../components/PriceAlerts";
import { useCart } from "@/contexts/CartContext";
import { FeaturesGrid } from "../components/dashboard/FeaturesGrid";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import StatsSection from "../components/dashboard/StatsSection";
import type { GroceryItem } from "@/components/types";
import SocialPromo from "../components/SocialPromo";
import useSupabaseSession from "@/lib/useSupabaseSession";
import { supabase } from "@/lib/supabaseClient";
import WrapUpCard from "../components/WrapUpCard";
import moment from "moment";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import RewardsTabs, { RewardExperience } from "../components/rewards/RewardsTabs";
import GuidedTour, { type TourStep } from "../components/GuidedTour";
import MyCookbookCard from "../components/MyCookbookCard"; // NEW IMPORT

import { useUserData } from "@/contexts/UserDataContext";

const dashboardTourSteps: TourStep[] = [
  { emoji: "👋", title: "Welcome to Your Dashboard!", description: "Let's take a quick look at the key features to get you started." },
  { emoji: "✨", title: "Feature Hub", description: "This is your command center. Access smart groceries, meal planning, and more from here.", targetId: "features-grid" },
  { emoji: "📊", title: "Your Stats", description: "Track your uploaded invoices and grocery items at a glance.", targetId: "stats-section" },
  { emoji: "🏆", title: "Reward Experiences", description: "Earn points by using the app and redeem them for cool rewards!", targetId: "rewards-section" },
  { emoji: "🚀", title: "You're All Set!", description: "Enjoy exploring your new dashboard. Happy saving!" },
];

const features = [
  {
    title: "My Grocery Hub",
    description: "Shop smarter, compare prices, and get AI-powered predictions.",
    icon: ShoppingBasket,
    color: "from-blue-500 to-cyan-500",
    action: (router, prefs) => {
      if (!prefs) { router.push("/auth/login"); return; }
      if (prefs.onboardingComplete && (prefs.subscriptionStatus === 'active' || prefs.subscriptionStatus === 'trialing')) {
        router.push("/smart_groceries");
      } else if (prefs.onboardingComplete) {
        alert("Please subscribe to access My Grocery Hub!");
      } else {
        router.push("/grocery_onboarding");
      }
    },
  },
  {
    title: "Prep & Plate",
    description: "Plan meals, track nutrition, and discover healthy recipes.",
    icon: CookingPot,
    color: "from-amber-500 to-orange-500",
    action: (router, prefs) => {
      if (!prefs) { router.push("/auth/login"); return; }
      if (prefs.onboardingComplete && (prefs.subscriptionStatus === 'active' || prefs.subscriptionStatus === 'trialing')) {
        router.push("/nutrition_dashboard");
      } else if (prefs.onboardingComplete) {
        alert("Please subscribe to access Prep & Plate!");
      } else {
        router.push("/nutrition_dashboard");
      }
    },
  },
];

export default function Dashboard() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp();
  const { session, userId, loading: sessionLoading } = useSupabaseSession();

  const {
    isLoading: isUserDataLoading,
    userNickname,
    // FIX 2: Get the initial onboarding value from the context
    onboardingComplete: initialOnboardingComplete,
    subscriptionStatus,
    trialEndsAt,
    theme,
    toggleTheme
  } = useUserData();

  const [isSetupLoading, setIsSetupLoading] = useState(true);
  // FIX 3: Create local state for onboarding status to ensure it's always fresh
  const [onboardingComplete, setOnboardingComplete] = useState(initialOnboardingComplete);
  const [totalGroceryItems, setTotalGroceryItems] = useState(0);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [rewardPoints, setRewardPoints] = useState<number | null>(null);
  const [loadingPoints, setLoadingPoints] = useState(true);
  const trialActivatedRef = useRef(false);
  const [experiences, setExperiences] = useState<RewardExperience[]>([]);
  const [showGuidedTour, setShowGuidedTour] = useState(false);
  const [hasSeenTour, setHasSeenTour] = useState(false);
  const [userLocation, setUserLocation] = useState<string | null>(null);  
  
  // FIX 4: The setup completion logic now uses our reliable local state
  const setupCompleted = isMobileApp
    ? onboardingComplete
    : extensionInstalled && totalInvoices > 0 && onboardingComplete;

  const { allProductsForCart, selectedItems, handleQuantityChange, addDynamicProducts } = useCart();
  
  // FIX 5: Sync local state with the initial value from the context when it loads
  useEffect(() => {
    setOnboardingComplete(initialOnboardingComplete);
  }, [initialOnboardingComplete]);


  // FIX 6: Create a single, reliable function to load all dashboard data
  const loadDashboardData = useCallback(async () => {
    if (!userId) return;
    setIsSetupLoading(true);
    try {
      const [userDataRes, invoicesRes, rewardsRes, groceryCountRes, experiencesRes] = await Promise.all([
        supabase.from("users").select("has_seen_tour, location, onboarding_complete").eq("user_id", userId).single(),
        supabase.rpc('get_invoices_with_details', { p_user_id: userId }),
        supabase.from("rewards").select("*").eq("user_id", userId),
        supabase.from("grocery_items").select("id", { count: "exact", head: true }).eq("user_id", userId),
        supabase.from('experiences').select('*')
      ]);

      if (userDataRes.data) {
        setHasSeenTour(userDataRes.data.has_seen_tour || false);
        setUserLocation(userDataRes.data.location);
        // This is the key change: we update our local state with the fresh value from the database
        setOnboardingComplete(userDataRes.data.onboarding_complete || false);
      }
      if (invoicesRes.data) { setTotalInvoices(invoicesRes.data.length); }
      if (rewardsRes.data) { setRewardPoints(rewardsRes.data.reduce((sum, r) => sum + r.points, 0)); }
      if (groceryCountRes.count !== null) { setTotalGroceryItems(groceryCountRes.count); }
      if (experiencesRes.data) { setExperiences(experiencesRes.data as RewardExperience[]); }

    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoadingPoints(false);
      setIsSetupLoading(false);
    }
  }, [userId]);

  // FIX 7: Use the new data loading function when the page loads
  useEffect(() => {
    if (sessionLoading || !userId) {
      setIsSetupLoading(true);
      return;
    }
    loadDashboardData();
  }, [userId, sessionLoading, loadDashboardData]);


  useEffect(() => {
    if (setupCompleted && !hasSeenTour && !isSetupLoading) {
        setShowGuidedTour(true);
    }
  }, [setupCompleted, hasSeenTour, isSetupLoading]);

  const handleTourComplete = useCallback(async () => {
    console.log("%c--- handleTourComplete in dashboard page was called! ---", "color: lightgreen; font-weight: bold;");

    setShowGuidedTour(false);
    setHasSeenTour(true);

    if (!userId) {
      console.warn("Guided tour finished, but no user ID was available to save the state.");
      return;
    }
    
    try {
      const { error } = await supabase
        .from('users')
        .update({ has_seen_tour: true })
        .eq('user_id', userId);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('An error occurred while saving the tour completion status:', error);
    }
  }, [userId]);

  useEffect(() => {
    if (isSetupLoading || !userId || !session?.user?.email) return;
    const isAlreadySubscribed = subscriptionStatus === 'active' || subscriptionStatus === 'trialing';
    if (setupCompleted && !isAlreadySubscribed && !trialActivatedRef.current) {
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
  }, [isSetupLoading, userId, session, setupCompleted, subscriptionStatus]);

  useEffect(() => {
    if (isMobileApp) {
      setExtensionInstalled(true);
      return;
    }
    function handleExtensionMessage(e: MessageEvent) {
      if (e.source === window && e.data?.action === "extensionLoaded") {
        setExtensionInstalled(true);
      }
    }
    window.addEventListener("message", handleExtensionMessage);
    window.postMessage({ action: "pingExtension" }, "*");
    return () => window.removeEventListener("message", handleExtensionMessage);
  }, [isMobileApp]);

  useEffect(() => {
    if (sessionLoading) return;
    const hasRedirected = localStorage.getItem('postSetupRedirectComplete');
    if (setupCompleted && !hasRedirected) {
      localStorage.setItem('postSetupRedirectComplete', 'true');
      router.push('/smart_groceries');
    }
  }, [setupCompleted, sessionLoading, router]);

  const handleSubscribe = async () => { /* ... implementation ... */ };
  const handleManageSubscription = async () => { /* ... implementation ... */ };
  
  const handleAlertsLoaded = useCallback((alerts: PriceAlert[]) => {
      const newProducts: GroceryItem[] = alerts.map(alert => {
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
                woolworths: alert.vendor === 'woolworths' ? [{ price: priceNum, source: 'woolworths' as const }] : [],
                coles: alert.vendor === 'coles' ? [{ price: priceNum, source: 'coles' as const }] : [],
            },
            category: 'Specials',
        };
    });

    if (newProducts.length > 0) {
        addDynamicProducts(newProducts);
    }
  }, [addDynamicProducts]);

  const isTrialActive = () => {
    if (subscriptionStatus === 'trialing' && trialEndsAt) {
      return moment(trialEndsAt).isAfter(moment());
    }
    return false;
  };
  const isSubscribed = () => subscriptionStatus === 'active' || isTrialActive();

  if (sessionLoading || isSetupLoading || isUserDataLoading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <Loader size={48} className="animate-spin text-emerald-500" />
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
    <div className={`min-h-screen ${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>
      <NavBar
        theme={theme}
        toggleTheme={toggleTheme}
        subscriptionStatus={subscriptionStatus}
        trialEndsAt={trialEndsAt}
      />
      <div className="flex h-screen pt-16">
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
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            {!setupCompleted ? (
              <motion.div
                key="setup"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="max-w-4xl mx-auto p-4 md:p-6">
                  <h1 className="text-3xl font-bold mb-2">
                    Welcome, {userNickname || "Explorer"}!
                  </h1>
                  <p className={`mb-8 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Let's complete a few quick steps to unlock your personalized dashboard.
                  </p>
                  <SmartSetupSteps
                    userId={userId as string}
                    extensionInstalled={extensionInstalled}
                    invoicesUploaded={totalInvoices > 0}
                    onboardingComplete={onboardingComplete} // Use local state
                    isMobileView={isMobileApp}
                    // FIX 8: Pass the data refresh function to handle successful invoice uploads
                    onUploadClick={loadDashboardData}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="dashboard" 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }} 
                className="max-w-5xl mx-auto p-4 md:p-6"
              >
                <div className="flex items-center justify-between mb-8">
                  <h1 className="text-3xl font-bold text-emerald-500">
                    Welcome back, {userNickname || "Explorer"}!
                  </h1>
                  {!isSubscribed() ? (
                    <motion.button onClick={handleSubscribe} className="ml-4 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white py-2 px-4 rounded-lg flex items-center shadow-md hover:shadow-lg transition-all duration-300">
                      <Zap size={18} className="mr-2" />
                      <span>Go Premium (1-month free trial!)</span>
                    </motion.button>
                  ) : (
                    <div className={`p-2 rounded-lg flex items-center ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
                      <Zap size={18} className={`mr-2 ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
                      <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                        {isTrialActive() ? `Trial Active! Ends ${moment(trialEndsAt).format("MMM D")}` : "Premium Member"}
                      </span>
                      <motion.button onClick={handleManageSubscription} className="ml-4 text-sm bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white py-1 px-3 rounded-md shadow">
                        Manage
                      </motion.button>
                    </div>
                  )}
                </div>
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
                  <MyCookbookCard userId={userId as string} theme={theme} />
                  <WrapUpCard />
                  
                  </div>
                  <div>
                    <SocialPromo userId={userId as string} followLinkTwitter="https://twitter.com/wideawakebeets" shareLinkTwitter="https://x.com/WideawakeBeets/status/1881718401514471586" shareLinkFacebook="https://www.facebook.com/share/v/16R1UCVNat/" followLinkInstagram="https://www.instagram.com/enjoycovered/" followPointsTwitter={50} followPointsInstagram={75} sharePointsFacebook={60} sharePointsTwitterShare={70} />
                  </div>
                </div>
                <section id="rewards-section" className={`p-6 rounded-xl shadow-lg ${theme === "dark" ? "bg-gray-800/80 backdrop-blur-md" : "bg-white/80 backdrop-blur-md"}`}>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className={`text-2xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"}`}>
                      Reward Experiences
                    </h2>
                    <div className="flex items-center">
                      <motion.div className={`flex items-center mr-4 ${theme === "dark" ? "bg-emerald-700/50" : "bg-emerald-100"} px-3 py-2 rounded-lg shadow`}>
                        <Award className="text-emerald-500 mr-2" size={20} />
                        <span className={`font-medium ${theme === "dark" ? "text-emerald-300" : "text-emerald-600"}`}>
                          {loadingPoints ? "…" : `${rewardPoints ?? 0} Points`}
                        </span>
                      </motion.div>
                    </div>
                  </div>
                  <RewardsTabs 
                    userPoints={rewardPoints ?? 0} 
                    availableExperiences={experiences} 
                    theme={theme} 
                    userLocation={userLocation} 
                  />
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  </>
);
}