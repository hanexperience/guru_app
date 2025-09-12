"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader, Loader2, Inbox, Scale, X, PartyPopper, RefreshCw } from "lucide-react";
import { toast } from 'react-hot-toast';
import { useCart } from "@/contexts/CartContext"; 
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import GuidedTour, { type TourStep } from "../components/GuidedTour";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar"; 
import ChatWindow from "@/components/ChatWindow";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import EnhancedControls, { AppViewMode } from "../components/EnhancedControls";
import ShopProductsSection, { Vendor, ApiCategory, ShopProduct } from './ShopProductsSection';
import GlobalPriceComparisonView, { CatalogEntry } from "./GlobalPriceComparisonView";
import ShopProductCard from '../components/ShopProductCard';
import ActionPrompt from '../components/invoices/ActionPrompt';
import { API_URL, RAILWAY_URL } from '@/lib/config';
import { InvoiceUploadPrompt } from '../components/InvoiceUploadPrompt'; 
import { SpecialsFilterType } from "../components/EnhancedControls"; 
import RelatedSpecials from '../components/RelatedSpecials';
import { useUserData } from "@/contexts/UserDataContext";
import PriceHistoryModal, { PriceHistoryEntry } from "../components/PriceHistoryModal";
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";


const smartGroceriesTourSteps: TourStep[] = [
  {
    emoji: "🛒",
    title: "Welcome to Smart Groceries!",
    description: "This is your hub for shopping smarter. Let's explore the main features.",
  },
  {
    emoji: "🔮",
    title: "My Predictions",
    description: "This is your default view. Based on your past purchases, we predict what you'll need for your next shop.",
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
    title: "You're Ready!",
    description: "The items for your selected view will appear here. You can add them to your cart with a single click.",
    targetId: "main-content-area",
  },
];


export type AppViewMode = "predicted" | "shop" | "compare" | "specials";


const SPECIALS_DEPARTMENT_ID = -1;

export type VendorPrice = {
  price: number;
  source: "woolworths" | "coles";
};

export type GroceryItem = {
  id: number;
  db_id?: number;
  item_name: string;
  price: number;
  prices: {
    woolworths: VendorPrice[];
    coles: VendorPrice[];
  };
  predicted_quantity?: number;
  estimated_next_purchase?: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
  vendor?: "woolworths" | "coles";
  category: string;
  image_url?: string;
  was_price?: number; 
  save_amount?: number;
  size?: string;
};

export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

