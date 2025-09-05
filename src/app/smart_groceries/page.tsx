"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
// ✅ FIX: Added motion, AnimatePresence, icons, and other necessary imports
import { motion, AnimatePresence } from "framer-motion";
import { Loader, Loader2, Inbox, Scale, X, PartyPopper } from "lucide-react";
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
import RelatedSpecials from '../components/RelatedSpecials'; //
import { useUserData } from "@/contexts/UserDataContext";
import PriceHistoryModal, { PriceHistoryEntry } from "../components/PriceHistoryModal";


// --- NEW: Define the updated, more specific tour steps ---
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
    targetId: "tour-tab-predicted", // ID for the 'My Predictions' button
  },
  {
    emoji: "🛍️",
    title: "Browse Store",
    description: "Want to browse for something specific? Use this tab to search and explore products from different stores.",
    targetId: "tour-tab-shop", // ID for the 'Browse' button
  },
  {
    emoji: "✨",
    title: "Specials",
    description: "Find the best deals here! We gather all the current specials, including half-price items and personalized offers.",
    targetId: "tour-tab-specials", // ID for the 'Specials' button
  },
  {
    emoji: "💸",
    title: "Compare Prices",
    description: "After adding items to your cart, come here to see a side-by-side price comparison and find the cheapest options.",
    targetId: "tour-tab-compare", // ID for the 'Compare' button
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
  db_id?: number; // Add this to handle the master product ID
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
  save_amount?: number; // ADDED for consistency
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

// =================================================================================
// --- MAIN PAGE COMPONENT ---
// =================================================================================
export default function SmartGroceries() {
  // --- SESSION & CORE HOOKS ---
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const isMobileApp = useIsMobileApp();
  const firstTimeShopView = useRef(true);

  // 2. Get all shared data directly from the context
  const {
    isLoading: isUserDataLoading,
    userNickname,
    onboardingComplete,
    subscriptionStatus,
    trialEndsAt,
    theme,
    toggleTheme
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

  // --- STATE MANAGEMENT ---
  const [viewMode, setViewMode] = useState<AppViewMode>("predicted");
  const [error, setError] = useState<string | null>(null);
  const [isSetupLoading, setIsSetupLoading] = useState(true);
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [userStorePreference, setUserStorePreference] = useState<string[] | null>(null);
  const [showGroceriesTour, setShowGroceriesTour] = useState(false);
  const [hasSeenGroceriesTour, setHasSeenGroceriesTour] = useState(false);
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(false);
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [filteredCategory, setFilteredCategory] = useState("Next Shop Prediction");
  const [isShopLoading, setIsShopLoading] = useState(false);
  const [shopProducts, setShopProducts] = useState<any[]>([]);
  const [shopVendor, setShopVendor] = useState<Vendor>('woolworths');
  const [shopCurrentPage, setShopCurrentPage] = useState(1);
  const [shopTotalPages, setShopTotalPages] = useState(1);
  const [shopSearchQuery, setShopSearchQuery] = useState("");
  const [departments, setDepartments] = useState<ApiCategory[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [subCategories, setSubCategories] = useState<ApiCategory[]>([]);
  const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(SPECIALS_DEPARTMENT_ID);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);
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
  const [shopCategoryTitle, setShopCategoryTitle] = useState<string>("");
  const [specialsSearchQuery, setSpecialsSearchQuery] = useState("");

  const [comparisonStoreFilter, setComparisonStoreFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [specialsDepartments, setSpecialsDepartments] = useState<ApiCategory[]>([]);
  const [specialsCategories, setSpecialsCategories] = useState<ApiCategory[]>([]);
  const [specialsSubCategories, setSpecialsSubCategories] = useState<ApiCategory[]>([]);
  const [selectedSpecialsDepartmentId, setSelectedSpecialsDepartmentId] = useState<number | null>(null);
  const [selectedSpecialsCategoryId, setSelectedSpecialsCategoryId] = useState<number | null>(null);
  const [selectedSpecialsSubCategoryId, setSelectedSpecialsSubCategoryId] = useState<number | null>(null);
  const [activeSpecialsCategoryId, setActiveSpecialsCategoryId] = useState<number | null>(null);

  const effectiveCompleteSetup = (extensionInstalled || isMobileApp) && onboardingComplete && totalInvoices > 0;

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

    const totalInvoicesRef = useRef(0); // Renamed to avoid conflict with state
    const processedInvoices = useRef(0);
    const invoiceBatch = useRef<{invoice_id: string; base64Pdf: string}[]>([]);
  // --- REVISED AND FIXED FUNCTION 2: Apply user preference to ALL vendor filters ---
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
          setUserStorePreference(userData.usual_shops);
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
  }, [userId, onboardingComplete, isMobileApp, extensionInstalled, totalInvoices, session]);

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
        if (viewMode !== 'specials' || !session?.access_token) return;
        const headers = { 'Authorization': `Bearer ${session.access_token}` };
        fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=0&store=${specialsStore}`, { headers })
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
        fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=1&parent_id=${selectedSpecialsDepartmentId}&store=${specialsStore}`, { headers })
          .then(res => res.ok ? res.json() : Promise.reject(res))
          .then(data => setSpecialsCategories(Array.isArray(data) ? data : []))
          .catch(err => console.error("Error fetching specials categories:", err));
      }, [selectedSpecialsDepartmentId, specialsStore, session]);

      useEffect(() => {
        if (!selectedSpecialsCategoryId || !session?.access_token) {
          setSpecialsSubCategories([]); return;
        }
        const headers = { 'Authorization': `Bearer ${session.access_token}` };
        fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?parent_id=${selectedSpecialsCategoryId}&store=${specialsStore}`, { headers })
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
        let rpcPromise;
        const categoryFilter = activeSpecialsCategoryId;
        const searchQuery = specialsSearchQuery.trim() || null;
        if (specialsFilter === 'for_you') {
          rpcPromise = supabase.rpc('get_personalized_specials', { store_vendor_input: specialsStore, user_id_input: userId, category_id_input: categoryFilter, p_search_query: searchQuery });
        } else if (specialsFilter === 'half_price' || specialsFilter === 'big_discounts') {
          rpcPromise = supabase.rpc('get_filtered_specials', { store_vendor_input: specialsStore, filter_type: specialsFilter, category_id_input: categoryFilter, p_search_query: searchQuery });
        } else { 
          rpcPromise = supabase.rpc('get_general_specials', { store_vendor_input: specialsStore, filter_type: specialsFilter, category_id_input: categoryFilter, p_search_query: searchQuery, p_past_order_ids: specialsFilter === 'past_orders' ? Array.from(pastOrderProductIds) : null });
        }
        const { data: rawData, error } = await rpcPromise;
        if (error) throw error;
        const standardizedData = (rawData || []).map(p => ({ ...p, db_id: p.id, item_name: p.product_name }));
        setSpecialsProducts(standardizedData);
        if (standardizedData.length > 0) addDynamicProducts(standardizedData);
      } catch (err: any) {
        setError(err.message);
        setSpecialsProducts([]);
      } finally {
        setIsSpecialsLoading(false);
      }
    };
    fetchSpecials();
  }, [viewMode, specialsStore, specialsFilter, pastOrderProductIds, loadingPastOrders, userId, addDynamicProducts, activeSpecialsCategoryId, specialsSearchQuery]);

  useEffect(() => {
    if (!session?.access_token) return;
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=0&store=${shopVendor}`, { headers })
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
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`, { headers })
        .then(res => res.ok ? res.json() : Promise.reject(res))
        .then(data => setCategories(Array.isArray(data) ? data : []))
        .catch(err => console.error("Error fetching shop categories:", err));
  }, [selectedDepartmentId, shopVendor, session]);

  useEffect(() => {
    if (selectedCategoryId === null || !session?.access_token) {
      setSubCategories([]); return;
    }
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=2&parent_id=${selectedCategoryId}&store=${shopVendor}`, { headers })
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .then(data => setSubCategories(Array.isArray(data) ? data : []))
      .catch(err => console.error("Error fetching shop sub-categories:", err));
  }, [selectedCategoryId, shopVendor, session]);

  useEffect(() => {
    if (selectedSubCategoryId === null || !session?.access_token) return;
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=3&parent_id=${selectedSubCategoryId}&store=${shopVendor}`, { headers })
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .catch(err => console.error("Error fetching shop segments:", err));
  }, [selectedSubCategoryId, shopVendor, session]);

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
  }, [userId, shopVendor]);

  useEffect(() => {
    if (viewMode !== 'shop') return;
    if (specialsSubFilter === 'on_my_past_orders' && loadingPastOrders) return;
    const controller = new AbortController();
    const signal = controller.signal;
    const fetchProducts = async () => {
      setIsShopLoading(true);
      const limit = 20;
      if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID && specialsSubFilter === 'on_my_past_orders' && !shopSearchQuery && !activeShopCategoryId) {
        try {
          const ids = Array.from(pastOrderProductIds);
          if (ids.length === 0) { setShopProducts([]); setShopTotalPages(1); return; }
          const { data, error } = await supabase.from('grocery_products').select('id, product_id, product_name, price, size, was_price, save_amount, image_url, store, availability, canonical_department').eq('special', true).in('product_id', ids).eq('store', shopVendor);
          if (error) throw error;
          const results = (data || []).map((p: any) => ({ db_id: p.id, id: p.product_id, vendor: p.store as Vendor, product_name: p.product_name, price: p.price, was_price: p.was_price ?? null, save_amount: p.save_amount ?? null, image_url: p.image_url ?? undefined, availability: p.availability ?? null, category_path: p.canonical_department, size: p.size, woolworths_product_id: p.store === 'woolworths' ? p.product_id : undefined, coles_product_id: p.store === 'coles' ? p.product_id : undefined, })).filter(p => (p.price ?? 0) > 0 && !String(p.availability).toLowerCase().includes('unavailable'));
          setShopProducts(results);
          handleShopProductsUpdate(results.map(p => ({ ...p, vendor: shopVendor })), shopVendor);
          setShopTotalPages(1);
        } catch (err: any) { setError(err.message); } finally { setIsShopLoading(false); }
        return;
      }
      let url = `${API_URL}/search_groceries?store=${shopVendor}&page=${shopCurrentPage}&limit=${limit}`;
      if (shopSearchQuery) url += `&query=${encodeURIComponent(shopSearchQuery)}`;
      else if (activeShopCategoryId) url += `&category_db_id=${activeShopCategoryId}`;
      else if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID) {
        url += '&on_special=true';
        if (specialsSubFilter === 'on_my_past_orders' && pastOrderProductIds.size > 0) url += `&past_order_ids=${Array.from(pastOrderProductIds).join(',')}`;
      }
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;
      fetch(url, { headers, signal })
        .then(res => { if (!res.ok) throw new Error(`Request to ${res.url} failed with status ${res.status}`); return res.json(); })
        .then(data => {
          const results = (data.results || []).filter((p: any) => (p.price ?? 0) > 0 && !String(p.availability).toLowerCase().includes('unavailable'));
          setShopProducts(results);
          setShopCategoryTitle(data.category_name || "Products");
          handleShopProductsUpdate(results.map((p: any) => ({ ...p, vendor: shopVendor })), shopVendor);
          setShopTotalPages(Math.ceil((data.total_count || 0) / limit));
        })
        .catch(err => { if (err.name !== 'AbortError') setError(err.message) })
        .finally(() => setIsShopLoading(false));
    };
    fetchProducts();
    return () => controller.abort();
  }, [viewMode, shopVendor, shopCurrentPage, activeShopCategoryId, shopSearchQuery, selectedDepartmentId, specialsSubFilter, pastOrderProductIds, loadingPastOrders, session, handleShopProductsUpdate]);
  
  
  useEffect(() => {
    if (viewMode === 'compare' && itemsForComparison.length > 0) {
      setLoadingAlternatives(true);
      setComparisonError(null);
      const fetchAlternatives = async () => {
        try {
          const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
          const itemsForApi = itemsForComparison.map(item => ({ id: item.id, name: item.item_name, woolworths_product_id: item.woolworths_product_id, coles_product_id: item.coles_product_id, size: item.size }));
          const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/find_alternatives`, {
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

    // ✅ FIX: Added a function to be called on successful sync
    const handleSyncSuccess = useCallback(() => {
        // This function will refetch the necessary data after a sync
        // For now, we can show a toast and reload, or ideally call a refetch function
        toast.success("Data refreshed successfully!");
        // You might want to replace this with a more targeted data refetch
        window.location.reload(); 
    }, []);


    // ✅ FIX: Added the core message handling logic from InvoiceUploader
    useEffect(() => {
      const handleMessage = async (event: MessageEvent) => {
        if (event.source !== window || !event.data.action) return;
        const { action, total, invoice_id, base64Pdf, site, loginUrl, data, status, message, processed, text } = event.data;
        
        console.log('[React] Received message from extension:', event.data);

        
              switch (action) {
                case "startColesBatch":
                    totalInvoices.current = total;
                    processedInvoices.current = 0;
                    invoiceBatch.current = [];
                    setColesTotal(total);
                    setStatusText(`Found ${total} invoices. Collecting...`);
                    setProgress(15);
                    break;
        
                case "processColesInvoiceBase64":
                    invoiceBatch.current.push({ invoice_id, base64Pdf });
                    processedInvoices.current++;
                    
                    const collectionProgress = 15 + (processedInvoices.current / totalInvoices.current) * 35;
                    setProgress(collectionProgress);
                    setStatusText(`Collected ${processedInvoices.current} / ${totalInvoices.current} invoices...`);
        
                    if (processedInvoices.current === totalInvoices.current) {
                        if (!authToken) {
                            toast.error("Authentication error. Cannot proceed.");
                            setUploading(false);
                            return;
                        }
                        
                        setStatusText("Adding invoices to the processing queue...");
                        setProgress(50);
        
                        try {
                            const enqueueRes = await fetch(`${RAILWAY_URL}/enqueue_coles_batch`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${authToken}` },
                                body: JSON.stringify({ invoices: invoiceBatch.current })
                            });
        
                            if (!enqueueRes.ok) {
                                const errorData = await enqueueRes.json();
                                throw new Error(errorData.error || "Failed to add invoices to the queue.");
                            }
                            
                            const enqueueData = await enqueueRes.json();
                            const enqueuedCount = enqueueData.enqueued_count || 0;
        
                            if (enqueuedCount === 0) {
                                toast.error("No new invoices were found to process.");
                                setUploading(false);
                                return;
                            }
                            
                            setStatusText(`Starting processing of ${enqueuedCount} invoices...`);
                            let successCount = 0;
                            for (let i = 0; i < enqueuedCount; i++) {
                                const processRes = await fetch(`${RAILWAY_URL}/process_one_pending_coles`, {
                                    method: "POST",
                                    headers: { "Authorization": `Bearer ${authToken}` }
                                });
                                if (processRes.ok) {
                                    successCount++;
                                }
                                const processingProgress = 50 + ((i + 1) / enqueuedCount) * 50;
                                setProgress(processingProgress);
                                setStatusText(`Processed ${i + 1} of ${enqueuedCount} invoices...`);
                            }
        
                            setStatusText("Analysis complete!");
                            if (successCount < enqueuedCount) {
                                toast.error(`${enqueuedCount - successCount} invoices failed to process.`);
                            } else {
                                toast.success("All invoices processed successfully!");
                            }
        
                            setTimeout(() => {
                                setUploading(false);
                                setCompletedStore("coles");
                                setShowCompletionPrompt(true);
                                if (handleSyncSuccess) handleSyncSuccess();
                            }, 1000);
        
                        } catch (error: any) {
                            console.error("[React] Error during batch processing:", error);
                            toast.error(error.message || "An error occurred.");
                            setUploading(false);
                        }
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
        
            case "startWoolworthsBatch":
                setUploading(true);
                setUploadingStore("woolworths");
                // Use a fallback of 0 if 'total' is not provided
                totalInvoices.current = total || 0; 
                processedInvoices.current = 0;
                setProgress(0);
                setStatusText("");
                break;
        
                case "updateWoolworthsProgress":
                    const { processed } = event.data; // <-- FIX 1: Define 'processed'
                    processedInvoices.current = processed;
                    if (totalInvoices.current > 0) {
                      const scrapingProgress = (processed / totalInvoices.current) * 75;
                      setProgress(scrapingProgress);
                    }
                    break;
        
                case "setWoolworthsStatus":
                    const { text } = event.data; // <-- FIX 2: Define 'text'
                    setStatusText(text);
                    setProgress(75);
                    break;
        
          case "woolworthsSyncComplete":
            if (status === 'success' && data) {
                if (!session?.access_token) {
                    toast.error("Authentication error. Please refresh and try again.");
                    setUploading(false);
                    return; 
                }
                fetch(`${RAILWAY_URL}/sync_woolworths_past_shops`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                    body: JSON.stringify({ orders: data })
                })
                .then(res => {
                    if (!res.ok) return res.json().then(err => { throw new Error(err.error || 'Backend failed') });
                    return res.json();
                })
                .then(() => {
                    toast.success('Woolworths history synced successfully! ✨');
                    setProgress(100);
                    setStatusText("Analysis complete!");
                    
                    setTimeout(() => {
                        setUploading(false);
                        setCompletedStore("woolworths");
                        setShowCompletionPrompt(true);
                    }, 1000);
                    
                    handleSyncSuccess();
                })
                .catch(err => {
                    console.error("Error sending scraped data to backend:", err);
                    toast.error(err.message || 'An error occurred during sync.');
                    setUploading(false);
                });
            } else {
                toast.error(message || 'An error occurred during Woolworths sync.');
                setUploading(false);
            }
            break;              }
            };
            window.addEventListener("message", handleMessage);
            return () => window.removeEventListener("message", handleMessage);
        }, [session, handleSyncSuccess, authToken]);

            const startWoolworthsSync = () => {
      if (!extensionInstalled) return toast.error("Please install the browser extension first.");
      if (!session) return toast.error("Session not ready, please wait.");

      setPromptConfig({
        title: 'Sync Woolworths History',
        message: "Please ensure you are logged into Woolworths in another browser tab before continuing.",
        gradientClass: 'bg-gradient-to-br from-green-400 to-emerald-600',
        onConfirm: () => {
          setPromptConfig(null);
          setUploading(true);
          setUploadingStore("woolworths");
          setStatusText("Connecting to browser extension...");
          setProgress(5);
          window.postMessage({ action: "syncWoolworthsPastShops" }, "*");
        },
      });
    };

    const startColesSync = () => {
      if (!extensionInstalled) return toast.error("Please install the browser extension first.");
      if (!session) return toast.error("Session not ready, please wait.");

      setPromptConfig({
        title: 'Sync Coles History',
        message: "This will open the extension to sync your Coles purchase history. Please ensure you are logged in.",
        gradientClass: 'bg-gradient-to-br from-red-400 to-pink-600',
        onConfirm: () => {
          setPromptConfig(null);
          setUploading(true);
          setUploadingStore("coles");
          setStatusText("Connecting to browser extension...");
          setProgress(5);
          window.postMessage({ action: "getColesInvoices", userId: session.user.id }, "*");
        },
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
    [cartContextHandleQuantityChange, viewMode, lastViewedProductId, specialsStore, addDynamicProducts]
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
    if (level === 0) { setSelectedDepartmentId(id); setSelectedCategoryId(null); setSelectedSubCategoryId(null); }
    else if (level === 1) { setSelectedCategoryId(id); setSelectedSubCategoryId(null); }
    else if (level === 2) { setSelectedSubCategoryId(id); }
  }, []);
  
  const handleSearchSubmit = useCallback((query: string) => {
    setShopSearchQuery(query);
    setSelectedDepartmentId(null); setSelectedCategoryId(null); setSelectedSubCategoryId(null);
  }, []);

  const handleSpecialsSearchSubmit = useCallback((query: string) => {
    setSpecialsSearchQuery(query);
  }, []);

  const handleNavigateToCompareView = () => {
    const itemsInCartRightNow = Object.keys(selectedItems)
      .map(idStr => {
        const itemId = Number(idStr);
        if (selectedItems[itemId]?.quantity > 0) return allProductsForCart.find(item => item.id === itemId);
        return undefined;
      })
    .filter((item): item is GroceryItem => !!item);
    setItemsForComparison(itemsInCartRightNow);
    setViewMode('compare');
  };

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

  // --- FIX START: Code moved before the function that uses it ---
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
  // --- FIX END ---

  // --- REVISED AND FIXED FUNCTION 1: Price History Lookup ---
  const handleShowPriceHistory = useCallback(async (productId: number, productName: string) => {
    setIsHistoryModalOpen(true);
    setIsHistoryLoading(true);
    setHistoryData([]);
    setSelectedProductForHistory({ id: productId, name: productName });

    let finalProductId = productId; // Assume it's correct by default (for Shop/Specials views)

    // If in predicted mode, we must find the correct master product ID
    if (viewMode === 'predicted') {
      const allPredictedAndOrderedItems = [...predictedItemsFlat, ...orderedItemsFlat];
      const item = allPredictedAndOrderedItems.find(p => p.id === productId);

      if (!item) {
        console.error("Could not find the item in the predicted/ordered list to fetch its history.");
        setIsHistoryLoading(false);
        return; // Stop execution if the item can't be found
      }

      // Use the reliable vendor-specific product ID for the lookup
      const vendorProductId = item.woolworths_product_id || item.coles_product_id;
      const store = item.woolworths_product_id ? 'woolworths' : 'coles';

      if (!vendorProductId || !store) {
        console.error("The selected item is missing a vendor-specific product ID.");
        setIsHistoryLoading(false);
        return;
      }

      try {
        // Use the vendor ID to find the definitive master product record ID from the main products table.
        const { data: productData, error: productError } = await supabase
          .from('grocery_products')
          .select('id')
          .eq('product_id', vendorProductId)
          .eq('store', store)
          .limit(1)
          .single();

        if (productError) throw new Error(`Could not find master product: ${productError.message}`);
        if (!productData) throw new Error('Master product record not found.');

        finalProductId = productData.id; // This is the correct ID for the history lookup.
      } catch (error) {
        console.error("Error cross-referencing for price history:", error);
        setIsHistoryLoading(false);
        return;
      }
    }
    
    // Now, fetch history using the definitive finalProductId
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/get-price-history`, {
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
  }, [viewMode, session, predictedItemsFlat, orderedItemsFlat]);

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
    if (showUploadPrompt) return <InvoiceUploadPrompt theme={theme} />;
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
            {groupedPredictedItems.map(([cat, items]) => (
                <div key={cat} className="mb-8">
                    <h2 className={`text-xl font-bold mb-3 pl-2 border-l-4 ${theme === 'dark' ? 'border-emerald-500 text-gray-100' : 'border-emerald-500 text-gray-800'}`}>{cat}</h2>
                    <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                        {items.map((item) => (
                          <ShopProductCard key={item.id} {...item} id={item.id} price={item.price || 0} product_name={item.item_name} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} selectedQuantity={selectedItems[item.id]?.quantity || 0} theme={theme} woolworths={!!item.woolworths_product_id} coles={!!item.coles_product_id} was_price={item.was_price} save_amount={item.save_amount} predicted_quantity={isPastOrdersView ? undefined : Math.ceil(Number(item.predicted_quantity) || 0)} />
                        ))}
                    </motion.div>
                </div>
            ))}
        </div>
    );
  };

  const renderShopView = () => (
    <ShopProductsSection products={shopProducts} isLoading={isShopLoading} theme={theme} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} currentPage={shopCurrentPage} totalPages={shopTotalPages} onPageChange={setShopCurrentPage} />
  );

  const renderSpecialsView = () => (
      <ShopProductsSection products={specialsProducts} isLoading={isSpecialsLoading} theme={theme} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} currentPage={1} totalPages={1} onPageChange={() => {}} />
  );

  const renderPriceComparisonView = () => {
    if (loadingAlternatives) return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
    if (comparisonError) return <div className="text-red-500 text-center py-8">Error finding alternatives: {comparisonError}</div>;
    if (itemsForComparison.length === 0) {
        return (
            <div className={`text-center py-16 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}>
                <Scale size={52} className="mx-auto mb-4 text-gray-400" />
                <h3 className={`text-xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>Ready to Compare?</h3>
                <p className="mt-2 text-sm">Add items to your cart from the "My Predictions" or "Browse Store" tabs.</p>
                <p className="mt-1 text-sm">Once you have items, click the "Compare" view to see alternative prices.</p>
            </div>
        );
    }
    return (<GlobalPriceComparisonView items={itemsForComparison} comparisonVariants={comparisonVariants} selectedItems={selectedItems} onBack={() => setViewMode("predicted")} theme={theme} storeFilter={comparisonStoreFilter} onUpdateCart={handleUpdateCart} />);
  };

  if (sessionLoading || isSetupLoading || isUserDataLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  if (!onboardingComplete) {
      return <SmartSetupSteps userId={userId} extensionInstalled={extensionInstalled} invoicesUploaded={totalInvoices} onboardingComplete={onboardingComplete} redirectOnComplete={false} onUploadClick={() => {}} isMobileView={isMobileApp} />;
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
                    totalInvoices.current > 0
                      ? `Processing ${processedInvoices.current} / ${totalInvoices.current} invoices...`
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
                    onClick={() => { window.location.href = '/wrapup'; }}
                    className="w-full text-center px-6 py-3 font-semibold rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 transition-all transform hover:scale-105"
                  >
                    Check out Grocery Unwrapped
                  </button>
                  <button
                    onClick={() => { window.location.href = '/smart_groceries'; }}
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
            <>
               <div id="enhanced-controls-section">
                 <EnhancedControls
                    viewMode={viewMode} setViewMode={setViewMode} theme={theme}
                    filteredCategory={filteredCategory} setFilteredCategory={setFilteredCategory}
                    predictedCategories={allAvailableCategories}
                    handleSelectAll={handleSelectAll}
                    handleSelectNone={() => setSelectedItems({})}
                    predictedVendorFilter={predictedVendorFilter} setPredictedVendorFilter={setPredictedVendorFilter}
                    isPastOrdersView={isPastOrdersView} shopVendor={shopVendor} setShopVendor={setShopVendor}
                    departments={departments} categories={categories} subCategories={subCategories}
                    selectedDepartmentId={selectedDepartmentId} selectedCategoryId={selectedCategoryId}
                    selectedSubCategoryId={selectedSubCategoryId} onShopCategoryChange={handleShopCategoryChange}
                    onSearchSubmit={handleSearchSubmit}
                    onStartWoolworthsSync={startWoolworthsSync}
                    onStartColesSync={startColesSync}
                    activeShopCategoryId={activeShopCategoryId}
                    comparisonStoreFilter={comparisonStoreFilter}
                    setComparisonStoreFilter={setComparisonStoreFilter}
                    onNavigateToCompare={handleNavigateToCompareView}
                    specialsSubFilter={specialsSubFilter}
                    onSpecialsSubFilterChange={setSpecialsSubFilter}
                    pastOrderProductIds={pastOrderProductIds}
                    loadingPastOrders={loadingPastOrders}
                    userId={userId}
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
                    onSpecialsSearchSubmit={handleSpecialsSearchSubmit}
                  />
               </div>
              <div id="main-content-area" className="mt-6">
                {viewMode === 'predicted' && renderPredictedView()}
                {viewMode === 'shop' && renderShopView()}
                {viewMode === 'specials' && renderSpecialsView()}
                {viewMode === 'compare' && renderPriceComparisonView()}
                {viewMode === 'specials' && (
                  <RelatedSpecials products={relatedSpecials} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} onShowHistory={handleShowPriceHistory} theme={theme} />
                )}
              </div>
            </>
            {error && <div className="text-red-500 text-center">Error: {error}</div>}
          </div>
        </main>
      </div>
    </div>
  );
}

