"use client";
import moment from "moment";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, usePathname } from "next/navigation";
import { Inbox, Scale, RefreshCw, X, ShoppingCart, PlayCircle, ChevronRight  } from "lucide-react"; // Added ChevronRight
import { toast } from 'react-hot-toast';
import { useCart } from "@/contexts/CartContext";
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import GuidedTour, { type TourStep } from "../components/GuidedTour";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import NavBar from "../components/Header";
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";
import EnhancedControls from "../components/EnhancedControls";
import ShopProductsSection, { Vendor, ApiCategory, ShopProduct } from './ShopProductsSection';
import GlobalPriceComparisonView, { CatalogEntry } from "./GlobalPriceComparisonView";
import { API_URL } from '@/lib/config';
import { InvoiceUploadPrompt } from '../components/InvoiceUploadPrompt';
import { SpecialsFilterType } from "../components/EnhancedControls";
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

  export type AppViewMode = "predicted" | "shop" | "compare" | "specials";
const SPECIALS_DEPARTMENT_ID = -1;
export type VendorPrice = { price: number; source: "woolworths" | "coles"; };
export type GroceryItem = { id: number; db_id?: number; item_name: string; price: number; prices: { woolworths: VendorPrice[]; coles: VendorPrice[]; }; predicted_quantity?: number; estimated_next_purchase?: string; woolworths_product_id?: string; coles_product_id?: string; vendor?: "woolworths" | "coles"; category: string; image_url?: string; was_price?: number; save_amount?: number; size?: string; };
export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };
import VideoTutorialModal from '../components/VideoTutorialModal'; // Add this import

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
          className="blur-[1px]"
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

export default function SmartGroceries() {
  const router = useRouter();
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const isMobileApp = useIsMobileApp();
  const [isMobile, setIsMobile] = useState(false);
  const firstTimeShopView = useRef(true);

  // Get ALL onboarding and user state ONLY from the context
  const {
    isLoading: isUserDataLoading,
    onboardingComplete: onboardingCompleteFromContext,
    theme,
    toggleTheme,
    userNickname,
    subscriptionStatus,
    trialEndsAt,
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
    handleQuantityChange: cartContextHandleQuantityChange,
    adjustCurrentSessionSavings
  } = useCart();

  const [viewMode, setViewMode] = useState<AppViewMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSetupLoading, setIsSetupLoading] = useState(true);
  const [extensionInstalled, setExtensionInstalled] = useState(false);

  const [totalInvoices, setTotalInvoices] = useState(0);
  const [invoiceStatusByStore, setInvoiceStatusByStore] = useState<Record<string, boolean>>({ woolworths: false, coles: false });
  const [showGroceriesTour, setShowGroceriesTour] = useState(false);
  const [hasSeenGroceriesTour, setHasSeenGroceriesTour] = useState(false);
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(false);
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [filteredCategory, setFilteredCategory] = useState("All");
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
  const [specialsFilter, setSpecialsFilter] = useState<SpecialsFilterType>('half_price');
  const [itemsForComparison, setItemsForComparison] = useState<GroceryItem[]>([]);
  const [comparisonVariants, setComparisonVariants] = useState<Record<number, CatalogEntry[]>>({});
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [specialsSearchQuery, setSpecialsSearchQuery] = useState("");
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
  const handleSyncSuccess = useCallback(() => {
    localStorage.setItem('invoices_processing', 'true');
    toast.success("Sync started! This may take a few minutes in the background.");
  }, []);

