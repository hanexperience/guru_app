"use client";
import moment from "moment";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, usePathname } from "next/navigation";
import { Inbox, Scale, RefreshCw, X, ShoppingCart  } from "lucide-react";
import { toast } from 'react-hot-toast';
import { useCart } from "@/contexts/CartContext"; 
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import GuidedTour, { type TourStep } from "../components/GuidedTour";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import NavBar from "../components/Header";
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import EnhancedControls from "../components/EnhancedControls";
import ShopProductsSection, { Vendor, ApiCategory, ShopProduct } from './ShopProductsSection';
import GlobalPriceComparisonView, { CatalogEntry } from "./GlobalPriceComparisonView";
import { API_URL } from '@/lib/config';
import { InvoiceUploadPrompt } from '../components/InvoiceUploadPrompt'; 
import { SpecialsFilterType } from "../components/EnhancedControls"; 
import RelatedSpecials from '../components/RelatedSpecials';
import { useUserData } from "@/contexts/UserDataContext";
import PriceHistoryModal, { PriceHistoryEntry } from "../components/PriceHistoryModal";
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import { useInvoiceSync } from "@/hooks/useInvoiceSync";
import InvoiceSyncManager from "@/app/components/invoices/InvoiceSyncManager";
import ShopProductCard from '../components/ShopProductCard';
import CustomLoader from '../components/CustomLoader';


  export type AppViewMode = "predicted" | "shop" | "compare" | "specials";
const SPECIALS_DEPARTMENT_ID = -1;
// ... (Your other type definitions like VendorPrice, GroceryItem, etc. remain here) ...
export type VendorPrice = { price: number; source: "woolworths" | "coles"; };
export type GroceryItem = { id: number; db_id?: number; item_name: string; price: number; prices: { woolworths: VendorPrice[]; coles: VendorPrice[]; }; predicted_quantity?: number; estimated_next_purchase?: string; woolworths_product_id?: string; coles_product_id?: string; vendor?: "woolworths" | "coles"; category: string; image_url?: string; was_price?: number; save_amount?: number; size?: string; };
export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

