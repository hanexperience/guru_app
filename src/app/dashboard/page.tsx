// page.tsx
"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, usePathname } from "next/navigation";
import {
  Award, ShoppingBasket, CookingPot, Zap
} from "lucide-react";
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";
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
const dashboardTourSteps: TourStep[] = [
   { emoji: "👋", title: "Welcome to Your Dashboard!", description: "Let's take a quick look at the key features to get you started." },
    { emoji: "💡", title: "Feature Hub", description: "This is your command center. Access smart groceries, meal planning, and more from here.", targetId: "features-grid" },
    { emoji: "📈", title: "Your Stats", description: "Track your uploaded invoices and grocery items at a glance.", targetId: "stats-section" },
    { emoji: "🏆", title: "Reward Experiences", description: "Earn points by using the app and redeem them for cool rewards!", targetId: "rewards-section" },
    { emoji: "🎉", title: "You're All Set!", description: "Enjoy exploring your new dashboard. Happy saving!" },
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
        router.push("/grocery-onboarding");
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
    onboardingComplete: initialOnboardingComplete,
    subscriptionStatus,
    trialEndsAt,
    theme,
    toggleTheme,
    subscription_provider
  } = useUserData();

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
  const [isRedirectingToCheckout, setIsRedirectingToCheckout] = useState(false); // ✅ ADD THIS LINE
  // Conditionally set upCompleted based on mobile vs desktop
  const setupCompleted = onboardingComplete;

  const { allProductsForCart, selectedItems, handleQuantityChange, addDynamicProducts } = useCart();
  
  const loadDashboardData = useCallback(async () => {
    if (!userId) return;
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
  }, [userId]);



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
    if (isSetupLoading || !userId || !session?.user?.email) return;
    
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
  }, [isSetupLoading, userId, session, setupCompleted, subscriptionStatus]);

  useEffect(() => {
    // This effect determines if the user is a creator to show the correct nav items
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
    // This effect finds the current page title from the nav items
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

const handleSubscribe = async () => {
    setIsRedirectingToCheckout(true);

    try {
        // --- NATIVE MOBILE APP FLOW ---
        if (isMobileApp) {
            // ✅ This is the corrected, simplified logic
            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) {
                throw new Error("Purchase was cancelled or failed.");
            }
        } else {
            // --- WEB & ANDROID FLOW (Stripe Checkout) ---
            // ... (your existing Stripe logic is correct and remains here) ...
            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");

            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated.");

            const response = await fetch(`${API_URL}/create-checkout-session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ returnUrl: window.location.href }),
            });

            const data = await response.json();
            if (response.ok && data.url) {
                window.location.href = data.url;
            } else {
                throw new Error(data.error || 'Failed to create a checkout session.');
            }
        }
    } catch (error: any) {
        if (!error.message.includes("cancelled")) {
            toast.error(`Failed to start subscription: ${error.message}`);
        }
    } finally {
        setIsRedirectingToCheckout(false); 
    }
};
const handleManageSubscription = async () => {
    // Check the user's subscription provider from your database.
    // const provider = subscription_provider; // <-- OLD (uses stale context)

    // ✅ NEW: Fetch the provider on-demand to get fresh data
    if (!userId) {
      toast.error("You must be logged in.");
      return;
    }

    const toastId = toast.loading("Checking subscription...");
    
    // Fetch the single column we need, right now.
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('subscription_provider')
      .eq('user_id', userId)
      .single();

    if (userError || !userData) {
      toast.error("Could not find your subscription data. Please try again.", { id: toastId });
      return;
    }

    const provider = userData.subscription_provider; // <-- FRESH DATA

    if (provider === 'apple') {
      // --- APPLE SUBSCRIBER ---
      toast.success("Opening App Store subscription settings...", { id: toastId });
      await Browser.open({ url: 'https://apps.apple.com/account/subscriptions' });
      
    } else if (provider === 'stripe') {
      // --- STRIPE SUBSCRIBER ---
      toast.loading("Opening billing portal...", { id: toastId });
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("User not authenticated.");

        const response = await fetch(`${API_URL}/create-customer-portal-session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
          body: JSON.stringify({ return_url: window.location.href }),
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
      // Fallback for users with no subscription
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

useEffect(() => {
    if (isSetupLoading || isUserDataLoading) {
      return;
    }

    if (!onboardingComplete) {
      router.replace('/grocery-onboarding');
    }
  }, [onboardingComplete, isSetupLoading, isUserDataLoading, router]);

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
                {/* CHANGED: Adjusted padding for consistency */}
                <div className="max-w-4xl mx-auto p-4 sm:p-6">

                  <SmartSetupSteps
                    userId={userId}
                    extensionInstalled={extensionInstalled}
                    invoicesUploaded={totalInvoices > 0}
                    onboardingComplete={onboardingComplete}
                    onUploadClick={loadDashboardData}
                    onSkip={handleSetupSkipped}
                  />
                </div>
              </motion.div>
              ) : !isSubscriptionActive ? (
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
                 // CHANGED: Adjusted padding for consistency
                className="max-w-5xl mx-auto p-4 sm:p-6"
              >
                {/* REVISED HEADER SECTION START */}
                {/* CHANGED: Made flex layout responsive for mobile */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
                  {/* CHANGED: Responsive text size */}
                  <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: "#2bff88" }}>
                    Welcome back, {userNickname || "Explorer"}!
                  </h1>
                  {!isSubscriptionActive ? (
                     // CHANGED: Removed ml-4 for better stacking on mobile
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
                  <MyCookbookCard userId={userId} theme={theme} />
                  <WrapUpCard />
                  
                  </div>
                  <div>
                    <SocialPromo userId={userId} followLinkTwitter="https://twitter.com/wideawakebeets" shareLinkTwitter="https://x.com/WideawakeBeets/status/1881718401514471586" shareLinkFacebook="https://www.facebook.com/share/v/16R1UCVNat/" followLinkInstagram="https://www.instagram.com/enjoycovered/" followPointsTwitter={50} followPointsInstagram={75} sharePointsFacebook={60} sharePointsTwitterShare={70} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  </>
);
}