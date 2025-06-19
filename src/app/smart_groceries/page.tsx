// page.tsx
"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Loader } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
// Import Components
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import ChatWindow from "@/components/ChatWindow";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import EnhancedControls, { AppViewMode } from "../components/EnhancedControls";
import ShopProductsSection, { Vendor, ApiCategory } from './ShopProductsSection';
import GlobalPriceComparisonView, { CatalogEntry } from "./GlobalPriceComparisonView";
import ShopProductCard from '../components/ShopProductCard';

// --- CONSTANTS ---
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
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
  const [totalInvoices, setTotalInvoices] = useState(0);

  // "My Lists" (Predicted) View State
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(true);
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [filteredCategory, setFilteredCategory] = useState("Next Shop Prediction");

  // "Shop Online" View State
  const [isShopLoading, setIsShopLoading] = useState(false);
  const [shopProducts, setShopProducts] = useState<any[]>([]);
  const [shopVendor, setShopVendor] = useState<Vendor>('woolworths');
  const [shopVendorInitialized, setShopVendorInitialized] = useState(false);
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

  // "Price Comparison" View State
  const [itemsForComparison, setItemsForComparison] = useState<GroceryItem[]>([]);
  const [comparisonVariants, setComparisonVariants] = useState<Record<number, CatalogEntry[]>>({});
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [comparisonStoreFilter, setComparisonStoreFilter] = useState<'all' | 'woolworths' | 'coles'>('all');

  // --- DERIVED STATE ---
  const effectiveCompleteSetup = extensionInstalled && onboardingComplete && invoicesUploaded > 0;

  // --- DATA FETCHING & LOGIC ---

  // Effect for initial setup status
  useEffect(() => {
    if (!userId) return;
    setIsSetupLoading(true);
    Promise.all([
      new Promise<boolean>(resolve => {
        function onMsg(e: MessageEvent) { if (e.data?.action === 'extensionLoaded') { window.removeEventListener('message', onMsg); resolve(true); } }
        window.addEventListener('message', onMsg);
        window.postMessage({ action: 'pingExtension' }, '*');
        setTimeout(() => { window.removeEventListener('message', onMsg); resolve(false); }, 500);
      }),
      supabase.from('users').select('onboarding_complete').eq('user_id', userId).maybeSingle(),
      supabase.from('invoices').select('id', { head: true, count: 'exact' }).eq('user_id', userId),
    ]).then(([extInstalled, { data: prefsData }, { count: invCount }]) => {
      setExtensionInstalled(extInstalled);
      setOnboardingComplete(!!prefsData?.onboarding_complete);
      setInvoicesUploaded(invCount ?? 0);
      setTotalInvoices(invCount ?? 0);
    }).catch(err => {
      console.error("Error bootstrapping setup:", err);
      setError("Could not verify your setup status.");
    }).finally(() => {
      setIsSetupLoading(false);
    });
  }, [userId]);

  // Effect to fetch "My Lists" data
  useEffect(() => {
    if (!userId) return;
    setIsLoadingGroceries(true);
    setError(null);
    fetch(`${API_URL}/login`, {
        method: "POST",
        credentials: "include",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
    })
    .then(loginRes => {
        if (!loginRes.ok) throw new Error('Backend login failed, could not authenticate.');
        return Promise.all([
            fetch(`${API_URL}/get_predicted_groceries`, { credentials: "include" }),
            fetch(`${API_URL}/get_ordered_groceries`, { credentials: "include" }),
        ]);
    })
    .then(async ([predRes, ordRes]) => {
        if (!predRes.ok || !ordRes.ok) throw new Error('Failed to fetch grocery lists.');
        const { predicted_groceries } = await predRes.json();
        const { ordered_groceries } = await ordRes.json();
        setGroceries(predicted_groceries || {});
        setOrderedGroceries(ordered_groceries || {});
    })
    .catch(e => setError(e.message))
    .finally(() => setIsLoadingGroceries(false));
  }, [userId]);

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
            .select('id, product_id, product_name, price, was_price, save_amount, image_url, store, availability, category_path')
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
            category_path:
              p.category_path ??
              (p as any).category ??
              (p as any).sap_department ??
              (p as any).department ??
              (p as any).categoryName ??
              undefined,
            availability: p.availability ?? null,
            woolworths_product_id: p.store === 'woolworths' ? p.product_id : undefined,
            coles_product_id: p.store === 'coles' ? p.product_id : undefined,
          }))
          .filter(p => (p.price ?? 0) > 0 &&
            !String(p.availability).toLowerCase().includes('unavailable') &&
            (p.was_price ?? 0) > (p.price ?? 0));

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
          const results = (data.results || [])
            .map((p: any) => ({
              ...p,
              category_path:
                p.category_path ??
                p.category ??
                p.sap_department ??
                p.department ??
                p.categoryName,
            }))
            .filter((p: any) => {
              const baseValid = (p.price ?? 0) > 0 && !String(p.availability).toLowerCase().includes('unavailable');
              const specialsCheck = selectedDepartmentId === SPECIALS_DEPARTMENT_ID ? ((p.was_price ?? 0) > (p.price ?? 0)) : true;
              return baseValid && specialsCheck;
            });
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
  useEffect(() => { setPredictedItemsInContext(predictedItemsFlat) }, [predictedItemsFlat, setPredictedItemsInContext]);
  useEffect(() => { setOrderedItemsInContext(orderedItemsFlat) }, [orderedItemsFlat, setOrderedItemsInContext]);

  // Determine default shop vendor based on user's typical purchases
  useEffect(() => {
    if (viewMode !== 'shop') return;

    if (shopVendorInitialized) return;

    if (predictedItemsFlat.length + orderedItemsFlat.length === 0) return;

    const countItems = (items: GroceryItem[]) =>
      items.reduce(
        (acc, itm) => {
          if (itm.woolworths_product_id) acc.woolworths++;
          if (itm.coles_product_id) acc.coles++;
          return acc;
        },
        { woolworths: 0, coles: 0 }
      );

    const orderedCounts = countItems(orderedItemsFlat);
    const predictedCounts = countItems(predictedItemsFlat);

    let totalWoolies = orderedCounts.woolworths;
    let totalColes = orderedCounts.coles;
    if (totalWoolies === 0 && totalColes === 0) {
      totalWoolies = predictedCounts.woolworths;
      totalColes = predictedCounts.coles;
    } else {
      totalWoolies += predictedCounts.woolworths;
      totalColes += predictedCounts.coles;
    }

    if (totalColes > totalWoolies) setShopVendor('coles');
    else setShopVendor('woolworths');

    setShopVendorInitialized(true);
  }, [viewMode, shopVendorInitialized, predictedItemsFlat, orderedItemsFlat]);

  const isPastOrdersView = viewMode === 'predicted' && filteredCategory === 'All Past Orders';

  const filteredPredictedItems = useMemo(() => {
    if (viewMode !== 'predicted') return [];

    const sourceData = filteredCategory === 'All Past Orders' ? orderedGroceries : groceries;
    let itemsToDisplay = Object.values(sourceData).flat().filter(Boolean);

    if (filteredCategory !== 'Next Shop Prediction' && filteredCategory !== 'All Past Orders') {
        itemsToDisplay = sourceData[filteredCategory] || [];
    }

    if (predictedVendorFilter !== 'all') {
      itemsToDisplay = itemsToDisplay.filter(i => predictedVendorFilter === 'woolworths' ? !!i.woolworths_product_id : !!i.coles_product_id);
    }
// page.tsx: around line 454
    itemsToDisplay = itemsToDisplay.filter(i => (i.price ?? 0) > 0 && !String((i as any).availability).toLowerCase().includes('unavailable'));    
    return itemsToDisplay;
  }, [viewMode, filteredCategory, predictedVendorFilter, groceries, orderedGroceries]);

  const allAvailableCategories = useMemo(() => {
      const cats = new Set<string>(["Next Shop Prediction", "All Past Orders"]);
      Object.keys(groceries).forEach(cat => cats.add(cat));
      Object.keys(orderedGroceries).forEach(cat => cats.add(cat));
      return Array.from(cats).filter(Boolean).sort();
  }, [groceries, orderedGroceries]);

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
    if (isLoadingGroceries)
      return (
        <div className="flex justify-center py-8">
          <Loader size={48} className="animate-spin text-emerald-500" />
        </div>
      );
    if (filteredPredictedItems.length === 0)
      return (
        <div className="text-center py-16 text-gray-500">
          No items match your filters.
        </div>
      );

    const categoryImageMap: Record<string, string> = {
      'fruit & veg': '/images/fruit_and_veg.png',
      'fruit/veg': '/images/fruit_and_veg.png',
      bakery: '/images/bakery.png',
      'dairy/eggs/fridge': '/images/dairy_eggs_fridge.png',
      'deli & chilled meats': '/images/deli_chilled_meals.png',
      'international / dietary': '/images/international_foods.png',
      'international foods': '/images/international_foods.png',
      'health & wellness': '/images/health_wellness.png',
      'health/beauty': '/images/health_wellness.png',
      drinks: '/images/drinks.png',
      'poultry, meat & seafood': '/images/poultry_meat_seafood.png',
      'lunch box': '/images/lunch_box.png',
      pantry: '/images/pantry.png',
      freezer: '/images/freezer.png',
      frozen: '/images/freezer.png',
      'snacks & confectionery': '/images/snacks_confectionary.png',
      'Specials': '/images/specials.png',
      'pets': '/images/pets.jpg',
      'beer, wine & spirits': '/images/alc.jpg',
    };
    const defaultCategoryImage = '/images/default_category.png';

    return (
      <div className="space-y-6">
        {groupedPredictedItems.map(([cat, items]) => {
          const categoryKey = cat.toLowerCase().replace(/_/g, ' ');
          const imageUrl = categoryImageMap[categoryKey] || defaultCategoryImage;
          return (
            <div key={cat} className="flex items-start gap-4">
              <div className="relative w-40 h-40 shrink-0 rounded-xl overflow-hidden shadow-md bg-gray-900">
                <Image
                  src={imageUrl}
                  alt={cat}
                  fill
                  sizes="20vw"
                  style={{ objectFit: 'cover' }}
                  className="absolute inset-0 z-0 transition-transform duration-300 ease-in-out"
                />
                <div className="relative z-10 flex items-center justify-center w-full h-full bg-black/40">
                  <h2 className="text-xl font-bold text-white capitalize drop-shadow-lg text-center">
                    {cat.replace(/_/g, ' ')}
                  </h2>
                </div>
              </div>
              <motion.div
                layout
                className="flex-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3"
              >
                {items.map((item) => (
                  <ShopProductCard
                    key={item.id}
                    {...item}
                    price={item.price || 0}
                    product_name={item.item_name}
                    onQuantityChange={handleQuantityChange}
                    selectedQuantity={selectedItems[item.id]?.quantity || 0}
                    theme={theme}
                    woolworths={!!item.woolworths_product_id}
                    coles={!!item.coles_product_id}
                    predicted_quantity={
                      isPastOrdersView
                        ? undefined
                        : Math.ceil(Number(item.predicted_quantity) || 0)
                    }
                  />
                ))}
              </motion.div>
            </div>
          );
        })}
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

  // --- MAIN RETURN STATEMENT ---
  if (sessionLoading || isSetupLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={() => setTheme(t => t === 'light' ? 'dark' : 'light')} />
      <div className="flex h-[calc(100vh-4rem)] pt-16">
        <Sidebar theme={theme} userName={"User"} stats={{ totalItems: 0, totalPrice: 0, predictedSavings: 0 }} />
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-7xl mx-auto">
            {effectiveCompleteSetup ? (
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
            ) : (
                <SmartSetupSteps
                    extensionInstalled={extensionInstalled} onboardingComplete={onboardingComplete}
                    invoicesUploaded={invoicesUploaded > 0} totalInvoices={totalInvoices}
                    onUploadClick={()=>{}} onGuideClick={()=>{}} onRefresh={()=>{}}
                />
            )}
            {error && <div className="text-red-500 text-center">Error: {error}</div>}
          </div>
        </main>
      </div>
      <ChatWindow isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} handleChatSubmit={()=>{}} chatInput={""} setChatInput={()=>{}} chatResponse={""} chatLoading={false} />
    </div>
  );
}