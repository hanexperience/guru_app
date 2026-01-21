"use client";
import moment from "moment";
import React, { Suspense, useState, useMemo, useEffect, useCallback, useRef, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Inbox, Scale, RefreshCw, X, ShoppingCart, PlayCircle, ChevronRight, BadgePercent, Sparkles, Lock } from "lucide-react";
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
import EnhancedControls from "./EnhancedControls";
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
import { useCredits } from '@/contexts/CreditsContext';
import UpgradePopup from '../components/UpgradePopup';
import { loadStripe } from "@stripe/stripe-js";
import { purchasePremium, restorePurchases } from "@/services/iapService";
import { usePlatformDetection } from "@/hooks/usePlatformDetection";
import type { RecommendationFromAnalysis, AnalyzeResponse, OriginalItemFromAnalysis, AlternativeFromAnalysis, Axis } from './types';
import VideoTutorialModal from '../components/VideoTutorialModal';
import { AuthWallModal } from '../components/AuthWallModal';
import PriceGougePopup from '../components/PriceGougePopup';

export const allAxes = ['diet', 'budget', 'allergies', 'sustainability', 'protein', 'sugar'] as const;

export type MainView = "shop" | "compare";
export type ShopView = "predicted" | "browse" | "specials";

const SPECIALS_DEPARTMENT_ID = -1;
export type VendorPrice = { price: number; source: "woolworths" | "coles"; };
export type GroceryItem = { id: number; db_id?: number; item_name: string; price: number; prices: { woolworths: VendorPrice[]; coles: VendorPrice[]; }; predicted_quantity?: number; estimated_next_purchase?: string; woolworths_product_id?: string; coles_product_id?: string; vendor?: "woolworths" | "coles"; category: string; image_url?: string; was_price?: number; save_amount?: number; size?: string; };
export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