const normalizeName = (name: string | null | undefined): string => {
  if (!name) return "";
  return name.toLowerCase().replace(/['"’.,&-/]/g, "").replace(/\s\s+/g, ' ').trim();
};

export default function SmartGroceries() {
  const router = useRouter();
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const isMobileApp = useIsMobileApp();
  const [isMobile, setIsMobile] = useState(false); // --- FIX: State for mobile view
  const firstTimeShopView = useRef(true);

  // All non-sync-related state remains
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
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [invoiceStatusByStore, setInvoiceStatusByStore] = useState<Record<string, boolean>>({ woolworths: false, coles: false });
  const [isVerifyingOnboarding, setIsVerifyingOnboarding] = useState(true);
  const [verifiedOnboardingComplete, setVerifiedOnboardingComplete] = useState(false);
  const [showGroceriesTour, setShowGroceriesTour] = useState(false);
  const [hasSeenGroceriesTour, setHasSeenGroceriesTour] = useState(false);
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(false);
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [filteredCategory, setFilteredCategory] = useState("Next Shop Prediction");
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
  const [relatedSpecials, setRelatedSpecials] = useState<ShopProduct[]>([]);
  const [lastViewedProductId, setLastViewedProductId] = useState<number | null>(null);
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
  const [hasPendingInvoices, setHasPendingInvoices] = useState(false);
  const pollerRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstCheck = useRef(true);
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const pathname = usePathname(); //
  const [isCreator, setIsCreator] = useState(false); // ✅ ADDED: State to check for creator status
  const handleSyncSuccess = useCallback(() => {
    // --- FIX: Set the flag in localStorage when sync starts ---
    localStorage.setItem('invoices_processing', 'true');
    toast.success("Sync started! This may take a few minutes in the background.");
  }, []);

  // --- THIS IS THE CONTROLLER ---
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
        title: "Welcome to Smart Groceries!",
        description: "This is your hub for shopping smarter. Let's explore the main features.",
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
        description: "The items for your selected view will appear here. You can add them to your cart with a single click.",
        targetId: "main-content-area",
      },
    ];

    // If it's the mobile app, filter out the extension step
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
        // --- CHANGE: Check for 'processing' status as well ---
        .in('status', ['pending', 'processing']);

      if (error) {
        console.error("Error checking for pending invoices:", error);
        if (pollerRef.current) clearInterval(pollerRef.current); // Stop polling on error
        return;
      }

      const isCurrentlyPending = (count ?? 0) > 0;

      // If status changes from pending to complete, show a toast and reload
      if (hasPendingInvoices && !isCurrentlyPending) {
        toast.success("Sync complete! Your groceries are ready.");
        // Use a short delay to allow the user to read the toast before reload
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
    setIsVerifyingOnboarding(true);
    if (onboardingCompleteFromContext) {
      setVerifiedOnboardingComplete(true);
      setIsVerifyingOnboarding(false);
    } else if (userId) {
      const verifyStatus = async () => {
        const { data } = await supabase.from('users').select('onboarding_complete').eq('user_id', userId).single();
        setVerifiedOnboardingComplete(data?.onboarding_complete || false);
        setIsVerifyingOnboarding(false);
      };
      verifyStatus();
    } else {
      setVerifiedOnboardingComplete(false);
      setIsVerifyingOnboarding(false);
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
          if (pollerRef.current) clearInterval(pollerRef.current); // Stop on error
          return;
        }

        const isCurrentlyProcessing = (count ?? 0) > 0;

        // This is the key logic: detect when processing has FINISHED
        if (hasPendingInvoices && !isCurrentlyProcessing) {
          toast.success("Sync complete! Your groceries are updated.");

          localStorage.removeItem('invoices_processing');

          setTimeout(() => {
            window.location.reload();
          }, 1500);
           if (pollerRef.current) clearInterval(pollerRef.current); // Stop polling
        }
        
        setHasPendingInvoices(isCurrentlyProcessing);

      } catch (e) {
        console.error("Failed to check pending status:", e);
        if (pollerRef.current) clearInterval(pollerRef.current);
      }
    };

    // Stop any existing poller before starting a new one
    if (pollerRef.current) clearInterval(pollerRef.current);

    // Start polling immediately and then every 7 seconds
    checkPendingStatus(); 
    pollerRef.current = setInterval(checkPendingStatus, 7000);

    // Cleanup on component unmount
    return () => {
      if (pollerRef.current) clearInterval(pollerRef.current);
    };
  }, [userId, hasPendingInvoices]);

  // --- FIX: Add screen size detection ---
  useEffect(() => {
    const checkSize = () => setIsMobile(isMobileApp || window.innerWidth < 1024);
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, [isMobileApp]);
  // --- END FIX ---

  useEffect(() => {
    if (sessionLoading) return;
    // --- FIX: Use `isMobile` to set default view mode ---
    if (!isMobile && viewMode === null) {
      setViewMode("predicted");
    }
  }, [isMobile, viewMode, sessionLoading]);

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
    if (!userId) return;
    setIsSetupLoading(true);
    Promise.all([
      supabase.from('users').select('usual_shops, has_seen_groceries_tour').eq('user_id', userId).maybeSingle(),
      // --- FIX: Select the correct 'source' column ---
      supabase.from('invoices').select('source').eq('user_id', userId),
    ]).then(([prefsData, invData]) => {
      const userData = prefsData.data;
      if (userData) {
        setHasSeenGroceriesTour(!!userData.has_seen_groceries_tour);
        if (userData.usual_shops && Array.isArray(userData.usual_shops)) {
          const preferredShop = userData.usual_shops[0]?.toLowerCase();
          if (userData.usual_shops.length === 1 && (preferredShop === 'coles' || preferredShop === 'woolworths')) {
            setShopVendor(preferredShop as Vendor);
            setSpecialsStore(preferredShop as Vendor);
            setPredictedVendorFilter(preferredShop as 'coles' | 'woolworths');
          }
        }
      }
      
      const invoices = invData.data || [];
      const statusByStore = { woolworths: false, coles: false };
      
      // --- FIX: Check the correct 'inv.source' property ---
      invoices.forEach(inv => {
        if (inv.source === 'woolworths') statusByStore.woolworths = true;
        if (inv.source === 'coles') statusByStore.coles = true;
      });
      
      setInvoiceStatusByStore(statusByStore);
      setTotalInvoices(invoices.length);
    }).catch(err => console.error("Error checking setup:", err))
      .finally(() => setIsSetupLoading(false));
  }, [userId]);



  useEffect(() => { 
    if (verifiedOnboardingComplete && !hasSeenGroceriesTour && !isSetupLoading) { 
      setShowGroceriesTour(true); 
    } 
  }, [verifiedOnboardingComplete, hasSeenGroceriesTour, isSetupLoading]);

  const handleTourComplete = useCallback(async () => {
    setShowGroceriesTour(false);
    setHasSeenGroceriesTour(true);
    if (!userId) return;
    try {
      await supabase.from('users').update({ has_seen_groceries_tour: true }).eq('user_id', userId);
    } catch (error) {
      console.error('Error saving tour completion status:', error);
    }
  }, [userId]);
  
