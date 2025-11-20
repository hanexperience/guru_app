"use client";
import moment from "moment";
import React, { Suspense, useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
// --- MODIFIED --- Re-introduced useSearchParams to sync with Header
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Inbox, Scale, RefreshCw, X, ShoppingCart, PlayCircle, ChevronRight, BadgePercent } from "lucide-react";
import { toast } from 'react-hot-toast';
import { useCart } from "@/contexts/CartContext";
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import type { TourStep } from "../components/GuidedTour"; 
const GuidedTour = dynamic(() => import('../components/GuidedTour'), {
  ssr: false,
});
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import NavBar from "../components/Header";
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";
import EnhancedControls from "./EnhancedControls"; // This will be our updated component
import ShopProductsSection, { Vendor, ApiCategory, ShopProduct } from './ShopProductsSection';
import GlobalPriceComparisonView from "./GlobalPriceComparison";
import { API_URL } from '@/lib/config';
import { InvoiceUploadPrompt } from '../components/InvoiceUploadPrompt';
import { SpecialsFilterType } from "./EnhancedControls";
import { useUserData } from "@/contexts/UserDataContext";
import PriceHistoryModal, { PriceHistoryEntry } from "../components/PriceHistoryModal";
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import { useInvoiceSync } from "@/hooks/useInvoiceSync";
import InvoiceSyncManager from "@/app/components/invoices/InvoiceSyncManager";
import ShopProductCard from '../components/ShopProductCard';
import CustomLoader from '../components/CustomLoader';
import { Baby, ShoppingBag, Droplets, Apple, Coffee, Snowflake,
         Heart, Home, Globe, Box, Pizza, Beef, Archive, PawPrint,
         ChefHat, Cookie } from 'lucide-react';
import { useCredits } from '@/contexts/CreditsContext';
import UpgradePopup from '../components/UpgradePopup'; // For the "Go Premium" button
import { loadStripe } from "@stripe/stripe-js";
import { purchasePremium, restorePurchases } from "@/services/iapService";
import { usePlatformDetection } from "@/hooks/usePlatformDetection";
import type { RecommendationFromAnalysis, AnalyzeResponse, OriginalItemFromAnalysis, AlternativeFromAnalysis, Axis } from './types'; // Import your types
import VideoTutorialModal from '../components/VideoTutorialModal';

export const allAxes = ['diet', 'budget', 'allergies', 'sustainability', 'protein', 'sugar'] as const;

// --- NEW VIEW STATES ---
export type MainView = "shop" | "compare";
export type ShopView = "predicted" | "browse" | "specials";


const SPECIALS_DEPARTMENT_ID = -1;
export type VendorPrice = { price: number; source: "woolworths" | "coles"; };
export type GroceryItem = { id: number; db_id?: number; item_name: string; price: number; prices: { woolworths: VendorPrice[]; coles: VendorPrice[]; }; predicted_quantity?: number; estimated_next_purchase?: string; woolworths_product_id?: string; coles_product_id?: string; vendor?: "woolworths" | "coles"; category: string; image_url?: string; was_price?: number; save_amount?: number; size?: string; };
export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

// ... (CategoryCard, CategoryBrowseGrid, and normalizeName remain unchanged) ...
const categoryImages = {
  "Fruit & Veg": "/categories/fruit-veg.jpg", // Corrected key from user
  "Baby": "/categories/baby.jpg", 
  "Bakery": "/categories/bakery.jpg",
  "Cleaning & Maintenance": "/categories/cleaning-maintenance.jpg",
  "Dairy/Eggs/Fridge": "/categories/dairy-eggs-fridge.jpg", 
  "Deli & Chilled Meats": "/categories/deli-chilled-meats.jpg",
  "Drinks": "/categories/drinks.jpg",
  "Frozen": "/categories/frozen.jpg",
  "Fruit/Veg": "/categories/fruit-veg.jpg",
  "Health/Beauty": "/categories/health-beauty.jpg", 
  "Home & Lifestyle": "/categories/home-lifestyle.jpg",
  "International / Dietary": "/categories/international-dietary.jpg",
  "Lunch Box": "/categories/lunchbox.jpg",
  "Meal Occasions": "/categories/meal-occasions.jpg",
  "Meat/Seafood/Poultry": "/categories/meat-seafood-poultry.jpg",
  "Pantry": "/categories/pantry.jpg",
  "Pet": "/categories/pet.jpg",
  "Pets": "/categories/pet.jpg",
  "Ready to Cook": "/categories/ready-to-cook.jpg",
  "Snacks & Confectionery": "/categories/snacks-confectionery.jpg",
};