const tutorialVideoLinks = {
    predicted: { src: 'https://www.youtube.com/embed/dQw4w9WgXcQ', title: 'How "My Predictions" Works' },
    shop: { src: 'https://www.youtube.com/embed/o-YBDTqX_ZU', title: 'How to "Browse Store"' },
    specials: { src: 'https://www.youtube.com/embed/y6120QOlsfU', title: 'How to Find "Specials"' },
    compare: { src: 'https://www.youtube.com/embed/ILVfzx5Pe-A', title: 'How to "Compare Prices"' },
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

    console.log(
    `%c--- RENDER ---`,
    'color: green; font-weight: bold;',
    {
      viewMode,
      isShopLoading,
      shopProductsCount: shopProducts.length
    }
  );

  const smartGroceriesTourSteps = useMemo(() => {
    const allSteps: TourStep[] = [
      {
        emoji: "🛒",
        title: "Save",
        description: "In this section we provide the tools to shop smarter. Let's explore the main features.",
      },
      {
        emoji: "🔮",
        title: "My Predictions",
        description: "Based on your past purchases, we predict what you'll need for your next shop.",
        targetId: "tour-tab-predicted",
      },
      {
        emoji: "🛍️",
        title: "Browse Store",
        description: "Want to browse for something specific? Use this tab to search and explore products from different stores.",
        targetId: "tour-tab-shop",
      },
      {
        emoji: "✨",
        title: "Specials",
        description: "Find the best deals here! We gather all the current specials, including half-price items and personalized offers.",
        targetId: "tour-tab-specials",
      },
      {
        emoji: "💸",
        title: "Compare Prices",
        description: "After adding items to your cart, come here to see a side-by-side price comparison and find the cheapest options.",
        targetId: "tour-tab-compare",
      },
      {
        emoji: "✅",
        title: "Download our Free Extension",
        description: "To get even better insights, download our free chrome extension to sync to woolworths and coles",
        targetId: "main-content-area",
      },
      {
        emoji: "✅",
        title: "You're Ready!",
        description: "Take your time to explore, our aim is to provide you with all the necessary tools to streamline and improve your experience",
        targetId: "main-content-area",
      },
    ];

    if (isMobileApp) {
      return allSteps.filter(step => step.title !== "Download our Free Extension");
    }

    return allSteps;
  }, [isMobileApp]);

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
    if (sessionLoading) return;
    if (!isMobile && viewMode === null) {
      setViewMode("predicted");
    }
  }, [isMobile, viewMode, sessionLoading]);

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
      supabase.from('users').select('usual_shops, has_seen_groceries_tour').eq('user_id', userId).maybeSingle(),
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
      setTotalInvoices(invoices.length);

      // 2. Process user preferences
      const userData = prefsData.data;
      if (userData) {
        setHasSeenGroceriesTour(!!userData.has_seen_groceries_tour);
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
  }, [userId]);

const handleShowTutorial = useCallback((view: AppViewMode) => {
    const video = tutorialVideoLinks[view];
    if (video) {
      setTutorialVideo({ isOpen: true, ...video });
    }
  }, []); // This dependency array is empty because tutorialVideoLinks is a stable constant

  const closeTutorial = useCallback(() => {
    setTutorialVideo({ isOpen: false, src: '', title: '' });
  }, []);

  useEffect(() => {
    // This now correctly uses the context
    if (onboardingCompleteFromContext && !hasSeenGroceriesTour && !isSetupLoading) {
      setShowGroceriesTour(true);
    }
  }, [onboardingCompleteFromContext, hasSeenGroceriesTour, isSetupLoading]);

const handleTourComplete = useCallback(async () => {
    setShowGroceriesTour(false);
    setHasSeenGroceriesTour(true);
    // handleShowTutorial('predicted'); // <-- Temporarily commented out
    if (!userId) return;
    try {
      await supabase.from('users').update({ has_seen_groceries_tour: true }).eq('user_id', userId);
    } catch (error) {
      console.error('Error saving tour completion status:', error);
    }
  }, [userId, handleShowTutorial]);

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
    setItemsForComparison(itemsInCartRightNow);
    setViewMode('compare');
  };