useEffect(() => {
  if (Object.keys(groceries).length > 0 || Object.keys(orderedGroceries).length > 0) {
      setIsLoadingGroceries(false); return;
  }
  // Use the verified variable here
if (!userId || !verifiedOnboardingComplete) {
      setIsLoadingGroceries(false); return;
    }
if (!isMobileApp && !extensionInstalled && totalInvoices === 0) {
        setIsLoadingGroceries(false);
        if (!isMobileApp) setShowUploadPrompt(true); // Show the prompt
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
        setGroceries(predictedData?.predicted_groceries || {});
        setOrderedGroceries(orderedData?.ordered_groceries || {});
      } catch (e: any) {
        console.error("Failed to fetch groceries:", e.message);
        if (!isMobileApp) setShowUploadPrompt(true);
      } finally {
        setIsLoadingGroceries(false);
      }
    };
    fetchAllGroceries();
  }, [userId, verifiedOnboardingComplete, isMobileApp, extensionInstalled, totalInvoices, session, groceries, orderedGroceries]);
  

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
    // 1. This function sets our state when it hears from the extension
    const handleExtensionResponse = (event: MessageEvent) => {
      if (event.source === window && event.data?.action === "extensionLoaded") {
        setExtensionInstalled(true);
      }
    };

    // 2. Set up the listener
    window.addEventListener("message", handleExtensionResponse);

    // 3. Clean up the listener
    return () => {
      window.removeEventListener("message", handleExtensionResponse);
    };
  }, []);

  useEffect(() => {
    if (viewMode === 'shop') {
      setShopProducts([]);
      setIsShopLoading(true);
    }
  }, [viewMode]);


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
          // --- Explicitly define all properties for clarity and correctness ---

          // For ShopProductCard (and general use)
          id: p.id, // The numeric database ID, which is needed by the cart context
          db_id: p.id,
          product_name: p.product_name,
          vendor: p.store,
          price: p.price,
          image_url: p.image_url,
          was_price: p.was_price,
          save_amount: p.save_amount,
          size: p.size,
          category_path: p.canonical_department || p.category || 'Specials', // Solves "Uncategorized"

          // Aliases/duplicates for CartContext (GroceryItem type)
          item_name: p.product_name, // Solves "Unnamed Product" in SideCart
          category: p.canonical_department || p.category || 'Specials',
          
          // For sending to the extension
          woolworths_product_id: p.store === 'woolworths' ? p.product_id : undefined,
          coles_product_id: p.store === 'coles' ? p.product_id : undefined,
        }));
        setSpecialsProducts(standardizedData as any); // Cast to 'any' to satisfy ShopProduct[] type, which expects a string id
        setSpecialsTotalPages(Math.ceil(totalCount / limit));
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

// page.tsx

