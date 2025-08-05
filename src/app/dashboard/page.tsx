// page.tsx (Dashboard file)
"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, animate } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
// Make sure the path to GuidedTour is correct. I'm assuming it's in `components`
import GuidedTour, { type TourStep } from "../components/GuidedTour"; 
import { createPortal } from "react-dom";
import {
  Bell,
  User,
  Award,
  TrendingUp,
  Settings,
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Calendar,
  Plus,
  FileText,
  DollarSign,
  ShoppingBag,
  Gift,
  MoreHorizontal,
  ChevronRight,
  MessageCircle,
  X,
  Send,
  Loader,
  Heart,
  Clock,
  Sun,
  Moon,
  Zap, // Added for premium
} from "lucide-react";
import AnimatedLogo from "@/components/AnimatedLogo2";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";
import PriceAlerts, { type PriceAlert } from "../components/PriceAlerts";
import { useCart } from "@/contexts/CartContext";
import SideCart from "../smart_groceries/SideCart";
import ChatWindow from "@/components/ChatWindow";
import { FeaturesGrid } from "../components/dashboard/FeaturesGrid";
import { ProfileProgressSection } from "../components/dashboard/ProfileProgressSection";
import { UpcomingTripCard } from "../components/dashboard/UpcomingTripCard";
import RewardsTabs from "../components/rewards/RewardsTabs";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import InvoiceUploader from "../components/invoices/InvoiceUploader";
import StatsSection from "../components/dashboard/StatsSection";
import type { GroceryItem } from "@/components/types";
import SocialPromo from "../components/SocialPromo"; // Ensure this import path is correct
import useSupabaseSession from "@/lib/useSupabaseSession";
import { supabase } from "@/lib/supabaseClient";
import WrapUpCard from "../components/WrapUpCard";
import { loadStripe } from "@stripe/stripe-js"; // Import loadStripe
import moment from "moment"; // For date formatting/comparison
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { API_URL } from '@/lib/config';  

// Define the steps for the dashboard tour
const dashboardTourSteps: TourStep[] = [
  {
    emoji: "👋",
    title: "Welcome to Your Dashboard!",
    description: "Let's take a quick look at the key features to get you started.",
  },
  {
    emoji: "🥗",
    title: "Feature Hub",
    description: "This is your command center. Access smart groceries, meal planning, and more from here.",
    targetId: "features-grid", // Add this ID to your FeaturesGrid component
  },
  {
    emoji: "�",
    title: "Your Stats",
    description: "Track your uploaded invoices and grocery items at a glance.",
    targetId: "stats-section", // Add this ID to your StatsSection component
  },
  {
    emoji: "💰",
    title: "Reward Experiences",
    description: "Earn points by using the app and redeem them for cool rewards!",
    targetId: "rewards-section", // Add this ID to the section wrapping RewardsTabs
  },
  {
    emoji: "🚀",
    title: "You're All Set!",
    description: "Enjoy exploring your new dashboard. Happy saving!",
  },
];


// Make sure to load Stripe.js outside of a component’s render to avoid
// recreating the Stripe object on every render.
// This is your publishable key. Get your key from the Stripe Dashboard.
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);



