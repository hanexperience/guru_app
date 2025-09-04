"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Loader, Inbox, Scale } from "lucide-react";
import { useCart } from "@/contexts/CartContext"; 
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';

// --- NEW: Import the Guided Tour component ---
import GuidedTour, { type TourStep } from "../components/GuidedTour";

// --- 1. IMPORT THE HOOKS ---
import { useIsMobileApp } from "@/hooks/useIsMobileApp";

// Import Components
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar"; 
import ChatWindow from "@/components/ChatWindow";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import EnhancedControls, { AppViewMode } from "../components/EnhancedControls";
import ShopProductsSection, { Vendor, ApiCategory, ShopProduct } from './ShopProductsSection';
import GlobalPriceComparisonView, { CatalogEntry } from "./GlobalPriceComparisonView";
import ShopProductCard from '../components/ShopProductCard';
import { API_URL } from '@/lib/config';
import { InvoiceUploadPrompt } from '../components/InvoiceUploadPrompt'; 
import { SpecialsFilterType } from "../components/EnhancedControls"; // <-- Import the type
import RelatedSpecials from '../components/RelatedSpecials'; // Import the new component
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
  const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null); // <-- ADD THIS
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
  // --- ✅ ADD: State for Specials Category Filters ---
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

  // REVISED FUNCTION 1: Setup Check & User Preference Application
  // This hook now fetches user preferences and immediately applies the default store
  // for the 'Browse' and 'Specials' tabs if 'coles' is the primary choice.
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
          // --- FIX 3: Apply store preference (case-insensitive) ---
          if (userData.usual_shops.length === 1 && userData.usual_shops[0].toLowerCase() === 'coles') {
            console.log("User preference found: Setting default store to Coles.");
            setShopVendor('coles');
            setSpecialsStore('coles');
          }
        }
      }
      setTotalInvoices(invCountData.count ?? 0);
    }).catch(err => console.error("Error checking setup:", err))
      .finally(() => setIsSetupLoading(false));
  }, [userId]);


  // NEW FUNCTION: Set Default Specials Filter on "Browse" View
  // This new hook runs when the view changes and ensures that the first time
  // the user clicks "Browse", it defaults to specials from their past orders.
  useEffect(() => {
    if (viewMode === 'shop' && firstTimeShopView.current && pastOrderProductIds.size > 0 && !loadingPastOrders) {
      setSelectedDepartmentId(-1); // -1 is the "All Specials" ID
      setSpecialsSubFilter('on_my_past_orders');
      firstTimeShopView.current = false; // Prevents this from running again
    }
  }, [viewMode, pastOrderProductIds, loadingPastOrders]);


  useEffect(() => { if (onboardingComplete && !hasSeenGroceriesTour && !isSetupLoading) { setShowGroceriesTour(true); } }, [onboardingComplete, hasSeenGroceriesTour, isSetupLoading]);
  const handleTourComplete = useCallback(async () => {
    setShowGroceriesTour(false);
    setHasSeenGroceriesTour(true);
    if (!userId) {
      console.warn("Guided tour finished, but no user ID was available to save the state.");
      return;
    }
    try {
      const { error } = await supabase
        .from('users')
        .update({ has_seen_groceries_tour: true }) 
        .eq('user_id', userId);
      if (error) throw error;
    } catch (error) {
      console.error('An error occurred while saving the groceries tour completion status:', error);
    }
  }, [userId]);
  
  useEffect(() => {
    if (Object.keys(groceries).length > 0 || Object.keys(orderedGroceries).length > 0) {
        setIsLoadingGroceries(false);
        return;
    }
    if (!userId || !onboardingComplete) {
      setIsLoadingGroceries(false);
      return;
    }
    if (!isMobileApp) {
      if (!extensionInstalled || totalInvoices === 0) {
        setIsLoadingGroceries(false);
        setShowUploadPrompt(true);
        return;
      }
    }
    setIsLoadingGroceries(true);
    setShowUploadPrompt(false);
    const fetchAllGroceries = async () => {
      try {
        if (!session?.access_token) throw new Error("Authentication token not available.");
        const headers = { 'Authorization': `Bearer ${session.access_token}` };
        const [predictedData, orderedData] = await Promise.all([
          fetch(`${API_URL}/get_predicted_groceries`, { headers }).then(res => res.json()),
          fetch(`${API_URL}/get_ordered_groceries`, { headers }).then(res => res.json())
        ]);
        setGroceries(predictedData?.predicted_groceries || {});
        setOrderedGroceries(orderedData?.ordered_groceries || {});
      } catch (e: any) {
        console.error("Failed to fetch groceries:", e.message);
        if (!isMobileApp) {
          setShowUploadPrompt(true);
        }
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
            if (Array.isArray(data)) {
                setSpecialsDepartments([{ id: null, name: "All Departments" }, ...data] as ApiCategory[]);
            }
          })
          .catch(err => console.error("Error fetching specials departments:", err));
      }, [specialsStore, viewMode, session]);

      useEffect(() => {
        if (!selectedSpecialsDepartmentId || !session?.access_token) {
          setSpecialsCategories([]);
          return;
        }
        const headers = { 'Authorization': `Bearer ${session.access_token}` };
        fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=1&parent_id=${selectedSpecialsDepartmentId}&store=${specialsStore}`, { headers })
          .then(res => res.ok ? res.json() : Promise.reject(res))
          .then(data => setSpecialsCategories(Array.isArray(data) ? data : []))
          .catch(err => console.error("Error fetching specials categories:", err));
      }, [selectedSpecialsDepartmentId, specialsStore, session]);

      useEffect(() => {
        if (!selectedSpecialsCategoryId || !session?.access_token) {
          setSpecialsSubCategories([]);
          return;
        }
        const headers = { 'Authorization': `Bearer ${session.access_token}` };
        fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?parent_id=${selectedSpecialsCategoryId}&store=${specialsStore}`, { headers })
          .then(res => res.ok ? res.json() : Promise.reject(res))
          .then(data => setSpecialsSubCategories(Array.isArray(data) ? data : []))
          .catch(err => console.error("Error fetching specials sub-categories:", err));
      }, [selectedSpecialsCategoryId, specialsStore, session]);
  
  useEffect(() => {
    setActiveSpecialsCategoryId(
      selectedSpecialsSubCategoryId ?? selectedSpecialsCategoryId ?? selectedSpecialsDepartmentId
    );
  }, [selectedSpecialsDepartmentId, selectedSpecialsCategoryId, selectedSpecialsSubCategoryId]);
  
  // REVISED specials fetching useEffect
  useEffect(() => {
    if (viewMode !== 'specials') return;
    if (specialsFilter === 'past_orders' && loadingPastOrders) return;

    const fetchSpecials = async () => {
      setIsSpecialsLoading(true);
      setError(null);
      
      try {
        let rpcPromise;
        const categoryFilter = activeSpecialsCategoryId;
        // Use the search query if it exists, otherwise null
        const searchQuery = specialsSearchQuery.trim() || null;

        if (specialsFilter === 'for_you') {
          rpcPromise = supabase.rpc('get_personalized_specials', {
            user_id_input: userId,
            store_vendor_input: specialsStore,
            category_id_input: categoryFilter,
            p_search_query: searchQuery // Pass search query
          });
        } else if (specialsFilter === 'half_price' || specialsFilter === 'big_discounts') {
          rpcPromise = supabase.rpc('get_filtered_specials', {
            // RE-ORDERED PARAMS TO MATCH DATABASE FUNCTION SIGNATURE
            category_id_input: categoryFilter,
            filter_type: specialsFilter,
            p_search_query: searchQuery,
            store_vendor_input: specialsStore
          });
        } else { 
          rpcPromise = supabase.rpc('get_general_specials', {
            store_vendor_input: specialsStore,
            filter_type: specialsFilter,
            category_id_input: categoryFilter,
            p_past_order_ids: specialsFilter === 'past_orders' ? Array.from(pastOrderProductIds) : null,
            p_search_query: searchQuery // Pass search query
          });
        }

        const { data: rawData, error } = await rpcPromise;
        if (error) throw error;
        const standardizedData = (rawData || []).map(product => ({ ...product, db_id: product.id, item_name: product.product_name }));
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
  }, [
      viewMode, 
      specialsStore, 
      specialsFilter, 
      pastOrderProductIds, 
      loadingPastOrders, 
      userId, 
      addDynamicProducts,
      activeSpecialsCategoryId,
      specialsSearchQuery // Add dependency for search query
    ]);

  useEffect(() => {
    if (!session?.access_token) return;
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=0&store=${shopVendor}`, { headers })
        .then(res => res.ok ? res.json() : Promise.reject(res))
        .then(data => {
            if (Array.isArray(data)) {
                setDepartments([{ id: SPECIALS_DEPARTMENT_ID, name: "✨ All Specials", level: 0, parent_id: null }, ...data]);
            }
        })
        .catch(err => console.error("Error fetching shop departments:", err));
  }, [shopVendor, session]);

  useEffect(() => {
    if (selectedDepartmentId === null || selectedDepartmentId === SPECIALS_DEPARTMENT_ID || !session?.access_token) {
        setCategories([]);
        return;
    }
    const headers = { 'Authorization': `Bearer ${session.access_token}` };
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`, { headers })
        .then(res => res.ok ? res.json() : Promise.reject(res))
        .then(data => setCategories(Array.isArray(data) ? data : []))
        .catch(err => console.error("Error fetching shop categories:", err));
  }, [selectedDepartmentId, shopVendor, session]);

  useEffect(() => {
    if (selectedCategoryId === null || !session?.access_token) {
      setSubCategories([]);
      return;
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

  // REVISED FUNCTION 2: Fetch Products for 'Browse' Tab with Lag Fix
  // This is the main data-fetching hook for the 'Browse' tab. It now includes
  // the AbortController to cancel previous requests, preventing category lag.
  useEffect(() => {
    if (viewMode !== 'shop') return;
    if (specialsSubFilter === 'on_my_past_orders' && loadingPastOrders) return;

    // --- NEW: AbortController to prevent race conditions ---
    const controller = new AbortController();
    const signal = controller.signal;

    const fetchProducts = async () => {
      setIsShopLoading(true);
      // setShopProducts([]); // Clearing here causes flicker. Loading state handles it now.

      const limit = 20;

      // This block for fetching specials from past orders remains unchanged.
      if (
        selectedDepartmentId === SPECIALS_DEPARTMENT_ID &&
        specialsSubFilter === 'on_my_past_orders' &&
        !shopSearchQuery &&
        !activeShopCategoryId
      ) {
        try {
          const ids = Array.from(pastOrderProductIds);
          if (ids.length === 0) {
            setShopProducts([]);
            setShopTotalPages(1);
            return;
          }

          const { data, error } = await supabase
            .from('grocery_products')
            .select('id, product_id, product_name, price, size, was_price, save_amount, image_url, store, availability, canonical_department')
            .eq('special', true)
            .in('product_id', ids)
            .eq('store', shopVendor);

          if (error) throw error;

          const results = (data || []).map((p: any) => ({
            db_id: p.id,
            id: p.product_id,
            vendor: p.store as Vendor,
            product_name: p.product_name,
            price: p.price,
            was_price: p.was_price ?? null,
            save_amount: p.save_amount ?? null,
            image_url: p.image_url ?? undefined,
            availability: p.availability ?? null,
            category_path: p.canonical_department,
            size: p.size,
            woolworths_product_id: p.store === 'woolworths' ? p.product_id : undefined,
            coles_product_id: p.store === 'coles' ? p.product_id : undefined,
          }))
          .filter(p => (p.price ?? 0) > 0 && !String(p.availability).toLowerCase().includes('unavailable'));

          setShopProducts(results);
          handleShopProductsUpdate(results.map(p => ({ ...p, vendor: shopVendor })), shopVendor);
          setShopTotalPages(1);
        } catch (err: any) {
          setError(err.message);
        } finally {
          setIsShopLoading(false);
        }
        return;
      }

      // This is the main fetch logic that now uses the AbortController's signal.
      let url = `${API_URL}/search_groceries?store=${shopVendor}&page=${shopCurrentPage}&limit=${limit}`;

      if (shopSearchQuery) {
        url += `&query=${encodeURIComponent(shopSearchQuery)}`;
      } else if (activeShopCategoryId) {
        url += `&category_db_id=${activeShopCategoryId}`;
      } else if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID) {
        url += '&on_special=true';
        if (specialsSubFilter === 'on_my_past_orders' && pastOrderProductIds.size > 0) {
          url += `&past_order_ids=${Array.from(pastOrderProductIds).join(',')}`;
        }
      }

      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }

      // Pass the signal to the fetch call
      fetch(url, { headers, signal })
        .then(res => {
            if (!res.ok) {
                throw new Error(`Request to ${res.url} failed with status ${res.status}`);
            }
            return res.json();
        })
          .then(data => {
            const results = (data.results || []).filter((p: any) => (p.price ?? 0) > 0 && !String(p.availability).toLowerCase().includes('unavailable'));
            setShopProducts(results);
            setShopCategoryTitle(data.category_name || "Products");
            handleShopProductsUpdate(results.map((p: any) => ({ ...p, vendor: shopVendor })), shopVendor);
            setShopTotalPages(Math.ceil((data.total_count || 0) / limit));
          })
        .catch(err => {
            // Do not set an error state if the request was aborted by us
            if (err.name !== 'AbortError') {
                setError(err.message)
            }
        })
        .finally(() => setIsShopLoading(false));
    };

    fetchProducts();

    // Cleanup function to abort the fetch if dependencies change before it completes
    return () => {
      controller.abort();
    };
  }, [viewMode, shopVendor, shopCurrentPage, activeShopCategoryId, shopSearchQuery, selectedDepartmentId, specialsSubFilter, pastOrderProductIds, loadingPastOrders, session, handleShopProductsUpdate]);
  
  
  useEffect(() => {
    if (viewMode === 'compare' && itemsForComparison.length > 0) {
      setLoadingAlternatives(true);
      setComparisonError(null);
      const fetchAlternatives = async () => {
        try {
          const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
          const itemsForApi = itemsForComparison.map(item => ({
            id: item.id,
            name: item.item_name,
            woolworths_product_id: item.woolworths_product_id,
            coles_product_id: item.coles_product_id,
            size: item.size, // Pass size for better matching
          }));

          const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/find_alternatives`, {
              method: 'POST',
              headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${supabaseAnonKey}`,
              },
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

  const handleQuantityChange = useCallback(
    (db_id: number, delta: number, price: number, wasPrice?: number) => {
      cartContextHandleQuantityChange(db_id, delta, price, wasPrice);
      if (viewMode === 'specials' && delta > 0 && db_id !== lastViewedProductId) {
        setLastViewedProductId(db_id);
        const fetchRelated = async () => {
          try {
            const { data, error } = await supabase.rpc('get_related_specials', {
              product_id_input: db_id,
              store_vendor_input: specialsStore
            });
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
    // Set loading true immediately for better UX
    setIsSpecialsLoading(true);
    setSpecialsSearchQuery(""); // Clear search when category changes
    if (level === 0) {
        setSelectedSpecialsDepartmentId(id);
        setSelectedSpecialsCategoryId(null);
        setSelectedSpecialsSubCategoryId(null);
    } else if (level === 1) {
        setSelectedSpecialsCategoryId(id);
        setSelectedSpecialsSubCategoryId(null);
    } else if (level === 2) {
        setSelectedSpecialsSubCategoryId(id);
    }
  }, []);


  const handleShopCategoryChange = useCallback((level: number, id: number | null) => {
    // --- FIX 1: Set loading state immediately to prevent flicker ---
    setIsShopLoading(true);
    setShopSearchQuery("");
    if (level === 0) {
        setSelectedDepartmentId(id);
        setSelectedCategoryId(null);
        setSelectedSubCategoryId(null);
    } else if (level === 1) {
        setSelectedCategoryId(id);
        setSelectedSubCategoryId(null);
    } else if (level === 2) {
        setSelectedSubCategoryId(id);
    }
  }, []);
  
  const handleSearchSubmit = useCallback((query: string) => {
    setShopSearchQuery(query);
    setSelectedDepartmentId(null);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
  }, []);

  const handleSpecialsSearchSubmit = useCallback((query: string) => {
    setSpecialsSearchQuery(query);
    // You might want to clear category filters when searching
    // setSelectedSpecialsDepartmentId(null);
    // setSelectedSpecialsCategoryId(null);
    // setSelectedSpecialsSubCategoryId(null);
  }, []);

  const handleNavigateToCompareView = () => {
    const itemsInCartRightNow = Object.keys(selectedItems)
      .map(idStr => {
        const itemId = Number(idStr);
        if (selectedItems[itemId]?.quantity > 0) {
          return allProductsForCart.find(item => item.id === itemId);
        }
        return undefined;
      })
    .filter((item): item is GroceryItem => !!item);
    setItemsForComparison(itemsInCartRightNow);
    setViewMode('compare');
  };

  const handleUpdateCart = (
    originalItemId: number,
    currentlySelectedId: number,
    newItem: CatalogEntry,
    originalPriceOfItemInCart: number, 
    newItemPrice: number 
  ) => {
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

  const handleShowPriceHistory = useCallback(async (productId: number, productName: string) => {
    setSelectedProductForHistory({ id: productId, name: productName });
    setIsHistoryModalOpen(true);
    setIsHistoryLoading(true);
    setHistoryData([]);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/get-price-history`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ productId }),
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
  }, []);

  const useFlattenAndDedupe = (sourceData: GroceriesData) => useMemo(() => {
    const allItems = Object.values(sourceData ?? {})
      .flat()
      .filter((item): item is GroceryItem => !!item?.id && (item.price ?? 0) > 0 && !(item as any).availability?.toLowerCase()?.includes('unavailable'));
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

  useEffect(() => {
    setPredictedItemsInContext(predictedItemsFlat);
    setOrderedItemsInContext(orderedItemsFlat);
  }, [predictedItemsFlat, setPredictedItemsInContext, orderedItemsFlat, setOrderedItemsInContext]);

  const isPastOrdersView = viewMode === 'predicted' && filteredCategory === 'All Past Orders';

  const filteredPredictedItems = useMemo(() => {
    if (viewMode !== 'predicted') return [];
    const currentData = isPastOrdersView ? orderedGroceries : groceries;
    let itemsToDisplay = (filteredCategory === 'Next Shop Prediction' || isPastOrdersView)
        ? Object.values(currentData).flat().filter(Boolean)
        : currentData[filteredCategory] || [];
    if (predictedVendorFilter !== 'all') {
      itemsToDisplay = itemsToDisplay.filter(i => predictedVendorFilter === 'woolworths' ? !!i.woolworths_product_id : !!i.coles_product_id);
    }
    return itemsToDisplay.filter(i => (i.price ?? 0) > 0);
  }, [viewMode, filteredCategory, predictedVendorFilter, groceries, orderedGroceries, isPastOrdersView]);

  const handleSelectAll = useCallback(() => {
    const itemsToSelect = filteredPredictedItems;
    const newSelectedItems = itemsToSelect.reduce((acc, item) => {
      if (item && typeof item.id === 'number') {
        acc[item.id] = { quantity: 1, price: item.price || 0 };
      }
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
                    onSpecialsSearchSubmit={handleSpecialsSearchSubmit} // Pass the new handler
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