/*
  useEffect(() => {
    const savedFilters = localStorage.getItem('shopFilters');
    if (savedFilters) {
      const { departmentId, categoryId, subCategoryId } = JSON.parse(savedFilters);
      setSelectedDepartmentId(departmentId);
      setSelectedCategoryId(categoryId);
      setSelectedSubCategoryId(subCategoryId);
    }
  }, []);
*/

    useEffect(() => {
    const filters = {
      departmentId: selectedDepartmentId,
      categoryId: selectedCategoryId,
      subCategoryId: selectedSubCategoryId,
    };
    localStorage.setItem('shopFilters', JSON.stringify(filters));
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]); // This runs whenever a filter changes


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

      // --- START: ADD LOGS FOR DEBUGGING ---
      console.log('%c--- Fetching Main Shop Products ---', 'color: blue; font-weight: bold;');
      console.log('State before building main content URL:');
      console.log(`  - searchByCategoryId: ${searchByCategoryId}`);
      console.log(`  - activeShopCategoryId: ${activeShopCategoryId}`);
      console.log(`  - submittedShopQuery: "${submittedShopQuery}"`);
      // --- END: ADD LOGS FOR DEBUGGING ---
      
      // MODIFIED LOGIC: Prioritize search query over any category
      if (submittedShopQuery) {
        url += `&query=${encodeURIComponent(submittedShopQuery)}`;
      } else if (searchByCategoryId) {
        url += `&category_db_id=${searchByCategoryId}`;
      } else if (activeShopCategoryId) {
        url += `&category_db_id=${activeShopCategoryId}`;
      } else if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID) {
        // ... (rest of the logic)
      }

      // --- ADD ONE MORE LOG ---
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
      setLoadingAlternatives(true); // Keep this for an initial loading state
      setComparisonError(null);
      setComparisonVariants({}); // Clear previous results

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
            // Update state for this specific item, causing its card to render
            setComparisonVariants(prev => ({
              ...prev,
              [result.original_item.id]: result.alternatives || []
            }));

            // Add the new products to the global context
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
          setComparisonVariants(prev => ({ ...prev, [item.id]: [] })); // Mark as loaded with no results on error
        }
      };

      // Fire off all requests in parallel and hide the main loader when all are settled
      Promise.allSettled(itemsForComparison.map(fetchAlternativesForItem)).finally(() => {
        setLoadingAlternatives(false);
      });
    }
  }, [viewMode, itemsForComparison, addDynamicProducts, comparisonStoreFilter]);


  const handleQuantityChange = useCallback((db_id: number, delta: number, price: number, wasPrice?: number) => {
    cartContextHandleQuantityChange(db_id, delta, price, wasPrice);
    if (viewMode === 'specials' && delta > 0 && db_id !== lastViewedProductId) {
      setLastViewedProductId(db_id);
      const fetchRelated = async () => {
        try {
          const { data, error } = await supabase.rpc('get_related_specials', { product_id_input: db_id, store_vendor_input: specialsStore });
          if (error) throw error;
          const relatedProductsData = data || [];
          setRelatedSpecials(relatedProductsData);
          if (relatedProductsData.length > 0) addDynamicProducts(relatedProductsData);
        } catch (error: any) {
          console.error("Error fetching related specials:", error);
          setRelatedSpecials([]);
        }
      };
      fetchRelated();
    }
  }, [cartContextHandleQuantityChange, viewMode, lastViewedProductId, specialsStore, addDynamicProducts, supabase]);
  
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
    // Explicitly clear all category filters to ensure search takes priority
    setSelectedDepartmentId(null);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setActiveShopCategoryId(null); // Clear the active ID as well
    setSearchByCategoryId(null); // Clear category suggestions search
    setShopCurrentPage(1); // Reset to the first page for new search results
  }, []);

  const handleSpecialsSearchSubmit = useCallback((query: string) => {
    setSpecialsSearchQuery(query);
    // FIX: Clear category selections to search across ALL specials
    setSelectedSpecialsDepartmentId(null);
    setSelectedSpecialsCategoryId(null);
    setSelectedSpecialsSubCategoryId(null);
    setSpecialsCurrentPage(1); // Reset to first page
  }, []);

