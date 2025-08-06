// smart_groceries/page.tsx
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
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // --- STATE MANAGEMENT ---
  const [viewMode, setViewMode] = useState<AppViewMode>("predicted");
  const [error, setError] = useState<string | null>(null);
  const [isSetupLoading, setIsSetupLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Setup Status State
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [invoicesUploaded, setInvoicesUploaded] = useState(0);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [userStorePreference, setUserStorePreference] = useState<string[] | null>(null);

  // --- NEW: State for the guided tour ---
  const [showGroceriesTour, setShowGroceriesTour] = useState(false);
  const [hasSeenGroceriesTour, setHasSeenGroceriesTour] = useState(false);

  // "My Lists" (Predicted) View State
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(false); 
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [filteredCategory, setFilteredCategory] = useState("Next Shop Prediction");

  // "Shop Online" View State
  const [isShopLoading, setIsShopLoading] = useState(false);
  const [shopProducts, setShopProducts] = useState<any[]>([]);
  const [shopVendor, setShopVendor] = useState<Vendor>('woolworths');
  const [shopCurrentPage, setShopCurrentPage] = useState(1);
  const [shopTotalPages, setShopTotalPages] = useState(1);
  const [shopSearchQuery, setShopSearchQuery] = useState("");
  const [departments, setDepartments] = useState<ApiCategory[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [subCategories, setSubCategories] = useState<ApiCategory[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(SPECIALS_DEPARTMENT_ID);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);
  const [activeShopCategoryId, setActiveShopCategoryId] = useState<number | null>(null);
  const [specialsSubFilter, setSpecialsSubFilter] = useState<string>("all_current_specials");
  const [pastOrderProductIds, setPastOrderProductIds] = useState<Set<string>>(new Set());
  const [loadingPastOrders, setLoadingPastOrders] = useState(false);
  const [showUploadPrompt, setShowUploadPrompt] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);

  // --- ✅ ADD: State for Specials Category Filters ---
  const [specialsDepartments, setSpecialsDepartments] = useState<ApiCategory[]>([]);
  const [specialsCategories, setSpecialsCategories] = useState<ApiCategory[]>([]);
  const [specialsSubCategories, setSpecialsSubCategories] = useState<ApiCategory[]>([]);
  const [selectedSpecialsDepartmentId, setSelectedSpecialsDepartmentId] = useState<number | null>(null);
  const [selectedSpecialsCategoryId, setSelectedSpecialsCategoryId] = useState<number | null>(null);
  const [selectedSpecialsSubCategoryId, setSelectedSpecialsSubCategoryId] = useState<number | null>(null);
  const [activeSpecialsCategoryId, setActiveSpecialsCategoryId] = useState<number | null>(null);


    // ✅ NEW: State variables for the "Specials" tab
  const [specialsProducts, setSpecialsProducts] = useState<ShopProduct[]>([]);
  const [isSpecialsLoading, setIsSpecialsLoading] = useState(false);
  const [specialsStore, setSpecialsStore] = useState<Vendor>('woolworths');
  const [specialsFilter, setSpecialsFilter] = useState<SpecialsFilterType>('half_price');
  const [specials, setSpecials] = useState<ShopProduct[]>([]);
  const [relatedSpecials, setRelatedSpecials] = useState<ShopProduct[]>([]);
  const [lastViewedProductId, setLastViewedProductId] = useState<number | null>(null);

  // "Price Comparison" View State
  const [itemsForComparison, setItemsForComparison] = useState<GroceryItem[]>([]);
  const [comparisonVariants, setComparisonVariants] = useState<Record<number, CatalogEntry[]>>({});
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [comparisonStoreFilter, setComparisonStoreFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  
  const effectiveCompleteSetup = (extensionInstalled || isMobileApp) && onboardingComplete && invoicesUploaded > 0;

 useEffect(() => {
    if (!userId) return;
    setIsSetupLoading(true);
    Promise.all([
      // --- NEW: Fetch the `has_seen_groceries_tour` flag ---
      supabase.from('users').select('onboarding_complete, usual_shops, has_seen_groceries_tour').eq('user_id', userId).maybeSingle(),
      supabase.from('invoices').select('id', { head: true, count: 'exact' }).eq('user_id', userId),
    ]).then(([prefsData, invCountData]) => {
      const userData = prefsData.data;
      if (userData) {
        setOnboardingComplete(!!userData.onboarding_complete);
        setHasSeenGroceriesTour(!!userData.has_seen_groceries_tour); // Set tour status
        if (userData.usual_shops && Array.isArray(userData.usual_shops)) {
          setUserStorePreference(userData.usual_shops);
        }
      }
      setInvoicesUploaded(invCountData.count ?? 0);
    }).catch(err => console.error("Error checking setup:", err))
      .finally(() => setIsSetupLoading(false));
  }, [userId]);
  
  // --- NEW: useEffect to trigger the tour ---
  useEffect(() => {
    if (onboardingComplete && !hasSeenGroceriesTour && !isSetupLoading) {
      setShowGroceriesTour(true);
    }
  }, [onboardingComplete, hasSeenGroceriesTour, isSetupLoading]);


  // --- NEW: Function to mark the tour as complete ---
  const handleTourComplete = async () => {
    setShowGroceriesTour(false);
    if (!userId) return;

    try {
        const { error } = await supabase
            .from('users')
            .update({ has_seen_groceries_tour: true })
            .eq('user_id', userId);

        if (error) {
            console.error('Error updating groceries tour status:', error);
        } else {
            setHasSeenGroceriesTour(true);
        }
    } catch (error) {
        console.error('An error occurred while updating tour status:', error);
    }
  };
  
  // ✅ FIX: Update useEffect to correctly apply the user's preferred store from the array
  useEffect(() => {
    // Only apply a preference if the user has selected exactly one store
    if (userStorePreference && userStorePreference.length === 1) {
        const preferredShop = userStorePreference[0].toLowerCase();
        if (preferredShop === 'woolworths' || preferredShop === 'coles') {
            // This preference should apply to all relevant views
            setPredictedVendorFilter(preferredShop);
            setShopVendor(preferredShop);
            setSpecialsStore(preferredShop);
        }
    }
    // If the array has more than one shop (e.g., ["Woolworths", "Coles"]), is empty, or is null,
    // we do nothing and keep the default filters.
  }, [userStorePreference]);

  useEffect(() => {
  console.log("Testing /healthcheck endpoint...");
  fetch('http://localhost:5000/healthcheck')
    .then(response => {
      if (!response.ok) {
        throw new Error(`Health check failed with status: ${response.status}`);
      }
      return response.json();
    })
    .then(data => {
      console.log("✅ Health check SUCCESS:", data);
    })
    .catch(error => {
      console.error("❌ Health check FAILED:", error);
    });
}, []); // The empty array ensures this runs only once on mount

// Effect to fetch "My Lists" data
useEffect(() => {
  // 1. CACHING: If data already exists, don't re-fetch.
  if (Object.keys(groceries).length > 0 || Object.keys(orderedGroceries).length > 0) {
      setIsLoadingGroceries(false);
      return;
  }

  // 2. UNIVERSAL CHECKS: User must be logged in and have completed onboarding for both platforms.
  if (!userId || !onboardingComplete) {
    setIsLoadingGroceries(false);
    return;
  }
  
  // 3. DESKTOP-SPECIFIC CHECKS: For desktop, we still require the extension and invoices.
  if (!isMobileApp) {
    if (!extensionInstalled || invoicesUploaded === 0) {
      setIsLoadingGroceries(false);
      setShowUploadPrompt(true); // Show prompt if desktop pre-requisites are not met
      return;
    }
  }

  // 4. ATTEMPT FETCH: If the checks above pass, proceed to fetch groceries.
  setIsLoadingGroceries(true);
  setShowUploadPrompt(false);
  
const fetchWithRetry = async (url: string, token: string | null, retries = 2, delay = 1000) => {
  for (let i = 0; i <= retries; i++) {
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(url, { headers });
      if (res.ok) return res.json();
      if (i === retries) throw new Error(`Request failed after ${retries + 1} attempts.`);
    } catch (error) {
      console.warn(`Attempt ${i + 1} for ${url} failed. Retrying in ${delay * (i + 1)}ms...`);
      if (i < retries) await new Promise(res => setTimeout(res, delay * (i + 1)));
      else throw error;
    }
  }
};



  const fetchAllGroceries = async () => {
    try {
      // We already have the session object from the useSupabaseSession hook,
      // so we don't need the extra login call here.
      if (!session?.access_token) {
        throw new Error("Authentication token not available.");
      }
      
      // Define the headers once to be reused
      const headers = {
          'Authorization': `Bearer ${session.access_token}`
      };

      const [predictedData, orderedData] = await Promise.all([
        fetch(`${API_URL}/get_predicted_groceries`, { headers }).then(res => res.json()),
        fetch(`${API_URL}/get_ordered_groceries`, { headers }).then(res => res.json())
      ]);
    
    // 5. MOBILE-SPECIFIC CHECK: After fetching, check if mobile users have any predictions.
    if (isMobileApp) {
      const predictions = predictedData?.predicted_groceries;
      const hasPredictions = predictions && Object.keys(predictions).length > 0 && Object.values(predictions).some(arr => arr.length > 0);
      
      if (!hasPredictions) {
        // THE FIX: Instead of showing the prompt on mobile, we simply stop here.
        // The empty state message in the render function will be shown instead.
        setIsLoadingGroceries(false);
        return;
      }
    }

    // --- Data enrichment logic from previous fix ---
    const allItemsFromApi = [
      ...Object.values(predictedData?.predicted_groceries || {}).flat(),
      ...Object.values(orderedData?.ordered_groceries || {}).flat()
    ].filter(Boolean) as GroceryItem[];

    const productIds = new Set<string>();
    allItemsFromApi.forEach(item => {
      if (item.woolworths_product_id) productIds.add(item.woolworths_product_id);
      if (item.coles_product_id) productIds.add(item.coles_product_id);
    });

    if (productIds.size > 0) {
      const { data: liveProductData, error: liveProductError } = await supabase
        .from('grocery_products')
        .select('product_id, price, was_price, save_amount, special')
        .in('product_id', Array.from(productIds));

      if (liveProductError) {
        console.error("Error fetching live product prices:", liveProductError);
        setGroceries(predictedData?.predicted_groceries || {});
        setOrderedGroceries(orderedData?.ordered_groceries || {});
      } else if (liveProductData) {
        const priceMap = new Map<string, typeof liveProductData[0]>();
        liveProductData.forEach(p => priceMap.set(p.product_id, p));

        const enrichData = (data: GroceriesData): GroceriesData => {
          const enriched: GroceriesData = {};
          for (const category in data) {
            enriched[category] = data[category].map(item => {
              const liveData = priceMap.get(item.woolworths_product_id!) || priceMap.get(item.coles_product_id!);
              if (liveData) {
                return {
                  ...item,
                  price: liveData.price ?? item.price,
                  was_price: liveData.was_price ?? item.was_price,
                  save_amount: liveData.save_amount ?? item.save_amount,
                };
              }
              return item;
            });
          }
          return enriched;
        };

        setGroceries(enrichData(predictedData?.predicted_groceries || {}));
        setOrderedGroceries(enrichData(orderedData?.ordered_groceries || {}));
      }
    } else {
        setGroceries(predictedData?.predicted_groceries || {});
        setOrderedGroceries(orderedData?.ordered_groceries || {});
    }
  } catch (e: any) {
      console.error("All fetch retries failed:", e.message);
      // THE FIX: Only show the upload prompt on error if it's NOT mobile.
      if (!isMobileApp) {
        setShowUploadPrompt(true);
      }
  } finally {
    setIsLoadingGroceries(false);
  }
};

  fetchAllGroceries();
}, [userId, onboardingComplete, isMobileApp, extensionInstalled, invoicesUploaded, groceries, orderedGroceries, session]);

useEffect(() => {
    const handleExtensionResponse = (event: MessageEvent) => {
      if (event.source === window && event.data?.action === "extensionLoaded") {
        console.log("✅ Extension handshake successful!");
        setExtensionInstalled(true);
        window.removeEventListener("message", handleExtensionResponse);
      }
    };
    window.addEventListener("message", handleExtensionResponse);
    console.log("Pinging extension...");
    window.postMessage({ action: "pingExtension" }, "*");

    return () => {
      window.removeEventListener("message", handleExtensionResponse);
    };
  }, []); 

     useEffect(() => {
    if (viewMode !== 'specials') return;
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=0&store=${specialsStore}`)
      .then(res => res.json())
      .then(data => {
        setSpecialsDepartments([{ id: null, name: "All Departments" }, ...(data || [])] as ApiCategory[]);
      });
  }, [specialsStore, viewMode]);

  // Fetch categories for Specials tab
  useEffect(() => {
    if (!selectedSpecialsDepartmentId) {
      setSpecialsCategories([]);
      return;
    }
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=1&parent_id=${selectedSpecialsDepartmentId}&store=${specialsStore}`)
      .then(res => res.json())
      .then(data => setSpecialsCategories(data || []));
  }, [selectedSpecialsDepartmentId, specialsStore]);

  // Fetch sub-categories for Specials tab
  useEffect(() => {
    if (!selectedSpecialsCategoryId) {
      setSpecialsSubCategories([]);
      return;
    }
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?parent_id=${selectedSpecialsCategoryId}&store=${specialsStore}`)
      .then(res => res.json())
      .then(data => setSpecialsSubCategories(data || []));
  }, [selectedSpecialsCategoryId, specialsStore]);

  // --- ✅ ADD: useEffect to calculate the active specials category ID ---
  useEffect(() => {
    setActiveSpecialsCategoryId(
      selectedSpecialsSubCategoryId ?? selectedSpecialsCategoryId ?? selectedSpecialsDepartmentId
    );
  }, [selectedSpecialsDepartmentId, selectedSpecialsCategoryId, selectedSpecialsSubCategoryId]);

  
useEffect(() => {
    if (viewMode !== 'specials') return;
    if (specialsFilter === 'past_orders' && loadingPastOrders) return;

    const fetchSpecials = async () => {
      setIsSpecialsLoading(true);
      setError(null);
      
      try {
        let rpcPromise;
        // This variable correctly holds the selected category ID
        const categoryFilter = activeSpecialsCategoryId;

        // Route to the correct database function based on the user's filter
        if (specialsFilter === 'for_you') {
          rpcPromise = supabase.rpc('get_personalized_specials', {
            user_id_input: userId,
            store_vendor_input: specialsStore,
            category_id_input: categoryFilter // ✅ Pass the category ID
          });
        } else if (specialsFilter === 'half_price' || specialsFilter === 'big_discounts') {
          rpcPromise = supabase.rpc('get_filtered_specials', {
            store_vendor_input: specialsStore,
            filter_type: specialsFilter,
            category_id_input: categoryFilter // ✅ Pass the category ID
          });
        } else { 
          // Use the dedicated function for 'all' and 'past_orders' filters
          rpcPromise = supabase.rpc('get_general_specials', {
            store_vendor_input: specialsStore,
            filter_type: specialsFilter, // This will be 'all' or 'past_orders'
            category_id_input: categoryFilter, // ✅ Pass the category ID
            p_past_order_ids: specialsFilter === 'past_orders' ? Array.from(pastOrderProductIds) : null
          });
        }

        const { data: rawData, error } = await rpcPromise;

        if (error) throw error;

        if (rawData) {
          const standardizedData = rawData.map(product => ({
            ...product,
            db_id: product.id,
            item_name: product.product_name 
          }));
          
          setSpecialsProducts(standardizedData);
          addDynamicProducts(standardizedData);
        } else {
          setSpecialsProducts([]);
        }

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
      activeSpecialsCategoryId // ✅ ADD this dependency to trigger the fetch on category change
    ]);

  useEffect(() => {
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=0&store=${shopVendor}`).then(res => res.json()).then(data => {
      setDepartments([{ id: SPECIALS_DEPARTMENT_ID, name: "✨ All Specials", level: 0, parent_id: null }, ...(data || [])]);
    });
  }, [shopVendor]);

  useEffect(() => {
    if (selectedDepartmentId === null || selectedDepartmentId === SPECIALS_DEPARTMENT_ID) { setCategories([]); return; }
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`).then(res => res.json()).then(data => setCategories(data || []));
  }, [selectedDepartmentId, shopVendor]);

  useEffect(() => {
    if (selectedCategoryId === null) { setSubCategories([]); return; }
    fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/categories?parent_id=${selectedCategoryId}&store=${shopVendor}`).then(res => res.json()).then(data => setSubCategories(data || []));
  }, [selectedCategoryId, shopVendor]);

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

    const fetchProducts = async () => {
      setIsShopLoading(true);
      setShopProducts([]); // <-- ✅ ADD THIS LINE to fix the flashing/stale data issue

      const limit = 20;

      // This logic for the special 'past orders' filter remains the same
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
            .select('id, product_id, product_name, price, was_price, save_amount, image_url, store, availability, canonical_department')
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

      // This is the main fetch logic that was causing the error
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

      fetch(url, { headers })
        .then(res => {
            if (!res.ok) {
                throw new Error(`Request to ${res.url} failed with status ${res.status}`);
            }
            return res.json();
        })
        .then(data => {
          const results = (data.results || []).filter((p: any) => (p.price ?? 0) > 0 && !String(p.availability).toLowerCase().includes('unavailable'));
          setShopProducts(results);
          handleShopProductsUpdate(results.map((p: any) => ({ ...p, vendor: shopVendor })), shopVendor);
          setShopTotalPages(Math.ceil((data.total_count || 0) / limit));
        })
        .catch(err => setError(err.message))
        .finally(() => setIsShopLoading(false));
    };

    fetchProducts();
  }, [viewMode, shopVendor, shopCurrentPage, activeShopCategoryId, shopSearchQuery, selectedDepartmentId, specialsSubFilter, pastOrderProductIds, loadingPastOrders, session, handleShopProductsUpdate]);
  
  useEffect(() => {
    if (viewMode === 'compare' && itemsForComparison.length > 0) {
      setLoadingAlternatives(true);
      setComparisonError(null);
      const fetchAlternatives = async () => {
        try {
          // Make sure your Supabase anon key is available here
          // This is often done via environment variables
          const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

          const itemsForApi = itemsForComparison.map(item => ({
            id: item.id,
            name: item.item_name,
            woolworths_product_id: item.woolworths_product_id,
            coles_product_id: item.coles_product_id,
          }));

          const response = await fetch(`https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/find_alternatives`, {
              method: 'POST',
              headers: { 
                'Content-Type': 'application/json',
                // FIX: Add the missing Authorization header
                'Authorization': `Bearer ${supabaseAnonKey}`,
              },
              body: JSON.stringify({
                items: itemsForApi, 
                storeFilter: comparisonStoreFilter
              }),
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

// ✅ FIX: Replaced the entire function to fix the RPC call and add items to cart context.
const handleQuantityChange = useCallback(
  (db_id: number, delta: number, price: number, wasPrice?: number) => {
    // This correctly calls the working function from your CartContext to update quantities.
    cartContextHandleQuantityChange(db_id, delta, price, wasPrice);

    // This logic runs when you add a new item on the 'specials' page to find related items.
    if (viewMode === 'specials' && delta > 0 && db_id !== lastViewedProductId) {
      // Set the ID to prevent re-fetching for the same item repeatedly
      setLastViewedProductId(db_id);
      
      const fetchRelated = async () => {
        try {
          // The error message indicated the function call was wrong.
          // This ensures both required parameters are correctly passed to the RPC.
          const { data, error } = await supabase.rpc('get_related_specials', {
            product_id_input: db_id,
            store_vendor_input: specialsStore
          });

          if (error) {
            // Throw the error to be caught by the catch block below.
            throw error;
          }
          
          const relatedProductsData = data || [];
          // This state is for the RelatedSpecials component, which expects ShopProduct[]
          setRelatedSpecials(relatedProductsData);

          // This is the crucial second part of the fix:
          // Add the newly fetched products to the global cart context so they become "addable".
          if (relatedProductsData.length > 0) {
            addDynamicProducts(relatedProductsData);
          }

        } catch (error: any) {
          console.error("Error fetching related specials:", error);
          setRelatedSpecials([]); // Clear old results on error
        }
      };

      fetchRelated();
    }
  },
  [
    cartContextHandleQuantityChange,
    viewMode,
    lastViewedProductId,
    specialsStore,
    addDynamicProducts, // add dependency
  ]
);

  const handleSpecialsCategoryChange = useCallback((level: number, id: number | null) => {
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
    setShopSearchQuery("");
    if (level === 0) setSelectedDepartmentId(id);
    else if (level === 1) setSelectedCategoryId(id);
    else if (level === 2) setSelectedSubCategoryId(id);
  }, []);

  const handleSearchSubmit = useCallback((query: string) => {
    setShopSearchQuery(query);
    setSelectedDepartmentId(null);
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
    .filter((item): item is GroceryItem => !!item?.id && (item.price ?? 0) > 0 && !String((item as any).availability).toLowerCase().includes('unavailable'));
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

  const useFlattenAndDedupe = (sourceData: GroceriesData) => useMemo(() => {
    const allItems = Object.values(sourceData ?? {})
      .flat()
      .filter((item): item is GroceryItem => !!item?.id && (item.price ?? 0) > 0 && !(item as any).availability?.toLowerCase()?.includes('unavailable'));
    const uniqueItems = new Map<string, GroceryItem>();
    for (const item of allItems) {
      const key = normalizeName(item.item_name);
      if (!key) continue;
      const existing = uniqueItems.has(key) ? uniqueItems.get(key)! : {};
      uniqueItems.set(key, {
        ...existing,
        ...item,
        was_price: item.was_price !== undefined ? item.was_price : existing.was_price,
        save_amount: item.save_amount !== undefined ? item.save_amount : existing.save_amount,
      });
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
    const predictedSavings = 0; 

    return {
      totalItems,
      totalPrice,
      predictedSavings,
      currentSessionSavings: currentSessionSavings, 
      totalLifetimeSavings: totalLifetimeSavings,   
    };
  }, [selectedItems, currentSessionSavings, totalLifetimeSavings]);


  const renderPredictedView = () => {
    if (showUploadPrompt) {
        return <InvoiceUploadPrompt theme={theme} />;
    }
    if (isLoadingGroceries) {
        return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
    }
    // ✅ FIX: Enhanced empty state message (already applied in previous fix)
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
                        {items.map((item) => {
                            return (
                                <ShopProductCard
                                    key={item.id}
                                    {...item}
                                    id={item.id}
                                    price={item.price || 0}
                                    product_name={item.item_name}
                                    onQuantityChange={handleQuantityChange}
                                    selectedQuantity={selectedItems[item.id]?.quantity || 0}
                                    theme={theme}
                                    woolworths={!!item.woolworths_product_id}
                                    coles={!!item.coles_product_id}
                                    was_price={item.was_price}
                                    save_amount={item.save_amount}
                                    predicted_quantity={isPastOrdersView ? undefined : Math.ceil(Number(item.predicted_quantity) || 0)}
                                />
                            );
                        })}
                    </motion.div>
                </div>
            ))}
        </div>
    );
};

  const renderShopView = () => (
    <ShopProductsSection
      products={shopProducts}
      isLoading={isShopLoading}
      theme={theme}
      selectedItems={selectedItems}
      onQuantityChange={handleQuantityChange} 
      currentPage={shopCurrentPage}
      totalPages={shopTotalPages}
      onPageChange={setShopCurrentPage}
    />
  );

    const renderSpecialsView = () => (
    <ShopProductsSection
      products={specialsProducts}
      isLoading={isSpecialsLoading}
      theme={theme}
      selectedItems={selectedItems}
      onQuantityChange={handleQuantityChange}
      currentPage={1} // For simplicity, we'll start with no pagination on this tab
      totalPages={1}
      onPageChange={() => {}}
    />
  );

  const renderPriceComparisonView = () => {
    if (loadingAlternatives) return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
    if (comparisonError) return <div className="text-red-500 text-center py-8">Error finding alternatives: {comparisonError}</div>;
    // ✅ FIX: Enhanced empty state message (already applied in previous fix)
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
    return (<GlobalPriceComparisonView
      items={itemsForComparison}
      comparisonVariants={comparisonVariants}
      selectedItems={selectedItems}
      onBack={() => setViewMode("predicted")}
      theme={theme}
      storeFilter={comparisonStoreFilter}
      onUpdateCart={handleUpdateCart} 
    />);
  };

  if (sessionLoading || isSetupLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }
  
  if (!onboardingComplete) { 
      return <SmartSetupSteps />;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      {/* --- NEW: Add the GuidedTour component here --- */}
      <GuidedTour 
        steps={smartGroceriesTourSteps}
        isOpen={showGroceriesTour}
        onClose={handleTourComplete}
        onComplete={handleTourComplete}
      />

      <NavBar theme={theme} toggleTheme={() => setTheme(t => t === 'light' ? 'dark' : 'light')} />
      <div className="flex h-[calc(100vh-4rem)] pt-16">
        <div className="hidden lg:block">
        <Sidebar theme={theme} userName={"User"} stats={sidebarStats} /></div> 
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-7xl mx-auto">
            <>
               <div id="enhanced-controls-section">
                 <EnhancedControls
                  viewMode={viewMode} setViewMode={setViewMode} theme={theme}
                  filteredCategory={filteredCategory} setFilteredCategory={setFilteredCategory}
                  predictedCategories={allAvailableCategories}
                  handleSelectAll={() => {}} handleSelectNone={() => setSelectedItems({})}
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
                  />
               </div>
              <div id="main-content-area" className="mt-6">
                {viewMode === 'predicted' && renderPredictedView()}
                {viewMode === 'shop' && renderShopView()}
                {viewMode === 'specials' && renderSpecialsView()}
                {viewMode === 'compare' && renderPriceComparisonView()}
                {viewMode === 'specials' && (
                  <RelatedSpecials
                    products={relatedSpecials}
                    selectedItems={selectedItems}
                    onQuantityChange={handleQuantityChange}
                    theme={theme}
                  />
                )}
              </div>
              
            </>
            {error && <div className="text-red-500 text-center">Error: {error}</div>}
          </div>
        </main>
      </div>
      <ChatWindow isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} handleChatSubmit={()=>{}} chatInput={""} setChatInput={()=>{}} chatResponse={""} chatLoading={false} />
    </div>
  );
}