const CategoryCard = ({ category, onSelect, theme }: { category: ApiCategory, onSelect: (id: number) => void, theme: string }) => {
  const imageUrl = categoryImages[category.name] || null; 
  const isDark = theme === 'dark';

  return (
    <motion.button
      onClick={() => onSelect(category.id)}
      className={`relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-md transition-all duration-300 hover:shadow-lg hover:scale-[1.03] focus:outline-none focus:ring-2 ${isDark ? 'focus:ring-emerald-500' : 'focus:ring-emerald-400'}`}
      whileTap={{ scale: 0.98 }}
    >
      {imageUrl ? (
        <Image 
          src={imageUrl} 
          alt={category.name} 
          layout="fill" 
          objectFit="cover"
          className="blur-[0px]"
        />
      ) : (
        // Default gradient if no image
        <div className={`w-full h-full bg-gradient-to-br ${isDark ? 'from-gray-700 to-gray-800' : 'from-gray-100 to-gray-200'}`} />
      )}
      
      {/* Gradient overlay to make text readable */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-transparent" />
      
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <h3 className="text-white text-xl font-black text-center drop-shadow-xl">{category.name}</h3>
      </div>
    </motion.button>
  );
};

const SearchLoadingState = ({ text, theme }: { text: string; theme: 'light' | 'dark' }) => (
  <div className={`flex flex-col items-center justify-center text-center py-20 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}>
    <CustomLoader className="mr-3" size={48} speed="fast" />
    <h3 className={`text-xl font-semibold mt-6 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
      {text}
    </h3>
    <p className="mt-2 text-sm">Please wait a moment...</p>
  </div>
);

// Renders the grid of category cards
const CategoryBrowseGrid = ({ departments, onCategorySelect, theme }: { departments: ApiCategory[], onCategorySelect: (id: number) => void, theme: string }) => {
  return (
    <div className="py-8">
      <h2 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
        Browse by Category
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {departments.map(dept => (
          <CategoryCard 
            key={dept.id} 
            category={dept} 
            onSelect={onCategorySelect} 
            theme={theme} 
          />
        ))}
      </div>
    </div>
  );
};


const normalizeName = (name: string | null | undefined): string => {
  if (!name) return "";
  return name.toLowerCase().replace(/['"’.,&-/]/g, "").replace(/\s\s+/g, ' ').trim();
};


function SmartGroceriesClient() {
  const router = useRouter();
  // --- NEW --- Hook into search params
  const searchParams = useSearchParams();

  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const isMobileApp = useIsMobileApp();
  const [isMobile, setIsMobile] = useState(false);
  const firstTimeShopView = useRef(true);

  const [mainView, setMainView] = useState<MainView>('shop');
  const [shopView, setShopView] = useState<ShopView>('predicted');
  
  // --- NEW --- Effect to sync state with URL params from Header
  useEffect(() => {
    const viewParam = searchParams.get('view');
    if (viewParam) {
        if (viewParam === 'compare') {
            setMainView('compare');
        } else if (viewParam === 'browse') {
            setMainView('shop');
            setShopView('browse');
        } else if (viewParam === 'predicted') {
            setMainView('shop');
            setShopView('predicted');
        } else if (viewParam === 'specials') {
            setMainView('shop');
            setShopView('specials');
        }
    }
  }, [searchParams]);

  const {
    isLoading: isUserDataLoading,
    onboardingComplete: onboardingCompleteFromContext,
    theme,
    toggleTheme,
    userNickname,
    subscriptionStatus,
  } = useUserData();

 
  const {
    selectedItems,
    setSelectedItems,
    setPredictedItemsInContext,
    setOrderedItemsInContext,
    addDynamicProducts,
    allProductsForCart,
    handleShopProductsUpdate,
    currentSessionSavings,
    totalLifetimeSavings,
    handleSwap: contextHandleSwap,
    handleQuantityChange: cartContextHandleQuantityChange,
    adjustCurrentSessionSavings
  } = useCart();




  const [error, setError] = useState<string | null>(null);
  const [isSetupLoading, setIsSetupLoading] = useState(true);
  const [extensionInstalled, setExtensionInstalled] = useState(false);

  // ... (All other state variables remain the same) ...
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [invoiceStatusByStore, setInvoiceStatusByStore] = useState<Record<string, boolean>>({ woolworths: false, coles: false });
  const [showGroceriesTour, setShowGroceriesTour] = useState(false);
  const [hasSeenGroceriesTour, setHasSeenGroceriesTour] = useState(false);
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(false);
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<"all" | "woolworths" | "coles" | null>(null);  const [filteredCategory, setFilteredCategory] = useState("All");
  const [isShopLoading, setIsShopLoading] = useState(true);
  const [shopProducts, setShopProducts] = useState<ShopProduct[]>([]);
  const [shopVendor, setShopVendor] = useState<Vendor>('woolworths');
  const [shopCurrentPage, setShopCurrentPage] = useState(1);
  const [shopTotalPages, setShopTotalPages] = useState(1);
  const [submittedShopQuery, setSubmittedShopQuery] = useState("");
  const [shopSearchQuery, setShopSearchQuery] = useState("");
  const [departments, setDepartments] = useState<ApiCategory[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [subCategories, setSubCategories] = useState<ApiCategory[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);
  const [searchByCategoryId, setSearchByCategoryId] = useState<number | null>(null);
  const [activeShopCategoryId, setActiveShopCategoryId] = useState<number | null>(null);
  const [specialsSubFilter, setSpecialsSubFilter] = useState<string>("all_current_specials");
  const [pastOrderProductIds, setPastOrderProductIds] = useState<Set<string>>(new Set());
  const [loadingPastOrders, setLoadingPastOrders] = useState(false);
  const [showUploadPrompt, setShowUploadPrompt] = useState(false);
  const [specialsProducts, setSpecialsProducts] = useState<ShopProduct[]>([]);
  const [isSpecialsLoading, setIsSpecialsLoading] = useState(false);
  const [specialsStore, setSpecialsStore] = useState<Vendor>('woolworths');
  const [specialsFilter, setSpecialsFilter] = useState<SpecialsFilterType>('for_you');  
  const [itemsToDisplayInComparison, setItemsToDisplayInComparison] = useState<GroceryItem[]>([]);
  const [originalItemsForComparison, setOriginalItemsForComparison] = useState<GroceryItem[]>([]);
  const [productImageModal, setProductImageModal] = useState<{ isOpen: boolean, url: string, name: string }>({ isOpen: false, url: '', name: '' });
  const [comparisonVariants, setComparisonVariants] = useState<Record<number, CatalogEntry[]>>({});
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [specialsSearchQuery, setSpecialsSearchQuery] = useState("");
  const [submittedSpecialsQuery, setSubmittedSpecialsQuery] = useState("");
  const [hasCheckedSpecialsDefault, setHasCheckedSpecialsDefault] = useState(false);
  const [specialsCurrentPage, setSpecialsCurrentPage] = useState(1);
  const [specialsTotalPages, setSpecialsTotalPages] = useState(1);
  const [comparisonStoreFilter, setComparisonStoreFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [specialsDepartments, setSpecialsDepartments] = useState<ApiCategory[]>([]);
  const [specialsCategories, setSpecialsCategories] = useState<ApiCategory[]>([]);
  const [specialsSubCategories, setSpecialsSubCategories] = useState<ApiCategory[]>([]);
  const [selectedSpecialsDepartmentId, setSelectedSpecialsDepartmentId] = useState<number | null>(null);
  const [selectedSpecialsCategoryId, setSelectedSpecialsCategoryId] = useState<number | null>(null);
  const [selectedSpecialsSubCategoryId, setSelectedSpecialsSubCategoryId] = useState<number | null>(null);
  const [activeSpecialsCategoryId, setActiveSpecialsCategoryId] = useState<number | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyData, setHistoryData] = useState<PriceHistoryEntry[]>([]);
  const [selectedProductForHistory, setSelectedProductForHistory] = useState<{ id: number; name: string } | null>(null);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [showPostSyncTour, setShowPostSyncTour] = useState(false);
  const [hasPendingInvoices, setHasPendingInvoices] = useState(false);
  const pollerRef = useRef<NodeJS.Timeout | null>(null);
  const [predictionView, setPredictionView] = useState<'next' | 'past'>('next');
  const [tutorialVideo, setTutorialVideo] = useState<{ isOpen: boolean, src: string, title: string }>({ isOpen: false, src: '', title: '' });
  const isFirstCheck = useRef(true);
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const pathname = usePathname();
  const [isCreator, setIsCreator] = useState(false);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [appliedSwaps, setAppliedSwaps] = useState<Record<number, { replacement_db_id: number }>>({});
  const [selectedAxes, setSelectedAxes] = useState<Axis[]>(['diet', 'budget', 'allergies']);
  const [compareView, setCompareView] = useState<'price' | 'recommendations'>('price');
  
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isTrialEnded, setIsTrialEnded] = useState(false);

  const [isShowingCheckoutLoader, setIsShowingCheckoutLoader] = useState(false);
  const [showCompareTour, setShowCompareTour] = useState(false);

  const [hasSeenCompareTour, setHasSeenCompareTour] = useState(true); // Default true
  const { recommendationCredits, decrementRecommendationCredits, isTrialUser, trialEndsAt } = useCredits();
  const { isIOS, isAndroid, isDesktop } = usePlatformDetection();
  
  const handleSyncSuccess = useCallback(() => {
    localStorage.setItem('invoices_processing', 'true');
    toast.success("Sync started! This may take a few minutes in the background.");
  }, []);

  const handleProductImageClick = useCallback((url: string, name: string) => {
    setProductImageModal({ isOpen: true, url, name });
    // In a real app, you'd show your modal here.
    console.log(`Image clicked for: ${name}. URL: ${url}`);
}, []);

const tutorialVideoLinks = {
    predicted: { src: 'https://www.youtube.com/embed/dQw4w9WgXcQ', title: 'How "My Predictions" Works' },
    specials: { src: 'https://www.youtube.com/embed/y6120QOlsfU', title: 'How to Find "Specials"' },
    compare: { src: 'https://www.youtube.com/embed/iVxHANTpFSI', title: 'How to "Price Comparison and Smart Recommendations"' },
  };

  const postSyncTourSteps = useMemo((): TourStep[] => [
    {
      emoji: "🎉",
      title: "Sync Complete!",
      description: "We've imported your purchase history. Let's quickly show you how to use it.",
      targetId: "enhanced-controls-section", // Target the whole controls block
    },
    {
      emoji: "🔮",
      title: "Next Shop Prediction",
      description: "Here we create your next predicted shopping list, based on the 5 invoices we just synced. The more you use Covered, the smarter this list will get!",
      targetId: "prediction-view-next-button", // ID added in step 2
    },
    {
      emoji: "📚",
      title: "All Past Orders",
      description: "This button lets you see ALL items you've bought from the last 5 invoices, organized by category. It's a great way to find items you purchase less frequently.",
      targetId: "prediction-view-past-button", // ID added in step 2
    },
    {
      emoji: "✅",
      title: "You're All Set!",
      description: "Your predicted items are now loading below. Add them to your cart and see how much you can save!",
      targetId: "main-content-area",
    },
  ], []);
  
  const {
    startWoolworthsSync,
    startColesSync,
    isSyncing,
    progress,
    statusText,
    promptConfig,
    setPromptConfig,
    showCompletionPrompt,
    setShowCompletionPrompt,
    completedStore,
    currentQuote,
  } = useInvoiceSync({ onSuccess: handleSyncSuccess });

const smartGroceriesTourSteps = useMemo(() => {
    return [
      {
        emoji: "🛒",
        title: "Save",
        description: "In this section we provide the tools to shop smarter. Let's explore the main features.",
      },
      {
        emoji: "🔮",
        title: "For You",
        description: "This is the special sauce. Our aim is to help you get the best deals and shop according to your needs.",
        targetId: "tour-tab-predicted",
      },
      {
        emoji: "🛍️",
        title: "Browse Store",
        description: "Want to browse for something specific? Use this tab to search and explore products from different stores.",
        targetId: "tour-tab-browse",
      },
      {
        emoji: "✨",
        title: "Specials",
        description: "Find the best deals here! We gather all the current specials, including half-price items.",
        targetId: "tour-tab-specials",
      },
      {
        emoji: "💸",
        title: "Compare Prices",
        description: "After adding items to your cart, come here to see a side-by-side price comparison and get smart recommendations.",
        targetId: "tour-tab-compare",
      },
      {
        emoji: "✅",
        title: "You're Ready!",
        description: "Take your time to explore, our aim is to provide you with all the necessary tools.",
        // No target ID means it will just center the modal
      },
    ];
  }, []);

  // 2. NEW: Handle Step Changes (Auto-Navigate)
  const handleTourStepChange = useCallback((stepIndex: number) => {
    // Step 0: Intro
    if (stepIndex === 1) {
        setMainView('shop');
        setShopView('predicted'); // Go to "For You"
    }
    else if (stepIndex === 2) {
        setMainView('shop');
        setShopView('browse');    // Go to "Browse"
    }
    else if (stepIndex === 3) {
        setMainView('shop');
        setShopView('specials');  // Go to "Specials"
    }
    else if (stepIndex === 4) {
        setMainView('compare');   // Go to "Compare"
    }
    // Step 5 is "You're Ready" (The one AFTER Compare)
    else if (stepIndex === 5) {
        setMainView('shop');
        setShopView('browse');    // <--- ⭐️ SWITCH TO BROWSE HERE
    }
  }, []);


  useEffect(() => {
    const checkPendingStatus = async () => {
      if (!userId) return;

      const { count, error } = await supabase
        .from('invoices')
        .select('id', { head: true, count: 'exact' })
        .eq('user_id', userId)
        .in('status', ['pending', 'processing']);

      if (error) {
        console.error("Error checking for pending invoices:", error);
        if (pollerRef.current) clearInterval(pollerRef.current);
        return;
      }

      const isCurrentlyPending = (count ?? 0) > 0;

      if (hasPendingInvoices && !isCurrentlyPending) {
        toast.success("Sync complete! Your groceries are ready.");
        setTimeout(() => window.location.reload(), 1500);
      }

      setHasPendingInvoices(isCurrentlyPending);

      if (isFirstCheck.current && !isCurrentlyPending) {
        if (pollerRef.current) clearInterval(pollerRef.current);
      }
      isFirstCheck.current = false;
    };

    if (pollerRef.current) clearInterval(pollerRef.current);

    checkPendingStatus();
    pollerRef.current = setInterval(checkPendingStatus, 7000);

    return () => {
      if (pollerRef.current) clearInterval(pollerRef.current);
    };
  }, [userId, hasPendingInvoices]);

   useEffect(() => {
    // This now correctly uses the context
    if (onboardingCompleteFromContext && userId) {
      const setIntroComplete = async () => {
        try {
          const { data, error: fetchError } = await supabase
            .from('users')
            .select('onboarding_intro_complete')
            .eq('user_id', userId)
            .single();

          if (fetchError) throw fetchError;

          if (!data?.onboarding_intro_complete) {
            await supabase.from('users').update({ onboarding_intro_complete: true }).eq('user_id', userId);
          }
        } catch (error) {
          console.error('Error setting onboarding_intro_complete:', error);
        }
      };

      setIntroComplete();
    }
  }, [onboardingCompleteFromContext, userId]);

  useEffect(() => {
    const isProcessing = localStorage.getItem('invoices_processing');
    if (isProcessing === 'true') {
      setHasPendingInvoices(true);
    }
    const checkPendingStatus = async () => {
      if (!userId) return;

      try {
        const { count, error } = await supabase
          .from('invoices')
          .select('id', { head: true, count: 'exact' })
          .eq('user_id', userId)
          .in('status', ['pending', 'processing']);

        if (error) {
          console.error("Error polling for invoice status:", error);
          if (pollerRef.current) clearInterval(pollerRef.current);
          return;
        }

const isCurrentlyProcessing = (count ?? 0) > 0;

        if (hasPendingInvoices && !isCurrentlyProcessing) {
          toast.success("Sync complete! Your groceries are updated.");

          localStorage.removeItem('invoices_processing');
          
          // --- NEW LOGIC TO TRIGGER TOUR ---
          const checkAndShowPostSyncTour = async () => {
            try {
              const { data: userData, error } = await supabase
                .from('users')
                .select('has_seen_post_sync_tour') // <-- NEW DB COLUMN
                .eq('user_id', userId)
                .single();

              if (error) throw error;
              
              if (!userData?.has_seen_post_sync_tour) {
                setShowPostSyncTour(true); // <-- Show the new tour
                await supabase
                  .from('users')
                  .update({ has_seen_post_sync_tour: true }) // <-- Mark as seen
                  .eq('user_id', userId);
              } else {
                // If they've seen the tour, just reload
                setTimeout(() => window.location.reload(), 1500);
              }
            } catch (err) {
              console.error("Error checking post-sync tour:", err);
              // Fallback to reload if error
              setTimeout(() => window.location.reload(), 1500);
            }
          };
          checkAndShowPostSyncTour();
          // --- END NEW LOGIC ---

           if (pollerRef.current) clearInterval(pollerRef.current);
        }

        setHasPendingInvoices(isCurrentlyProcessing);

      } catch (e) {
        console.error("Failed to check pending status:", e);
        if (pollerRef.current) clearInterval(pollerRef.current);
      }
    };

    if (pollerRef.current) clearInterval(pollerRef.current);

    checkPendingStatus();
    pollerRef.current = setInterval(checkPendingStatus, 7000);

    return () => {
      if (pollerRef.current) clearInterval(pollerRef.current);
    };
  }, [userId, hasPendingInvoices]);

  useEffect(() => {
    const checkSize = () => setIsMobile(isMobileApp || window.innerWidth < 1024);
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, [isMobileApp]);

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
    if (!userId) return;
    setIsSetupLoading(true);
    Promise.all([
      supabase.from('users').select('usual_shops, has_seen_groceries_tour, has_seen_compare_tour').eq('user_id', userId).maybeSingle(),
      supabase.from('invoices').select('source').eq('user_id', userId),
    ]).then(([prefsData, invData]) => {
      
      // 1. Process invoice data FIRST
      const invoices = invData.data || [];
      const statusByStore = { woolworths: false, coles: false };
      invoices.forEach(inv => {
        if (inv.source === 'woolworths') statusByStore.woolworths = true;
        if (inv.source === 'coles') statusByStore.coles = true;
      });
      
      setInvoiceStatusByStore(statusByStore);
      
      const invoiceCount = invoices.length;
      setTotalInvoices(invoiceCount); 
      
      // ⭐️ FIX START: Only set the default view if the URL doesn't specify one
      // This prevents the "For You" overwrite bug when navigating on mobile
      if (!searchParams.get('view')) { 
          if (invoiceCount === 0) {
            setShopView('browse'); 
            firstTimeShopView.current = true; 
          } else {
            setShopView('predicted'); 
            firstTimeShopView.current = false;
          }
      }
      // ⭐️ FIX END
      
      // 2. Process user preferences
      const userData = prefsData.data;
      if (userData) {
        setHasSeenGroceriesTour(!!userData.has_seen_groceries_tour);
        setHasSeenCompareTour(!!userData.has_seen_compare_tour);
      }

      // 3. NEW LOGIC: Set default vendors based on sync status first
      const onlyWoolworthsSynced = statusByStore.woolworths && !statusByStore.coles;
      const onlyColesSynced = statusByStore.coles && !statusByStore.woolworths;

      if (onlyWoolworthsSynced) {
        // If they've only synced Woolworths, default everything to Woolworths
        setShopVendor('woolworths');
        setSpecialsStore('woolworths');
        setPredictedVendorFilter('woolworths');
      } else if (onlyColesSynced) {
        // If they've only synced Coles, default everything to Coles
        setShopVendor('coles');
        setSpecialsStore('coles');
        setPredictedVendorFilter('coles');
      } else {
        // 4. FALLBACK: If both or neither are synced, use their preferences
        if (userData && userData.usual_shops && Array.isArray(userData.usual_shops)) {
          const preferredShop = userData.usual_shops[0]?.toLowerCase();
          if (userData.usual_shops.length === 1 && (preferredShop === 'coles' || preferredShop === 'woolworths')) {
            setShopVendor(preferredShop as Vendor);
            setSpecialsStore(preferredShop as Vendor);
            setPredictedVendorFilter(preferredShop as 'coles' | 'woolworths');
          }
        }
      }

    }).catch(err => console.error("Error checking setup:", err))
      .finally(() => setIsSetupLoading(false));
  }, [userId, searchParams]);

  const handleShowTutorial = useCallback((view: ShopView | MainView) => {
    // RE-MAPPED to new views
    const videoMap = {
      predicted: tutorialVideoLinks.predicted,
      browse: tutorialVideoLinks.shop, // 'browse' sub-view maps to 'shop' tutorial
      specials: tutorialVideoLinks.specials,
      shop: tutorialVideoLinks.shop, // 'shop' main view maps to 'shop' tutorial
      compare: tutorialVideoLinks.compare,
    };

    let video;
    if (view === 'shop') {
       video = videoMap[shopView] || videoMap.browse; // Default to browse tutorial if in shop view
    } else {
       video = videoMap[view];
    }
    
    if (video) {
      setTutorialVideo({ isOpen: true, ...video });
    }
  }, [shopView]); // Now depends on shopView

  useEffect(() => {
    // This now correctly uses the context
    if (onboardingCompleteFromContext && !hasSeenGroceriesTour && !isSetupLoading) {
      setShowGroceriesTour(true);
    }
  }, [onboardingCompleteFromContext, hasSeenGroceriesTour, isSetupLoading]);

    const closeTutorial = useCallback(() => {
      setTutorialVideo({ isOpen: false, src: '', title: '' });
    }, []);

  // --- MODIFIED --- (DELETED the useEffect that syncs to URL params)

const handleTourComplete = useCallback(async () => {
    setShowGroceriesTour(false);
    setHasSeenGroceriesTour(true);
    
    // --- FIX: Show tutorial based on which view they defaulted to ---
    if (firstTimeShopView.current) {
      handleShowTutorial('browse'); // Show browse tutorial if they started there
    } else {
      handleShowTutorial('predicted'); // Show predicted tutorial if they started there
    }
    // --- END FIX ---

    if (!userId) return;
    try {
      await supabase.from('users').update({ has_seen_groceries_tour: true }).eq('user_id', userId);
    } catch (error) {
      console.error('Error saving tour completion status:', error);
    }
  }, [userId, handleShowTutorial]); // <-- Removed handleShowTutorial from dependencies as it's stable

  const compareTourSteps = useMemo((): TourStep[] => [
    {
      emoji: "⚖️",
      title: "Welcome to Compare!",
      description: "This is where you save money. Let's quickly see how.",
    },
    {
      emoji: "🛒",
      title: "Filter Your View",
      description: "By default, we compare prices across both stores. You can use these filters to see prices for only Woolworths or only Coles.",
      targetId: "tour-compare-filters",
    },
    {
      emoji: "🔄",
      title: "Swap & Save",
      description: "We show your original item and the best alternatives. Just click an alternative to swap it into your cart instantly.",
      targetId: "tour-first-compare-card",
    },
    {
      emoji: "✨",
      title: "Smart Recommendations",
      description: "Our Smart Recommendations analyze your whole cart to find healthier swaps, budget-friendly alternatives, and more. The more you use it, the more insights we can offer!",
      targetId: "tour-smart-recs-button",
    },
    {
      emoji: "🎉",
      title: "You're in Control",
      description: "You now have the power to compare, swap, and analyze. Enjoy the savings!",
    }
  ], []);

  const handleCompareTourComplete = useCallback(async () => {
    setShowCompareTour(false);
    setHasSeenCompareTour(true);
    if (!userId) return;
    try {
      await supabase.from('users').update({ has_seen_compare_tour: true }).eq('user_id', userId);
    } catch (error) {
      console.error('Error saving compare tour completion status:', error);
    }
  }, [userId]);

const hasFetchedGroceries = useRef(false);



useEffect(() => {
  // This now correctly uses the context
  if (!userId || !onboardingCompleteFromContext) {
      setIsLoadingGroceries(false); return;
  }

  if (hasFetchedGroceries.current) return;

  if (!isMobileApp && !extensionInstalled && totalInvoices === 0) {
      setIsLoadingGroceries(false);
      return;
  }

  setIsLoadingGroceries(true);
  setShowUploadPrompt(false);

    const fetchAllGroceries = async () => {
      try {
        if (!session?.access_token) throw new Error("Auth token not available.");
        const headers = { 'Authorization': `Bearer ${session.access_token}` };
        const [predictedData, orderedData] = await Promise.all([
          fetch(`${API_URL}/get_predicted_groceries`, { headers }).then(res => res.json()),
          fetch(`${API_URL}/get_ordered_groceries`, { headers }).then(res => res.json())
        ]);
const predicted = predictedData?.predicted_groceries || {};
        setGroceries(predicted);
        setOrderedGroceries(orderedData?.ordered_groceries || {});
        const hasPredictedItems = Object.keys(predicted).length > 0 && Object.values(predicted).some(arr => arr.length > 0);
        if (!hasPredictedItems) {
            setPredictionView('past'); 
            setFilteredCategory("All"); 
        }
        hasFetchedGroceries.current = true;
      } catch (e: any) {
        console.error("Failed to fetch groceries:", e.message);
      } finally {
        setIsLoadingGroceries(false);
      }
    };
    fetchAllGroceries();
}, [userId, onboardingCompleteFromContext, isMobileApp, extensionInstalled, totalInvoices, session]);


  const handleNavigateToCompareView = () => {
    const itemsInCartRightNow = Object.keys(selectedItems)
      .filter(idStr => selectedItems[Number(idStr)]?.quantity > 0)
      .map(idStr => {
        const itemId = Number(idStr);
        const item = allProductsForCart.find(p => p.id === itemId);
        return item;
      })
      .filter((item): item is GroceryItem => !!item);
    setItemsToDisplayInComparison(itemsInCartRightNow);
    setMainView('compare'); // <-- UPDATED
  };

useEffect(() => {
    const handleExtensionResponse = (event: MessageEvent) => {
      if (event.source === window && event.data?.action === "extensionLoaded") {
        console.log("Smart Groceries Page: Extension detected and loaded.");
        setExtensionInstalled(true);
      }
    };
    window.addEventListener("message", handleExtensionResponse);

    if (extensionInstalled) {
        return () => {
            window.removeEventListener("message", handleExtensionResponse);
        };
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log("Smart Groceries Page: Tab focused. Pinging extension.");
        window.postMessage({ action: "pingExtension" }, "*");
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);


    const pingInterval = setInterval(() => {
        console.log("Smart Groceries Page: Polling extension...");
        window.postMessage({ action: "pingExtension" }, "*");
    }, 3000);

    console.log("Smart Groceries Page: Initial ping.");
    window.postMessage({ action: "pingExtension" }, "*");

    return () => {
      window.removeEventListener("message", handleExtensionResponse);
      document.removeEventListener('visibilitychange', handleVisibilityChange); // Clean up the new listener
      clearInterval(pingInterval);
    };

  }, [extensionInstalled]);

    // --- FIX: This hook now depends on mainView and shopView ---
    useEffect(() => {
      // Add guard to only run when Specials tab is active
      if (mainView !== 'shop' || shopView !== 'specials') {
        // Clear departments if not on specials tab to avoid stale data
        setSpecialsDepartments([{ id: null, name: "All Departments", level: 0, parent_id: null }]);
        setSpecialsCategories([]);
        setSpecialsSubCategories([]);
        return;
      }
      if (!session?.access_token) return;

      const headers = { 'Authorization': `Bearer ${session.access_token}` };
      fetch(`${API_URL}/categories?level=0&store=${specialsStore}`, { headers })
          .then(res => res.ok ? res.json() : Promise.reject(res))
          .then(data => {
              if (Array.isArray(data)) {
                setSpecialsDepartments([{ id: null, name: "All Departments", level: 0, parent_id: null }, ...data]);
              }
          })
          .catch(err => console.error("Error fetching specials departments:", err));
    }, [mainView, shopView, specialsStore, session]); // <-- ADDED mainView and shopView
  
    // --- FIX: This hook now depends on mainView and shopView ---
    useEffect(() => {
      if (mainView !== 'shop' || shopView !== 'specials') return; // Guard
      if (!selectedSpecialsDepartmentId || !session?.access_token) {
        setSpecialsCategories([]); return;
      }
      const headers = { 'Authorization': `Bearer ${session.access_token}` };
      fetch(`${API_URL}/categories?level=1&parent_id=${selectedSpecialsDepartmentId}&store=${specialsStore}`, { headers })
        .then(res => res.ok ? res.json() : Promise.reject(res))
        .then(data => setSpecialsCategories(Array.isArray(data) ? data : []))
        .catch(err => console.error("Error fetching specials categories:", err));
    }, [mainView, shopView, selectedSpecialsDepartmentId, specialsStore, session]); // <-- ADDED mainView and shopView
  
    // --- FIX: This hook now depends on mainView and shopView ---
    useEffect(() => {
      if (mainView !== 'shop' || shopView !== 'specials') return; // Guard
      if (!selectedSpecialsCategoryId || !session?.access_token) {
        setSpecialsSubCategories([]); return;
      }
      const headers = { 'Authorization': `Bearer ${session.access_token}` };
      fetch(`${API_URL}/categories?parent_id=${selectedSpecialsCategoryId}&store=${specialsStore}`, { headers })
        .then(res => res.ok ? res.json() : Promise.reject(res))
        .then(data => setSpecialsSubCategories(Array.isArray(data) ? data : []))
        .catch(err => console.error("Error fetching specials sub-categories:", err));
    }, [mainView, shopView, selectedSpecialsCategoryId, specialsStore, session]); // <-- ADDED mainView and shopView
  
    useEffect(() => {
      setActiveSpecialsCategoryId(selectedSpecialsSubCategoryId ?? selectedSpecialsCategoryId ?? selectedSpecialsDepartmentId);
    }, [selectedSpecialsDepartmentId, selectedSpecialsCategoryId, selectedSpecialsSubCategoryId]);

  // --- UPDATED useEffect for fetchSpecials ---
  useEffect(() => {
    // UPDATED: Check mainView and shopView
    if (mainView !== 'shop' || shopView !== 'specials') return;
    if (specialsFilter === 'past_orders' && loadingPastOrders) return;

    const fetchSpecials = async () => {
      // ... (rest of the fetchSpecials function is unchanged) ...
      setIsSpecialsLoading(true);
      setError(null);
      try {
        const limit = 20;
        let rpcPromise;
        const categoryFilter = activeSpecialsCategoryId;
        // --- MODIFIED --- Use submittedSpecialsQuery
        const searchQuery = submittedSpecialsQuery.trim() || null;

        if (specialsFilter === 'for_you') {
          rpcPromise = supabase.rpc('get_personalized_specials', { store_vendor_input: specialsStore, user_id_input: userId, category_id_input: categoryFilter, p_search_query: searchQuery, p_page: specialsCurrentPage, p_limit: limit });
        } else if (specialsFilter === 'half_price' || specialsFilter === 'big_discounts') {
          rpcPromise = supabase.rpc('get_filtered_specials', { store_vendor_input: specialsStore, filter_type: specialsFilter, category_id_input: categoryFilter, p_search_query: searchQuery, p_page: specialsCurrentPage, p_limit: limit });
        } else {
          rpcPromise = supabase.rpc('get_general_specials', { store_vendor_input: specialsStore, filter_type: specialsFilter, category_id_input: categoryFilter, p_past_order_ids: specialsFilter === 'past_orders' ? Array.from(pastOrderProductIds) : null, p_page: specialsCurrentPage, p_limit: limit, p_search_query: searchQuery });
        }

        const { data: rawData, error } = await rpcPromise;
        if (error) throw error;
        const results = rawData.results || [];
        const totalCount = rawData.total_count || 0;
        const filteredResults = results.filter(p => p.price && p.price > 0);
        const standardizedData = filteredResults.map((p: any) => ({
          id: p.id,
          db_id: p.id,
          product_name: p.product_name,
          vendor: p.store,
          price: p.price,
          image_url: p.image_url,
          was_price: p.was_price,
          save_amount: p.save_amount,
          size: p.size,
          category_path: p.canonical_department || p.category || 'Specials',
          item_name: p.product_name || 'Unnamed Special',
          category: p.canonical_department || p.category || 'Specials',
          woolworths_product_id: p.store === 'woolworths' ? p.product_id : undefined,
          coles_product_id: p.store === 'coles' ? p.product_id : undefined,
        }));
        setSpecialsProducts(standardizedData as any);
        setSpecialsTotalPages(Math.ceil(totalCount / limit));
        console.log("[page.tsx > fetchSpecials] Standardized Data being sent to context:", standardizedData); // <-- ADD LOG
        if (standardizedData.length > 0) addDynamicProducts(standardizedData);
      } catch (err: any) {
        setError(err.message);
        setSpecialsProducts([]);
      } finally {
        setIsSpecialsLoading(false);
      }
    };
    fetchSpecials();
    // --- MODIFIED --- Use submittedSpecialsQuery
}, [mainView, shopView, specialsStore, specialsFilter, pastOrderProductIds, loadingPastOrders, userId, activeSpecialsCategoryId, submittedSpecialsQuery, specialsCurrentPage]); 
  useEffect(() => {
    // UPDATED: Check mainView and shopView
    if (mainView === 'shop' && shopView === 'specials') {
      setSpecialsCurrentPage(1);
    }
    // --- MODIFIED --- Use submittedSpecialsQuery
  }, [mainView, shopView, specialsStore, specialsFilter, activeSpecialsCategoryId, submittedSpecialsQuery]); // <-- UPDATED dependencies

  // --- FIX: This hook now depends on mainView and shopView ---
  useEffect(() => {
    // Add guard to only run when Browse tab is active
    if (mainView !== 'shop' || shopView !== 'browse') {
      // Clear departments if not on browse tab to avoid stale data
      setDepartments([]);
      setCategories([]);
      setSubCategories([]);
      return;
    }
    if (!session?.access_token) return;

    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?level=0&store=${shopVendor}`, { headers })
        // ⭐️ --- START FIX --- ⭐️
        .then(res => {
            if (!res.ok) throw new Error(`Failed to fetch departments: ${res.status}`);
            return res.json();
        })
        // ⭐️ --- END FIX --- ⭐️
        .then(data => {
            if (Array.isArray(data)) setDepartments(data);
        })
        .catch(err => console.error("Error fetching shop departments:", err.message)); // Log err.message
  }, [mainView, shopView, shopVendor, session]);; // <-- ADDED mainView and shopView

  // --- FIX: This hook now depends on mainView and shopView ---
  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'browse') return; // Guard
    if (selectedDepartmentId === null || selectedDepartmentId === SPECIALS_DEPARTMENT_ID || !session?.access_token) {
        setCategories([]); return;
    }
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`, { headers })
        // ⭐️ --- START FIX --- ⭐️
        .then(res => {
            if (!res.ok) throw new Error(`Failed to fetch categories: ${res.status}`);
            return res.json();
        })
        // ⭐️ --- END FIX --- ⭐️
        .then(data => setCategories(Array.isArray(data) ? data : []))
        .catch(err => console.error("Error fetching shop categories:", err.message)); // Log err.message
  }, [mainView, shopView, selectedDepartmentId, shopVendor, session]); // <-- ADDED mainView and shopView

  // --- FIX: This hook now depends on mainView and shopView ---
  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'browse') return; // Guard
    if (selectedCategoryId === null || !session?.access_token) {
      setSubCategories([]); return;
    }
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?level=2&parent_id=${selectedCategoryId}&store=${shopVendor}`, { headers })
      // ⭐️ --- START FIX --- ⭐️
      .then(res => {
          if (!res.ok) throw new Error(`Failed to fetch sub-categories: ${res.status}`);
          return res.json();
      })
      // ⭐️ --- END FIX --- ⭐️
      .then(data => setSubCategories(Array.isArray(data) ? data : []))
      .catch(err => console.error("Error fetching shop sub-categories:", err.message)); // Log err.message
  }, [mainView, shopView, selectedCategoryId, shopVendor, session]);

  useEffect(() => {
    let activeId = null;
    if (selectedDepartmentId !== SPECIALS_DEPARTMENT_ID) {
        activeId = selectedSubCategoryId ?? selectedCategoryId ?? selectedDepartmentId;
    }
    setActiveShopCategoryId(activeId);
    setShopCurrentPage(1);
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

  useEffect(() => {
    if (!userId) return;
    setLoadingPastOrders(true);
    supabase.from('grocery_items').select('woolworths_product_id, coles_product_id').eq('user_id', userId)
      .then(({ data, error }) => {
        if (error) throw error;
        const ids = new Set<string>();
        data?.forEach(item => {
          if (item.woolworths_product_id) ids.add(item.woolworths_product_id);
          if (item.coles_product_id) ids.add(item.coles_product_id);
        });
        setPastOrderProductIds(ids);
      }).catch(err => console.error("Error fetching past orders:", err)).finally(() => setLoadingPastOrders(false));
  }, [userId]);


    useEffect(() => {
    const filters = {
      departmentId: selectedDepartmentId,
      categoryId: selectedCategoryId,
      subCategoryId: selectedSubCategoryId,
    };
    localStorage.setItem('shopFilters', JSON.stringify(filters));
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

// --- UPDATED useEffect for fetchProducts ---
  useEffect(() => {
    // UPDATED: Check mainView and shopView
    if (mainView !== 'shop' || shopView !== 'browse') return;

    if (!submittedShopQuery && !activeShopCategoryId && !searchByCategoryId) {
        setShopProducts([]);
        setIsShopLoading(false);
        return;
    }
    if (specialsSubFilter === 'on_my_past_orders' && loadingPastOrders) return;

    const controller = new AbortController();
    const signal = controller.signal;

    const fetchProducts = async () => {
      // ... (rest of the fetchProducts function is unchanged) ...
      setIsShopLoading(true);
      const limit = 20;
      let url = `${API_URL}/search_groceries?store=${shopVendor}&page=${shopCurrentPage}&limit=${limit}`;

      console.log('%c--- Fetching Main Shop Products ---', 'color: blue; font-weight: bold;');
      console.log('State before building main content URL:');
      console.log(`  - searchByCategoryId: ${searchByCategoryId}`);
      console.log(`  - activeShopCategoryId: ${activeShopCategoryId}`);
      console.log(`  - submittedShopQuery: "${submittedShopQuery}"`);

      if (submittedShopQuery) {
        url += `&query=${encodeURIComponent(submittedShopQuery)}`;
      } else if (searchByCategoryId) {
        url += `&category_db_id=${searchByCategoryId}`;
      } else if (activeShopCategoryId) {
        url += `&category_db_id=${activeShopCategoryId}`;
      } else if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID) {
        // ... (rest of the logic)
      }

      console.log('Final URL for main content:', url);
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;

      fetch(url, { headers, signal })
        .then(res => { if (!res.ok) throw new Error(`Request to ${res.url} failed with status ${res.status}`); return res.json(); })
        .then(data => {

          // ⭐️ --- THIS IS THE FIX --- ⭐️
          // We must add the price filter back in to handle results
          // from the Vector Search (Path A) which is not pre-filtered.
          const results = (data.results || []).filter((p: any) => 
              (p.price ?? 0) > 0 && 
              !String(p.availability).toLowerCase().includes('unavailable')
          );

          setShopProducts(results);
          handleShopProductsUpdate(results.map((p: any) => ({ ...p, vendor: shopVendor })), shopVendor);
          setShopTotalPages(Math.ceil((data.total_count || 0) / limit));
        })
        .catch(err => { if (err.name !== 'AbortError') setError(err.message) })
        .finally(() => setIsShopLoading(false));
    };

    fetchProducts();
    return () => controller.abort();

}, [mainView, shopView, shopVendor, shopCurrentPage, activeShopCategoryId, submittedShopQuery, selectedDepartmentId, specialsSubFilter, pastOrderProductIds, loadingPastOrders, session, searchByCategoryId]);  // --- UPDATED useEffect for fetchAlternativesForItem ---
 
useEffect(() => {
    // UPDATED: Check mainView
    if (mainView !== 'compare' || itemsToDisplayInComparison.length === 0) {
      setLoadingAlternatives(false);
      setComparisonError(null);
      setComparisonVariants({});
      return;
    }
    
    setLoadingAlternatives(true);
    setComparisonError(null);
    setComparisonVariants({});

    const fetchAlternativesForItem = async (item: GroceryItem) => {
      // ... (rest of the fetchAlternativesForItem function is unchanged) ...
       try {
          const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
          const itemForApi = { id: item.id, item_name: item.item_name, woolworths_product_id: item.woolworths_product_id, coles_product_id: item.coles_product_id, size: item.size };

          const response = await fetch(`${API_URL}/find_alternatives`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${supabaseAnonKey}` },
              body: JSON.stringify({ items: [itemForApi], storeFilter: comparisonStoreFilter }),
          });

          if (!response.ok) throw new Error(`Server responded with status: ${response.status}`);

          const data = await response.json();
          const result = data.alternatives?.[0];

          if (result && result.original_item && result.original_item.id) {
            setComparisonVariants(prev => ({
              ...prev,
              [result.original_item.id]: result.alternatives || []
            }));

            const alternativesForContext: GroceryItem[] = (result.alternatives || []).map((alt: CatalogEntry) => ({
                id: alt.id, db_id: alt.id, item_name: alt.name, price: alt.price, vendor: alt.store,
                image_url: alt.image_url, woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined,
                coles_product_id: alt.store === 'coles' ? alt.product_id : undefined, prices: { woolworths: [], coles: [] },
                category: 'Alternatives', size: alt.size, was_price: alt.was_price
            }));

            if (alternativesForContext.length > 0) {
                addDynamicProducts(alternativesForContext);
            }
          }
        } catch (e: any) {
          console.error(`Failed to fetch alternatives for item ${item.id}:`, e.message);
          setComparisonVariants(prev => ({ ...prev, [item.id]: [] }));
        }
    };

    Promise.allSettled(itemsToDisplayInComparison.map(fetchAlternativesForItem)).finally(() => {
      setLoadingAlternatives(false);
    });
  }, [mainView, itemsToDisplayInComparison, comparisonStoreFilter]);