// page.tsx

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
    // --- FIX: Create a specific GroceryItem for the swapped-in product ---
    const newItemForContext: GroceryItem = {
        id: newItem.id,
        db_id: newItem.id,
        item_name: newItem.name,
        price: newItem.price,
        vendor: newItem.store,
        image_url: newItem.image_url,
        woolworths_product_id: newItem.store === 'woolworths' ? newItem.product_id : undefined,
        coles_product_id: newItem.store === 'coles' ? newItem.product_id : undefined,
        prices: { // These can be default/empty as they are not critical for the cart display
            woolworths: [], 
            coles: []
        },
        category: 'Swapped Items', // A temporary category to identify it
        size: newItem.size,
        was_price: newItem.was_price
    };
    
    // Add this specific, single-store version to the context. It will overwrite any merged data.
    addDynamicProducts([newItemForContext]);
    // --- END OF FIX ---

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
        const canonicalId = item.db_id || item.id;

        if (canonicalId && typeof canonicalId === 'number' && (item.price ?? 0) > 0) {
            // --- THIS IS THE FIX ---
            // Only add the item to the map if its ID doesn't already exist.
            if (!uniqueMap.has(canonicalId)) {
                uniqueMap.set(canonicalId, item);
            } else {
                // --- THIS IS THE DEBUG WARNING ---
                // If an ID collision is found, log it to the console.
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

// The rest of the file remains the same...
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

  const isPastOrdersView = viewMode === 'predicted' && filteredCategory === 'All Past Orders';

  const filteredPredictedItems = useMemo(() => {
    if (viewMode !== 'predicted') return [];
    const currentData = isPastOrdersView ? orderedGroceries : groceries;
    let sourceItems = (filteredCategory === 'Next Shop Prediction' || isPastOrdersView) ? Object.values(currentData).flat().filter(Boolean) : currentData[filteredCategory] || [];
    
    // Deduplicate items for the "All Past Orders" view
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
    return itemsToDisplay.filter(i => (i.price ?? 0) > 0);
  }, [viewMode, filteredCategory, predictedVendorFilter, groceries, orderedGroceries, isPastOrdersView]);

  const handleSelectAll = useCallback(() => {
    const itemsToSelect = filteredPredictedItems;
    const newSelectedItems = itemsToSelect.reduce((acc, item) => {
      if (item && typeof item.id === 'number') acc[item.id] = { quantity: 1, price: item.price || 0 };
      return acc;
    }, {} as Record<number, SelectedItem>);
    setSelectedItems(newSelectedItems);
  }, [filteredPredictedItems, setSelectedItems]);


const allAvailableCategories = useMemo(() => {
    // 1. Get all unique categories into a Set to handle duplicates
    const allCats = new Set<string>(["Next Shop Prediction", "All Past Orders"]);
    Object.keys(groceries).forEach(cat => allCats.add(cat));

    // 2. Separate the "other" categories from the two special ones
    const otherCategories = Array.from(allCats).filter(
        cat => cat && cat !== "Next Shop Prediction" && cat !== "All Past Orders"
    );

    // 3. Sort only the "other" categories alphabetically
    otherCategories.sort();

    // 4. Return the final list in your desired order
    return ["Next Shop Prediction", "All Past Orders", ...otherCategories];
}, [groceries]);
  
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
    // --- FIX: This state now drives the "processing" view ---
    if (hasPendingInvoices) {
      return (
        <motion.div
          key="syncing-view"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`text-center py-16 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50' : 'bg-gray-100/50'}`}
        >
          <CustomLoader className="mr-3" size={48} speed="fast" />
          <h3 className={`text-2xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
            Processing your new invoices...
          </h3>
          <p className={`mt-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
            This may take a minute. The page will automatically refresh when it's all done.
          </p>
        </motion.div>
      );
    }

        const vendor = predictedVendorFilter;
    if (vendor !== 'all' && !invoiceStatusByStore[vendor]) {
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
                          key={item.db_id || item.id} 
                          {...item} 
                          id={item.db_id || item.id} 
                          price={item.price || 0} 
                          product_name={item.item_name} 
                          onQuantityChange={handleQuantityChange} 
                          onShowHistory={handleShowPriceHistory} 
                          selectedQuantity={selectedItems[item.db_id || item.id]?.quantity || 0} 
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
    if (specialsFilter === 'for_you' && !isSpecialsLoading && specialsProducts.length === 0) {
      return (
        <InvoiceUploadPrompt
          theme={theme}
          extensionInstalled={extensionInstalled}
          onStartWoolworthsSync={startWoolworthsSync}
          onStartColesSync={startColesSync}
        />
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
    // Wait for all data to load before checking
    if (sessionLoading || isUserDataLoading || isVerifyingOnboarding) {
      return;
    }

    // If onboarding isn't done, that's the first priority
    if (!verifiedOnboardingComplete) {
      router.replace('/grocery-onboarding'); // or '/dashboard' if you prefer
      return;
    }

    // If onboarding is done but subscription is inactive, go to dashboard
    if (verifiedOnboardingComplete && !isSubscriptionActive) {
      toast.error("Your subscription is inactive.", { id: "sub-toast" });
      router.replace('/dashboard');
    }
  }, [
    verifiedOnboardingComplete, 
    isSubscriptionActive, 
    sessionLoading, 
    isUserDataLoading, 
    isVerifyingOnboarding, 
    router
  ]);
 if (sessionLoading || isSetupLoading || isUserDataLoading || isVerifyingOnboarding || (!verifiedOnboardingComplete && isMobile)) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  } 

  if (!verifiedOnboardingComplete) {
      return <SmartSetupSteps userId={userId as string} extensionInstalled={extensionInstalled} invoicesUploaded={totalInvoices > 0} onboardingComplete={false} onUploadClick={() => {}} isMobileView={isMobile} />;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <GuidedTour steps={smartGroceriesTourSteps} isOpen={showGroceriesTour} onClose={handleTourComplete} onComplete={handleTourComplete} />
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      <PriceHistoryModal isOpen={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} productName={selectedProductForHistory?.name || ''} history={historyData} isLoading={isHistoryLoading} theme={theme} />
      <AnimatePresence>
  {showUploadPrompt && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={() => setShowUploadPrompt(false)} // Close on backdrop click
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="relative"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside the modal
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
          <X size={20} /> {/* You may need to import X from lucide-react */}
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
 
      <div className="flex h-[calc(100vh-4rem)] pt-16">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} stats={sidebarStats} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} onboardingComplete={verifiedOnboardingComplete} />
        </div>
        <main className="flex-1 overflow-y-auto px-4 pt-6 pb-24 safe-area-padding">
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
              isPastOrdersView={isPastOrdersView}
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
            />
          </div>
          <div id="main-content-area">
            {viewMode === 'predicted' && renderPredictedView()}
            {viewMode === 'shop' && (
              // Check if a search or category selection has happened yet
              (!submittedShopQuery && !activeShopCategoryId && !searchByCategoryId) 
              ? (
                // If not, show this new inviting message
                <div className={`text-center py-24 px-6 rounded-lg`}>
                    <ShoppingCart size={64} className={`mx-auto mb-6 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} strokeWidth={1.5} />
                    <h2 className={`text-2xl font-bold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
                        Start Your Search
                    </h2>
                    <p className={`mt-2 max-w-md mx-auto ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                        Select a category from the dropdown above or use the search bar to find products at your chosen store.
                    </p>
                </div>
              ) 
              : (
                // Otherwise, show the product section as normal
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
            {viewMode === 'specials' && (
              <RelatedSpecials products={relatedSpecials} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} theme={theme} />
            )}
          </div>
          {error && <div className="text-red-500 text-center">Error: {error}</div>}
        </div>
      </main>
      </div>
    </div>
  );
}