const categoryImages: Record<string, string> = {
  "Fruit & Veg": "/categories/fruit-veg.jpg",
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
      onClick={() => onSelect(category.id!)}
      className={`relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-md transition-all duration-300 hover:shadow-lg hover:scale-[1.03] focus:outline-none focus:ring-2 ${isDark ? 'focus:ring-emerald-500' : 'focus:ring-emerald-400'}`}
      whileTap={{ scale: 0.98 }}
    >
      {imageUrl ? ( <Image src={imageUrl} alt={category.name} layout="fill" objectFit="cover" className="blur-[0px]"/> ) : ( <div className={`w-full h-full bg-gradient-to-br ${isDark ? 'from-gray-700 to-gray-800' : 'from-gray-100 to-gray-200'}`} /> )}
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
    <h3 className={`text-xl font-semibold mt-6 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>{text}</h3>
    <p className="mt-2 text-sm">Please wait a moment...</p>
  </div>
);

const CategoryBrowseGrid = ({ departments, onCategorySelect, theme }: { departments: ApiCategory[], onCategorySelect: (id: number) => void, theme: string }) => {
  return (
    <div className="py-8">
      <h2 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>Browse by Category</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {departments.map(dept => ( <CategoryCard key={dept.id} category={dept} onSelect={onCategorySelect} theme={theme} /> ))}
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
  const searchParams = useSearchParams();
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const [showGougePopup, setShowGougePopup] = useState(false);
  const [gougeData, setGougeData] = useState<any | null>(null);
  // --- GUEST STATE ---
  const isGuest = !sessionLoading && !session;
  
  const isMobileApp = useIsMobileApp();
  const [isMobile, setIsMobile] = useState(false);
  const firstTimeShopView = useRef(true);
  const isLeanMode = process.env.NEXT_PUBLIC_APP_MODE === 'lean';
  
  const viewParam = searchParams.get('view');
  const mainView: MainView = viewParam === 'compare' ? 'compare' : 'shop';
  
  const shopView: ShopView = (viewParam === 'browse' || viewParam === 'specials' || viewParam === 'predicted') 
    ? viewParam 
    : 'browse'; 

  const [isPending, startTransition] = useTransition();

  const handleMainViewChange = (newMain: MainView) => {
      const target = newMain === 'compare' ? '?view=compare' : '?view=predicted';
      startTransition(() => router.push(target, { scroll: false }));
  };

  const handleShopViewChange = (newShop: ShopView) => {
      startTransition(() => router.push(`?view=${newShop}`, { scroll: false }));
  };

  const { isLoading: isUserDataLoading, onboardingComplete: onboardingCompleteFromContext, theme, toggleTheme, userNickname, subscriptionStatus } = useUserData();
  const {
    selectedItems, setSelectedItems, setPredictedItemsInContext, setOrderedItemsInContext, addDynamicProducts,
    allProductsForCart, handleShopProductsUpdate, currentSessionSavings, totalLifetimeSavings,
    handleSwap: contextHandleSwap, handleQuantityChange: cartContextHandleQuantityChange, adjustCurrentSessionSavings
  } = useCart();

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
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<"all" | "woolworths" | "coles" | null>(null);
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
  const [isGougeRefreshing, setIsGougeRefreshing] = useState(false);
  const [specialsFilter, setSpecialsFilter] = useState<SpecialsFilterType>('all');  
  
  const [itemsToDisplayInComparison, setItemsToDisplayInComparison] = useState<GroceryItem[]>([]);
  const [originalItemsForComparison, setOriginalItemsForComparison] = useState<GroceryItem[]>([]);
  const [productImageModal, setProductImageModal] = useState<{ isOpen: boolean, url: string, name: string }>({ isOpen: false, url: '', name: '' });
  const [comparisonVariants, setComparisonVariants] = useState<Record<number, any[]>>({});
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [specialsSearchQuery, setSpecialsSearchQuery] = useState("");
  const [submittedSpecialsQuery, setSubmittedSpecialsQuery] = useState("");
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
  const [appliedSwaps, setAppliedSwaps] = useState<Record<number, { replacement_db_id: number; name: string; image_url?: string; price: number }>>({});
  const [selectedAxes, setSelectedAxes] = useState<Axis[]>(['diet', 'budget', 'allergies']);
  const [compareView, setCompareView] = useState<'price' | 'recommendations'>('price');
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isTrialEnded, setIsTrialEnded] = useState(false);
  const [isShowingCheckoutLoader, setIsShowingCheckoutLoader] = useState(false);
  const [showCompareTour, setShowCompareTour] = useState(false);
  const [hasSeenCompareTour, setHasSeenCompareTour] = useState(true);
  const { recommendationCredits, decrementRecommendationCredits, isTrialUser, trialEndsAt } = useCredits();
  const { isIOS, isAndroid, isDesktop } = usePlatformDetection();

  // --- AUTH WALL STATE ---
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTriggerSource, setAuthTriggerSource] = useState("feature_lock");

  // Helper to trigger auth
  const triggerAuth = (source: string) => {
    setAuthTriggerSource(source);
    setShowAuthModal(true);
  };

  // Helper for Headers (Bearer or Anon)
  const getHeaders = useCallback(() => {
    if (session?.access_token) {
        return { 'Authorization': `Bearer ${session.access_token}` };
    }
    // Fallback for guests using Anon Key
    return { 
        'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`, 
        'Content-Type': 'application/json' 
    };
  }, [session]);

  const handleSyncSuccess = useCallback(() => {
    localStorage.setItem('invoices_processing', 'true');
    toast.success("Sync started! This may take a few minutes in the background.");
  }, []);

  const handleProductImageClick = useCallback((url: string, name: string) => {
    setProductImageModal({ isOpen: true, url, name });
  }, []);

  const tutorialVideoLinks = {
    predicted: { src: 'https://www.youtube.com/embed/dQw4w9WgXcQ', title: 'How "My Predictions" Works' },
    specials: { src: 'https://www.youtube.com/embed/y6120QOlsfU', title: 'How to Find "Specials"' },
    compare: { src: 'https://www.youtube.com/embed/iVxHANTpFSI', title: 'How to "Price Comparison and Smart Recommendations"' },
  };

  const postSyncTourSteps = useMemo((): TourStep[] => [
    { emoji: "🎉", title: "Sync Complete!", description: "We've imported your purchase history.", targetId: "enhanced-controls-section" },
    { emoji: "🔮", title: "Next Shop Prediction", description: "Here is your predicted shopping list.", targetId: "prediction-view-next-button" },
    { emoji: "📚", title: "All Past Orders", description: "See ALL items you've bought previously.", targetId: "prediction-view-past-button" },
    { emoji: "✅", title: "You're All Set!", description: "Add items and save!", targetId: "main-content-area" },
  ], []);
  
  const { startWoolworthsSync, startColesSync, isSyncing, progress, statusText, promptConfig, setPromptConfig, showCompletionPrompt, setShowCompletionPrompt, completedStore, currentQuote } = useInvoiceSync({ onSuccess: handleSyncSuccess });

  const smartGroceriesTourSteps = useMemo(() => [
      { emoji: "🛒", title: "Save", description: "Shop smarter with these tools." },
      { emoji: "🔮", title: "For You", description: "Your predicted list.", targetId: "tour-tab-predicted" },
      { emoji: "🛍️", title: "Browse Store", description: "Search specific products.", targetId: "tour-tab-browse" },
      { emoji: "✨", title: "Specials", description: "Current deals and half-price items.", targetId: "tour-tab-specials" },
      { emoji: "💸", title: "Compare Prices", description: "Compare prices and get recommendations.", targetId: "tour-tab-compare" },
      { emoji: "✅", title: "You're Ready!", description: "Enjoy shopping!" },
  ], []);

  const handleTourStepChange = useCallback((stepIndex: number) => {
    if (stepIndex === 1) { handleMainViewChange('shop'); handleShopViewChange('predicted'); }
    else if (stepIndex === 2) { handleMainViewChange('shop'); handleShopViewChange('browse'); }
    else if (stepIndex === 3) { handleMainViewChange('shop'); handleShopViewChange('specials'); }
    else if (stepIndex === 4) { handleMainViewChange('compare'); }
    else if (stepIndex === 5) { handleMainViewChange('shop'); handleShopViewChange('browse'); }
  }, []);

  useEffect(() => {
    const checkPendingStatus = async () => {
      if (!userId) return;
      const { count, error } = await supabase.from('invoices').select('id', { head: true, count: 'exact' }).eq('user_id', userId).in('status', ['pending', 'processing']);
      if (error) { if (pollerRef.current) clearInterval(pollerRef.current); return; }
      const isCurrentlyPending = (count ?? 0) > 0;
      if (hasPendingInvoices && !isCurrentlyPending) {
        toast.success("Sync complete! Your groceries are ready.");
        setTimeout(() => window.location.reload(), 1500);
      }
      setHasPendingInvoices(isCurrentlyPending);
      if (isFirstCheck.current && !isCurrentlyPending) { if (pollerRef.current) clearInterval(pollerRef.current); }
      isFirstCheck.current = false;
    };
    if (pollerRef.current) clearInterval(pollerRef.current);
    checkPendingStatus();
    pollerRef.current = setInterval(checkPendingStatus, 7000);
    return () => { if (pollerRef.current) clearInterval(pollerRef.current); };
  }, [userId, hasPendingInvoices]);

   useEffect(() => {
    if (onboardingCompleteFromContext && userId) {
      const setIntroComplete = async () => {
        try {
          const { data, error } = await supabase.from('users').select('onboarding_intro_complete').eq('user_id', userId).single();
          if (!error && !data?.onboarding_intro_complete) await supabase.from('users').update({ onboarding_intro_complete: true }).eq('user_id', userId);
        } catch (error) { console.error('Error setting onboarding_intro_complete:', error); }
      };
      setIntroComplete();
    }
  }, [onboardingCompleteFromContext, userId]);

  useEffect(() => {
    const isProcessing = localStorage.getItem('invoices_processing');
    if (isProcessing === 'true') setHasPendingInvoices(true);
    const checkPendingStatus = async () => {
      if (!userId) return;
      try {
        const { count, error } = await supabase.from('invoices').select('id', { head: true, count: 'exact' }).eq('user_id', userId).in('status', ['pending', 'processing']);
        if (error) { if (pollerRef.current) clearInterval(pollerRef.current); return; }
        const isCurrentlyProcessing = (count ?? 0) > 0;
        if (hasPendingInvoices && !isCurrentlyProcessing) {
          toast.success("Sync complete!");
          localStorage.removeItem('invoices_processing');
          const checkAndShowPostSyncTour = async () => {
            try {
              const { data: userData, error } = await supabase.from('users').select('has_seen_post_sync_tour').eq('user_id', userId).single();
              if (error) throw error;
              if (!userData?.has_seen_post_sync_tour) {
                setShowPostSyncTour(true);
                await supabase.from('users').update({ has_seen_post_sync_tour: true }).eq('user_id', userId);
              } else { setTimeout(() => window.location.reload(), 1500); }
            } catch (err) { setTimeout(() => window.location.reload(), 1500); }
          };
          checkAndShowPostSyncTour();
          if (pollerRef.current) clearInterval(pollerRef.current);
        }
        setHasPendingInvoices(isCurrentlyProcessing);
      } catch (e) { if (pollerRef.current) clearInterval(pollerRef.current); }
    };
    if (pollerRef.current) clearInterval(pollerRef.current);
    checkPendingStatus();
    pollerRef.current = setInterval(checkPendingStatus, 7000);
    return () => { if (pollerRef.current) clearInterval(pollerRef.current); };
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
        const { data } = await supabase.from('creators').select('is_verified').eq('user_id', userId).single();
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

  // --- 🟢 MODIFIED: SETUP EFFECT (Handle Guest) ---
  useEffect(() => {
    if (sessionLoading) return;

    // GUEST LOGIC
    if (isGuest) {
        setIsSetupLoading(false);
        setShopVendor('woolworths'); 
        setSpecialsFilter('all'); 
        return;
    }

    if (!userId) return;
    
    if (totalInvoices === 0 && isSetupLoading) setIsSetupLoading(true);
    
    Promise.all([
      supabase.from('users').select('usual_shops, has_seen_groceries_tour, has_seen_compare_tour').eq('user_id', userId).maybeSingle(),
      supabase.from('invoices').select('source').eq('user_id', userId),
    ]).then(([prefsData, invData]) => {
      const invoices = invData.data || [];
      const invoiceCount = invoices.length;
      
      const statusByStore = { woolworths: false, coles: false };
      invoices.forEach(inv => { if (inv.source === 'woolworths') statusByStore.woolworths = true; if (inv.source === 'coles') statusByStore.coles = true; });
      setInvoiceStatusByStore(statusByStore);
      setTotalInvoices(invoiceCount);

      if (invoiceCount > 0) {
          setSpecialsFilter('for_you');
      } else {
          setSpecialsFilter('all');
      }

      const currentView = new URLSearchParams(window.location.search).get('view');
      
      if (!currentView) { 
          router.replace('?view=browse', { scroll: false });
          firstTimeShopView.current = true; 
      }
      
      const userData = prefsData.data;
      if (userData) { setHasSeenGroceriesTour(!!userData.has_seen_groceries_tour); setHasSeenCompareTour(!!userData.has_seen_compare_tour); }
      
      const onlyWoolworthsSynced = statusByStore.woolworths && !statusByStore.coles;
      const onlyColesSynced = statusByStore.coles && !statusByStore.woolworths;
      if (onlyWoolworthsSynced) { setShopVendor('woolworths'); setSpecialsStore('woolworths'); setPredictedVendorFilter('woolworths'); } 
      else if (onlyColesSynced) { setShopVendor('coles'); setSpecialsStore('coles'); setPredictedVendorFilter('coles'); } 
      
    }).catch(err => console.error("Error checking setup:", err))
      .finally(() => setIsSetupLoading(false));

  }, [userId, sessionLoading, isGuest]);

  const handleShowTutorial = useCallback((view: ShopView | MainView) => {
    const videoMap = { predicted: tutorialVideoLinks.predicted, browse: tutorialVideoLinks.shop, specials: tutorialVideoLinks.specials, shop: tutorialVideoLinks.shop, compare: tutorialVideoLinks.compare };
    let video;
    if (view === 'shop') { video = videoMap[shopView] || videoMap.browse; } else { video = videoMap[view]; }
    if (video) { setTutorialVideo({ isOpen: true, ...video }); }
  }, [shopView]); 

  // --- 🟢 MODIFIED: TOUR TRIGGER LOGIC (Handle Guest) ---
  useEffect(() => {
    // 1. GUEST: Check Local Storage
    if (isGuest && !isSetupLoading) {
        const seen = localStorage.getItem('has_seen_guest_tour');
        if (!seen) {
            setShowGroceriesTour(true);
        }
        return;
    }

    // 2. USER: Check DB Context
    if (onboardingCompleteFromContext && !hasSeenGroceriesTour && !isSetupLoading) { 
        setShowGroceriesTour(true); 
    }
  }, [onboardingCompleteFromContext, hasSeenGroceriesTour, isSetupLoading, isGuest]);

  const closeTutorial = useCallback(() => { setTutorialVideo({ isOpen: false, src: '', title: '' }); }, []);

  const handleTourComplete = useCallback(async () => {
    setShowGroceriesTour(false); 
    
    // GUEST LOGIC
    if (isGuest) {
        localStorage.setItem('has_seen_guest_tour', 'true');
        if (firstTimeShopView.current) { handleShowTutorial('browse'); }
        return;
    }

    // USER LOGIC
    setHasSeenGroceriesTour(true);
    if (firstTimeShopView.current) { handleShowTutorial('browse'); } else { handleShowTutorial('predicted'); }
    if (!userId) return;
    try { await supabase.from('users').update({ has_seen_groceries_tour: true }).eq('user_id', userId); } catch (error) { console.error('Error saving tour completion status:', error); }
  }, [userId, handleShowTutorial, isGuest]);

  const compareTourSteps = useMemo((): TourStep[] => [
    { emoji: "⚖️", title: "Welcome to Compare!", description: "Save money here." },
    { emoji: "🛒", title: "Filter Your View", description: "Compare prices across stores.", targetId: "tour-compare-filters" },
    { emoji: "🔄", title: "Swap & Save", description: "Swap items for better deals.", targetId: "tour-first-compare-card" },
    { emoji: "✨", title: "Smart Recommendations", description: "Analyze your cart for savings.", targetId: "tour-smart-recs-button" },
    { emoji: "🎉", title: "You're in Control", description: "Enjoy the savings!" }
  ], []);

  const handleCompareTourComplete = useCallback(async () => {
    setShowCompareTour(false); setHasSeenCompareTour(true);
    if (!userId) return;
    try { await supabase.from('users').update({ has_seen_compare_tour: true }).eq('user_id', userId); } catch (error) { console.error('Error saving compare tour completion status:', error); }
  }, [userId]);

  const hasFetchedGroceries = useRef(false);

  // 🟢 MODIFIED: FETCH GROCERIES - SKIP IF GUEST
  useEffect(() => {
      if (sessionLoading || isGuest) { setIsLoadingGroceries(false); return; }

      if (!userId || !onboardingCompleteFromContext) { setIsLoadingGroceries(false); return; }
      if (hasFetchedGroceries.current) return;
      if (!isMobileApp && !extensionInstalled && totalInvoices === 0) { setIsLoadingGroceries(false); return; }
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
          setGroceries(predicted); setOrderedGroceries(orderedData?.ordered_groceries || {});
          const hasPredictedItems = Object.keys(predicted).length > 0 && Object.values(predicted).some(arr => arr.length > 0);
          if (!hasPredictedItems) { setPredictionView('past'); setFilteredCategory("All"); }
          hasFetchedGroceries.current = true;
        } catch (e: any) { console.error("Failed to fetch groceries:", e.message); } finally { setIsLoadingGroceries(false); }
      };
      fetchAllGroceries();
  }, [userId, onboardingCompleteFromContext, isMobileApp, extensionInstalled, totalInvoices, session, isGuest, sessionLoading]);

  // --- ROBUST ITEM RESOLVER ---
  const getRobustItemData = useCallback((id: number) => {
    const contextItem = allProductsForCart.find(item => item.id === id || item.db_id === id);
    if (contextItem) return contextItem;

    const shopItem = shopProducts.find(item => item.db_id === id || item.id === id);
    if (shopItem) {
        return {
            id: shopItem.db_id || shopItem.id, db_id: shopItem.db_id || shopItem.id, item_name: shopItem.product_name || shopItem.item_name || '', price: shopItem.price, image_url: shopItem.image_url, woolworths_product_id: shopItem.vendor === 'woolworths' ? shopItem.product_id : undefined, coles_product_id: shopItem.vendor === 'coles' ? shopItem.product_id : undefined, vendor: shopItem.vendor, category: shopItem.category_path || 'Shop', prices: { woolworths: [], coles: [] }, size: shopItem.size, was_price: shopItem.was_price
        } as GroceryItem;
    }

    const specialItem = specialsProducts.find(item => item.db_id === id || item.id === id);
    if (specialItem) {
        return {
            id: specialItem.db_id || specialItem.id, db_id: specialItem.db_id || specialItem.id, item_name: specialItem.product_name || specialItem.item_name || '', price: specialItem.price, image_url: specialItem.image_url, woolworths_product_id: specialItem.vendor === 'woolworths' ? specialItem.product_id : undefined, coles_product_id: specialItem.vendor === 'coles' ? specialItem.product_id : undefined, vendor: specialItem.vendor, category: specialItem.category_path || 'Specials', prices: { woolworths: [], coles: [] }, size: specialItem.size, was_price: specialItem.was_price
        } as GroceryItem;
    }

    const allPredicted = Object.values(groceries).flat();
    const predictedItem = allPredicted.find(item => item.id === id);
    if (predictedItem) return predictedItem;

    const allOrdered = Object.values(orderedGroceries).flat();
    const orderedItem = allOrdered.find(item => item.id === id);
    if (orderedItem) return orderedItem;

    return null;
  }, [allProductsForCart, shopProducts, specialsProducts, groceries, orderedGroceries]);

  // --- COMPARISON SYNC HOOK ---
  useEffect(() => {
    if (mainView === 'compare') {
        const currentCartIds = Object.keys(selectedItems)
            .map(k => Number(k))
            .filter(id => selectedItems[id].quantity > 0);

        const resolvedItems = currentCartIds
            .map(id => getRobustItemData(id))
            .filter((item): item is GroceryItem => !!item);
        
        setItemsToDisplayInComparison(prev => {
            const prevIds = prev.map(i => i.id).sort().join(',');
            const newIds = resolvedItems.map(i => i.id).sort().join(',');
            
            if (prevIds === newIds && prev.length === resolvedItems.length) {
                return prev; 
            }
            return resolvedItems;
        });
        
        setOriginalItemsForComparison(prev => {
            if (prev.length === 0 && resolvedItems.length > 0) return resolvedItems;
            return prev;
        });
    }
  }, [mainView, selectedItems, getRobustItemData]);