// Enhanced features with icon animation (example)
const features = [
  {
    title: "My Grocery Hub",
    description: "Grocery predictions & shopping",
    icon: "🥗", // This can be animated in FeaturesGrid
    color: "from-emerald-300 to-teal-200",
    backgroundImage: "/images/groceryhub.png",
    action: async (router) => {
      const {
        data: { session },
        error: authErr,
      } = await supabase.auth.getSession();

      if (authErr || !session) {
        console.warn("[WARN] Not signed in—redirecting to login");
        router.push("/auth/login");
        return;
      }

      const { data: prefs, error } = await supabase
        .from("users")
        .select("onboarding_complete, subscription_status") // Fetch subscription status
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("[ERROR] loading onboarding/subscription status:", error.message);
        return;
      }

      // Check subscription status before redirecting to premium feature
      if (prefs?.onboarding_complete && (prefs.subscription_status === 'active' || prefs.subscription_status === 'trialing')) {
        router.push("/smart_groceries");
      } else if (prefs?.onboarding_complete) {
        // If onboarding complete but not subscribed, maybe show upgrade modal or redirect to upgrade page
        alert("Please subscribe to access My Grocery Hub!"); // Simple alert for demo
        // router.push("/upgrade"); // Or handle upgrade within dashboard
      } else {
        router.push("/grocery-onboarding");
      }
    },
  },
  {
    title: "Prep & Plate",
    description: "Plan meals and prep ingredients",
    icon: "🍽️", // This can be animated in FeaturesGrid
    color: "from-emerald-300 to-teal-200",
    backgroundImage: "/images/prepplate.png",
    action: async (router) => {
      const {
        data: { session },
        error: authErr,
      } = await supabase.auth.getSession();

      if (authErr || !session) {
        console.warn("[WARN] Not signed in—redirecting to login");
        router.push("/auth/login");
        return;
      }

      const { data: prefs, error } = await supabase
        .from("users")
        .select("onboarding_complete, subscription_status")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("[ERROR] loading onboarding/subscription status:", error.message);
        return;
      }

      if (prefs?.onboarding_complete && (prefs.subscription_status === 'active' || prefs.subscription_status === 'trialing')) {
        router.push("/nutrition_dashboard");
      } else if (prefs?.onboarding_complete) {
        alert("Please subscribe to access Prep & Plate!");
        // router.push("/upgrade");
      } else {
        router.push("/nutrition_dashboard");
      }
    },
  },
  // ...other features...
];

export default function Dashboard() {
  const router = useRouter();
  const isMobileApp = useIsMobileApp(); 
  const { session, userId, loading } = useSupabaseSession();
  const [isSetupLoading, setIsSetupLoading] = useState(true);
  const [theme, setTheme] = useState("light");
  const [userNickname, setUserNickname] = useState<string>("");
  const [showOnboardingPrompt, setShowOnboardingPrompt] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [groceries, setGroceries] = useState(null);
  const [totalGroceryItems, setTotalGroceryItems] = useState(0);
  const [showCart, setShowCart] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const invoicesUploaded = totalInvoices > 0;
  // 3. The extension is considered "installed" on mobile view by default.
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [rewardPoints, setReward] = useState<number | null>(null);
  const [loadingPoints, setLoadingPointsState] = useState(true);
  const [redirectOnComplete, setRedirectOnComplete] = useState(true);
  const [subscriptionStatus, setSubscriptionStatus] = useState<
    string | null
  >(null); // New state for subscription status
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null); // New state for trial end date
  const trialActivatedRef = useRef(false);

  // New states for the guided tour logic
  const [showGuidedTour, setShowGuidedTour] = useState(false);
  const [hasSeenTour, setHasSeenTour] = useState(false);

  // THE FIX: Using the detailed `setupCompleted` flag again
  const setupCompleted = isMobileApp
  ? onboardingComplete
  : extensionInstalled && invoicesUploaded && onboardingComplete;

  const currentURL = typeof window !== "undefined" ? window.location.href : "";


  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const {
    selectedItems,
    handleQuantityChange,
    addDynamicProducts, 
    setSelectedItems,
    clearAll,
    cartOpen,
    toggleCart,
    allProductsForCart,
    vendorFilter,
    setVendorFilter,
    sendToStore,
    sendToBoth,
  } = useCart();

  const [priceAlertsData, setPriceAlertsData] = useState<PriceAlert[]>([]);
  const mergedCartItems = [
    ...allProductsForCart,
    ...priceAlertsData.map((alert) => ({
      id: parseInt(alert.product_id, 10),
      item_name: alert.product_name,
      price: alert.price,
      estimated_next_purchase: "",
      woolworths_product_id: alert.vendor === 'woolworths' ? alert.product_id : undefined,
      coles_product_id: alert.vendor === 'coles' ? alert.product_id : undefined,
      category: "Price Alerts",
      image_url: alert.image_url,
      quantity:
        selectedItems[parseInt(alert.product_id, 10)]?.quantity || 0,
    })),
  ];

  // 4. On mobile, we can mark the extension as installed immediately.
  useEffect(() => {
      if (isMobileApp) {
          setExtensionInstalled(true);
      }
  }, [isMobileApp]);