useEffect(() => {
    // 1. Message handler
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

    // 2. Polling mechanism
    const pingInterval = setInterval(() => {
        console.log("Smart Groceries Page: Pinging extension...");
        window.postMessage({ action: "pingExtension" }, "*");
    }, 3000);

    // 3. Cleanup
    return () => {
      window.removeEventListener("message", handleExtensionResponse);
      clearInterval(pingInterval);
    };

  }, [extensionInstalled]);

  useEffect(() => {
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
  }, [specialsStore, session]);

  useEffect(() => {
    if (!selectedSpecialsDepartmentId || !session?.access_token) {
      setSpecialsCategories([]); return;
    }
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?level=1&parent_id=${selectedSpecialsDepartmentId}&store=${specialsStore}`, { headers })
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .then(data => setSpecialsCategories(Array.isArray(data) ? data : []))
      .catch(err => console.error("Error fetching specials categories:", err));
  }, [selectedSpecialsDepartmentId, specialsStore, session]);

  useEffect(() => {
    if (!selectedSpecialsCategoryId || !session?.access_token) {
      setSpecialsSubCategories([]); return;
    }
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?parent_id=${selectedSpecialsCategoryId}&store=${specialsStore}`, { headers })
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .then(data => setSpecialsSubCategories(Array.isArray(data) ? data : []))
      .catch(err => console.error("Error fetching specials sub-categories:", err));
  }, [selectedSpecialsCategoryId, specialsStore, session]);

  useEffect(() => {
    setActiveSpecialsCategoryId(selectedSpecialsSubCategoryId ?? selectedSpecialsCategoryId ?? selectedSpecialsDepartmentId);
  }, [selectedSpecialsDepartmentId, selectedSpecialsCategoryId, selectedSpecialsSubCategoryId]);

  useEffect(() => {
    if (viewMode !== 'specials') return;
    if (specialsFilter === 'past_orders' && loadingPastOrders) return;

    const fetchSpecials = async () => {
      setIsSpecialsLoading(true);
      setError(null);
      try {
        const limit = 20;
        let rpcPromise;
        const categoryFilter = activeSpecialsCategoryId;
        const searchQuery = specialsSearchQuery.trim() || null;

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
  }, [viewMode, specialsStore, specialsFilter, pastOrderProductIds, loadingPastOrders, userId, addDynamicProducts, activeSpecialsCategoryId, specialsSearchQuery, specialsCurrentPage]);

  useEffect(() => {
    if (viewMode === 'specials') {
      setSpecialsCurrentPage(1);
    }
  }, [specialsStore, specialsFilter, activeSpecialsCategoryId, specialsSearchQuery]);

  useEffect(() => {
    if (!session?.access_token) return;
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?level=0&store=${shopVendor}`, { headers })
        .then(res => res.ok ? res.json() : Promise.reject(res))
        .then(data => {
            if (Array.isArray(data)) setDepartments(data);
        })
        .catch(err => console.error("Error fetching shop departments:", err));
  }, [shopVendor, session]);

  useEffect(() => {
    if (selectedDepartmentId === null || selectedDepartmentId === SPECIALS_DEPARTMENT_ID || !session?.access_token) {
        setCategories([]); return;
    }
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`, { headers })
        .then(res => res.ok ? res.json() : Promise.reject(res))
        .then(data => setCategories(Array.isArray(data) ? data : []))
        .catch(err => console.error("Error fetching shop categories:", err));
  }, [selectedDepartmentId, shopVendor, session]);

  useEffect(() => {
    if (selectedCategoryId === null || !session?.access_token) {
      setSubCategories([]); return;
    }
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?level=2&parent_id=${selectedCategoryId}&store=${shopVendor}`, { headers })
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .then(data => setSubCategories(Array.isArray(data) ? data : []))
      .catch(err => console.error("Error fetching shop sub-categories:", err));
  }, [selectedCategoryId, shopVendor, session]);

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


  useEffect(() => {
    if (viewMode !== 'shop') return;

    if (!submittedShopQuery && !activeShopCategoryId && !searchByCategoryId) {
        setShopProducts([]);
        setIsShopLoading(false);
        return;
    }
    if (specialsSubFilter === 'on_my_past_orders' && loadingPastOrders) return;

    const controller = new AbortController();
    const signal = controller.signal;

    const fetchProducts = async () => {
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
          const results = (data.results || []).filter((p: any) => (p.price ?? 0) > 0 && !String(p.availability).toLowerCase().includes('unavailable'));
          setShopProducts(results);
          handleShopProductsUpdate(results.map((p: any) => ({ ...p, vendor: shopVendor })), shopVendor);
          setShopTotalPages(Math.ceil((data.total_count || 0) / limit));
        })
        .catch(err => { if (err.name !== 'AbortError') setError(err.message) })
        .finally(() => setIsShopLoading(false));
    };

    fetchProducts();
    return () => controller.abort();

  }, [viewMode, shopVendor, shopCurrentPage, activeShopCategoryId, submittedShopQuery, selectedDepartmentId, specialsSubFilter, pastOrderProductIds, loadingPastOrders, session, handleShopProductsUpdate, searchByCategoryId]);



  useEffect(() => {
    if (viewMode === 'compare' && itemsForComparison.length > 0) {
      setLoadingAlternatives(true);
      setComparisonError(null);
      setComparisonVariants({});

      const fetchAlternativesForItem = async (item: GroceryItem) => {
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

      Promise.allSettled(itemsForComparison.map(fetchAlternativesForItem)).finally(() => {
        setLoadingAlternatives(false);
      });
    }
  }, [viewMode, itemsForComparison, addDynamicProducts, comparisonStoreFilter]);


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
    setSubmittedShopQuery(query);
    setSelectedDepartmentId(null);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setActiveShopCategoryId(null);
    setSearchByCategoryId(null);
    setShopCurrentPage(1);
  }, []);

  const handleSpecialsSearchSubmit = useCallback((query: string) => {
    setSpecialsSearchQuery(query);
    setSelectedSpecialsDepartmentId(null);
    setSelectedSpecialsCategoryId(null);
    setSelectedSpecialsSubCategoryId(null);
    setSpecialsCurrentPage(1);
  }, []);

const handleChangeViewMode = (newMode: AppViewMode) => {
  setViewMode(newMode);
};

  const handleCategorySelect = useCallback((suggestion: any) => {
    console.log('Category suggestion clicked. Setting searchByCategoryId to:', suggestion.id);

    setSubmittedShopQuery('');
    setShopSearchQuery('');
    setSelectedDepartmentId(null);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setSearchByCategoryId(suggestion.id);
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
    if (viewMode === 'predicted') {
      const item = [...predictedItemsFlat, ...orderedItemsFlat].find(p => p.id === productId);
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
  }, [viewMode, session, predictedItemsFlat, orderedItemsFlat, supabase]);

  useEffect(() => {
    setPredictedItemsInContext(predictedItemsFlat);
    setOrderedItemsInContext(orderedItemsFlat);
  }, [predictedItemsFlat, setPredictedItemsInContext, orderedItemsFlat, setOrderedItemsInContext]);

  const isPastOrdersView = viewMode === 'predicted' && predictionView === 'past';

const filteredPredictedItems = useMemo(() => {
    if (viewMode !== 'predicted') return [];
    
    const currentData = isPastOrdersView ? orderedGroceries : groceries; 

    let sourceItems: GroceryItem[] = [];
    
    // --- CHANGE: Logic for category filtering ---
if (filteredCategory === "All") {
        const itemsToUse = isPastOrdersView ? orderedGroceries : groceries;
        sourceItems = Object.values(itemsToUse).flat().filter(Boolean);
    } else {
        sourceItems = currentData[filteredCategory] || [];
    }

    if (isPastOrdersView) {
      const seenNames = new Set<string>();
      sourceItems = sourceItems.filter(item => {
        if (seenNames.has(item.item_name)) {
          return false;
        }
        seenNames.add(item.item_name);
        return true;
      });
    }

let itemsToDisplay = sourceItems;
    if (predictedVendorFilter !== 'all') {
      itemsToDisplay = itemsToDisplay.filter(i => predictedVendorFilter === 'woolworths' ? !!i.woolworths_product_id : !!i.coles_product_id);
    }

return itemsToDisplay.filter(i => typeof i.id === 'number' && (i.price ?? 0) > 0);
  }, [
      viewMode,
      filteredCategory, 
      predictedVendorFilter, 
      groceries, 
      orderedGroceries, 
      isPastOrdersView, 
      predictionView 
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

  const renderPredictedView = () => {
    if (hasPendingInvoices) {
      return (
        <motion.div
          key="syncing-view"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex flex-col items-center justify-center text-center space-y-4 py-16 px-6 rounded-lg mx-auto max-w-xl ${
            theme === 'dark' ? 'bg-gray-800/50' : 'bg-gray-100/50'
          }`}
        >
          <CustomLoader className="mr-3" size={48} speed="fast" />
          <h3 className={`text-2xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
            Syncing your past 5 invoices...
          </h3>
          <p className={`mt-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
            This may take a minute. The page will automatically refresh when it's all done.
          </p>
          <p className={`mt-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
            We will send you a wrap up email with insights of your invoices when it's done (check that spam)
          </p>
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
        <div className="space-y-6">
          {groupedPredictedItems.map(([cat, items], idx) => (
              <div key={`${cat}-${idx}`} className="mb-8">
                    <h2 className={`text-xl font-bold mb-3 pl-2 border-l-4 ${theme === 'dark' ? 'border-emerald-500 text-gray-100' : 'border-emerald-500 text-gray-800'}`}>{cat}</h2>
                    <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                      {items.map((item) => (
                      <ShopProductCard
                          key={`${cat}-${item.id}`} // <-- THIS IS THE FIX
                          {...item}
                          id={item.id}
                          price={item.price || 0}
                          product_name={item.item_name}
                          onQuantityChange={handleQuantityChange}
                          onShowHistory={handleShowPriceHistory}
                          selectedQuantity={selectedItems[item.id]?.quantity || 0} 
                          theme={theme}
                          woolworths={!!item.woolworths_product_id}
                          coles={!!item.coles_product_id}
                          was_price={item.was_price}
                          save_amount={item.save_amount}
                          predicted_quantity={isPastOrdersView ? undefined : Math.ceil(Number(item.predicted_quantity) || 0)}
                      />
                      ))}
                    </motion.div>
                </div>
            ))}
        </div>
    );
  };


  const renderSpecialsView = () => {
const shouldShowPrompt = 
      specialsFilter === 'for_you' && 
      !isSpecialsLoading && 
      specialsProducts.length === 0 &&
      totalInvoices === 0; // <-- Check if *any* invoices exist

    if (shouldShowPrompt) {
      return (
        <InvoiceUploadPrompt
          theme={theme}
          extensionInstalled={extensionInstalled}
          onStartWoolworthsSync={startWoolworthsSync}
          onStartColesSync={startColesSync}
        />
      );
    }

    if (specialsFilter === 'for_you' && !isSpecialsLoading && specialsProducts.length === 0 && totalInvoices > 0) {
      return (
        <div className={`text-center py-16 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}>
            <Inbox size={52} className="mx-auto mb-4 text-gray-400" />
            <h3 className={`text-xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>No Personalised Specials (Yet!)</h3>
            <p className="mt-2 text-sm">We're still learning your shopping habits. Keep using the app, and we'll find deals just for you.</p>
        </div>
      );
    }

    return (
      <ShopProductsSection
          products={specialsProducts}
          isLoading={isSpecialsLoading}
          theme={theme}
          selectedItems={selectedItems}
          onQuantityChange={handleQuantityChange}
          onShowHistory={handleShowPriceHistory}
          currentPage={specialsCurrentPage}
          totalPages={specialsTotalPages}
          onPageChange={setSpecialsCurrentPage}
      />
    );
  };

  const renderPriceComparisonView = () => {
    if (comparisonError) return <div className="text-red-500 text-center py-8">Error finding alternatives: {comparisonError}</div>;
    if (itemsForComparison.length === 0) {
        return (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className={`text-center max-w-lg mx-auto my-16 p-8 rounded-2xl shadow-xl border ${
                theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
              }`}
            >
              <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6 ${
                theme === 'dark' ? 'bg-purple-900/50' : 'bg-purple-100'
              }`}>
                <RefreshCw className="w-8 h-8 text-purple-500" />
              </div>
              <h3 className={`text-2xl font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                Get Better Comparisons
              </h3>
              <p className={`mb-6 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                Add items to the cart from the sections above to get price comparisons.
              </p>

            </motion.div>
        );
    }
    return (<GlobalPriceComparisonView items={itemsForComparison} comparisonVariants={comparisonVariants} selectedItems={selectedItems} onBack={() => setViewMode("predicted")} theme={theme} storeFilter={comparisonStoreFilter} onUpdateCart={handleUpdateCart} />);
  };

useEffect(() => {
  // 1. Wait until all loading is done.
  if (sessionLoading || isUserDataLoading) {
    return;
  }

  // 2. AFTER loading, check for a user.
  if (!userId) {
    router.replace('/auth/login');
    return;
  }

  // 3. Now that we have a user, verify their status.
  const verifyUserStatus = async () => {
    try {
      // Fetching fresh data here is great, keep doing this.
      const { data: userData, error } = await supabase
        .from('users')
        .select('onboarding_complete, subscription_status, trial_ends_at')
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      // Check 3a: Onboarding
      if (!userData?.onboarding_complete) {
        toast.error("Please complete onboarding first.", { id: "onboarding-toast" });
        router.replace('/verifying-setup');
        return;
      }

      // Check 3b: Subscription
      const trialStillActive = userData.subscription_status === 'trialing' && userData.trial_ends_at && moment(userData.trial_ends_at).isAfter(moment());
      const isSubActive = userData.subscription_status === 'active' || trialStillActive;

      if (!isSubActive) {
        toast.error("Your subscription is inactive.", { id: "sub-toast" });
        router.replace('/dashboard');
      }
    } catch (err) {
      console.error("Error verifying user status:", err);
      toast.error("Could not verify your account status.", { id: "status-toast" });
      router.replace('/dashboard'); 
    }
  };

  verifyUserStatus();

}, [
  sessionLoading,
  isUserDataLoading,
  userId,
  router
]);

if (sessionLoading || isSetupLoading || isUserDataLoading) {
  return (
    <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
      <CustomLoader className="mr-3" size={48} speed="fast" />
    </div>
  );
}

  // --- Main component rendering happens from here ---
  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <GuidedTour steps={smartGroceriesTourSteps} isOpen={showGroceriesTour} onClose={handleTourComplete} onComplete={handleTourComplete} />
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
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      <VideoTutorialModal
        isOpen={tutorialVideo.isOpen}
        onClose={closeTutorial}
        title={tutorialVideo.title}
        videoSrc={tutorialVideo.src}
        theme={theme}
      />
      <PriceHistoryModal isOpen={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} productName={selectedProductForHistory?.name || ''} history={historyData} isLoading={isHistoryLoading} theme={theme} />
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

      <div className="flex h-screen pt-12">
        <div className="hidden lg:block">
          {/* This now correctly uses the context state */}
          <Sidebar theme={theme} userName={userNickname} stats={sidebarStats} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} onboardingComplete={onboardingCompleteFromContext} />
        </div>

        {/* This now correctly uses the context loading state */}
        {isUserDataLoading ? (
          <main className="flex-1 flex items-center justify-center">
             <CustomLoader className="mr-3" size={48} speed="fast" />
          </main>
        ) : (
          // --- FIX 2: Changed pb-24 to pb-32 ---
              <main className="flex-1 overflow-y-auto px-4 pt-6 safe-area-padding">
              <div className="max-w-7xl mx-auto">
              <div id="enhanced-controls-section" className="relative z-20">
              <EnhancedControls
                viewMode={viewMode}
                setViewMode={handleChangeViewMode}
                theme={theme}
                filteredCategory={filteredCategory}
                setFilteredCategory={setFilteredCategory}
                predictedCategories={allAvailableCategories}
                handleSelectAll={handleSelectAll}
                handleSelectNone={() => setSelectedItems({})}
                predictedVendorFilter={predictedVendorFilter}
                setPredictedVendorFilter={setPredictedVendorFilter}
                predictionView={predictionView}
                setPredictionView={handlePredictionViewChange}
                shopVendor={shopVendor}
                setShopVendor={setShopVendor}
                departments={departments}
                categories={categories}
                subCategories={subCategories}
                selectedDepartmentId={selectedDepartmentId}
                selectedCategoryId={selectedCategoryId}
                selectedSubCategoryId={selectedSubCategoryId}
                onShopCategoryChange={handleShopCategoryChange}
                onStartWoolworthsSync={startWoolworthsSync}
                onStartColesSync={startColesSync}
                activeShopCategoryId={activeShopCategoryId}
                comparisonStoreFilter={comparisonStoreFilter}
                setComparisonStoreFilter={setComparisonStoreFilter}
                onNavigateToCompare={handleNavigateToCompareView}
                specialsSubFilter={specialsSubFilter}
                onSearchSubmit={handleSearchSubmit}
                shopSearchQuery={shopSearchQuery}
                onShopSearchQueryChange={setShopSearchQuery}
                specialsSearchQuery={specialsSearchQuery}
                onSpecialsSearchQueryChange={setSpecialsSearchQuery}
                onSpecialsSubFilterChange={setSpecialsSubFilter}
                pastOrderProductIds={pastOrderProductIds}
                loadingPastOrders={loadingPastOrders}
                userId={userId as string}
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
                onCategorySelect={handleCategorySelect}
                onSpecialsSearchSubmit={handleSpecialsSearchSubmit}
                extensionInstalled={extensionInstalled}
                onShowInstallPrompt={() => setShowUploadPrompt(true)}
                onShowTutorial={handleShowTutorial}
              />
            </div>
            <div id="main-content-area" className="pb-32">
              {viewMode === 'predicted' && renderPredictedView()}
              {viewMode === 'shop' && (
                (!submittedShopQuery && !activeShopCategoryId && !searchByCategoryId)
                ? (
                  // --- THIS IS THE UPDATED SECTION ---
                  <CategoryBrowseGrid 
                    departments={departments} 
                    onCategorySelect={(categoryId) => handleShopCategoryChange(0, categoryId)} 
                    theme={theme} 
                  />
                  // --- END OF UPDATE ---
                )
                : (
                  <ShopProductsSection
                    products={shopProducts}
                    isLoading={isShopLoading}
                    theme={theme}
                    selectedItems={selectedItems}
                    onQuantityChange={handleQuantityChange}
                    onShowHistory={handleShowPriceHistory}
                    currentPage={shopCurrentPage}
                    totalPages={shopTotalPages}
                    onPageChange={setShopCurrentPage}
                  />
                )
              )}
              {viewMode === 'specials' && renderSpecialsView()}
              {viewMode === 'compare' && renderPriceComparisonView()}

            </div>
            {error && <div className="text-red-500 text-center">Error: {error}</div>}
          </div>
        </main>
        )}
      </div>
    </div>
  );
}