const handleQuantityChange = useCallback((
      productId: number, // <-- Renamed from db_id
      delta: number,
      price: number,
      wasPrice?: number,
      itemName?: string 
  ) => {
      console.log(`[page.tsx > handleQuantityChange] Called with: ID=${productId}, Delta=${delta}, Price=${price}, WasPrice=${wasPrice}, ItemName=${itemName}`);
      cartContextHandleQuantityChange(productId, delta, price, wasPrice, itemName); // <-- Pass productId

  }, [ 
      cartContextHandleQuantityChange
  ]);

  const handleSpecialsCategoryChange = useCallback((level: number, id: number | null) => {
    setIsSpecialsLoading(true);
    setSpecialsSearchQuery("");
    setSubmittedSpecialsQuery(""); // --- NEW ---
    if (level === 0) { setSelectedSpecialsDepartmentId(id); setSelectedSpecialsCategoryId(null); setSelectedSpecialsSubCategoryId(null); }
    else if (level === 1) { setSelectedSpecialsCategoryId(id); setSelectedSpecialsSubCategoryId(null); }
    else if (level === 2) { setSelectedSpecialsSubCategoryId(id); }
  }, []);

  const handleShopCategoryChange = useCallback((level: number, id: number | null) => {
    setIsShopLoading(true);
    setShopSearchQuery("");
    setSubmittedShopQuery("");
    setSearchByCategoryId(null);
    if (level === 0) { setSelectedDepartmentId(id); setSelectedCategoryId(null); setSelectedSubCategoryId(null); }
    else if (level === 1) { setSelectedCategoryId(id); setSelectedSubCategoryId(null); }
    else if (level === 2) { setSelectedSubCategoryId(id); }
  }, []);