useEffect(() => {
    if (!userId) { 
        trialActivatedRef.current = false;
        return;
    }

    async function loadDashboardData() {
      setIsSetupLoading(true);
      
      // Fetch user data including the new 'has_seen_tour' flag
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("user_nickname, onboarding_complete, subscription_status, trial_ends_at, has_seen_tour")
        .eq("user_id", userId)
        .maybeSingle();

      if (userError) {
        console.error("[ERROR] loading user data:", userError.message);
      } else if (userData) {
        setUserNickname(userData.user_nickname || "");
        setOnboardingComplete(!!userData.onboarding_complete);
        setSubscriptionStatus(userData.subscription_status || null);
        setTrialEndsAt(userData.trial_ends_at || null);
        // Store the tour status from the database
        setHasSeenTour(!!userData.has_seen_tour);
      }

      // Fetch invoice count
      const { count, error: invoiceError } = await supabase
        .from("invoices")
        .select("id", { head: true, count: "exact" })
        .eq("user_id", userId); 

      if (invoiceError) {
        console.error("[ERROR] loading invoice count:", invoiceError.message);
      }
      setTotalInvoices(count ?? 0); 

      // Fetch reward points
        setLoadingPointsState(true);
        try {
            if (userId) {
                // Get the user session to get the token
                const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                if (sessionError || !session) {
                    throw new Error("User session not found. Cannot fetch points.");
                }

                // The CORRECTED fetch call
                const response = await fetch(
                    `https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/points/get`, // Remove the query parameter
                    {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${session.access_token}`, // Add the Authorization header
                        },
                    }
                );

                if (!response.ok) {
                    const errorData = await response.json().catch(() => null); 
                    throw new Error(errorData?.error || response.statusText || "Failed to fetch points");
                }

                const data = await response.json();

                if (data && typeof data.points === 'number') {
                    setReward(data.points);
                } else {
                    console.warn("API response for points was successful, but the 'points' key was missing or not a number.", data);
                    setReward(null); 
                }
                
            } else {
                setReward(0);
            }
        } catch (err) {
            console.error("Error fetching points for RewardsTabs:", err);
            setReward(null); 
        } finally {
            setLoadingPointsState(false);
        }
        setIsSetupLoading(false); 
    }
    loadDashboardData().catch(console.error);

}, [userId]); 


  // New useEffect to decide when to show the guided tour.
  useEffect(() => {
    // Show the tour only when:
    // 1. The entire setup process is complete OR the user was already onboarded.
    // 2. The user has NOT seen the tour before.
    // 3. We are not in the middle of loading the initial setup data.
    if (setupCompleted && !hasSeenTour && !isSetupLoading) {
        setShowGuidedTour(true);
    }
  }, [setupCompleted, hasSeenTour, isSetupLoading]);


  // Function to mark the tour as complete in Supabase
  const handleTourComplete = async () => {
    setShowGuidedTour(false);
    if (!userId) return;

    try {
        const { error } = await supabase
            .from('users')
            .update({ has_seen_tour: true })
            .eq('user_id', userId);

        if (error) {
            console.error('Error updating tour status:', error);
        } else {
            // Also update the local state to prevent re-showing
            setHasSeenTour(true);
        }
    } catch (error) {
        console.error('An error occurred while updating tour status:', error);
    }
  };


  useEffect(() => {
    // Ensure all necessary data is loaded and conditions are met
    if (isSetupLoading || !userId || !session?.user?.email) {
      return; // Wait for setup data to load, and ensure user is authenticated
    }


    const isAlreadySubscribed = subscriptionStatus === 'active' || subscriptionStatus === 'trialing';

    if (setupCompleted && !isAlreadySubscribed && !trialActivatedRef.current) {
        const activateTrial = async () => {
            try {
                // Get the user session to get the token
                const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                if (sessionError || !session) {
                    throw new Error("User session not found. Cannot activate trial.");
                }

                const response = await fetch(`${API_URL}/activate-free-trial`, {
                    method: "POST",
                    headers: { 
                        "Content-Type": "application/json",
                        'Authorization': `Bearer ${session.access_token}`, // Send JWT
                    },
                    body: JSON.stringify({}), // Empty body since userId/email are in JWT
                    credentials: "include", 
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || "Failed to activate free trial");
                }

                const responseData = await response.json();
                console.log("Free trial activation response:", responseData);
                // ... rest of your logic
            } catch (error) {
                console.error("Error activating free trial:", error);
            }
        };
        activateTrial();
    }
}, [
    isSetupLoading,
    userId, 
    session,
    setupCompleted,
    subscriptionStatus,
    trialActivatedRef,
]);  
  
  // 5. This effect for listening to the Chrome extension will now be skipped on mobile.
  useEffect(() => {
    if (isMobileApp) {
      console.log("[App] Skipping extension listener on native platform.");
      return;
    }

    function handleExtensionMessage(e: MessageEvent) {
      if (e.source !== window) return;
      if (e.data?.action === "extensionLoaded") {
        console.log("[Page] got extensionLoaded — marking installed");
        setExtensionInstalled(true);
      }
    }
    window.addEventListener("message", handleExtensionMessage);
    window.postMessage({ action: "pingExtension" }, "*");
    return () => {
      window.removeEventListener("message", handleExtensionMessage);
    };
  }, [isMobileApp]); 

useEffect(() => {
  const savedTheme = localStorage.getItem("theme") || "light";
  setTheme(savedTheme);
}, []);

  useEffect(() => {
    localStorage.setItem("theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  
  useEffect(() => {
    if (!session?.user?.id) return;

    async function fetchGroceryItemsCount() {
      const { count: groceryCount, error: groceryErr } = await supabase
        .from("grocery_items")
        .select("id", { count: "exact", head: true })
        .eq("user_id", session.user.id);

      if (groceryErr) {
        console.error("[ERROR] fetching grocery count:", groceryErr.message);
      } else {
        setTotalGroceryItems(groceryCount ?? 0);
      }
    }
    fetchGroceryItemsCount();
  }, [session]);

  useEffect(() => {
    if (loading) {
      return;
    }
    const hasRedirected = localStorage.getItem('postSetupRedirectComplete');
    if (setupCompleted && !hasRedirected) {
      localStorage.setItem('postSetupRedirectComplete', 'true');
      router.push('/smart_groceries');
    }
  }, [setupCompleted, loading, router]); 
  
  const handleChatSubmit = async () => {
    // ... (existing chat submit logic)
  };

const handleSubscribe = async () => {
    if (!session?.user?.id || !session?.user?.email) {
        router.push("/auth/login");
        return;
    }

    try {
        const stripe = await stripePromise;
        if (!stripe) {
            console.error("Stripe.js failed to load.");
            return;
        }

        // Get the user session to get the token
        const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !currentSession) {
            throw new Error("User session not found. Cannot create checkout session.");
        }

        const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/create-checkout-session`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                'Authorization': `Bearer ${currentSession.access_token}`, // Send JWT
            },
            body: JSON.stringify({}), // Empty body since userId/email are in JWT
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || "Failed to create checkout session");
        }

        const { sessionId } = await response.json();
        await stripe.redirectToCheckout({ sessionId });
    } catch (error) {
        console.error("Error during subscription process:", error);
        alert("Failed to start subscription. Please try again later.");
    }
};

const handleManageSubscription = async () => {
    if (!session?.user?.id) {
        router.push("/auth/login");
        return;
    }

    try {
        // Get the user session to get the token
        const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !currentSession) {
            throw new Error("User session not found. Cannot manage subscription.");
        }

        const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/create-customer-portal-session`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                'Authorization': `Bearer ${currentSession.access_token}`, // Send JWT
            },
            body: JSON.stringify({}), // Empty body since userId is in JWT
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || "Failed to create customer portal session");
        }

        const { url } = await response.json();
        window.location.href = url;
    } catch (error) {
        console.error("Error managing subscription:", error);
        alert("Failed to open subscription management. Please try again later.");
    }
};

  const sentenceVariants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        delay: 0.3,
        staggerChildren: 0.04,
      },
    },
  };

  const letterVariants = {
    hidden: { opacity: 0, y: 20, filter: "blur(5px)" },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { type: "spring", stiffness: 100, damping: 12 },
    },
  };

  const clearAllItems = () => {
    if (setSelectedItems) {
      const cleared: Record<number, { quantity: number; price: number }> = {};
      Object.keys(selectedItems).forEach((k) => {
        const id = Number(k);
        if (selectedItems[id]) {
          cleared[id] = { quantity: 0, price: selectedItems[id].price };
        }
      });
      setSelectedItems(cleared);
    } else {
      console.warn(
        "setSelectedItems function is not available from useCart context for clearAllItems"
      );
      clearAll();
    }
  };

    const handleAlertsLoaded = useCallback((alerts: PriceAlert[]) => {
    const newProducts: GroceryItem[] = alerts.map(alert => {
        const priceNum = parseFloat(alert.price);
        return {
            id: parseInt(alert.product_id, 10),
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

  const upcomingCardClasses =
    theme === "dark" ? "lg:col-span-2 bg-gray-800" : "";
  const featureCardClasses =
    theme === "dark"
      ? "relative overflow-hidden rounded-2xl bg-gray-900"
      : "";
  const containerClasses =
    theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900";

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setMousePosition({ x: event.clientX, y: event.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const calculateTransform = (axis: "x" | "y", factor: number) => {
    if (typeof window === "undefined") return `translate${axis.toUpperCase()}(0px)`;
    const position = axis === "x" ? mousePosition.x : mousePosition.y;
    const windowSize = axis === "x" ? window.innerWidth : window.innerHeight;
    return `translate${axis.toUpperCase()}(${(position / windowSize - 0.5) * factor}px)`;
  };


  const isTrialActive = () => {
    if (subscriptionStatus === 'trialing' && trialEndsAt) {
      const now = moment();
      const trialEnd = moment(trialEndsAt);
      return trialEnd.isAfter(now);
    }
    return false;
  };

  const isSubscribed = () => {
    return subscriptionStatus === 'active' || subscriptionStatus === 'trialing';
  };

  if (loading)
    return (
      <div
        className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}
      >
        <Loader size={48} className="animate-spin text-emerald-500" />
      </div>
    );
  if (isSetupLoading) {
    return (
      <div
        className={`${containerClasses} relative z-0 min-h-screen overflow-hidden`}
      >
        <motion.div
          className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(to right,#7dd3fc,#a78bfa)"
                : "linear-gradient(to right,#d1fae5,#cffafe)",
          }}
          animate={{
            opacity: [0.3, 0.6, 0.3],
            scale: [1, 1.05, 1],
            rotate: [0, 15, 0],
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(to right,#60a5fa,#8b5cf6)"
                : "linear-gradient(to right,#e0f2fe,#c7d2fe)",
          }}
          animate={{
            opacity: [0.2, 0.5, 0.2],
            scale: [1.05, 1, 1.05],
            rotate: [0, -15, 0],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />

        <NavBar theme={theme} toggleTheme={toggleTheme} />
        <div className="flex h-screen pt-16">
          <div className="hidden lg:block">
            <Sidebar
              theme={theme}
              userName={userNickname}
              onboardingComplete={onboardingComplete}
              stats={{ totalItems: 0, totalPrice: 0, predictedSavings: 0 }}
              subscriptionStatus={subscriptionStatus}
              trialEndsAt={trialEndsAt}
            />
          </div>
          <main className="flex-1 flex items-center justify-center">
            <Loader size={48} className="animate-spin text-emerald-500" />
          </main>
        </div>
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

      <div
        className={`${containerClasses} relative z-0 min-h-screen overflow-hidden`}
      >
        {/* THE FIX: This overlay now only shows if the full setup is not complete */}
        {!setupCompleted && (
          <div className="fixed inset-0 bg-black/60 z-[50] backdrop-blur-sm" />
        )}
        <motion.div
          className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(to right,#7dd3fc,#a78bfa)"
                : "linear-gradient(to right,#d1fae5,#cffafe)",
          }}
          animate={{
            opacity: [0.3, 0.6, 0.3],
            scale: [1, 1.05, 1],
            rotate: [0, 25, 0],
            x: calculateTransform("x", 30).replace("translateX(", "").replace("px)", ""),
            y: calculateTransform("y", 30).replace("translateY(", "").replace("px)", ""),
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="pointer-events-none absolute z-[-10] top-1/3 right-1/4 w-80 h-80 rounded-full blur-3xl"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(to right,#60a5fa,#8b5cf6)"
                : "linear-gradient(to right,#e0f2fe,#c7d2fe)",
          }}
          animate={{
            opacity: [0.2, 0.5, 0.2],
            scale: [1.05, 1, 1.05],
            rotate: [0, -25, 0],
            x: calculateTransform("x", -30).replace("translateX(", "").replace("px)", ""),
            y: calculateTransform("y", -30).replace("translateY(", "").replace("px)", ""),
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
        />

        <NavBar theme={theme} toggleTheme={toggleTheme} />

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

          <main className="flex-1 overflow-y-auto p-1">
            <AnimatePresence mode="wait">
              {/* THE FIX: The view now switches based on the detailed setupCompleted flag */}
              {!setupCompleted ? (
                <motion.div
                  key="setup"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
                  className="relative z-50 max-w-4xl mx-auto px-4 py-8"
                >
                  <SmartSetupSteps
                    userId={userId as string}
                    extensionInstalled={extensionInstalled}
                    invoicesUploaded={invoicesUploaded}
                    onboardingComplete={onboardingComplete}
                    redirectOnComplete={redirectOnComplete}
                    onUploadClick={() => {}}
                    isMobileView={isMobileApp}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, filter: "blur(5px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: "blur(5px)" }}
                  transition={{ duration: 0.7, ease: "easeInOut" }}
                  className="max-w-5xl mx-auto px-4 py-6"
                >
                  <div className="flex items-center justify-between mb-8">
                    <motion.h1
                      className="text-3xl font-bold"
                      style={{ color: "#00E676" }}
                      variants={sentenceVariants}
                      initial="hidden"
                      animate="visible"
                    >
                      {("Welcome back, " + (userNickname || "Explorer") + "!").split("").map((char, index) => (
                          <motion.span key={char + "-" + index} variants={letterVariants}>
                            {char}
                          </motion.span>
                        ))}
                    </motion.h1>
                    {!isSubscribed() ? (
                      <motion.button
                        onClick={handleSubscribe}
                        className="ml-4 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white py-2 px-4 rounded-lg flex items-center shadow-md hover:shadow-lg transition-all duration-300"
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <Zap size={18} className="mr-2" />
                        <span>Go Premium (1-month free trial!)</span>
                      </motion.button>
                    ) : (
                      <div className={`ml-4 p-2 rounded-lg flex items-center ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
                        <Zap size={18} className={`mr-2 ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
                        <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                          {isTrialActive() ? (
                            <>
                              Trial Active! Ends{" "}
                              {trialEndsAt ? moment(trialEndsAt).format("MMM D") : "soon"}
                            </>
                          ) : (
                            "Premium Member"
                          )}
                        </span>
                        <motion.button
                            onClick={handleManageSubscription}
                            className="ml-4 text-sm bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white py-1 px-3 rounded-md shadow"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            Manage
                        </motion.button>
                      </div>
                    )}
                  </div>

                  {/* ADD ID HERE */}
                  <div id="stats-section">
                    <StatsSection
                      totalInvoices={totalInvoices}
                      totalGroceryItems={totalGroceryItems}
                    />
                  </div>

                  {/* ADD ID HERE */}
                  <div id="features-grid">
                    <FeaturesGrid features={features} router={router} theme={theme} />
                  </div>

                  <div className="grid grid-cols-4 gap-6 my-8">
                    <div className="col-span-4 md:col-span-3">
                      <PriceAlerts
                        theme={theme}
                        selectedItems={selectedItems}
                        onQuantityChange={handleQuantityChange}
                        onAlertsLoaded={setPriceAlertsData}
                      />
                    </div>
                    <div className="col-span-4 md:col-span-1 flex flex-col gap-6">
                      <SocialPromo
                        userId={userId as string}
                        followLinkTwitter="https://twitter.com/wideawakebeets"
                        shareLinkTwitter="https://x.com/WideawakeBeets/status/1881718401514471586"
                        shareLinkFacebook="https://www.facebook.com/share/v/16R1UCVNat/"
                        followLinkInstagram="https://www.instagram.com/yourbrand_profile/"
                        followPointsTwitter={50}
                        followPointsInstagram={75}
                        sharePointsFacebook={60}
                        sharePointsTwitterShare={70}
                      />
                    </div>
                  </div>
                  <WrapUpCard />

                  {/* ADD ID HERE */}
                  <section
                    id="rewards-section"
                    className={`p-6 rounded-xl shadow-lg ${theme === "dark" ? "bg-gray-800/80 backdrop-blur-md" : "bg-white/80 backdrop-blur-md"}`}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <h2
                        className={`text-2xl font-bold ${theme === "dark" ? "text-gray-100" : "text-gray-800"}`}
                      >
                        Reward Experiences
                      </h2>
                      <div className="flex items-center">
                        <motion.div
                          className={`flex items-center mr-4 ${theme === "dark" ? "bg-emerald-700/50" : "bg-emerald-100"} px-3 py-2 rounded-lg shadow`}
                          whileHover={{ scale: 1.05 }}
                        >
                          <Award className="text-emerald-500 mr-2" size={20} />
                          <span
                            className={`font-medium ${theme === "dark" ? "text-emerald-300" : "text-emerald-600"}`}
                          >
                            {loadingPoints
                              ? "…"
                              : rewardPoints != null
                                ? `${rewardPoints} Points`
                                : "0 Points"}
                          </span>
                        </motion.div>
                        <motion.button
                          className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white py-2 px-4 rounded-lg flex items-center shadow-md hover:shadow-lg transition-all duration-300"
                          whileHover={{ scale: 1.05, y: -2 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <TrendingUp size={18} className="mr-2" />
                          <span>Boost Savings</span>
                        </motion.button>
                      </div>
                    </div>
                    <div className="mt-4"></div>
                    <RewardsTabs
                      userPoints={rewardPoints ?? 0}
                      availableExperiences={[]}
                      theme={theme}
                    />
                  </section>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>

        <motion.button
          whileHover={{
            scale: 1.15,
            rotate: 5,
            backgroundColor:
              theme === "dark" ? "rgb(22 163 74)" : "rgb(16 185 129)",
          }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsChatOpen((prev) => !prev)}
          className="fixed bottom-10 right-20 bg-emerald-500 text-white rounded-full p-4 shadow-lg z-50"
          drag
          dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
          dragElastic={0.7}
        >
          <MessageCircle size={28} />
        </motion.button>

        {isChatOpen && (
          <ChatWindow
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            theme={theme}
            chatInput={chatInput}
            setChatInput={setChatInput}
            handleChatSubmit={handleChatSubmit}
            chatResponse={chatResponse}
            chatLoading={chatLoading}
          />
        )}

        <SideCart
          isOpen={cartOpen}
          onClose={toggleCart}
          selectedItems={selectedItems}
          groceryItems={mergedCartItems}
          onQuantityChange={handleQuantityChange}
          onClearAll={clearAllItems}
          vendorFilter={vendorFilter}
          setVendorFilter={setVendorFilter}
          sendToStore={sendToStore}
          sendToBoth={sendToBoth}
          theme={theme}
        />
      </div>
    </>
  );
}