const normalizeName = (name: string | null | undefined): string => {
  if (!name) return "";
  return name.toLowerCase().replace(/['"’.,&-/]/g, "").replace(/\s\s+/g, ' ').trim();
};

const quotes = [
  "Processing your invoice...",
  "Matching your purchases with your goals...",
  "Analyzing your purchases...",
  "Finding patterns in your pantry...",
  "Transforming receipts into recommendations...",
];

export default function SmartGroceries() {
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const isMobileApp = useIsMobileApp();
  const firstTimeShopView = useRef(true);

  const {
    isLoading: isUserDataLoading,
    onboardingComplete,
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
  const [showGroceriesTour, setShowGroceriesTour] = useState(false);
  const [hasSeenGroceriesTour, setHasSeenGroceriesTour] = useState(false);
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(false);
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [filteredCategory, setFilteredCategory] = useState("Next Shop Prediction");
  
  // FIX: Restore isShopLoading and shopProducts state
  const [isShopLoading, setIsShopLoading] = useState(false);
  const [shopProducts, setShopProducts] = useState<ShopProduct[]>([]);

  const [shopVendor, setShopVendor] = useState<Vendor>('woolworths');
  const [shopCurrentPage, setShopCurrentPage] = useState(1);
  const [shopTotalPages, setShopTotalPages] = useState(1);
  const [submittedShopQuery, setSubmittedShopQuery] = useState("");
  const [shopSearchQuery, setShopSearchQuery] = useState("");
  const [departments, setDepartments] = useState<ApiCategory[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [subCategories, setSubCategories] = useState<ApiCategory[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(SPECIALS_DEPARTMENT_ID);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);
  const [searchByCategoryId, setSearchByCategoryId] = useState<number | null>(null); // <-- Add this line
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
  const [uploading, setUploading] = useState(false);
  const [uploadingStore, setUploadingStore] = useState<"coles" | "woolworths" | null>(null);
  const [currentQuote, setCurrentQuote] = useState(0);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [promptConfig, setPromptConfig] = useState<{
    title: string;
    message: React.ReactNode;
    actionLabel?: string;
    gradientClass?: string;
    onConfirm: () => void;
  } | null>(null);
  const [showCompletionPrompt, setShowCompletionPrompt] = useState(false);
  const [completedStore, setCompletedStore] = useState<"coles" | "woolworths" | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [uploadTotal, setUploadTotal] = useState(0);
  const [uploadProcessed, setUploadProcessed] = useState(0);
  
  useEffect(() => {
    if (sessionLoading) return;
    if (!isMobileApp && viewMode === null) {
      setViewMode("predicted");
    }
  }, [isMobileApp, viewMode, sessionLoading]);

  useEffect(() => {
    if (!userId) return;
    setIsSetupLoading(true);
    Promise.all([
      supabase.from('users').select('usual_shops, has_seen_groceries_tour').eq('user_id', userId).maybeSingle(),
      supabase.from('invoices').select('id', { head: true, count: 'exact' }).eq('user_id', userId),
    ]).then(([prefsData, invCountData]) => {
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
      setTotalInvoices(invCountData.count ?? 0);
    }).catch(err => console.error("Error checking setup:", err))
      .finally(() => setIsSetupLoading(false));
  }, [userId]);

  useEffect(() => {
    if (viewMode === 'shop' && firstTimeShopView.current && pastOrderProductIds.size > 0 && !loadingPastOrders) {
      setSelectedDepartmentId(-1);
      setSpecialsSubFilter('on_my_past_orders');
      firstTimeShopView.current = false;
    }
  }, [viewMode, pastOrderProductIds, loadingPastOrders]);

  useEffect(() => { if (onboardingComplete && !hasSeenGroceriesTour && !isSetupLoading) { setShowGroceriesTour(true); } }, [onboardingComplete, hasSeenGroceriesTour, isSetupLoading]);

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
    if (!userId || !onboardingComplete) {
      setIsLoadingGroceries(false); return;
    }
    if (!isMobileApp && (!extensionInstalled || totalInvoices === 0)) {
        setIsLoadingGroceries(false);
        setShowUploadPrompt(true);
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
        console.log("DEBUG: Raw predicted data received from API:", predictedData?.predicted_groceries);
        console.log("DEBUG: Raw ordered data received from API:", orderedData?.ordered_groceries);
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
  }, [userId, onboardingComplete, isMobileApp, extensionInstalled, totalInvoices, session, groceries, orderedGroceries]);


const handleNavigateToCompareView = () => {
  const itemsInCartRightNow = Object.keys(selectedItems)
    .filter(idStr => selectedItems[Number(idStr)]?.quantity > 0)
    .map(idStr => {
      const itemId = Number(idStr);
      const item = allProductsForCart.find(p => p.id === itemId);
      return item;
    })
    .filter((item): item is GroceryItem => !!item);

  console.log("DEBUG: Items being sent to price comparison:", itemsInCartRightNow);
  setItemsForComparison(itemsInCartRightNow);
  setViewMode('compare');
};
  useEffect(() => {
    const handleExtensionResponse = (event: MessageEvent) => {
      if (event.source === window && event.data?.action === "extensionLoaded") {
        setExtensionInstalled(true);
        window.removeEventListener("message", handleExtensionResponse);
      }
    };
    window.addEventListener("message", handleExtensionResponse);
    window.postMessage({ action: "pingExtension" }, "*");
    return () => window.removeEventListener("message", handleExtensionResponse);
  }, []); 


  useEffect(() => {
    if (viewMode === 'shop') {
      // Clear old products and set loading to true instantly
      setShopProducts([]);
      setIsShopLoading(true);
    }
  }, [viewMode]);

  useEffect(() => {
    if (viewMode !== 'specials' || !session?.access_token) return;
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`${API_URL}/categories?level=0&store=${specialsStore}`, { headers })
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .then(data => {
        if (Array.isArray(data)) setSpecialsDepartments([{ id: null, name: "All Departments" }, ...data] as ApiCategory[]);
      })
      .catch(err => console.error("Error fetching specials departments:", err));
  }, [specialsStore, viewMode, session]);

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
          const params = {
            store_vendor_input: specialsStore,
            user_id_input: userId,
            category_id_input: categoryFilter,
            p_search_query: searchQuery,
            p_page: specialsCurrentPage,
            p_limit: limit
          };
          rpcPromise = supabase.rpc('get_personalized_specials', params);
        } else if (specialsFilter === 'half_price' || specialsFilter === 'big_discounts') {
          const params = {
            store_vendor_input: specialsStore,
            filter_type: specialsFilter,
            category_id_input: categoryFilter,
            p_search_query: searchQuery,
            p_page: specialsCurrentPage,
            p_limit: limit
          };
          rpcPromise = supabase.rpc('get_filtered_specials', params);
        } else { 
          const params = {
            store_vendor_input: specialsStore,
            filter_type: specialsFilter,
            category_id_input: categoryFilter,
            p_past_order_ids: specialsFilter === 'past_orders' ? Array.from(pastOrderProductIds) : null,
            p_page: specialsCurrentPage,
            p_limit: limit,
            p_search_query: searchQuery
          };
          rpcPromise = supabase.rpc('get_general_specials', params);
        }
        
        const { data: rawData, error } = await rpcPromise;
        if (error) throw error;

        const results = rawData.results || [];
        const totalCount = rawData.total_count || 0;

        const filteredResults = results.filter(p => p.price && p.price > 0);

        const standardizedData = filteredResults.map((p: any) => ({
          ...p,
          db_id: p.id,
          item_name: p.product_name,
          vendor: p.store,
          woolworths_product_id: p.store === 'woolworths' ? p.product_id : undefined,
          coles_product_id: p.store === 'coles' ? p.product_id : undefined,
        }));
        
        setSpecialsProducts(standardizedData);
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
            if (Array.isArray(data)) setDepartments([{ id: SPECIALS_DEPARTMENT_ID, name: "✨ All Specials", level: 0, parent_id: null }, ...data]);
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
    if (viewMode !== 'shop') return;
    if (specialsSubFilter === 'on_my_past_orders' && loadingPastOrders) return;
    
    const controller = new AbortController();
    const signal = controller.signal;
    
    const fetchProducts = async () => {
      setIsShopLoading(true);
      const limit = 20;
      let url = `${API_URL}/search_groceries?store=${shopVendor}&page=${shopCurrentPage}&limit=${limit}`;
      
      // --- Start of New, More Robust Logic ---

      // Priority 1: A submitted text search.
      if (submittedShopQuery) {
        url += `&query=${encodeURIComponent(submittedShopQuery)}`;
      }
      // Priority 2: A category clicked from the search suggestions.
      else if (searchByCategoryId) {
        url += `&category_db_id=${searchByCategoryId}`;
      }
      // Priority 3: A regular category selected from the dropdowns.
      else if (activeShopCategoryId) {
        url += `&category_db_id=${activeShopCategoryId}`;
      }
      // Priority 4: The special "All Specials" category from the dropdown.
      else if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID) {
        url += '&on_special=true';
        if (specialsSubFilter === 'on_my_past_orders' && pastOrderProductIds.size > 0) {
          url += `&past_order_ids=${Array.from(pastOrderProductIds).join(',')}`;
        }
      }
      // --- End of New Logic ---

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
      const fetchAlternatives = async () => {
        try {
          const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
          const itemsForApi = itemsForComparison.map(item => ({ id: item.id, name: item.item_name, woolworths_product_id: item.woolworths_product_id, coles_product_id: item.coles_product_id, size: item.size }));
          const response = await fetch(`${API_URL}/find_alternatives`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${supabaseAnonKey}` },
              body: JSON.stringify({ items: itemsForApi, storeFilter: comparisonStoreFilter }),
          });
          if (!response.ok) throw new Error(`Server responded with status: ${response.status}`);
          const data = await response.json();
          setComparisonVariants(data.alternatives || {});
          const allAlternatives = Object.values(data.alternatives || {}).flat() as GroceryItem[];
          if (allAlternatives.length > 0) addDynamicProducts(allAlternatives);
        } catch (e: any) {
          setComparisonError(e.message || "An unknown error occurred.");
        } finally {
          setLoadingAlternatives(false);
        }
      };
      fetchAlternatives();
    }
  }, [viewMode, itemsForComparison, addDynamicProducts, comparisonStoreFilter]);

  useEffect(() => {
    if (uploading) {
      const interval = setInterval(() => {
        setCurrentQuote((prev) => (prev + 1) % quotes.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [uploading]);

  const handleSyncSuccess = useCallback(() => {
      toast.success("Data refreshed successfully!");
      window.location.reload(); 
  }, []);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (event.source !== window || !event.data.action) return;
      const { action, total, message, processed, text, status, data, site, loginUrl } = event.data;
      
      console.log('[React] Received message from extension:', event.data);

      switch (action) {
        case "startWoolworthsBatch":
        case "startColesBatch":
          setUploadTotal(total || 0);
          setUploadProcessed(0);
          setStatusText(`Found ${total || 0} invoices. Collecting...`);
          setProgress(15);
          break;

        case "updateWoolworthsProgress":
          setUploadProcessed(processed);
          if (uploadTotal > 0) {
            const newProgress = 15 + (processed / total) * 60;
            setProgress(newProgress);
            setStatusText(`Processing ${processed} of ${total} invoices...`);
          }
          break;

        case "setWoolworthsStatus":
          setStatusText(text);
          setProgress(75);
          break;
        
case "woolworthsSyncComplete":
    if (data.status === 'success' && data.data) {
        if (!authToken) {
            toast.error("Authentication error. Please refresh and try again.");
            setUploading(false);
            return; 
        }
        
        // This fetch call sends the scraped data to your backend for final processing
        fetch(`${RAILWAY_URL}/sync_woolworths_past_shops`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
            body: JSON.stringify({ orders: data.data })
        })
        .then(res => {
            if (!res.ok) {
                // This makes sure we can see errors from the server
                return res.json().then(err => Promise.reject(err));
            }
            return res.json();
        })
        .then(() => {
            // This block runs only after the backend confirms success
            toast.success('Woolworths history synced successfully! ✨');
            setProgress(100);
            setStatusText("Analysis complete!");
            
            // --- FIX: This logic shows the completion prompt ---
            setTimeout(() => {
                setUploading(false);                  // Hide the loading modal
                setCompletedStore("woolworths");       // Set the prompt to show "Woolworths"
                setShowCompletionPrompt(true);         // Show the completion prompt
            }, 1000);                              // Wait 1 second before showing
        })
        .catch(err => {
            // If this block runs, the prompt will NOT be shown.
            // Check your console for errors.
            console.error("Woolworths sync finalization failed:", err);
            toast.error(err.error || 'An error occurred during the final sync step.');
            setUploading(false);
        });
    } else {
        toast.error(data.message || 'An error occurred during Woolworths sync.');
        setUploading(false);
    }
    break;

    
        case "loginRequired":
          setUploading(false);
          setUploadingStore(null);
          setPromptConfig({
            title: `Login Required`,
            message: (<>Please log in to your <strong>{site}</strong> account to continue.<br /><br />We'll open their official website for you in a new tab.</>),
            actionLabel: `Open ${site} Login Page`,
            gradientClass: site === 'Coles' ? 'bg-gradient-to-br from-red-400 to-pink-600' : 'bg-gradient-to-br from-green-400 to-emerald-600',
            onConfirm: () => {
              window.open(loginUrl, '_blank');
              setPromptConfig(null);
            },
          });
          break;
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [session, handleSyncSuccess, authToken, uploadTotal]);
    
  const handlePromptWoolworthsSync = () => {
    setUploading(true);
    setUploadingStore("woolworths");
    setStatusText("Connecting to browser extension...");
    setProgress(5);
    window.postMessage({ action: "syncWoolworthsPastShops" }, "*");
  };

  const handlePromptColesSync = () => {
    setUploading(true);
    setUploadingStore("coles");
    setStatusText("Connecting to browser extension...");
    setProgress(5);
    window.postMessage({ action: "getColesInvoices", userId: session?.user.id }, "*");
  };

  const startWoolworthsSyncForControls = () => {
    if (!extensionInstalled) return toast.error("Please install the browser extension first.");
    if (!session) return toast.error("Session not ready, please wait.");

    setPromptConfig({
      title: 'Sync Woolworths History',
      message: "Please ensure you are logged into Woolworths in another browser tab before continuing.",
      gradientClass: 'bg-gradient-to-br from-green-400 to-emerald-600',
      onConfirm: handlePromptWoolworthsSync,
    });
  };

  const startColesSyncForControls = () => {
    if (!extensionInstalled) return toast.error("Please install the browser extension first.");
    if (!session) return toast.error("Session not ready, please wait.");

    setPromptConfig({
      title: 'Sync Coles History',
      message: "This will open the extension to sync your Coles purchase history. Please ensure you are logged in.",
      gradientClass: 'bg-gradient-to-br from-red-400 to-pink-600',
      onConfirm: handlePromptColesSync,
    });
  };


const handleQuantityChange = useCallback(
    (db_id: number, delta: number, price: number, wasPrice?: number) => {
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
    },
    [cartContextHandleQuantityChange, viewMode, lastViewedProductId, specialsStore, addDynamicProducts, supabase]
  );

  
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
    
    // These two lines are the crucial fix. They reset the other search modes.
    setSubmittedShopQuery(""); 
    setSearchByCategoryId(null); 

    if (level === 0) { 
      setSelectedDepartmentId(id); 
      setSelectedCategoryId(null); 
      setSelectedSubCategoryId(null); 
    }
    else if (level === 1) { 
      setSelectedCategoryId(id); 
      setSelectedSubCategoryId(null); 
    }
    else if (level === 2) { 
      setSelectedSubCategoryId(id); 
    }
  }, []);

const handleSearchSubmit = useCallback((query: string) => {
  setSubmittedShopQuery(query);
  setSearchByCategoryId(null); // <-- Add this line
  setSelectedDepartmentId(null);
  setSelectedCategoryId(null);
  setSelectedSubCategoryId(null);
}, []);

  const handleSpecialsSearchSubmit = useCallback((query: string) => {
    setSpecialsSearchQuery(query);
  }, []);

const handleCategorySelect = useCallback((suggestion: SearchSuggestion) => {
  setSubmittedShopQuery('');         // Clear any text search state
  setShopSearchQuery('');            // <-- This is the critical change: Clear the search bar
  setSelectedDepartmentId(null);   // Clear dropdown selections
  setSelectedCategoryId(null);
  setSelectedSubCategoryId(null);
  setSearchByCategoryId(suggestion.id); // Set the specific ID to filter by
}, []);

  const handleUpdateCart = (originalItemId: number, currentlySelectedId: number, newItem: CatalogEntry, originalPriceOfItemInCart: number, newItemPrice: number) => {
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

  const useFlattenAndDedupe = (sourceData: GroceriesData) => useMemo(() => {
    const allItems = Object.values(sourceData ?? {}).flat().filter((item): item is GroceryItem => !!item?.id && (item.price ?? 0) > 0 && !(item as any).availability?.toLowerCase()?.includes('unavailable'));
    const uniqueItems = new Map<string, GroceryItem>();
    for (const item of allItems) {
      const key = normalizeName(item.item_name);
      if (!key) continue;
      const existing = uniqueItems.has(key) ? uniqueItems.get(key)! : {};
      uniqueItems.set(key, { ...existing, ...item, was_price: item.was_price !== undefined ? item.was_price : existing.was_price, save_amount: item.save_amount !== undefined ? item.save_amount : existing.save_amount });
    }
    return Array.from(uniqueItems.values());
  }, [sourceData]);

  const predictedItemsFlat = useFlattenAndDedupe(groceries);
  const orderedItemsFlat = useFlattenAndDedupe(orderedGroceries);

  const handleShowPriceHistory = useCallback(async (productId: number, productName: string) => {
    setIsHistoryModalOpen(true);
    setIsHistoryLoading(true);
    setHistoryData([]);
    setSelectedProductForHistory({ id: productId, name: productName });

    let finalProductId = productId;

    if (viewMode === 'predicted') {
      const allPredictedAndOrderedItems = [...predictedItemsFlat, ...orderedItemsFlat];
      const item = allPredictedAndOrderedItems.find(p => p.id === productId);

      if (!item) {
        console.error("Could not find the item in the predicted/ordered list to fetch its history.");
        setIsHistoryLoading(false);
        return;
      }
      
      const vendorProductId = item.woolworths_product_id || item.coles_product_id;
      const store = item.woolworths_product_id ? 'woolworths' : 'coles';

      if (!vendorProductId || !store) {
        console.error("The selected item is missing a vendor-specific product ID.");
        setIsHistoryLoading(false);
        return;
      }

      try {
        const { data: productData, error: productError } = await supabase
          .from('grocery_products')
          .select('id')
          .eq('product_id', vendorProductId)
          .eq('store', store)
          .limit(1)
          .single();

        if (productError) throw new Error(`Could not find master product: ${productError.message}`);
        if (!productData) throw new Error('Master product record not found.');

        finalProductId = productData.id;
      } catch (error) {
        console.error("Error cross-referencing for price history:", error);
        setIsHistoryLoading(false);
        return;
      }
    }
    
    try {
      const response = await fetch(`${API_URL}/get-price-history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ productId: finalProductId }),
      });
      if (!response.ok) throw new Error("Failed to fetch price history");
      const data = await response.json();
      setHistoryData(data.history || []);
    } catch (error) {
      console.error("Error fetching price history:", error);
      setHistoryData([]);
    } finally {
      setIsHistoryLoading(false);
    }
  }, [viewMode, session, predictedItemsFlat, orderedItemsFlat, supabase]);

  useEffect(() => {
    setPredictedItemsInContext(predictedItemsFlat);
    setOrderedItemsInContext(orderedItemsFlat);
  }, [predictedItemsFlat, setPredictedItemsInContext, orderedItemsFlat, setOrderedItemsInContext]);

  const isPastOrdersView = viewMode === 'predicted' && filteredCategory === 'All Past Orders';

  const filteredPredictedItems = useMemo(() => {
    if (viewMode !== 'predicted') return [];
    const currentData = isPastOrdersView ? orderedGroceries : groceries;
    let itemsToDisplay = (filteredCategory === 'Next Shop Prediction' || isPastOrdersView) ? Object.values(currentData).flat().filter(Boolean) : currentData[filteredCategory] || [];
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
      const cats = new Set<string>(["Next Shop Prediction", "All Past Orders"]);
      Object.keys(groceries).forEach(cat => cats.add(cat));
      return Array.from(cats).filter(Boolean).sort();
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
    if (showUploadPrompt) return (
        <InvoiceUploadPrompt 
            theme={theme} 
            extensionInstalled={extensionInstalled}
            onStartWoolworthsSync={handlePromptWoolworthsSync}
            onStartColesSync={handlePromptColesSync}
        />
    );
    if (isLoadingGroceries) return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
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

  // FIX: Remove redundant render function
  const renderSpecialsView = () => (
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
    />  );

  const renderPriceComparisonView = () => {
    if (loadingAlternatives) return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
    if (comparisonError) return <div className="text-red-500 text-center py-8">Error finding alternatives: {comparisonError}</div>;
    if (itemsForComparison.length === 0) {
        // FIX: Replace the simple message with a detailed sync prompt.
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
                Sync your latest purchase history to ensure our price comparison tool has the most accurate data to find you the best savings.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <motion.button
                      onClick={startWoolworthsSyncForControls}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors transform"
                  >
                      <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />
                      <span>Sync Woolworths</span>
                  </motion.button>
                  <motion.button
                      onClick={startColesSyncForControls}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors transform"
                  >
                      <Image src={ColesLogo} alt="Coles" width={16} height={16} />
                      <span>Sync Coles</span>
                  </motion.button>
              </div>
            </motion.div>
        );
    }
    return (<GlobalPriceComparisonView items={itemsForComparison} comparisonVariants={comparisonVariants} selectedItems={selectedItems} onBack={() => setViewMode("predicted")} theme={theme} storeFilter={comparisonStoreFilter} onUpdateCart={handleUpdateCart} />);
  };

  if (sessionLoading || isSetupLoading || isUserDataLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  if (!onboardingComplete) {
      return <SmartSetupSteps userId={userId as string} extensionInstalled={extensionInstalled} invoicesUploaded={totalInvoices > 0} onboardingComplete={onboardingComplete} onUploadClick={() => {}} isMobileView={isMobileApp} />;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <GuidedTour steps={smartGroceriesTourSteps} isOpen={showGroceriesTour} onClose={handleTourComplete} onComplete={handleTourComplete} />
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
      <PriceHistoryModal isOpen={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} productName={selectedProductForHistory?.name || ''} history={historyData} isLoading={isHistoryLoading} theme={theme} />
    
       {promptConfig && (
              <ActionPrompt
                title={promptConfig.title}
                message={promptConfig.message}
                actionLabel={promptConfig.actionLabel}
                gradientClass={promptConfig.gradientClass}
                onConfirm={promptConfig.onConfirm}
                onCancel={() => setPromptConfig(null)}
              />
            )}

      <AnimatePresence>
        {uploading && (
          <motion.div
            key="uploading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
          >
            <div className="relative bg-white dark:bg-gray-800 bg-opacity-90 backdrop-blur-md p-6 rounded-2xl shadow-2xl w-full max-w-sm mx-4">
              <button
                onClick={() => { setUploading(false); setUploadingStore(null); }}
                className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              {uploadingStore && (
                <div className="flex justify-center mb-4">
                  <img src={uploadingStore === "woolworths" ? "/logos/woolworths.svg" : "/logos/coles.svg"} alt={uploadingStore} className="h-10 object-contain" />
                </div>
              )}
              <div className="mb-4">
                <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                  <motion.div
                    className="h-full bg-green-500"
                    initial={{ width: "0%" }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 text-center h-5">
                  {statusText ? statusText : (
                    uploadTotal > 0
                      ? `Processing ${uploadProcessed} / ${uploadTotal} invoices...`
                      : "Initializing sync..."
                  )}
                </p>
              </div>
              <div className="flex justify-center mb-4">
                <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
              </div>
              <motion.p className="text-center text-lg font-medium text-gray-800 dark:text-gray-100"
                key={currentQuote} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}
              >
                {quotes[currentQuote]}
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCompletionPrompt && completedStore && (
          <motion.div
            key="completion-prompt"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="relative bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-2xl w-full max-w-md mx-4 text-center"
            >
              <button
                onClick={() => setShowCompletionPrompt(false)}
                className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              
              <div className="flex justify-center mb-4">
                <div className={`p-3 rounded-full bg-gradient-to-br ${completedStore === 'woolworths' ? 'from-green-400 to-emerald-500' : 'from-red-400 to-pink-500'}`}>
                  <PartyPopper className="w-8 h-8 text-white" />
                </div>
              </div>
              
              <h2 className="text-2xl font-bold mb-2 capitalize dark:text-white">
                {completedStore} Sync Complete!
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Your purchase history has been successfully analyzed. What would you like to do next?
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={() => { onSuccess ? onSuccess() : router.push('/wrapup') }}
                    className="w-full text-center px-6 py-3 font-semibold rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 transition-all transform hover:scale-105"
                  >
                    Check Out Grocery Unwrapped
                  </button>
                  <button
                    onClick={() => router.push('/smart_groceries')}
                    className="w-full text-center px-6 py-3 font-semibold rounded-lg bg-green-500 hover:bg-green-600 text-white transition-all transform hover:scale-105"
                  >
                    Start Shopping
                  </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex h-[calc(100vh-4rem)] pt-16">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} stats={sidebarStats} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} onboardingComplete={onboardingComplete} />
        </div>
  <main className="flex-1 overflow-y-auto px-4 py-6">
    <div className="max-w-7xl mx-auto">
      <div id="enhanced-controls-section" className="relative z-20">
      <EnhancedControls
        viewMode={viewMode}
        setViewMode={setViewMode}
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
        onStartWoolworthsSync={startWoolworthsSyncForControls}
        onStartColesSync={startColesSyncForControls}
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
      />
    </div>
    <div id="main-content-area">
      {viewMode === 'predicted' && renderPredictedView()}
      {viewMode === 'shop' && <ShopProductsSection products={shopProducts} isLoading={isShopLoading} theme={theme} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} currentPage={shopCurrentPage} totalPages={shopTotalPages} onPageChange={setShopCurrentPage} />}
      {viewMode === 'specials' && renderSpecialsView()}
      {viewMode === 'compare' && renderPriceComparisonView()}
      {viewMode === 'specials' && (
        <RelatedSpecials products={relatedSpecials} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} theme={theme} />
      )}
    </div>
    
    {/* The stray </> tag that was here has been removed. */}

    {error && <div className="text-red-500 text-center">Error: {error}</div>}
  </div>
</main>
      </div>
    </div>
  );
}

