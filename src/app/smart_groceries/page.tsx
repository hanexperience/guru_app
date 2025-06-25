// smart_groceries/page.tsx
"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Loader } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';

// --- 1. IMPORT THE HOOKS ---
import { useIsMobileApp } from "@/hooks/useIsMobileApp";

// Import Components
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import ChatWindow from "@/components/ChatWindow";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import EnhancedControls, { AppViewMode } from "../components/EnhancedControls";
import ShopProductsSection, { Vendor, ApiCategory } from './ShopProductsSection';
import GlobalPriceComparisonView, { CatalogEntry } from "./GlobalPriceComparisonView";
import ShopProductCard from '../components/ShopProductCard';
import { API_URL } from '@/lib/config'; 
import { InvoiceUploadPrompt } from '../components/InvoiceUploadPrompt'; // The new prompt component


const SPECIALS_DEPARTMENT_ID = -1;

// --- TYPE DEFINITIONS ---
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
    handleShopProductsUpdate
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
    console.log("Invoices Uploaded State:", invoicesUploaded);
  const [totalInvoices, setTotalInvoices] = useState(0);

  // "My Lists" (Predicted) View State
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(false); // Default to false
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
  const [specialsSubFilter, setSpecialsSubFilter] = useState<string>("on_my_past_orders");
  const [pastOrderProductIds, setPastOrderProductIds] = useState<Set<string>>(new Set());
  const [loadingPastOrders, setLoadingPastOrders] = useState(false);
  const [showUploadPrompt, setShowUploadPrompt] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);

  // "Price Comparison" View State
  const [itemsForComparison, setItemsForComparison] = useState<GroceryItem[]>([]);
  const [comparisonVariants, setComparisonVariants] = useState<Record<number, CatalogEntry[]>>({});
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [comparisonStoreFilter, setComparisonStoreFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  // --- DERIVED STATE ---
  // On mobile, extensionInstalled will be true, so this check works automatically.
  const effectiveCompleteSetup = extensionInstalled && onboardingComplete && invoicesUploaded > 0;
  console.log("Is Setup Effectively Complete?", effectiveCompleteSetup);

  // --- DATA FETCHING & LOGIC ---

 useEffect(() => {
    if (!userId) return;
    setIsSetupLoading(true);
    Promise.all([
      supabase.from('users').select('onboarding_complete').eq('user_id', userId).maybeSingle(),
      supabase.from('invoices').select('id', { head: true, count: 'exact' }).eq('user_id', userId),
    ]).then(([prefsData, invCountData]) => {
      setOnboardingComplete(!!prefsData.data?.onboarding_complete);
      console.log("Supabase invoice response:", invCountData);
      setInvoicesUploaded(invCountData.count ?? 0);
    }).catch(err => console.error("Error checking setup:", err))
      .finally(() => setIsSetupLoading(false));
  }, [userId]);


  // Effect to fetch "My Lists" data
  useEffect(() => {
    // 1. CACHING: If data already exists, don't re-fetch.
    if (Object.keys(groceries).length > 0 && Object.keys(orderedGroceries).length > 0) {
        setIsLoadingGroceries(false);
        return;
    }

    // Only run if setup is complete.
    if (!userId || !effectiveCompleteSetup) {
      setIsLoadingGroceries(false);
      // If setup is complete but there are no invoices, show the prompt directly.
      if (onboardingComplete && invoicesUploaded === 0) {
          setShowUploadPrompt(true);
      }
      return;
    }

    setIsLoadingGroceries(true);
    setShowUploadPrompt(false);
    
    
  const fetchWithRetry = async (url: string, token: string | null, retries = 2, delay = 1000) => {
    for (let i = 0; i <= retries; i++) {
      try {
        const headers: HeadersInit = { 'Content-Type': 'application/json' };
        // Add the Authorization header if the token exists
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
      const loginRes = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      });

      if (!loginRes.ok) throw new Error('Backend login failed.');

      // MODIFICATION 2: Store the token from the login response
      const { token } = await loginRes.json();
      setAuthToken(token); // Store the token in state

      // MODIFICATION 3: Pass the token to the subsequent API calls
      const [predictedData, orderedData] = await Promise.all([
        fetchWithRetry(`${API_URL}/get_predicted_groceries`, token),
        fetchWithRetry(`${API_URL}/get_ordered_groceries`, token)
      ]);

      setGroceries(predictedData?.predicted_groceries || {});
      setOrderedGroceries(orderedData?.ordered_groceries || {});
    } catch (e: any) {
        console.error("All fetch retries failed:", e.message);
        setShowUploadPrompt(true);
    } finally {
      setIsLoadingGroceries(false);
    }
  };

    fetchAllGroceries();
  }, [userId, effectiveCompleteSetup, onboardingComplete, invoicesUploaded, groceries, orderedGroceries]); // Dependencies prevent re-fetch if data exists


  useEffect(() => {
    // 1. Define the function to handle the "pong" from the extension
    const handleExtensionResponse = (event: MessageEvent) => {
      // We only accept messages from the window, and only interested in "extensionLoaded"
      if (event.source === window && event.data?.action === "extensionLoaded") {
        console.log("✅ Extension handshake successful!");
        setExtensionInstalled(true);
        // Once we get our confirmation, we can stop listening.
        window.removeEventListener("message", handleExtensionResponse);
      }
    };

    // 2. Add the event listener to catch the response
    window.addEventListener("message", handleExtensionResponse);

    // 3. Send the initial "ping" to the content script
    console.log("Pinging extension...");
    window.postMessage({ action: "pingExtension" }, "*");

    // 4. Cleanup: Remove the listener if the component unmounts
    // This is important to prevent memory leaks.
    return () => {
      window.removeEventListener("message", handleExtensionResponse);
    };
  }, []); // The empty [] array ensures this hook runs only once.

  // Effect to fetch shop categories
  useEffect(() => {
    fetch(`${API_URL}/api/categories?level=0&store=${shopVendor}`).then(res => res.json()).then(data => {
      setDepartments([{ id: SPECIALS_DEPARTMENT_ID, name: "✨ All Specials", level: 0, parent_id: null }, ...(data || [])]);
    });
  }, [shopVendor]);

  useEffect(() => {
    if (selectedDepartmentId === null || selectedDepartmentId === SPECIALS_DEPARTMENT_ID) { setCategories([]); return; }
    fetch(`${API_URL}/api/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`).then(res => res.json()).then(data => setCategories(data || []));
  }, [selectedDepartmentId, shopVendor]);

  useEffect(() => {
    if (selectedCategoryId === null) { setSubCategories([]); return; }
    fetch(`${API_URL}/api/categories?parent_id=${selectedCategoryId}&store=${shopVendor}`).then(res => res.json()).then(data => setSubCategories(data || []));
  }, [selectedCategoryId, shopVendor]);

  // Effect to determine active category for fetching shop products
  useEffect(() => {
    let activeId = null;
    if (selectedDepartmentId !== SPECIALS_DEPARTMENT_ID) {
      activeId = selectedSubCategoryId ?? selectedCategoryId ?? selectedDepartmentId;
    }
    setActiveShopCategoryId(activeId);
    setShopCurrentPage(1);
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

  // Effect to fetch past order product IDs for specials filter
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

  // Main effect to fetch shop products based on all filters
  useEffect(() => {
    if (viewMode !== 'shop') return;
    if (specialsSubFilter === 'on_my_past_orders' && loadingPastOrders) return;

    const fetchProducts = async () => {
      setIsShopLoading(true);
      const limit = 20;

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
            .select('id, product_id, product_name, price, was_price, save_amount, image_url, store, availability')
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

      fetch(url)
        .then(res => res.json())
        .then(data => {
          const results = (data.results || []).filter((p: any) => (p.price ?? 0) > 0 && !String(p.availability).toLowerCase().includes('unavailable'));
          setShopProducts(results);
          // Update cart context so SideCart has item details
          handleShopProductsUpdate(results.map((p: any) => ({ ...p, vendor: shopVendor })), shopVendor);
          setShopTotalPages(Math.ceil((data.total_count || 0) / limit));
        })
        .catch(err => setError(err.message))
        .finally(() => setIsShopLoading(false));
    };

    fetchProducts();
  }, [viewMode, shopVendor, shopCurrentPage, activeShopCategoryId, shopSearchQuery, selectedDepartmentId, specialsSubFilter, pastOrderProductIds, loadingPastOrders]);

  // Effect for category-based comparison
  useEffect(() => {
    if (viewMode === 'compare' && itemsForComparison.length > 0) {
      setLoadingAlternatives(true);
      setComparisonError(null);
      const fetchAlternatives = async () => {
        try {
          // Pass a richer object to the API, not just the ID.
          const itemsForApi = itemsForComparison.map(item => ({
            id: item.id,
            name: item.item_name,
            woolworths_product_id: item.woolworths_product_id,
            coles_product_id: item.coles_product_id,
          }));

          const response = await fetch(`${API_URL}/api/find_alternatives`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                items: itemsForApi, // Send the enriched items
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
  

  // --- HANDLERS ---
  const handleQuantityChange = useCallback((id: number, delta: number, price: number) => {
    setSelectedItems(prev => {
        const currentQuantity = prev[id]?.quantity || 0;
        const newQuantity = Math.max(0, currentQuantity + delta);
        if (newQuantity === 0) {
            const { [id]: _, ...rest } = prev;
            return rest;
        }
        return { ...prev, [id]: { quantity: newQuantity, price } };
    });
  }, [setSelectedItems]);
  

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
    newItem: CatalogEntry
  ) => {
    setSelectedItems(prev => {
      const quantity = prev[currentlySelectedId]?.quantity || 1;
      const newState = { ...prev };
      delete newState[currentlySelectedId];
      newState[newItem.id] = { quantity, price: newItem.price };
      return newState;
    });
  };

  // --- MEMOIZED VALUES & CONTEXT UPDATES ---
  const useFlattenAndDedupe = (sourceData: GroceriesData) => useMemo(() => {
    const allItems = Object.values(sourceData ?? {})
      .flat()
      .filter((item): item is GroceryItem => !!item?.id && (item.price ?? 0) > 0 && !(item as any).availability?.toLowerCase()?.includes('unavailable'));
    const uniqueItems = new Map<string, GroceryItem>();
    for (const item of allItems) {
      const key = normalizeName(item.item_name);
      if (!key) continue;
      if (!uniqueItems.has(key)) uniqueItems.set(key, { ...item });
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
    
    // Choose the correct data source based on the filter
    const currentData = isPastOrdersView ? orderedGroceries : groceries;

    // Start with all items if "Next Shop Prediction" or "All Past Orders" is selected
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
      // Don't add keys from orderedGroceries as they are not "predicted" categories.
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

  // --- RENDER FUNCTIONS ---
  const renderPredictedView = () => {
    if (showUploadPrompt) {
        return <InvoiceUploadPrompt theme={theme} />;
    }
    if (isLoadingGroceries) {
        return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
    }
    if (groupedPredictedItems.length === 0) {
        return <div className="text-center py-16 text-gray-500">No items found. Try adjusting your filters.</div>;
    }


    return (
      <div className="space-y-6">
        {groupedPredictedItems.map(([cat, items]) => (
            <div key={cat} className="mb-8">
              <h2 className="text-2xl font-bold capitalize mb-4">{cat.replace(/_/g, ' ')}</h2>
              <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                {items.map((item) => (
                  <ShopProductCard
                    key={`${item.id}-${item.item_name}`}
                    {...item}
                    price={item.price || 0}
                    product_name={item.item_name}
                    onQuantityChange={handleQuantityChange}
                    selectedQuantity={selectedItems[item.id]?.quantity || 0}
                    theme={theme}
                    woolworths={!!item.woolworths_product_id}
                    coles={!!item.coles_product_id}
                    predicted_quantity={isPastOrdersView ? undefined : Math.ceil(Number(item.predicted_quantity) || 0)}
                  />
                ))}
              </motion.div>
            </div>
        ))}
      </div>
    );
  };

  const renderShopView = () => ( <ShopProductsSection products={shopProducts} isLoading={isShopLoading} theme={theme} selectedItems={selectedItems} onQuantityChange={handleQuantityChange} currentPage={shopCurrentPage} totalPages={shopTotalPages} onPageChange={setShopCurrentPage} /> );

  const renderPriceComparisonView = () => {
    if (loadingAlternatives) return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
    if (comparisonError) return <div className="text-red-500 text-center py-8">Error finding alternatives: {comparisonError}</div>;
    if (itemsForComparison.length === 0) return <div className="text-center py-16 text-gray-500">Add items to your cart to see price comparisons.</div>;
    return (<GlobalPriceComparisonView items={itemsForComparison} comparisonVariants={comparisonVariants} selectedItems={selectedItems} onBack={() => setViewMode("predicted")} theme={theme} storeFilter={comparisonStoreFilter} onUpdateCart={handleUpdateCart} />);
  };

  if (sessionLoading || isSetupLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }
  
  if (!onboardingComplete) { // Redirect to onboarding if not complete
      // router.push('/grocery-onboarding'); // This can cause render loops, better to show setup steps
      return <SmartSetupSteps /* pass necessary props */ />;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={() => setTheme(t => t === 'light' ? 'dark' : 'light')} />
      <div className="flex h-[calc(100vh-4rem)] pt-16">
        <div className="hidden lg:block">
        <Sidebar theme={theme} userName={"User"} stats={{ totalItems: 0, totalPrice: 0, predictedSavings: 0 }} /></div>
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-7xl mx-auto">
            <>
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
              comparisonStoreFilter={comparisonStoreFilter}
              setComparisonStoreFilter={setComparisonStoreFilter}
              onNavigateToCompare={handleNavigateToCompareView}
              specialsSubFilter={specialsSubFilter}
              onSpecialsSubFilterChange={setSpecialsSubFilter}
              pastOrderProductIds={pastOrderProductIds}
              loadingPastOrders={loadingPastOrders}
              userId={userId}
              />
              {viewMode === 'predicted' && renderPredictedView()}
              {viewMode === 'shop' && renderShopView()}
              {viewMode === 'compare' && renderPriceComparisonView()}
            </>
            {error && <div className="text-red-500 text-center">Error: {error}</div>}
          </div>
        </main>
      </div>
      <ChatWindow isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} handleChatSubmit={()=>{}} chatInput={""} setChatInput={()=>{}} chatResponse={""} chatLoading={false} />
    </div>
  );
}