const handleSearchSubmit = useCallback((query: string) => {
    setIsShopLoading(true);
    setSubmittedShopQuery(query);
    setSelectedDepartmentId(null);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setActiveShopCategoryId(null);
    setSearchByCategoryId(null);
    setShopCurrentPage(1);
  }, []);

  const handleSpecialsSearchSubmit = useCallback((query: string) => {
    setSubmittedSpecialsQuery(query); // --- MODIFIED ---
    setSelectedSpecialsDepartmentId(null);
    setSelectedSpecialsCategoryId(null);
    setSelectedSpecialsSubCategoryId(null);
    setSpecialsCurrentPage(1);
    setSpecialsFilter('all');
  }, []);



  const handleCategorySelect = useCallback((suggestion: any) => {
    console.log('Category suggestion clicked. Setting searchByCategoryId to:', suggestion.id);

    setSubmittedShopQuery('');
    setShopSearchQuery('');
    setSelectedDepartmentId(null);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setSearchByCategoryId(suggestion.id);
  }, []);

  // --- NEW ---
  const handleSpecialsCategorySelect = useCallback((suggestion: any) => {
    console.log('Specials Category suggestion clicked. Setting activeSpecialsCategoryId to:', suggestion.id);
    
    // Clear text search state
    setSubmittedSpecialsQuery(''); 
    setSpecialsSearchQuery(''); 
    
    // Set the category ID to search for
    setActiveSpecialsCategoryId(suggestion.id);
    
    // Clear the manual dropdowns
    setSelectedSpecialsDepartmentId(null);
    setSelectedSpecialsCategoryId(null);
    setSelectedSpecialsSubCategoryId(null);

    setSpecialsCurrentPage(1); // Reset page
  }, []);

  const handleUpdateCart = (originalItemId: number, currentlySelectedId: number, newItem: CatalogEntry, originalPriceOfItemInCart: number, newItemPrice: number) => {
    const newItemForContext: GroceryItem = {
        id: newItem.id,
        db_id: newItem.id,
        item_name: newItem.name,
        price: newItem.price,
        vendor: newItem.store,
        image_url: newItem.image_url,
        woolworths_product_id: newItem.store === 'woolworths' ? newItem.product_id : undefined,
        coles_product_id: newItem.store === 'coles' ? newItem.product_id : undefined,
        prices: {
            woolworths: [],
            coles: []
        },
        category: 'Swapped Items',
        size: newItem.size,
        was_price: newItem.was_price
    };

    addDynamicProducts([newItemForContext]);

    setSelectedItems(prev => {
      const quantity = prev[currentlySelectedId]?.quantity || 1;
      const newState = { ...prev };
      delete newState[currentlySelectedId];
      newState[newItem.id] = { quantity, price: newItem.price };
      const savingFromSwap = (originalPriceOfItemInCart - newItemPrice) * quantity;
      adjustCurrentSessionSavings(savingFromSwap);
      return newState;
    });
  };