const fetchGougeData = useCallback(async () => {
    setIsGougeRefreshing(true);
    try {
        const { data, error } = await supabase.rpc('get_daily_gouge');
        
        if (error) {
            console.error("RPC Error:", error);
            return;
        }

        if (data) {
            const realGougeData = {
                id: data.id,
                name: data.name,
                currentPrice: data.currentPrice,
                previousLow: data.previousLow,
                image_url: data.image_url,
                vendor: data.vendor,
                history: [] 
            };
            setGougeData(realGougeData);
            setShowGougePopup(true);
        }
    } catch (err) {
        console.error("Failed to load gouge data", err);
    } finally {
        setIsGougeRefreshing(false);
    }
}, [supabase]);

useEffect(() => {

    const timer = setTimeout(() => {
        fetchGougeData();
    }, 1000);

    return () => clearTimeout(timer);
}, [fetchGougeData])

const handleCloseGougePopup = () => {
  setShowGougePopup(false);
  // Save today's date so we don't annoy them again today
  const today = new Date().toISOString().split('T')[0];
  localStorage.setItem('has_seen_gouge_popup_date', today);
};

  useEffect(() => {
    const handleExtensionResponse = (event: MessageEvent) => {
      if (event.source === window && event.data?.action === "extensionLoaded") {
        console.log("Extension detected."); setExtensionInstalled(true);
      }
    };
    window.addEventListener("message", handleExtensionResponse);
    if (extensionInstalled) { return () => { window.removeEventListener("message", handleExtensionResponse); }; }
    const handleVisibilityChange = () => { if (document.visibilityState === 'visible') window.postMessage({ action: "pingExtension" }, "*"); };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const pingInterval = setInterval(() => { window.postMessage({ action: "pingExtension" }, "*"); }, 3000);
    window.postMessage({ action: "pingExtension" }, "*");
    return () => {
      window.removeEventListener("message", handleExtensionResponse);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(pingInterval);
    };
  }, [extensionInstalled]);

  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'specials') {
      setSpecialsDepartments([{ id: null, name: "All Departments", level: 0, parent_id: null }]);
      setSpecialsCategories([]); setSpecialsSubCategories([]); return;
    }
    const headers = getHeaders();
    fetch(`${API_URL}/categories?level=0&store=${specialsStore}`, { headers }).then(res => res.ok ? res.json() : Promise.reject(res)).then(data => { if (Array.isArray(data)) setSpecialsDepartments([{ id: null, name: "All Departments", level: 0, parent_id: null }, ...data]); }).catch(err => console.error("Error fetching specials departments:", err));
  }, [mainView, shopView, specialsStore, session, getHeaders]);

  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'specials') return;
    if (!selectedSpecialsDepartmentId) { setSpecialsCategories([]); return; }
    const headers = getHeaders();
    fetch(`${API_URL}/categories?level=1&parent_id=${selectedSpecialsDepartmentId}&store=${specialsStore}`, { headers }).then(res => res.ok ? res.json() : Promise.reject(res)).then(data => setSpecialsCategories(Array.isArray(data) ? data : [])).catch(err => console.error("Error fetching specials categories:", err));
  }, [mainView, shopView, selectedSpecialsDepartmentId, specialsStore, session, getHeaders]);

  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'specials') return;
    if (!selectedSpecialsCategoryId) { setSpecialsSubCategories([]); return; }
    const headers = getHeaders();
    fetch(`${API_URL}/categories?parent_id=${selectedSpecialsCategoryId}&store=${specialsStore}`, { headers }).then(res => res.ok ? res.json() : Promise.reject(res)).then(data => setSpecialsSubCategories(Array.isArray(data) ? data : [])).catch(err => console.error("Error fetching specials sub-categories:", err));
  }, [mainView, shopView, selectedSpecialsCategoryId, specialsStore, session, getHeaders]);

  useEffect(() => { setActiveSpecialsCategoryId(selectedSpecialsSubCategoryId ?? selectedSpecialsCategoryId ?? selectedSpecialsDepartmentId); }, [selectedSpecialsDepartmentId, selectedSpecialsCategoryId, selectedSpecialsSubCategoryId]);

  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'specials') return;
    if (specialsFilter === 'past_orders' && loadingPastOrders) return;
    
    const fetchSpecials = async () => {
      setIsSpecialsLoading(true); 
      setError(null);
      try {
        const limit = 20; 
        let rpcPromise; 
        const categoryFilter = activeSpecialsCategoryId; 
        const searchQuery = submittedSpecialsQuery.trim() || null;

        // FORCE 'all' FILTER FOR GUESTS
        const effectiveFilter = isGuest ? 'all' : specialsFilter;

        if (effectiveFilter === 'for_you') { 
            rpcPromise = supabase.rpc('get_personalized_specials', { 
                store_vendor_input: specialsStore, 
                user_id_input: userId, 
                category_id_input: categoryFilter, 
                p_search_query: searchQuery, 
                p_page: specialsCurrentPage, 
                p_limit: limit 
            }); 
        } 
        else if (effectiveFilter === 'half_price' || effectiveFilter === 'big_discounts') { 
            rpcPromise = supabase.rpc('get_filtered_specials', { 
                store_vendor_input: specialsStore, 
                filter_type: effectiveFilter, 
                category_id_input: categoryFilter, 
                p_search_query: searchQuery, 
                p_page: specialsCurrentPage, 
                p_limit: limit 
            }); 
        } 
        else { 
            rpcPromise = supabase.rpc('get_general_specials', { 
                store_vendor_input: specialsStore, 
                filter_type: effectiveFilter, 
                category_id_input: categoryFilter, 
                p_past_order_ids: effectiveFilter === 'past_orders' ? Array.from(pastOrderProductIds) : null, 
                p_page: specialsCurrentPage, 
                p_limit: limit, 
                p_search_query: searchQuery 
            }); 
        }

        if (!rpcPromise) throw new Error("Internal Error: RPC Promise not initialized");

        const { data: rawData, error } = await rpcPromise;
        if (error) throw error;
        
        const results = rawData.results || []; 
        const totalCount = rawData.total_count || 0;

        const filteredResults = results.filter((p: any) => 
            p.price && 
            p.price > 0 && 
            (p.was_price > p.price || (p.save_amount && p.save_amount > 0))
        );

        const standardizedData = filteredResults.map((p: any) => ({
          id: p.id, 
          db_id: p.id, 
          product_name: p.product_name, 
          vendor: p.store, 
          price: p.price, 
          image_url: p.image_url, 
          category_path: p.category_path || p.department_name || "Specials",
          was_price: p.was_price,
          save_amount: p.save_amount,
          woolworths_product_id: p.store === 'woolworths' ? p.product_id : undefined, 
          coles_product_id: p.store === 'coles' ? p.product_id : undefined,
          size: p.size 
        }));

        setSpecialsProducts(standardizedData as any); 
        setSpecialsTotalPages(Math.ceil(totalCount / limit));
        
        if (standardizedData.length > 0) addDynamicProducts(standardizedData);

      } catch (err: any) { 
          console.error("Fetch Specials Error:", err);
          setError(err.message); 
          setSpecialsProducts([]); 
      } finally { 
          setIsSpecialsLoading(false); 
      }
    };
    fetchSpecials();
  }, [mainView, shopView, specialsStore, specialsFilter, pastOrderProductIds, loadingPastOrders, userId, activeSpecialsCategoryId, submittedSpecialsQuery, specialsCurrentPage, isGuest]); 

  useEffect(() => { if (mainView === 'shop' && shopView === 'specials') { setSpecialsCurrentPage(1); } }, [mainView, shopView, specialsStore, specialsFilter, activeSpecialsCategoryId, submittedSpecialsQuery]);

  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'browse') { setDepartments([]); setCategories([]); setSubCategories([]); return; }
    const headers = getHeaders();
    fetch(`${API_URL}/categories?level=0&store=${shopVendor}`, { headers }).then(res => { if (!res.ok) throw new Error(`Failed to fetch departments: ${res.status}`); return res.json(); }).then(data => { if (Array.isArray(data)) setDepartments(data); }).catch(err => console.error("Error fetching shop departments:", err.message));
  }, [mainView, shopView, shopVendor, session, getHeaders]);

  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'browse') return;
    if (selectedDepartmentId === null || selectedDepartmentId === SPECIALS_DEPARTMENT_ID) { setCategories([]); return; }
    const headers = getHeaders();
    fetch(`${API_URL}/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`, { headers }).then(res => { if (!res.ok) throw new Error(`Failed to fetch categories: ${res.status}`); return res.json(); }).then(data => setCategories(Array.isArray(data) ? data : [])).catch(err => console.error("Error fetching shop categories:", err.message));
  }, [mainView, shopView, selectedDepartmentId, shopVendor, session, getHeaders]);

  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'browse') return;
    if (selectedCategoryId === null) { setSubCategories([]); return; }
    const headers = getHeaders();
    fetch(`${API_URL}/categories?level=2&parent_id=${selectedCategoryId}&store=${shopVendor}`, { headers }).then(res => { if (!res.ok) throw new Error(`Failed to fetch sub-categories: ${res.status}`); return res.json(); }).then(data => setSubCategories(Array.isArray(data) ? data : [])).catch(err => console.error("Error fetching shop sub-categories:", err.message));
  }, [mainView, shopView, selectedCategoryId, shopVendor, session, getHeaders]);

  useEffect(() => {
    let activeId = null;
    if (selectedDepartmentId !== SPECIALS_DEPARTMENT_ID) { activeId = selectedSubCategoryId ?? selectedCategoryId ?? selectedDepartmentId; }
    setActiveShopCategoryId(activeId); setShopCurrentPage(1);
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

  useEffect(() => {
    if (!userId || isGuest) return;
    setLoadingPastOrders(true);
    supabase.from('grocery_items').select('woolworths_product_id, coles_product_id').eq('user_id', userId).then(({ data, error }) => {
        if (error) throw error;
        const ids = new Set<string>();
        data?.forEach(item => { if (item.woolworths_product_id) ids.add(item.woolworths_product_id); if (item.coles_product_id) ids.add(item.coles_product_id); });
        setPastOrderProductIds(ids);
      }).catch(err => console.error("Error fetching past orders:", err)).finally(() => setLoadingPastOrders(false));
  }, [userId, isGuest]);

  useEffect(() => {
    const filters = { departmentId: selectedDepartmentId, categoryId: selectedCategoryId, subCategoryId: selectedSubCategoryId };
    localStorage.setItem('shopFilters', JSON.stringify(filters));
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

  useEffect(() => {
    if (mainView !== 'shop' || shopView !== 'browse') return;
    if (!submittedShopQuery && !activeShopCategoryId && !searchByCategoryId) { setShopProducts([]); setIsShopLoading(false); return; }
    if (specialsSubFilter === 'on_my_past_orders' && loadingPastOrders) return;
    const controller = new AbortController(); const signal = controller.signal;
    const fetchProducts = async () => {
      setIsShopLoading(true); const limit = 20;
      let url = `${API_URL}/search_groceries?store=${shopVendor}&page=${shopCurrentPage}&limit=${limit}`;
      if (submittedShopQuery) { url += `&query=${encodeURIComponent(submittedShopQuery)}`; } 
      else if (searchByCategoryId) { url += `&category_db_id=${searchByCategoryId}`; } 
      else if (activeShopCategoryId) { url += `&category_db_id=${activeShopCategoryId}`; }
      
      const headers: any = { 'Content-Type': 'application/json' };
      if (session?.access_token) { headers['Authorization'] = `Bearer ${session.access_token}`; }
      else { headers['Authorization'] = `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`; }

      fetch(url, { headers, signal }).then(res => { if (!res.ok) throw new Error(`Request to ${res.url} failed with status ${res.status}`); return res.json(); })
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
  }, [mainView, shopView, shopVendor, shopCurrentPage, activeShopCategoryId, submittedShopQuery, selectedDepartmentId, specialsSubFilter, pastOrderProductIds, loadingPastOrders, session, searchByCategoryId]);

  // 🟢 MODIFIED: FETCH ALTERNATIVES - LIMIT TO 1 IF GUEST
  useEffect(() => {
    if (mainView !== 'compare' || originalItemsForComparison.length === 0) {
      setLoadingAlternatives(false);
      setComparisonError(null);
      setComparisonVariants({});
      return;
    }
    
    setLoadingAlternatives(true);
    setComparisonError(null);
    setComparisonVariants({});

    const fetchAlternativesForItem = async (item: GroceryItem) => {
       try {
          const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
          const itemForApi = { id: item.id, item_name: item.item_name, woolworths_product_id: item.woolworths_product_id, coles_product_id: item.coles_product_id, size: item.size };
          const response = await fetch(`${API_URL}/find_alternatives`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${supabaseAnonKey}` }, body: JSON.stringify({ items: [itemForApi], storeFilter: comparisonStoreFilter }), });
          if (!response.ok) throw new Error(`Server responded with status: ${response.status}`);
          const data = await response.json(); const result = data.alternatives?.[0];
          if (result && result.original_item && result.original_item.id) {
            setComparisonVariants(prev => ({ ...prev, [result.original_item.id]: result.alternatives || [] }));
            const alternativesForContext: GroceryItem[] = (result.alternatives || []).map((alt: any) => ({
                id: alt.id, db_id: alt.id, item_name: alt.name, price: alt.price, vendor: alt.store, image_url: alt.image_url, woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined, coles_product_id: alt.store === 'coles' ? alt.product_id : undefined, prices: { woolworths: [], coles: [] }, category: 'Alternatives', size: alt.size, was_price: alt.was_price
            }));
            if (alternativesForContext.length > 0) { addDynamicProducts(alternativesForContext); }
          }
        } catch (e: any) { console.error(`Failed to fetch alternatives for item ${item.id}:`, e.message); setComparisonVariants(prev => ({ ...prev, [item.id]: [] })); }
    };
    
    // GUEST RESTRICTION: Only fetch for the first item
    const itemsToFetch = isGuest ? originalItemsForComparison.slice(0, 1) : originalItemsForComparison;
    
    Promise.allSettled(itemsToFetch.map(fetchAlternativesForItem)).finally(() => { setLoadingAlternatives(false); });
  }, [mainView, originalItemsForComparison, comparisonStoreFilter, isGuest]);

  const handleQuantityChange = useCallback((productId: number, delta: number, price: number, wasPrice?: number, itemName?: string) => {
      cartContextHandleQuantityChange(productId, delta, price, wasPrice, itemName);
  }, [cartContextHandleQuantityChange]);

  const handleSpecialsCategoryChange = useCallback((level: number, id: number | null) => {
    setIsSpecialsLoading(true); setSpecialsSearchQuery(""); setSubmittedSpecialsQuery("");
    if (level === 0) { setSelectedSpecialsDepartmentId(id); setSelectedSpecialsCategoryId(null); setSelectedSpecialsSubCategoryId(null); }
    else if (level === 1) { setSelectedSpecialsCategoryId(id); setSelectedSpecialsSubCategoryId(null); }
    else if (level === 2) { setSelectedSpecialsSubCategoryId(id); }
  }, []);

  const handleShopCategoryChange = useCallback((level: number, id: number | null) => {
    setIsShopLoading(true); setShopSearchQuery(""); setSubmittedShopQuery(""); setSearchByCategoryId(null);
    if (level === 0) { setSelectedDepartmentId(id); setSelectedCategoryId(null); setSelectedSubCategoryId(null); }
    else if (level === 1) { setSelectedCategoryId(id); setSelectedSubCategoryId(null); }
    else if (level === 2) { setSelectedSubCategoryId(id); }
  }, []);

  const handleSearchSubmit = useCallback((query: string) => {
    setIsShopLoading(true); setSubmittedShopQuery(query); setSelectedDepartmentId(null); setSelectedCategoryId(null); setSelectedSubCategoryId(null); setActiveShopCategoryId(null); setSearchByCategoryId(null); setShopCurrentPage(1);
  }, []);

  const handleSpecialsSearchSubmit = useCallback((query: string) => {
    setSubmittedSpecialsQuery(query); setSelectedSpecialsDepartmentId(null); setSelectedSpecialsCategoryId(null); setSelectedSpecialsSubCategoryId(null); setSpecialsCurrentPage(1); setSpecialsFilter('all');
  }, []);

  const handleCategorySelect = useCallback((suggestion: any) => {
    setSubmittedShopQuery(''); setShopSearchQuery(''); setSelectedDepartmentId(null); setSelectedCategoryId(null); setSelectedSubCategoryId(null); setSearchByCategoryId(suggestion.id);
  }, []);

  const handleSpecialsCategorySelect = useCallback((suggestion: any) => {
    setSubmittedSpecialsQuery(''); setSpecialsSearchQuery(''); setActiveSpecialsCategoryId(suggestion.id); setSelectedSpecialsDepartmentId(null); setSelectedSpecialsCategoryId(null); setSelectedSpecialsSubCategoryId(null); setSpecialsCurrentPage(1);
  }, []);

const handleUpdateCart = (originalItemId: number, currentlySelectedId: number, newItem: any, originalPriceOfItemInCart: number, newItemPrice: number) => {
    const newItemForContext: GroceryItem = {
        id: newItem.id, db_id: newItem.id, item_name: newItem.name, price: newItem.price, vendor: newItem.store, image_url: newItem.image_url, woolworths_product_id: newItem.store === 'woolworths' ? newItem.product_id : undefined, coles_product_id: newItem.store === 'coles' ? newItem.product_id : undefined, prices: { woolworths: [], coles: [] }, category: 'Swapped Items', size: newItem.size, was_price: newItem.was_price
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

    setAppliedSwaps(prev => {
        const newState = { ...prev };
        if (newItem.id === originalItemId) {
            delete newState[originalItemId];
        } else {
            newState[originalItemId] = {
                replacement_db_id: newItem.id,
                name: newItem.name,
                image_url: newItem.image_url,
                price: newItem.price
            };
        }
        return newState;
    });
  };

  const useFlattenAndDedupeById = (sourceData: GroceriesData) => useMemo(() => {
    const allItems = Object.values(sourceData ?? {}).flat(); const uniqueMap = new Map<number, GroceryItem>();
    for (const item of allItems) {
        const canonicalId = item.id;
        if (canonicalId && typeof canonicalId === 'number' && (item.price ?? 0) > 0) {
            if (!uniqueMap.has(canonicalId)) { uniqueMap.set(canonicalId, item); }
        }
    }
    return Array.from(uniqueMap.values());
  }, [sourceData]);

  const predictedItemsFlat = useFlattenAndDedupeById(groceries);
  const orderedItemsFlat = useFlattenAndDedupeById(orderedGroceries);

  const handleShowPriceHistory = useCallback(async (productId: number, productName: string) => {
    setIsHistoryModalOpen(true); setIsHistoryLoading(true); setHistoryData([]); setSelectedProductForHistory({ id: productId, name: productName }); let finalProductId = productId;
    if (shopView === 'predicted') {
      const item = [...predictedItemsFlat, ...orderedItemsFlat].find(p => p.id === productId);
      if (!item) { setIsHistoryLoading(false); return; }
      const vendorProductId = item.woolworths_product_id || item.coles_product_id; const store = item.woolworths_product_id ? 'woolworths' : 'coles';
      if (!vendorProductId || !store) { setIsHistoryLoading(false); return; }
      try {
        const { data: productData, error: productError } = await supabase.from('grocery_products').select('id').eq('product_id', vendorProductId).eq('store', store).limit(1).single();
        if (productError || !productData) throw new Error('Master product not found.');
        finalProductId = productData.id;
      } catch (error) { setIsHistoryLoading(false); return; }
    }
    try {
      const response = await fetch(`${API_URL}/get-price-history`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` }, body: JSON.stringify({ productId: finalProductId }), });
      if (!response.ok) throw new Error("Failed to fetch price history");
      const data = await response.json(); setHistoryData(data.history || []);
    } catch (error) { setHistoryData([]); } finally { setIsHistoryLoading(false); }
  }, [shopView, session, predictedItemsFlat, orderedItemsFlat, supabase]);

  useEffect(() => { setPredictedItemsInContext(predictedItemsFlat); setOrderedItemsInContext(orderedItemsFlat); }, [predictedItemsFlat, setPredictedItemsInContext, orderedItemsFlat, setOrderedItemsInContext]);

  const isPastOrdersView = shopView === 'predicted' && predictionView === 'past';

  const filteredPredictedItems = useMemo(() => {
    if (mainView !== 'shop' || shopView !== 'predicted') return [];
    const sourceItems = isPastOrdersView ? orderedItemsFlat : predictedItemsFlat;
    let itemsToDisplay: GroceryItem[] = [];
    if (filteredCategory === "All") { itemsToDisplay = sourceItems; } else { itemsToDisplay = sourceItems.filter(item => item.category === filteredCategory); }
    if (predictedVendorFilter !== 'all') { itemsToDisplay = itemsToDisplay.filter(i => predictedVendorFilter === 'woolworths' ? !!i.woolworths_product_id : !!i.coles_product_id); }
    if (isPastOrdersView) { const seenNames = new Set<string>(); itemsToDisplay = itemsToDisplay.filter(item => { if (seenNames.has(item.item_name)) { return false; } seenNames.add(item.item_name); return true; }); }
    return itemsToDisplay.filter(i => typeof i.id === 'number' && (i.price ?? 0) > 0);
  }, [mainView, shopView, filteredCategory, predictedVendorFilter, isPastOrdersView, predictedItemsFlat, orderedItemsFlat]);

  const handleSelectAll = useCallback(() => {
    const itemsToSelect = filteredPredictedItems;
    const newSelectedItems = itemsToSelect.reduce((acc, item) => { if (item && typeof item.id === 'number') acc[item.id] = { quantity: 1, price: item.price || 0 }; return acc; }, {} as Record<number, SelectedItem>);
    setSelectedItems(newSelectedItems);
  }, [filteredPredictedItems, setSelectedItems]);

  const handlePredictionViewChange = useCallback((view: 'next' | 'past') => { setPredictionView(view); setFilteredCategory("All"); }, []);

  const allAvailableCategories = useMemo(() => {
      const currentData = predictionView === 'next' ? groceries : orderedGroceries;
      const allCats = new Set<string>(["All"]);
      Object.keys(currentData).forEach(cat => allCats.add(cat));
      allCats.delete("Next Shop Prediction"); allCats.delete("All Past Orders");
      const otherCategories = Array.from(allCats).filter(cat => cat && cat !== "All");
      otherCategories.sort(); return ["All", ...otherCategories];
  }, [groceries, orderedGroceries, predictionView]);

  const groupedPredictedItems = useMemo(() => {
      const map = new Map<string, GroceryItem[]>();
      filteredPredictedItems.forEach((item) => { const cat = item.category || 'Uncategorized'; if (!map.has(cat)) map.set(cat, []); map.get(cat)!.push(item); });
      return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredPredictedItems]);

  const sidebarStats = useMemo(() => {
    const totalItems = Object.values(selectedItems).reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = Object.values(selectedItems).reduce((sum, item) => sum + (item.quantity * item.price), 0);
    return { totalItems, totalPrice, predictedSavings: 0, currentSessionSavings, totalLifetimeSavings };
  }, [selectedItems, currentSessionSavings, totalLifetimeSavings]);

  const toggleAxis = (axis: Axis) => setSelectedAxes(prev => prev.includes(axis) ? prev.filter(a => a !== axis) : [...prev, axis]);
  
const handleAnalyze = async () => {
    // 🟢 MODIFIED: Allow Guests to proceed (we'll handle display gating in the view)
    
    if (isTrialUser && recommendationCredits < 1 && !isGuest) {
        toast.error("You're out of recommendation credits for today.");
        return;
    }

    setAnalysisLoading(true);
    setAnalysisError(null);
    setAnalysis(null);
    
    try {
        // GUEST: Use Anon Key if session missing
        const headers: any = { 'Content-Type': 'application/json' };
        if (session?.access_token) {
            headers['Authorization'] = `Bearer ${session.access_token}`;
        } else {
            headers['Authorization'] = `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`;
        }
        
        const itemsForAnalysis = originalItemsForComparison.map((originalItem) => {
            if (!originalItem) return null;
            
            let currentId = originalItem.id;
            if (appliedSwaps[originalItem.id]) {
                currentId = appliedSwaps[originalItem.id].replacement_db_id;
            }

            const currentItem = getRobustItemData(currentId);
            if (!currentItem) return null;

            const quantity = selectedItems[currentId]?.quantity;
            if (!quantity || quantity <= 0) return null;

            let vendorForAnalysis: 'woolworths' | 'coles' | undefined;
            let skuForAnalysis: string | undefined;

            if (comparisonStoreFilter === 'woolworths') {
                if (currentItem.woolworths_product_id) { vendorForAnalysis = 'woolworths'; skuForAnalysis = currentItem.woolworths_product_id; } else { return null; }
            } else if (comparisonStoreFilter === 'coles') {
                if (currentItem.coles_product_id) { vendorForAnalysis = 'coles'; skuForAnalysis = currentItem.coles_product_id; } else { return null; }
            } else { 
                if (currentItem.woolworths_product_id) { vendorForAnalysis = 'woolworths'; skuForAnalysis = currentItem.woolworths_product_id; } 
                else if (currentItem.coles_product_id) { vendorForAnalysis = 'coles'; skuForAnalysis = currentItem.coles_product_id; } 
                else { return null; }
            }
            
            if (!vendorForAnalysis || !skuForAnalysis) return null;

            return { 
                db_id: currentItem.id,
                product_id: skuForAnalysis, 
                vendor: vendorForAnalysis, 
                name: currentItem.item_name, 
                quantity, 
                price: currentItem.price, 
                image_url: currentItem.image_url, 
                category_path: currentItem.category 
            };
        }).filter(Boolean);

        if (!itemsForAnalysis.length) {
            setAnalysis({ overall_alignment: 0, alignment_breakdown: {}, recommendations: [] }); 
            setAnalysisLoading(false);
            return;
        }
        
        const res = await fetch(`${API_URL}/analyze-cart`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ items: itemsForAnalysis, axes: selectedAxes })
        });

        const resultData = await res.json();
        if (!res.ok) throw new Error(resultData.error || resultData.message || `HTTP ${res.status}`);

        setAnalysis(resultData);
        if (isTrialUser && !isGuest) await decrementRecommendationCredits(1);
        
        if (resultData.recommendations) {
            const allAlternatives = resultData.recommendations.flatMap((rec: RecommendationFromAnalysis) => rec.alternatives);
            addDynamicProducts(allAlternatives.map((alt: AlternativeFromAnalysis) => {
                const canonicalId = (alt as any).db_id || (alt as any).id;
                return {
                    id: canonicalId, db_id: canonicalId, item_name: alt.name, price: alt.price, vendor: alt.store, image_url: alt.image_url, woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined, coles_product_id: alt.store === 'coles' ? alt.product_id : undefined, prices: { woolworths: [], coles: [] }, category: alt.canonical_department || 'Alternatives', size: (alt as any).size, was_price: (alt as any).was_price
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
    const originalDbId = originalItem.db_id;
    const newReplacementDbId = (replacementAlternative as any).db_id || (replacementAlternative as any).id;

    if (!newReplacementDbId) return;

    let currentOccupantId = originalDbId;
    const previousSwap = appliedSwaps[originalDbId];
    if (previousSwap) {
        currentOccupantId = previousSwap.replacement_db_id;
    }

    const itemToSwapOut = selectedItems[currentOccupantId];
    if (!itemToSwapOut) {
      console.warn(`Cannot swap item. ID ${currentOccupantId} not found in cart.`);
      return;
    }

    contextHandleSwap(currentOccupantId, newReplacementDbId, replacementAlternative.price, itemToSwapOut.quantity);
    
    setAppliedSwaps(prev => ({ 
        ...prev, 
        [originalDbId]: { 
            replacement_db_id: newReplacementDbId,
            name: replacementAlternative.name,
            image_url: replacementAlternative.image_url || undefined,
            price: replacementAlternative.price
        } 
    }));

    const newItemForUI: GroceryItem = {
        id: newReplacementDbId, db_id: newReplacementDbId, item_name: replacementAlternative.name, price: replacementAlternative.price, vendor: replacementAlternative.store, image_url: replacementAlternative.image_url, woolworths_product_id: replacementAlternative.store === 'woolworths' ? replacementAlternative.product_id : undefined, coles_product_id: replacementAlternative.store === 'coles' ? replacementAlternative.product_id : undefined, prices: { woolworths: [], coles: [] }, category: replacementAlternative.canonical_department || 'Alternatives', size: (replacementAlternative as any).size, was_price: (replacementAlternative as any).was_price
    };
    addDynamicProducts([newItemForUI]); 
  };
  
  const onApplyAll = async () => {
    if (!analysis?.recommendations) return;
    
    const newAppliedSwapsState: typeof appliedSwaps = { ...appliedSwaps };
    const newProductsForContext: GroceryItem[] = []; 
    
    const quantitiesToSwap: Record<number, number> = {};
    const currentOccupants: Record<number, number> = {};

    for (const rec of analysis.recommendations) {
        const originalDbId = rec.original_item.db_id;
        let currentId = originalDbId;
        if (appliedSwaps[originalDbId]) {
            currentId = appliedSwaps[originalDbId].replacement_db_id;
        }

        const itemInCart = selectedItems[currentId];
        if (itemInCart?.quantity > 0) {
            quantitiesToSwap[originalDbId] = itemInCart.quantity;
            currentOccupants[originalDbId] = currentId;
        }
    }

    analysis.recommendations.forEach((rec) => { 
        const originalDbId = rec.original_item.db_id;
        const quantityToSwap = quantitiesToSwap[originalDbId];
        const currentOccupantId = currentOccupants[originalDbId];

        if (quantityToSwap > 0 && rec.alternatives.length > 0 && currentOccupantId) {
            const bestAlternative = rec.alternatives[0];
            
            contextHandleSwap(currentOccupantId, bestAlternative.db_id, bestAlternative.price, quantityToSwap);
            
            newAppliedSwapsState[originalDbId] = { 
                replacement_db_id: bestAlternative.db_id,
                name: bestAlternative.name,
                image_url: bestAlternative.image_url || undefined,
                price: bestAlternative.price
            };

            const newItemForUI: GroceryItem = {
                id: bestAlternative.db_id, db_id: bestAlternative.db_id, item_name: bestAlternative.name, price: bestAlternative.price, vendor: bestAlternative.store, image_url: bestAlternative.image_url, woolworths_product_id: bestAlternative.store === 'woolworths' ? bestAlternative.product_id : undefined, coles_product_id: bestAlternative.store === 'coles' ? bestAlternative.product_id : undefined, prices: { woolworths: [], coles: [] }, category: bestAlternative.canonical_department || 'Alternatives', size: (bestAlternative as any).size, was_price: (bestAlternative as any).was_price
            };
            newProductsForContext.push(newItemForUI);
        }
    });
    
    if (newProductsForContext.length > 0) {
        addDynamicProducts(newProductsForContext);
    }
    
    setAppliedSwaps(newAppliedSwapsState);
  };
  

  const handleSwapBack = async (originalItemDbId: number, index: number) => {
    const swapToUndo = appliedSwaps[originalItemDbId]; if (!analysis || !swapToUndo) return;
    const originalItemFromList = originalItemsForComparison.find(item => item.id === originalItemDbId); if (!originalItemFromList) return;
    const { replacement_db_id } = swapToUndo; const replacementCartItem = selectedItems[replacement_db_id]; if (!replacementCartItem) return;
    const quantityToSwap = replacementCartItem.quantity; 
    contextHandleSwap(replacement_db_id, originalItemDbId, originalItemFromList.price, quantityToSwap);
    if (replacementCartItem && replacementCartItem.price < originalItemFromList.price) { const lostSavingAmount = (originalItemFromList.price - replacementCartItem.price) * quantityToSwap; adjustCurrentSessionSavings(-lostSavingAmount); }
    const newAppliedSwaps = { ...appliedSwaps }; delete newAppliedSwaps[originalItemDbId]; setAppliedSwaps(newAppliedSwaps);
    setItemsToDisplayInComparison(prevItems => { const newItemsList = [...prevItems]; if (index < 0 || index >= newItemsList.length) return prevItems; newItemsList[index] = originalItemFromList; return newItemsList; });
  };


const handleChangeMainView = (newView: MainView) => {
    handleMainViewChange(newView);
  };
  useEffect(() => {
    if (mainView === 'compare') {
      if (showGroceriesTour) return; 
      if (!hasSeenCompareTour && !isGuest) { setShowCompareTour(true); }
    }
  }, [mainView, hasSeenCompareTour, showGroceriesTour, isGuest]);
  
  const getStripe = async () => { const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY; if (!STRIPE_PUBLISHABLE_KEY) throw new Error("Stripe public key is not set."); return await loadStripe(STRIPE_PUBLISHABLE_KEY); };

  const handleUpgradeNowClick = async () => {
    setIsShowingCheckoutLoader(true); setShowUpgradePopup(false); setIsRedirecting(true);
    try {
        if (isIOS) {
            const purchaseSuccess = await purchasePremium();
            if (!purchaseSuccess) { localStorage.removeItem('isCheckingPayment'); throw new Error("Purchase was cancelled or failed."); }
            setIsShowingCheckoutLoader(false); setIsRedirecting(false);
        } else {
            const returnUrl = `https://enjoycovered.com/dashboard`;
            const stripe = await getStripe();
            if (!stripe) throw new Error("Payment service failed to load.");
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            if (sessionError || !session) throw new Error("User not authenticated.");
            const response = await fetch(`${API_URL}/create-checkout-session`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` }, body: JSON.stringify({ returnUrl: returnUrl }), });
            const data = await response.json();
            if (response.ok && data.url) { window.location.href = data.url; } else { throw new Error(data.error || 'Failed to create a checkout session.'); }
        }
    } catch (error: any) {
        localStorage.removeItem('isCheckingPayment'); console.error("handleUpgradeClick Error:", error.message);
        if (!error.message.includes("cancelled")) { toast.error(`Failed to start subscription: ${error.message}`); }
        setIsShowingCheckoutLoader(false); setIsRedirecting(false);
    }
  };

  const handleRestorePurchases = async () => { if (!isIOS) return; setIsRedirecting(true); try { const success = await restorePurchases(); if (success) { setShowUpgradePopup(false); } } catch (error: any) { console.error("Restore failed:", error); toast.error(error.message || "Failed to restore purchases."); } finally { setIsRedirecting(false); } };
  
  useEffect(() => { if (isTrialUser && trialEndsAt) { const trialEndDate = moment(trialEndsAt); const now = moment(); setIsTrialEnded(trialEndDate.diff(now, 'days') <= 0); } }, [isTrialUser, trialEndsAt]);
  
  const predictedViewContent = useMemo(() => {
    // 🟢 GUEST STATE: SHOW AUTH TRIGGER
    if (isGuest) {
        return (
            <div className={`flex flex-col items-center justify-center text-center py-20 px-6 rounded-2xl mx-auto max-w-2xl border ${ theme === 'dark' ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-blue-100 shadow-sm' }`}>
                 <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-6">
                    <Sparkles className="text-blue-600 w-10 h-10" />
                 </div>
                 <h3 className={`text-2xl font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Unlock AI Predictions</h3>
                 <p className={`text-lg max-w-md mb-8 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                    Create a free account to sync your history and see what you're likely to run out of next.
                 </p>
                 <button 
                    onClick={() => triggerAuth('predicted_view')} 
                    className="bg-blue-600 text-white px-8 py-3.5 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-600/20"
                 >
                    Create Free Account
                 </button>
            </div>
        );
    }

    if (hasPendingInvoices) {
      return ( <motion.div key="syncing-view" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`flex flex-col items-center justify-center text-center space-y-6 py-20 px-6 rounded-2xl mx-auto max-w-2xl overflow-hidden relative border ${ theme === 'dark' ? 'bg-gradient-to-br from-gray-800 to-gray-900 border-blue-700/50' : 'bg-gradient-to-br from-white to-gray-50 border-blue-200 shadow-lg' }`} > <div className="absolute -top-1/4 -left-1/4 w-full h-full bg-blue-400/10 blur-[120px] rounded-full animate-pulse -z-10" /> <div className={`relative flex items-center justify-center w-16 h-16 rounded-full ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'}`}> <RefreshCw className={`w-8 h-8 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-500'} animate-spin`} style={{ animationDuration: '2s' }} /> <div className={`absolute inset-0 rounded-full border-4 ${theme === 'dark' ? 'border-blue-700/30' : 'border-blue-200/50'} animate-ping`} /> </div> <div className="space-y-2"> <h3 className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}> Syncing Your Invoices... </h3> <p className={`text-lg max-w-md ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}> This may take 1-2 minutes. </p> </div> </motion.div> );
    }
    const vendor = predictedVendorFilter;
    if ((vendor !== 'all' && !invoiceStatusByStore[vendor]) || (vendor === 'all' && !invoiceStatusByStore.woolworths && !invoiceStatusByStore.coles)) {
        return ( <InvoiceUploadPrompt theme={theme} extensionInstalled={extensionInstalled} onStartWoolworthsSync={startWoolworthsSync} onStartColesSync={startColesSync} /> );
    }
    if (isLoadingGroceries) return <div className="flex justify-center py-8"><CustomLoader className="mr-3" size={48} speed="fast" /></div>;
    if (groupedPredictedItems.length === 0) {
        return ( <div className={`text-center py-16 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}> <Inbox size={52} className="mx-auto mb-4 text-gray-400" /> <h3 className={`text-xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>No Items to Display</h3> <p className="mt-2 text-sm">Your lists are currently empty for this view.</p> <p className="mt-1 text-sm">Try changing the category filter or vendor selection.</p> </div> );
    }
    return (
      <div className="space-y-8">
        {groupedPredictedItems.map(([category, items]) => (
          <div key={category}>
            <h2 className={`text-2xl font-bold mb-4 pl-2 border-l-4 ${theme === 'dark' ? 'border-blue-500 text-gray-100' : 'border-blue-500 text-gray-800'}`}> {category} </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {items.map(p => { const isWoolies = !!p.woolworths_product_id; const isColes = !!p.coles_product_id; return ( <ShopProductCard key={p.id} id={p.id} image_url={p.image_url ?? undefined} product_name={p.item_name} price={p.price} was_price={p.was_price} save_amount={p.save_amount} category={p.category} selectedQuantity={selectedItems[p.id]?.quantity || 0} onQuantityChange={(id, delta, price, wasPrice) => handleQuantityChange(id, delta, price, wasPrice, p.item_name)} onShowHistory={handleShowPriceHistory} theme={theme} woolworths={isWoolies} coles={isColes} estimated_next_purchase={p.estimated_next_purchase} predicted_quantity={p.predicted_quantity} size={p.size} onImageClick={handleProductImageClick} /> ); })}
            </div>
          </div>
        ))}
      </div>
    );
  }, [hasPendingInvoices, predictedVendorFilter, invoiceStatusByStore, isLoadingGroceries, groupedPredictedItems, theme, selectedItems, extensionInstalled, isGuest]);

  const specialsViewContent = useMemo(() => {
    if (isSpecialsLoading) { return ( <SearchLoadingState text="Searching for the Best specials for you..." theme={theme} /> ); }
    if (!isSpecialsLoading && specialsProducts.length === 0) {
      return ( <div className={`text-center py-16 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}> <BadgePercent size={52} className="mx-auto mb-4 text-gray-400" /> <h3 className={`text-xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}> {submittedSpecialsQuery ? `No Specials Found for "${submittedSpecialsQuery}"` : "No Specials Found" } </h3> <p className="mt-2 text-sm">We couldn't find any products on special matching your search.</p> <p className="mt-1 text-sm">Try changing the search term or adjusting your filters.</p> </div> );
    }
    return ( <ShopProductsSection products={specialsProducts} isLoading={isSpecialsLoading} theme={theme} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} title="Specials" currentPage={specialsCurrentPage} totalPages={specialsTotalPages} onPageChange={setSpecialsCurrentPage} onImageClick={handleProductImageClick} /> );
  }, [isSpecialsLoading, specialsProducts, submittedSpecialsQuery, theme, selectedItems, specialsCurrentPage, specialsTotalPages]);

  const compareViewContent = useMemo(() => {
    // 🟢 GUEST STATE: REMOVED THE BLOCK, ALLOW FALLING THROUGH
    // But we still check for empty cart
    if (originalItemsForComparison.length === 0) {
      return (
        <div className={`flex flex-col items-center justify-center text-center py-20 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}>
          <ShoppingCart size={64} className={`mx-auto mb-6 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-300'}`} />
          <h3 className={`text-2xl font-bold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}> Your Cart is Empty </h3>
          <p className="mt-3 text-lg max-w-md mx-auto"> Add items to your cart to unlock Price Comparisons and Smart Recommendations. </p>
          <p className={`mt-2 text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}> We need items to analyze before we can find you better deals! </p>
          <button onClick={() => { handleMainViewChange('shop'); handleShopViewChange('browse'); }} className="mt-8 px-8 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full font-semibold shadow-lg transition-all transform hover:scale-105" > Start Shopping </button>
        </div>
      );
    }
    
    // 🟢 PASS GUEST PROPS
    return (
      <GlobalPriceComparisonView
        items={originalItemsForComparison}
        comparisonVariants={comparisonVariants}
        onUpdateCart={handleUpdateCart}
        theme={theme}
        selectedItems={selectedItems}
        onBack={() => handleMainViewChange('shop')}
        storeFilter={comparisonStoreFilter}
        isLoading={loadingAlternatives}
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
        // NEW GUEST PROPS
        isGuest={isGuest}
        onTriggerAuth={() => triggerAuth('compare_view_locked_item')}
      />
    );
  }, [originalItemsForComparison, theme, comparisonVariants, selectedItems, comparisonStoreFilter, loadingAlternatives, compareView, analysis, analysisLoading, analysisError, appliedSwaps, selectedAxes, isTrialUser, recommendationCredits, isGuest]);

  const browseViewContent = useMemo(() => {
     if (isShopLoading) { return <SearchLoadingState text="Searching for the Best products for you..." theme={theme} />; }
     if (!submittedShopQuery && !activeShopCategoryId && !searchByCategoryId) {
        return <CategoryBrowseGrid departments={departments} onCategorySelect={(categoryId) => handleShopCategoryChange(0, categoryId)} theme={theme} />;
     }
     return <ShopProductsSection products={shopProducts} isLoading={false} theme={theme} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} currentPage={shopCurrentPage} totalPages={shopTotalPages} onPageChange={setShopCurrentPage} onImageClick={handleProductImageClick} />;
  }, [isShopLoading, submittedShopQuery, activeShopCategoryId, searchByCategoryId, departments, shopProducts, theme, selectedItems, shopCurrentPage, shopTotalPages]);


 return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <GuidedTour steps={smartGroceriesTourSteps} isOpen={showGroceriesTour} onClose={handleTourComplete} onComplete={handleTourComplete} onStepChange={handleTourStepChange} />
      <GuidedTour steps={postSyncTourSteps} isOpen={showPostSyncTour} onClose={() => { setShowPostSyncTour(false); window.location.reload(); }} onComplete={() => { setShowPostSyncTour(false); window.location.reload(); }} />
      <GuidedTour steps={compareTourSteps} isOpen={showCompareTour} onClose={handleCompareTourComplete} onComplete={handleCompareTourComplete} />
      <UpgradePopup isOpen={showUpgradePopup} onClose={() => setShowUpgradePopup(false)} onUpgradeClick={handleUpgradeNowClick} onRestoreClick={handleRestorePurchases} isTrialEnded={isTrialEnded} isRedirecting={isShowingCheckoutLoader} isIOS={isIOS} isIAPReady={true} isUserIdentified={true} />
<PriceGougePopup 
  isOpen={showGougePopup} 
  onClose={handleCloseGougePopup} 
  data={gougeData}
  // NEW PROPS:
  onRefresh={fetchGougeData}
  isRefreshing={isGougeRefreshing}
/>

      {/* 🟢 NEW: AUTH WALL MODAL */}
      <AuthWallModal 
        isOpen={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
        triggerSource={authTriggerSource}
        title={authTriggerSource === 'compare_view_locked_item' ? "Unlock All Comparisons" : "Unlock Smart Features"}
      />

      <AnimatePresence>
        {productImageModal.isOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-white/80 flex items-center justify-center z-50 p-4" onClick={() => setProductImageModal({ isOpen: false, url: '', name: '' })} >
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }} className="max-w-xl w-full bg-white dark:bg-gray-500 rounded-xl shadow-2xl p-6 relative" onClick={(e) => e.stopPropagation()} >
                <h3 className="text-lg font-semibold mb-4 text-center dark:text-white">{productImageModal.name}</h3>
                <div className="relative w-full h-96"> <Image src={productImageModal.url} alt={productImageModal.name} layout="fill" objectFit="contain" priority /> </div>
                <button onClick={() => setProductImageModal({ isOpen: false, url: '', name: '' })} className="absolute top-3 right-3 p-2 rounded-full bg-gray-200/50 dark:bg-gray-700/50 hover:bg-gray-300/70 dark:hover:bg-gray-600/70 text-gray-800 dark:text-white transition-colors" aria-label="Close image zoom" > <X size={20} /> </button>
            </motion.div>
            </motion.div>
        )}
      </AnimatePresence>

    <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      <PriceHistoryModal isOpen={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} productName={selectedProductForHistory?.name || ''} history={historyData} isLoading={isHistoryLoading} theme={theme} />
      <VideoTutorialModal isOpen={tutorialVideo.isOpen} onClose={closeTutorial} title={tutorialVideo.title} videoSrc={tutorialVideo.src} theme={theme} />
      <AnimatePresence>
        {showUploadPrompt && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowUploadPrompt(false)} >
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="relative" onClick={(e) => e.stopPropagation()} >
              <InvoiceUploadPrompt theme={theme} extensionInstalled={extensionInstalled} onStartWoolworthsSync={startWoolworthsSync} onStartColesSync={startColesSync} />
              <button onClick={() => setShowUploadPrompt(false)} className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${ theme === 'dark' ? 'text-gray-400 bg-gray-900/50 hover:bg-gray-700/70 hover:text-white' : 'text-gray-500 bg-white/50 hover:bg-gray-200/70 hover:text-gray-800' }`} aria-label="Close" > <X size={20} /> </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <InvoiceSyncManager onSuccess={handleSyncSuccess} isSyncing={isSyncing} progress={progress} statusText={statusText} promptConfig={promptConfig} setPromptConfig={setPromptConfig} showCompletionPrompt={showCompletionPrompt} setShowCompletionPrompt={setShowCompletionPrompt} completedStore={completedStore} currentQuote={currentQuote} />
        <div className="flex">
        {!isLeanMode && (
           <div className="hidden lg:block"> 
             <Sidebar theme={theme} userName={userNickname} stats={sidebarStats} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} onboardingComplete={onboardingCompleteFromContext} /> 
           </div> 
        )}  
        
        {isUserDataLoading ? ( <main className="flex-1 flex items-center justify-center"> <CustomLoader className="mr-3" size={48} speed="fast" /> </main> ) : (
          <main className="flex-1 overflow-y-auto px-4 main-content-padding">
              <div className="max-w-7xl mx-auto">
              <div id="enhanced-controls-section" className="relative z-20">
              <EnhancedControls 
                mainView={mainView} 
                onMainViewChange={handleMainViewChange} 
                shopView={shopView} 
                onShopViewChange={handleShopViewChange} 
                cartItemCount={sidebarStats.totalItems} 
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
                activeShopCategoryId={activeShopCategoryId} 
                onSearchSubmit={handleSearchSubmit} 
                shopSearchQuery={shopSearchQuery} 
                onShopSearchQueryChange={setShopSearchQuery} 
                onCategorySelect={handleCategorySelect} 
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
                onSpecialsCategorySelect={handleSpecialsCategorySelect} 
                comparisonStoreFilter={comparisonStoreFilter} 
                setComparisonStoreFilter={setComparisonStoreFilter} 
                onStartWoolworthsSync={startWoolworthsSync} 
                onStartColesSync={startColesSync} 
                specialsSubFilter={specialsSubFilter} 
                onSpecialsSubFilterChange={setSpecialsSubFilter} 
                pastOrderProductIds={pastOrderProductIds} 
                loadingPastOrders={loadingPastOrders} 
                userId={userId as string} 
                extensionInstalled={extensionInstalled} 
                onShowInstallPrompt={() => setShowUploadPrompt(true)} 
                onShowTutorial={handleShowTutorial} 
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
                onSpecialsCategorySelect={handleSpecialsCategorySelect} 
                
                // 🟢 NEW PROPS FOR AUTH HANDLING
                isGuest={isGuest}
                onTriggerAuth={() => triggerAuth('controls_action')}
              />
            </div>
            <div id="main-content-area" className="pb-32">
              {mainView === 'shop' && shopView === 'predicted' && predictedViewContent}
              {mainView === 'shop' && shopView === 'browse' && browseViewContent}
              {mainView === 'shop' && shopView === 'specials' && specialsViewContent}
              {mainView === 'compare' && compareViewContent}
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
  return ( <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900"> <div className="flex flex-col items-center"> <CustomLoader size={48} speed="fast" /> <p className="mt-4 text-lg text-gray-700 dark:text-gray-300">Loading Smart Groceries...</p> </div> </div> );
};

export default function SmartGroceriesPage() {
  return ( <Suspense fallback={<PageLoader />}> <SmartGroceriesClient /> </Suspense> );
}