const useFlattenAndDedupeById = (sourceData: GroceriesData) => useMemo(() => {
    const allItems = Object.values(sourceData ?? {}).flat();
    const uniqueMap = new Map<number, GroceryItem>();

    for (const item of allItems) {
        // --- CHANGE IS HERE ---
        const canonicalId = item.id; // <-- Reverted to item.id

        if (canonicalId && typeof canonicalId === 'number' && (item.price ?? 0) > 0) {
            if (!uniqueMap.has(canonicalId)) {
                uniqueMap.set(canonicalId, item);
            } else {
                const existingItem = uniqueMap.get(canonicalId);
                console.warn(
                    `[DEBUG] ID Collision Detected in page.tsx for ID: ${canonicalId}.`,
                    `\n  - Existing Item: "${existingItem?.item_name}"`,
                    `\n  - Conflicting Item: "${item.item_name}"`,
                    `\n  Keeping the first item found.`
                );
            }
        }
    }
    return Array.from(uniqueMap.values());
}, [sourceData]);

const predictedItemsFlat = useFlattenAndDedupeById(groceries);
const orderedItemsFlat = useFlattenAndDedupeById(orderedGroceries);


  const handleShowPriceHistory = useCallback(async (productId: number, productName: string) => {
    setIsHistoryModalOpen(true);
    setIsHistoryLoading(true);
    setHistoryData([]);
    setSelectedProductForHistory({ id: productId, name: productName });
    let finalProductId = productId;
    
    // UPDATED: Check shopView
    if (shopView === 'predicted') {
      const item = [...predictedItemsFlat, ...orderedItemsFlat].find(p => p.id === productId);
      // ... (rest of the logic is unchanged) ...
      if (!item) { setIsHistoryLoading(false); return; }
      const vendorProductId = item.woolworths_product_id || item.coles_product_id;
      const store = item.woolworths_product_id ? 'woolworths' : 'coles';
      if (!vendorProductId || !store) { setIsHistoryLoading(false); return; }
      try {
        const { data: productData, error: productError } = await supabase.from('grocery_products').select('id').eq('product_id', vendorProductId).eq('store', store).limit(1).single();
        if (productError) throw new Error(`Could not find master product: ${productError.message}`);
        if (!productData) throw new Error('Master product record not found.');
        finalProductId = productData.id;
      } catch (error) { setIsHistoryLoading(false); return; }
    }
    try {
      const response = await fetch(`${API_URL}/get-price-history`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` }, body: JSON.stringify({ productId: finalProductId }), });
      if (!response.ok) throw new Error("Failed to fetch price history");
      const data = await response.json();
      setHistoryData(data.history || []);
    } catch (error) { setHistoryData([]); } finally { setIsHistoryLoading(false); }
  }, [shopView, session, predictedItemsFlat, orderedItemsFlat, supabase]); // <-- UPDATED dependencies

  useEffect(() => {
    setPredictedItemsInContext(predictedItemsFlat);
    setOrderedItemsInContext(orderedItemsFlat);
  }, [predictedItemsFlat, setPredictedItemsInContext, orderedItemsFlat, setOrderedItemsInContext]);

  const isPastOrdersView = shopView === 'predicted' && predictionView === 'past'; // <-- UPDATED

const filteredPredictedItems = useMemo(() => {
    if (mainView !== 'shop' || shopView !== 'predicted') return [];

    // 1. Use the *already de-duplicated* flat list as the source
    const sourceItems = isPastOrdersView ? orderedItemsFlat : predictedItemsFlat;

    let itemsToDisplay: GroceryItem[] = [];

    // 2. Filter by category *from the flat list*
    if (filteredCategory === "All") {
        itemsToDisplay = sourceItems;
    } else {
        itemsToDisplay = sourceItems.filter(item => item.category === filteredCategory);
    }
    
    // 3. Filter by vendor
    if (predictedVendorFilter !== 'all') {
      itemsToDisplay = itemsToDisplay.filter(i => predictedVendorFilter === 'woolworths' ? !!i.woolworths_product_id : !!i.coles_product_id);
    }

    // 4. Apply 'past orders' name-uniqueness logic (if needed)
    if (isPastOrdersView) {
      const seenNames = new Set<string>();
      itemsToDisplay = itemsToDisplay.filter(item => {
        if (seenNames.has(item.item_name)) {
          return false;
        }
        seenNames.add(item.item_name);
        return true;
      });
    }

    // 5. Final filter for valid items (already done by useFlattenAndDedupeById, but good for safety)
    return itemsToDisplay.filter(i => typeof i.id === 'number' && (i.price ?? 0) > 0);

  }, [
      mainView, 
      shopView, 
      filteredCategory, 
      predictedVendorFilter, 
      isPastOrdersView, 
      predictedItemsFlat, // <-- Changed from groceries
      orderedItemsFlat    // <-- Changed from orderedGroceries
  ]);
  const handleSelectAll = useCallback(() => {
    const itemsToSelect = filteredPredictedItems;
    const newSelectedItems = itemsToSelect.reduce((acc, item) => {
      if (item && typeof item.id === 'number') acc[item.id] = { quantity: 1, price: item.price || 0 };
      return acc;
    }, {} as Record<number, SelectedItem>);
    setSelectedItems(newSelectedItems);
  }, [filteredPredictedItems, setSelectedItems]);

const handlePredictionViewChange = useCallback((view: 'next' | 'past') => {
    setPredictionView(view);
    setFilteredCategory("All"); // Reset filter on view change
  }, []);

const allAvailableCategories = useMemo(() => {
      const currentData = predictionView === 'next' ? groceries : orderedGroceries;
      const allCats = new Set<string>(["All"]);
      Object.keys(currentData).forEach(cat => allCats.add(cat));

      allCats.delete("Next Shop Prediction");
      allCats.delete("All Past Orders");

      const otherCategories = Array.from(allCats).filter(
          cat => cat && cat !== "All"
      );

      otherCategories.sort();

      return ["All", ...otherCategories];
  }, [groceries, orderedGroceries, predictionView]);


  const groupedPredictedItems = useMemo(() => {
      const map = new Map<string, GroceryItem[]>();
      filteredPredictedItems.forEach((item) => {
        const cat = item.category || 'Uncategorized';
        if (!map.has(cat)) map.set(cat, []);
        map.get(cat)!.push(item);
      });
      return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredPredictedItems]);

  const sidebarStats = useMemo(() => {
    const totalItems = Object.values(selectedItems).reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = Object.values(selectedItems).reduce((sum, item) => sum + (item.quantity * item.price), 0);
    return { totalItems, totalPrice, predictedSavings: 0, currentSessionSavings, totalLifetimeSavings };
  }, [selectedItems, currentSessionSavings, totalLifetimeSavings]);

const getItemData = useCallback((target_db_id: number): any => {
    // 1. Check the allProductsForCart from the context
    const foundItem = allProductsForCart.find(item => item && (item.id === target_db_id || item.db_id === target_db_id));
    if (foundItem) return foundItem;
  
    // 2. Fallback: Check the *current* analysis data for alternatives
    if (analysis) {
      for (const rec of analysis.recommendations) {
        if (rec.original_item.db_id === target_db_id) {
          return { ...rec.original_item, item_name: rec.original_item.name };
        }
        const altMatch = rec.alternatives?.find(a => a.db_id === target_db_id);
        if (altMatch) {
          return {
            ...altMatch, id: altMatch.db_id, item_name: altMatch.name, vendor: altMatch.store,
            woolworths_product_id: altMatch.store === 'woolworths' ? alt.product_id : undefined,
            coles_product_id: altMatch.store === 'coles' ? alt.product_id : undefined,
          };
        }
      }
    }
    return undefined;
  }, [allProductsForCart, analysis]); // <-- Depends on context and local state

const toggleAxis = (axis: Axis) => setSelectedAxes(prev => prev.includes(axis) ? prev.filter(a => a !== axis) : [...prev, axis]);
  
  // --- 1. ⭐️ FIX: handleAnalyze ---
  // This function now analyzes `originalItemsForComparison` instead of `cartEntries`
  // and correctly filters based on `comparisonStoreFilter`.
  const handleAnalyze = async () => {
    if (isTrialUser && recommendationCredits < 1) {
        toast.error("You're out of recommendation credits for today.");
        return;
    }

    setAnalysisLoading(true);
    setAnalysisError(null);
    setAnalysis(null);
    setAppliedSwaps({});

    try {
        if (!session) throw new Error('You must be logged in to analyze your cart');
        
        // --- 💡 CHANGED: We iterate over originalItemsForComparison ---
        const itemsForAnalysis = originalItemsForComparison.map((item) => {
            if (!item) return null;
            
            let vendorForAnalysis: 'woolworths' | 'coles' | undefined;
            let skuForAnalysis: string | undefined;

            // --- 💡 THIS IS THE CORRECTED LOGIC ---
            if (comparisonStoreFilter === 'woolworths') {
                if (item.woolworths_product_id) {
                    vendorForAnalysis = 'woolworths';
                    skuForAnalysis = item.woolworths_product_id;
                } else {
                    return null; // 👈 Skip non-Woolworths items
                }
            } else if (comparisonStoreFilter === 'coles') {
                if (item.coles_product_id) {
                    vendorForAnalysis = 'coles';
                    skuForAnalysis = item.coles_product_id;
                } else {
                    return null; // 👈 Skip non-Coles items
                }
            } else { // comparisonStoreFilter === 'all'
                // Use the first available vendor
                if (item.woolworths_product_id) {
                    vendorForAnalysis = 'woolworths';
                    skuForAnalysis = item.woolworths_product_id;
                } else if (item.coles_product_id) {
                    vendorForAnalysis = 'coles';
                    skuForAnalysis = item.coles_product_id;
                } else {
                    return null; // Skip items with no vendor ID
                }
            }
            // --- 💡 END OF CORRECTION ---
            
            if (!vendorForAnalysis || !skuForAnalysis) return null;

            // Get quantity from the *live* cart state
            const quantity = selectedItems[item.id]?.quantity || 1;

            return { db_id: item.id, product_id: skuForAnalysis, vendor: vendorForAnalysis, name: item.item_name, quantity, price: item.price, image_url: item.image_url, category_path: item.category };
        }).filter(Boolean);

        if (!itemsForAnalysis.length) {
            // This is not an error, just means no items matched the filter
            setAnalysis({ overall_alignment: 0, alignment_breakdown: {}, recommendations: [] }); // Set empty results
            setAnalysisLoading(false);
            return;
        }
        
        const res = await fetch(`${API_URL}/analyze-cart`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({ items: itemsForAnalysis, axes: selectedAxes })
        });

        const resultData = await res.json();
        if (!res.ok) throw new Error(resultData.error || resultData.message || `HTTP ${res.status}`);

        setAnalysis(resultData);
        if (isTrialUser) await decrementRecommendationCredits(1);
        
        // Add new alternatives to the cart context
        if (resultData.recommendations) {
            const allAlternatives = resultData.recommendations.flatMap((rec: RecommendationFromAnalysis) => rec.alternatives);
            
            // --- FIX START ---
            addDynamicProducts(allAlternatives.map((alt: AlternativeFromAnalysis) => {
                // Use the robust check from your other components
                const canonicalId = (alt as any).db_id || (alt as any).id;
                
                return {
                    id: canonicalId, // <-- Use the found ID
                    db_id: canonicalId, // <-- Use the found ID
                    item_name: alt.name,
                    price: alt.price,
                    vendor: alt.store,
                    image_url: alt.image_url,
                    woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined,
                    coles_product_id: alt.store === 'coles' ? alt.product_id : undefined,
                    prices: { woolworths: [], coles: [] },
                    category: alt.canonical_department || 'Alternatives',
                    size: (alt as any).size,
                    was_price: (alt as any).was_price, // Include was_price
                };
            }));
        }
    } catch (e: any) {
        setAnalysisError(e.message || "Failed to analyze cart.");
        setAnalysis(null);
    } finally {
        setAnalysisLoading(false);
    }
  };

const onAcceptSwap = async (originalItem: OriginalItemFromAnalysis, replacementAlternative: AlternativeFromAnalysis, index: number) => {
    console.log(
      `%c[page.tsx] onAcceptSwap (index: ${index})`,
      "color: green; font-weight: bold;",
      {
        originalItem,
        replacementAlternative,
        "selectedItems (before)": { ...selectedItems },
        "appliedSwaps (before)": { ...appliedSwaps },
      }
    );

    const originalDbId = originalItem.db_id;
    
    // --- FIX: Use replacementAlternative, not bestAlternative ---
    const replacementDbId = (replacementAlternative as any).db_id || (replacementAlternative as any).id;

    if (!replacementDbId) {
        console.error(`[page.tsx] onAcceptSwap SKIPPED: Replacement item has no 'id' or 'db_id'!`, replacementAlternative);
        return; // Skips this iteration
    }

    const originalCartItem = selectedItems[originalDbId];
    if (!originalCartItem) {
      console.error(
        `[page.tsx] onAcceptSwap ABORTED: Original item (ID: ${originalDbId}) not found in selectedItems.`
      );
      return;
    }

    // 1. Update the cart context
    contextHandleSwap(originalDbId, replacementDbId, replacementAlternative.price, originalCartItem.quantity);
    
    // 2. Update applied swaps
    setAppliedSwaps(prev => ({ ...prev, [originalDbId]: { replacement_db_id: replacementDbId } }));

    // 3. Build the new item object
    // --- FIX: Use replacementAlternative for all properties ---
    const newItemForUI: GroceryItem = {
        id: replacementDbId,
        db_id: replacementDbId,
        item_name: replacementAlternative.name,
        price: replacementAlternative.price,
        vendor: replacementAlternative.store,
        image_url: replacementAlternative.image_url,
        woolworths_product_id: replacementAlternative.store === 'woolworths' ? replacementAlternative.product_id : undefined,
        coles_product_id: replacementAlternative.store === 'coles' ? replacementAlternative.product_id : undefined,
        prices: { woolworths: [], coles: [] }, // Not needed for this view
        category: replacementAlternative.canonical_department || 'Alternatives',
        size: (replacementAlternative as any).size,
        was_price: (replacementAlternative as any).was_price,
    };
    
    // --- THIS IS THE CRITICAL FIX 💡 ---
    // Add the new item to the context so SideCart can find it
    addDynamicProducts([newItemForUI]);

    // 4. Update the local UI state
    setItemsToDisplayInComparison(prevItems => {
        const newItemsList = [...prevItems];
        if (index < 0 || index >= newItemsList.length) {
            console.error("Failed to swap item: Invalid index.", index);
            return prevItems;
        }
        
        newItemsList[index] = newItemForUI; // <-- Replaces at the correct, stable index
        return newItemsList;
    });
  };
  // --- 2. ⭐️ FIX: handleSwapBack ---
  // (Your existing handleSwapBack logic from the last fix is correct, no changes needed here)
const handleSwapBack = async (originalItemDbId: number, index: number) => {
    console.log(
      `%c[page.tsx] handleSwapBack (index: ${index})`,
      "color: red; font-weight: bold;",
      {
        originalItemDbId,
        "selectedItems (at call)": { ...selectedItems },
        "appliedSwaps (at call)": { ...appliedSwaps },
      }
    );

    const swapToUndo = appliedSwaps[originalItemDbId];
    if (!analysis || !swapToUndo) {
      console.error(
        `[page.tsx] handleSwapBack ABORTED: No swap data found for ID: ${originalItemDbId}.`,
        { analysis: !!analysis, swapToUndo }
      );
      return;
    }
    
    const originalItemFromList = originalItemsForComparison.find(item => item.id === originalItemDbId);
    if (!originalItemFromList) {
        console.error("[page.tsx] handleSwapBack ABORTED: Can't swap back: original item not found in stable list.");
        return;
    }

    const { replacement_db_id } = swapToUndo;
    const replacementCartItem = selectedItems[replacement_db_id]; // <-- This is the key check
    
    if (!replacementCartItem) {
        console.error(
          `[page.tsx] handleSwapBack FAILED: "replacement item not in cart".`,
          {
            lookingFor_replacement_db_id: replacement_db_id,
            "selectedItems (available keys)": Object.keys(selectedItems),
          }
        );
        return; 
    }
    const quantityToSwap = replacementCartItem.quantity; 

    // 1. Call context swap
    contextHandleSwap(replacement_db_id, originalItemDbId, originalItemFromList.price, quantityToSwap);
    
    if (replacementCartItem && replacementCartItem.price < originalItemFromList.price) {
        const lostSavingAmount = (originalItemFromList.price - replacementCartItem.price) * quantityToSwap;
        adjustCurrentSessionSavings(-lostSavingAmount);
    }

    // 2. Update applied swaps
    const newAppliedSwaps = { ...appliedSwaps };
    delete newAppliedSwaps[originalItemDbId];
    setAppliedSwaps(newAppliedSwaps);

    // 3. Update the local itemsForComparison list
    setItemsToDisplayInComparison(prevItems => {
        const newItemsList = [...prevItems];
        if (index < 0 || index >= newItemsList.length) {
             console.error("Failed to swap back item: Invalid index.", index);
            return prevItems;
        }

        // Optional safety check
        if (prevItems[index].id !== replacement_db_id) {
            console.warn(`Swap back index mismatch. Expected item ${replacement_db_id} at index ${index}, but found ${prevItems[index].id}. Swapping anyway.`);
        }

        newItemsList[index] = originalItemFromList; // <-- Replaces at the correct, stable index
        return newItemsList;
    });
  };

const onApplyAll = async () => {
    if (!analysis?.recommendations) return;
    
    const newAppliedSwapsState: typeof appliedSwaps = {};
    let newItemsForComparison = [...itemsToDisplayInComparison]; // Start with a copy

    // --- 💡 THIS IS THE FIX 💡 ---
    const newProductsForContext: GroceryItem[] = []; // List to collect new items

    // Get all quantities *before* swapping
    const quantitiesToSwap: Record<number, number> = {};
    for (const rec of analysis.recommendations) {
        const originalDbId = rec.original_item.db_id;
        const originalCartItem = selectedItems[originalDbId];
        if (originalCartItem?.quantity > 0) {
            quantitiesToSwap[originalDbId] = originalCartItem.quantity;
        }
    }

    analysis.recommendations.forEach((rec, index) => { // Use .forEach
        const originalDbId = rec.original_item.db_id;
        const quantityToSwap = quantitiesToSwap[originalDbId];

        if (quantityToSwap > 0 && rec.alternatives.length > 0) {
            const bestAlternative = rec.alternatives[0];
            
            // 1. Use contextHandleSwap
            contextHandleSwap(originalDbId, bestAlternative.db_id, bestAlternative.price, quantityToSwap);
            
            // 2. Update applied swaps state
            newAppliedSwapsState[originalDbId] = { replacement_db_id: bestAlternative.db_id };

            // 3. Build the new item object
            const newItemForUI: GroceryItem = {
                id: bestAlternative.db_id,
                db_id: bestAlternative.db_id,
                item_name: bestAlternative.name,
                price: bestAlternative.price,
                vendor: bestAlternative.store,
                image_url: bestAlternative.image_url,
                woolworths_product_id: bestAlternative.store === 'woolworths' ? bestAlternative.product_id : undefined,
                coles_product_id: bestAlternative.store === 'coles' ? bestAlternative.product_id : undefined,
                prices: { woolworths: [], coles: [] },
                category: bestAlternative.canonical_department || 'Alternatives',
                size: (bestAlternative as any).size,
                was_price: (bestAlternative as any).was_price,
            };

            // --- 💡 THIS IS THE FIX 💡 ---
            newProductsForContext.push(newItemForUI); // Add to our collection
            
            // 4. Update the local itemsForComparison list
            if (index >= 0 && index < newItemsForComparison.length) {
                newItemsForComparison[index] = newItemForUI;
            } else {
                console.error(`Apply All: Index ${index} out of bounds.`);
            }
        }
    });
    
    // --- 💡 THIS IS THE FIX 💡 ---
    if (newProductsForContext.length > 0) {
        addDynamicProducts(newProductsForContext); // Call context ONCE
    }
    
    setAppliedSwaps(newAppliedSwapsState);
    setItemsToDisplayInComparison(newItemsForComparison); // Set the final updated list
  };
  
const handleChangeMainView = (newView: MainView) => {
    if (newView === 'compare') {
      const itemsInCartRightNow = Object.keys(selectedItems)
        .filter(idStr => selectedItems[Number(idStr)]?.quantity > 0)
        .map(idStr => {
          const itemId = Number(idStr);
          const item = allProductsForCart.find(p => p.id === itemId);
          return item;
        })
        .filter((item): item is GroceryItem => !!item);
      
      // Set the dynamic list for the UI
      setItemsToDisplayInComparison(itemsInCartRightNow);
      // Set the stable list for analysis
      setOriginalItemsForComparison(itemsInCartRightNow); 
      
      // Reset state for the new view
      setAnalysis(null);
      setAppliedSwaps({});
      setCompareView('price'); // Default to price view
    }
    setMainView(newView);
  };

useEffect(() => {
    // When the mainView changes to 'compare'
    if (mainView === 'compare') {
        
      // ⭐️ NEW FIX: Prevent the Compare Tour from launching if the Main Tour is active.
      // This stops it from auto-starting when the Main Tour navigates you here.
      if (showGroceriesTour) return; 

      // AND we have confirmed the user has NOT seen the tour
      if (!hasSeenCompareTour) {
        // Show the tour
        setShowCompareTour(true);
      }
    }
  }, [mainView, hasSeenCompareTour, showGroceriesTour]);
  
const getStripe = async () => {
    const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!STRIPE_PUBLISHABLE_KEY) {
      throw new Error("Stripe public key is not set.");
    }
    return await loadStripe(STRIPE_PUBLISHABLE_KEY);
};

// --- FIX: Corrected syntax errors in this function ---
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

        } else if (isAndroid) {
            // --- 2. NATIVE ANDROID FLOW (Stripe + In-App Browser) ---
            const returnUrl = `https://enjoycovered.com/payment-return`;

            let pageLoadedListener: any = null;
            let finishedListener: any = null;

            const cleanupListeners = () => {
                if (pageLoadedListener) pageLoadedListener.remove();
                if (finishedListener) finishedListener.remove();
            };
            
            pageLoadedListener = await Browser.addListener('browserPageLoaded', (info) => {
                console.log('In-app browser loaded URL:', info.url);

                if (info.url.startsWith(returnUrl)) {
                    cleanupListeners(); 
                
                    const url = new URL(info.url);
                    if (url.searchParams.get('session_id')) { // Stripe adds session_id on success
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
            // --- 3. WEB FLOW (Stripe Redirect) ---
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

// --- FIX 2: Add this new handler function ---
const handleRestorePurchases = async () => {
  // Only run this on iOS
  if (!isIOS) return;

  // Use isRedirecting to disable buttons and prevent double-clicks
  setIsRedirecting(true);
  try {
    const success = await restorePurchases();
    if (success) {
      // The iapService shows a success toast
      // We can also close the popup
      setShowUpgradePopup(false);
    }
    // The iapService already shows an error toast if it fails
  } catch (error: any) {
    console.error("Restore failed:", error);
    toast.error(error.message || "Failed to restore purchases.");
  } finally {
    // Re-enable buttons
    setIsRedirecting(false);
  }
};
  // --- NEW: Add useEffect to check trial status (from SideCart) ---
  useEffect(() => {
    if (isTrialUser && trialEndsAt) {
      const trialEndDate = moment(trialEndsAt);
      const now = moment();
      setIsTrialEnded(trialEndDate.diff(now, 'days') <= 0);
    }
  }, [isTrialUser, trialEndsAt]);
  
const renderPredictedView = () => {
    if (hasPendingInvoices) {
      return (
        <motion.div
          key="syncing-view"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex flex-col items-center justify-center text-center space-y-6 py-20 px-6 rounded-2xl mx-auto max-w-2xl overflow-hidden relative border ${
            theme === 'dark' 
            ? 'bg-gradient-to-br from-gray-800 to-gray-900 border-blue-700/50' 
            : 'bg-gradient-to-br from-white to-gray-50 border-blue-200 shadow-lg'
          }`}
        >
          {/* Pulsating Glow Effect */}
          <div className="absolute -top-1/4 -left-1/4 w-full h-full bg-blue-400/10 blur-[120px] rounded-full animate-pulse -z-10" />

          {/* Animated Sync Icon */}
          <div className={`relative flex items-center justify-center w-16 h-16 rounded-full ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'}`}>
            <RefreshCw className={`w-8 h-8 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-500'} animate-spin`} style={{ animationDuration: '2s' }} />
            {/* Ping animation */}
            <div className={`absolute inset-0 rounded-full border-4 ${theme === 'dark' ? 'border-blue-700/30' : 'border-blue-200/50'} animate-ping`} />
          </div>
          
          <div className="space-y-2">
            <h3 className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Syncing Your Invoices...
            </h3>
            
            <p className={`text-lg max-w-md ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              This may take 1-2 minutes. We'll send you a wrap-up email with fascinating insights when it's done and this page will refresh automatically. <br></br><br></br>Feel Free to browse the rest of the features in the meantime. 
            </p>
          </div>
        </motion.div>
      );
    }


        const vendor = predictedVendorFilter;
if (
      (vendor !== 'all' && !invoiceStatusByStore[vendor]) ||
      (vendor === 'all' && !invoiceStatusByStore.woolworths && !invoiceStatusByStore.coles)
    ) {
        return (
            <InvoiceUploadPrompt
                theme={theme}
                extensionInstalled={extensionInstalled}
                onStartWoolworthsSync={startWoolworthsSync}
                onStartColesSync={startColesSync}

            />
        );
    }


    if (isLoadingGroceries) return <div className="flex justify-center py-8"><CustomLoader className="mr-3" size={48} speed="fast" /></div>;
    if (groupedPredictedItems.length === 0) {
        return (
            <div className={`text-center py-16 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}>
                <Inbox size={52} className="mx-auto mb-4 text-gray-400" />
                <h3 className={`text-xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>No Items to Display</h3>
                <p className="mt-2 text-sm">Your lists are currently empty for this view.</p>
                <p className="mt-1 text-sm">Try changing the category filter or vendor selection.</p>
            </div>
        );
    }

    return (
      <div className="space-y-8">
        {groupedPredictedItems.map(([category, items]) => (
          <div key={category}>
            <h2 className={`text-2xl font-bold mb-4 pl-2 border-l-4 ${theme === 'dark' ? 'border-blue-500 text-gray-100' : 'border-blue-500 text-gray-800'}`}>
              {category}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {items.map(p => {
                const isWoolies = !!p.woolworths_product_id;
                const isColes = !!p.coles_product_id;
                return (
                  <ShopProductCard
                    key={p.id}
                    id={p.id}
                    image_url={p.image_url ?? undefined}
                    product_name={p.item_name}
                    price={p.price}
                    was_price={p.was_price}
                    save_amount={p.save_amount}
                    category={p.category}
                    selectedQuantity={selectedItems[p.id]?.quantity || 0}
                    onQuantityChange={(id, delta, price, wasPrice) => handleQuantityChange(id, delta, price, wasPrice, p.item_name)}
                    onShowHistory={handleShowPriceHistory}
                    theme={theme}
                    woolworths={isWoolies}
                    coles={isColes}
                    estimated_next_purchase={p.estimated_next_purchase}
                    predicted_quantity={p.predicted_quantity}
                    size={p.size}
                    onImageClick={handleProductImageClick}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // --- MODIFIED --- (Added no results logic)
  const renderSpecialsView = () => {
    if (isSpecialsLoading) {
      return (
        <SearchLoadingState
          text="Searching for the Best specials for you..."
          theme={theme}
        />
      );
    }
    if (!isSpecialsLoading && specialsProducts.length === 0) {
      return (
        <div className={`text-center py-16 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}>
          <BadgePercent size={52} className="mx-auto mb-4 text-gray-400" />
          <h3 className={`text-xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
            {/* Show a specific message if they were searching */}
            {submittedSpecialsQuery // --- MODIFIED ---
              ? `No Specials Found for "${submittedSpecialsQuery}"`
              : "No Specials Found"
            }
          </h3>
          <p className="mt-2 text-sm">We couldn't find any products on special matching your search.</p>
          <p className="mt-1 text-sm">Try changing the search term or adjusting your filters.</p>
        </div>
      );
    }

    // This is the existing code
    return (
      <ShopProductsSection
        products={specialsProducts}
        isLoading={isSpecialsLoading}
        theme={theme}
        selectedItems={selectedItems}
        onQuantityChange={handleQuantityChange}
        onShowHistory={handleShowPriceHistory}
        title="Specials"
        currentPage={specialsCurrentPage}
        totalPages={specialsTotalPages}
        onPageChange={setSpecialsCurrentPage}
        onImageClick={handleProductImageClick}
      />
    );
  };

  const AnalyzedItemCard = ({ item, theme }: { item: ComparisonGroceryItem; theme: "light" | "dark" }) => {
  const isDarkMode = theme === 'dark';
  return (
    <div className={`flex items-center p-3 rounded-lg border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
      <div className="relative w-12 h-12 flex-shrink-0 mr-3">
        <Image
          src={getImageUrl(item)}
          alt={item.item_name}
          fill
          className="object-contain rounded"
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
          {item.item_name}
        </p>
        <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          {item.size || 'Standard size'}
        </p>
      </div>
      <p className={`text-sm font-semibold ml-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
        ${item.price.toFixed(2)}
      </p>
    </div>
  );
};

const renderPriceComparisonView = () => {
    // --- NEW CHECK: If no items in comparison list, show empty state ---
    if (itemsToDisplayInComparison.length === 0) {
      return (
        <div className={`flex flex-col items-center justify-center text-center py-20 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}>
          <ShoppingCart size={64} className={`mx-auto mb-6 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-300'}`} />
          <h3 className={`text-2xl font-bold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
            Your Cart is Empty
          </h3>
          <p className="mt-3 text-lg max-w-md mx-auto">
            Add items to your cart to unlock Price Comparisons and Smart Recommendations.
          </p>
          <p className={`mt-2 text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
            We need items to analyze before we can find you better deals!
          </p>
          
          <button
            onClick={() => {
                setMainView('shop');
                setShopView('browse'); // Or 'browse' if you prefer
            }}
            className="mt-8 px-8 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full font-semibold shadow-lg transition-all transform hover:scale-105"
          >
            Start Shopping
          </button>
        </div>
      );
    }

    // --- Existing logic for when items exist ---
    return (
      <GlobalPriceComparisonView
        // --- ⭐️ FIX: Pass the correct item list ---
        items={itemsToDisplayInComparison}
        comparisonVariants={comparisonVariants}
        onUpdateCart={handleUpdateCart}
        theme={theme}
        selectedItems={selectedItems}
        onBack={() => setMainView('shop')}
        storeFilter={comparisonStoreFilter}
        isLoading={loadingAlternatives}
        
        // --- NEW Lifted Props ---
        compareView={compareView}
        setCompareView={setCompareView} 
        analysis={analysis}
        analysisLoading={analysisLoading}
        analysisError={analysisError}
        appliedSwaps={appliedSwaps}
        selectedAxes={selectedAxes}
        isTrialUser={isTrialUser}
        recommendationCredits={recommendationCredits}
        handleAnalyze={handleAnalyze}
        onAcceptSwap={onAcceptSwap}
        handleSwapBack={handleSwapBack}
        onApplyAll={onApplyAll}
        toggleAxis={toggleAxis}
        onShowUpgradePopup={() => setShowUpgradePopup(true)}
        isMobile={isMobile}
      />
    );
  };
    // --- Main component rendering ---
 return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <GuidedTour steps={smartGroceriesTourSteps} isOpen={showGroceriesTour} onClose={handleTourComplete} onComplete={handleTourComplete} onStepChange={handleTourStepChange} />
      <GuidedTour 
        steps={postSyncTourSteps} 
        isOpen={showPostSyncTour} 
        onClose={() => {
          setShowPostSyncTour(false);
          window.location.reload(); // Reload after they close the tour
        }} 
        onComplete={() => {
          setShowPostSyncTour(false);
          window.location.reload(); // Reload after they complete the tour
        }} 
      />
      <GuidedTour
              steps={compareTourSteps}
              isOpen={showCompareTour}
              onClose={handleCompareTourComplete}
              onComplete={handleCompareTourComplete}
            />
    <UpgradePopup
        isOpen={showUpgradePopup}
        onClose={() => setShowUpgradePopup(false)}
        onUpgradeClick={handleUpgradeNowClick}
        onRestoreClick={handleRestorePurchases}
        isTrialEnded={isTrialEnded}
        isRedirecting={isShowingCheckoutLoader}
        isIOS={isIOS}
        isIAPReady={true} // Set to true for web flow
        isUserIdentified={true} // Set to true for web flow
      />
      <AnimatePresence>
  {productImageModal.isOpen && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-white/80 flex items-center justify-center z-50 p-4"
      onClick={() => setProductImageModal({ isOpen: false, url: '', name: '' })}
    >
      <motion.div
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.8 }}
        className="max-w-xl w-full bg-white dark:bg-gray-500 rounded-xl shadow-2xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold mb-4 text-center dark:text-white">{productImageModal.name}</h3>
        <div className="relative w-full h-96">
          {/* Using Image component to display the zoomed product image */}
          <Image
            src={productImageModal.url}
            alt={productImageModal.name}
            layout="fill"
            objectFit="contain"
            priority // Load this high priority since it's a modal
          />
        </div>
        {/* Close Button */}
        <button
          onClick={() => setProductImageModal({ isOpen: false, url: '', name: '' })}
          className="absolute top-3 right-3 p-2 rounded-full bg-gray-200/50 dark:bg-gray-700/50 hover:bg-gray-300/70 dark:hover:bg-gray-600/70 text-gray-800 dark:text-white transition-colors"
          aria-label="Close image zoom"
        >
          <X size={20} />
        </button>
      </motion.div>
    </motion.div>
  )}
</AnimatePresence>

<NavBar 
        theme={theme} 
        toggleTheme={toggleTheme} 
        subscriptionStatus={subscriptionStatus} 
        trialEndsAt={trialEndsAt} 
        title={pageTitle}
      />
      <PriceHistoryModal isOpen={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} productName={selectedProductForHistory?.name || ''} history={historyData} isLoading={isHistoryLoading} theme={theme} />
      <VideoTutorialModal
        isOpen={tutorialVideo.isOpen}
        onClose={closeTutorial}
        title={tutorialVideo.title}
        videoSrc={tutorialVideo.src}
        theme={theme}
      />
      <AnimatePresence>
        {showUploadPrompt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowUploadPrompt(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative"
              onClick={(e) => e.stopPropagation()}
            >
              <InvoiceUploadPrompt
                theme={theme}
                extensionInstalled={extensionInstalled}
                onStartWoolworthsSync={startWoolworthsSync}
                onStartColesSync={startColesSync}
              />
              <button
                onClick={() => setShowUploadPrompt(false)}
                className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${
                  theme === 'dark'
                    ? 'text-gray-400 bg-gray-900/50 hover:bg-gray-700/70 hover:text-white'
                    : 'text-gray-500 bg-white/50 hover:bg-gray-200/70 hover:text-gray-800'
                }`}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <InvoiceSyncManager
        onSuccess={handleSyncSuccess}
        isSyncing={isSyncing}
        progress={progress}
        statusText={statusText}
        promptConfig={promptConfig}
        setPromptConfig={setPromptConfig}
        showCompletionPrompt={showCompletionPrompt}
        setShowCompletionPrompt={setShowCompletionPrompt}
        completedStore={completedStore}
        currentQuote={currentQuote}
      />

      <div className="flex">
        <div className="hidden lg:block">
          {/* This now correctly uses the context state */}
          <Sidebar theme={theme} userName={userNickname} stats={sidebarStats} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} onboardingComplete={onboardingCompleteFromContext} />
        </div>        
        {isUserDataLoading ? (
          <main className="flex-1 flex items-center justify-center">
             <CustomLoader className="mr-3" size={48} speed="fast" />
          </main>
        ) : (
          <main className="flex-1 overflow-y-auto px-4 main-content-padding">
              <div className="max-w-7xl mx-auto">
              <div id="enhanced-controls-section" className="relative z-20">
              
              {/* --- ⭐️⭐️⭐️ THIS IS THE FIX ⭐️⭐️⭐️ --- */}
              {/* --- All compareView and analysis props are now passed in --- */}
              <EnhancedControls
                mainView={mainView}
                onMainViewChange={handleChangeMainView}
                shopView={shopView}
                onShopViewChange={setShopView}
                cartItemCount={sidebarStats.totalItems} // <-- NEW prop
                
                theme={theme}
                
                // "Predicted" (For You) Props
                filteredCategory={filteredCategory}
                setFilteredCategory={setFilteredCategory}
                predictedCategories={allAvailableCategories}
                handleSelectAll={handleSelectAll}
                handleSelectNone={() => setSelectedItems({})}
                predictedVendorFilter={predictedVendorFilter}
                setPredictedVendorFilter={setPredictedVendorFilter}
                predictionView={predictionView}
                setPredictionView={handlePredictionViewChange}

                // "Browse" Props
                shopVendor={shopVendor}
                setShopVendor={setShopVendor}
                departments={departments}
                categories={categories}
                subCategories={subCategories}
                selectedDepartmentId={selectedDepartmentId}
                selectedCategoryId={selectedCategoryId}
                selectedSubCategoryId={selectedSubCategoryId}
                onShopCategoryChange={handleShopCategoryChange}
                activeShopCategoryId={activeShopCategoryId}
                onSearchSubmit={handleSearchSubmit}
                shopSearchQuery={shopSearchQuery}
                onShopSearchQueryChange={setShopSearchQuery}
                onCategorySelect={handleCategorySelect}
                
                // "Specials" Props
                specialsStore={specialsStore}
                setSpecialsStore={setSpecialsStore}
                specialsFilter={specialsFilter}
                setSpecialsFilter={setSpecialsFilter}
                specialsDepartments={specialsDepartments}
                specialsCategories={specialsCategories}
                specialsSubCategories={specialsSubCategories}
                selectedSpecialsDepartmentId={selectedSpecialsDepartmentId}
                selectedSpecialsCategoryId={selectedSpecialsCategoryId}
                selectedSpecialsSubCategoryId={selectedSpecialsSubCategoryId}
                onSpecialsCategoryChange={handleSpecialsCategoryChange}
                specialsSearchQuery={specialsSearchQuery}
                onSpecialsSearchQueryChange={setSpecialsSearchQuery}
                onSpecialsSearchSubmit={handleSpecialsSearchSubmit}
                onSpecialsCategorySelect={handleSpecialsCategorySelect} // --- NEW ---
                
                // "Compare" Props
                comparisonStoreFilter={comparisonStoreFilter}
                setComparisonStoreFilter={setComparisonStoreFilter}

                // Other/Shared Props
                onStartWoolworthsSync={startWoolworthsSync}
                onStartColesSync={startColesSync}
                specialsSubFilter={specialsSubFilter} // Used by both shop and specials, keep
                onSpecialsSubFilterChange={setSpecialsSubFilter} // Used by both
                pastOrderProductIds={pastOrderProductIds}
                loadingPastOrders={loadingPastOrders}
                userId={userId as string}
                extensionInstalled={extensionInstalled}
                onShowInstallPrompt={() => setShowUploadPrompt(true)}
                onShowTutorial={handleShowTutorial}

                // --- NEWLY ADDED PROPS FOR COMPARE VIEW ---
                compareView={compareView}
                setCompareView={setCompareView}
                analysis={analysis}
                analysisLoading={analysisLoading}
                analysisError={analysisError}
                selectedAxes={selectedAxes}
                isTrialUser={isTrialUser}
                recommendationCredits={recommendationCredits}
                handleAnalyze={handleAnalyze}
                toggleAxis={toggleAxis}
                onShowUpgradePopup={() => setShowUpgradePopup(true)}
              />
            </div>
            <div id="main-content-area" className="pb-32">
              
              {mainView === 'shop' && shopView === 'predicted' && renderPredictedView()}
              
              {mainView === 'shop' && shopView === 'browse' && (
                
                // ⭐️ --- START FIX --- ⭐️
                // We add a new check for isShopLoading at the very top.
                isShopLoading ? (
                  <SearchLoadingState
                    text="Searching for the Best products for you..."
                    theme={theme}
                  />
                ) : // This was the previous logic, now in the 'else' block
                (!submittedShopQuery && !activeShopCategoryId && !searchByCategoryId)
                ? (
                  <CategoryBrowseGrid 
                    departments={departments} 
                    onCategorySelect={(categoryId) => handleShopCategoryChange(0, categoryId)} 
                    theme={theme} 
                  />
                )
                : (
                  <ShopProductsSection
                    products={shopProducts}
                    // Set isLoading to false, as we are handling it ourselves now
                    isLoading={false} 
                    theme={theme}
                    selectedItems={selectedItems}
                    onQuantityChange={handleQuantityChange}
                    onShowHistory={handleShowPriceHistory}
                    currentPage={shopCurrentPage}
                    totalPages={shopTotalPages}
                    onPageChange={setShopCurrentPage}
                    onImageClick={handleProductImageClick}
                  />
                )
                // ⭐️ --- END FIX --- ⭐️
              )}
              
              {mainView === 'shop' && shopView === 'specials' && renderSpecialsView()}
              
              {mainView === 'compare' && renderPriceComparisonView()}

            </div>
            {error && <div className="text-red-500 text-center">Error: {error}</div>}
          </div>
        </main>
        )}
      </div>
    </div>
  );
}

const PageLoader = () => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="flex flex-col items-center">
        {/* We can re-use the CustomLoader component you already imported */}
        <CustomLoader size={48} speed="fast" />
        <p className="mt-4 text-lg text-gray-700 dark:text-gray-300">Loading Smart Groceries...</p>
      </div>
    </div>
  );
};

// 2. This is the new Page component that will be pre-rendered
export default function SmartGroceriesPage() {
  // This component is safe to run on the server
  // It wraps our main client component in a Suspense boundary

  return (
    <Suspense fallback={<PageLoader />}>
      <SmartGroceriesClient />
    </Suspense>
  );
}