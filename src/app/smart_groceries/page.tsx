"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { MessageCircle, Loader } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
// Import Components
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import SideCart from "./SideCart";
import ChatWindow from "@/components/ChatWindow";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
// Import AppViewMode from EnhancedControls, as it now defines the overall view modes
import EnhancedControls, { AppViewMode } from "../components/EnhancedControls";
import ShopProductsSection, { Vendor, ShopProduct, ApiCategory } from './ShopProductsSection';
// Import CatalogEntry for the new catalog state
import GlobalPriceComparisonView, { CatalogEntry } from "./GlobalPriceComparisonView";
import ShopProductCard from '../components/ShopProductCard';
import Fuse from "fuse.js";

// --- CONSTANTS ---
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
const SPECIALS_DEPARTMENT_ID = -1;

export type VendorPrice = {
  price: number;
  source: "woolworths" | "coles";
};

// --- TYPE DEFINITIONS ---
export type GroceryItem = {
  id: number;
  item_name: string;
  price: number; // This will now hold the most current price based on the source
  prices: {       // The new field with detailed prices
    woolworths: VendorPrice[];
    coles: VendorPrice[];
  };
  predicted_quantity?: number;
  estimated_next_purchase?: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
  vendor?: "woolworths" | "coles"; // Add this line
  category: string;
  image_url?: string;
};

export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

const normalizeName = (name: string | null | undefined): string => {
  if (!name) return "";
  return name
    .toLowerCase()
    .replace(/['"’.,&-/]/g, "") // Removes ' " ’ . , & - /
    .replace(/\s\s+/g, ' ')     // Replaces multiple spaces with a single one
    .trim();
};

// =================================================================================
// --- MAIN PAGE COMPONENT ---
// =================================================================================
export default function SmartGroceries() {
  // --- SESSION & CORE HOOKS ---
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const { selectedItems, setSelectedItems, vendorFilter: cartVendorFilter, setVendorFilter: setCartVendorFilter, sendToStore, sendToBoth, handleShopProductsUpdate: contextHandleUpdate, setPredictedItemsInContext, setOrderedItemsInContext, addDynamicProducts, allProductsForCart } = useCart();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // --- STATE MANAGEMENT ---

  // 1. View Controller State (updated to AppViewMode)
  const [viewMode, setViewMode] = useState<AppViewMode>("predicted");

  // 2. General App State
  const [error, setError] = useState<string | null>(null);
  const [isSetupLoading, setIsSetupLoading] = useState(true); // Manages setup check loading
  const [showCart, setShowCart] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // 3. Setup Status State
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [invoicesUploaded, setInvoicesUploaded] = useState(0); // Changed to number
  const [totalInvoices, setTotalInvoices] = useState(0);

  // 4. "My Lists" (Predicted) View State
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(true);
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});
  const [predictedVendorFilter, setPredictedVendorFilter] = useState<'all' | 'woolworths' | 'coles'>('all');
  const [itemsForComparison, setItemsForComparison] = useState<GroceryItem[]>([]);

  const [filteredCategory, setFilteredCategory] = useState("Next Shop Prediction");


  // 5. "Shop Online" View State
  const [isShopLoading, setIsShopLoading] = useState(false);
  const [shopProducts, setShopProducts] = useState<ShopProduct[]>([]);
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

  // 6. "Price Comparison" View State (NEW)
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false); // Set to false initially, fetch when needed
  const [catalogError, setCatalogError] = useState<string | null>(null);
  // This state will track which store's product is "selected" in the comparison view.
  // It's different from `selectedItems` which is for the cart.
  const [selectedComparisonItems, setSelectedComparisonItems] = useState<Record<number, { woolworths: boolean; coles: boolean }>>({});
  // This state will store the price data from both stores for each item, to be passed to GlobalPriceComparisonView
  const [itemComparisons, setItemComparisons] = useState<Record<number, { woolworths?: number | string; coles?: number | string }>>({});
  const [comparisonStoreFilter, setComparisonStoreFilter] = useState<'all' | 'woolworths' | 'coles'>('all');


  // --- DERIVED STATE ---
  const effectiveCompleteSetup = extensionInstalled && onboardingComplete && invoicesUploaded > 0;

  // --- DATA FETCHING & LOGIC ---

      const fuse = useMemo(() => {
        if (!catalog || catalog.length === 0) return null;
        return new Fuse(catalog, {
            keys: [{ name: 'name', weight: 0.6 }, { name: 'brand', weight: 0.4 }],
            includeScore: true,
            minMatchCharLength: 3,
            threshold: 0.5,
            ignoreLocation: true,
        });
    }, [catalog]);

const comparisonVariants = useMemo(() => {
    if (!fuse || itemsForComparison.length === 0) return {};
    const data: Record<number, CatalogEntry[]> = {};

    for (const cartItem of itemsForComparison) {
        const searchResults = fuse.search(cartItem.item_name);
        let storeFilteredResults = searchResults.map(r => ({ ...r.item, matchScore: r.score }));
        
        // CORRECTED: Use 'comparisonStoreFilter' here
        if (comparisonStoreFilter !== 'all') {
            // AND HERE
            storeFilteredResults = storeFilteredResults.filter(item => item.store === comparisonStoreFilter);
        }
        
        data[cartItem.id] = storeFilteredResults.slice(0, 20);
    }
    return data;
}, [itemsForComparison, fuse, comparisonStoreFilter]); // CORRECTED: Also in the dependency array


  // Effect for initial setup status
  useEffect(() => {
    if (!userId) return;
    setIsSetupLoading(true);
    console.log("Fetching setup status for userId:", userId); // Debugging log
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
      setInvoicesUploaded(invCount ?? 0); // Directly set count
      setTotalInvoices(invCount ?? 0);
      console.log("Setup status fetched:", { extInstalled, onboardingComplete: !!prefsData?.onboarding_complete, hasInvoices: (invCount ?? 0) > 0, totalInvoices: invCount }); // Debugging log
    }).catch(err => {
      console.error("Error bootstrapping setup:", err);
      setError("Could not verify your setup status.");
    }).finally(() => {
      setIsSetupLoading(false);
    });
  }, [userId]);

  // Effect to fetch "My Lists" data (predicted and ordered groceries)
  useEffect(() => {
    if (!userId) return;
    setIsLoadingGroceries(true);
    setError(null);
    console.log("Fetching groceries for userId:", userId); // Debugging log

    fetch(`${API_URL}/login`, {
        method: "POST",
        credentials: "include",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
    })
    .then(loginRes => {
        if (!loginRes.ok) throw new Error('Backend login failed.');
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
        console.log("Groceries fetched:", { predicted: Object.keys(predicted_groceries || {}).length, ordered: Object.keys(ordered_groceries || {}).length }); // Debugging log
    })
    .catch(e => {
        console.error("Error fetching groceries:", e);
        setError(e.message);
    })
    .finally(() => setIsLoadingGroceries(false));
  }, [userId]);

  // NEW: Effect to fetch product catalog only when viewMode is "compare"
  useEffect(() => {
    if (viewMode === "compare" && userId && catalog.length === 0 && !loadingCatalog) {
      console.log("Fetching product catalog for comparison view...");
      setLoadingCatalog(true);
      setCatalogError(null);
      fetch(`${API_URL}/api/product_catalog`)
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.json();
        })
        .then(data => {
          setCatalog(data || []);
          setCatalogError(null);
          console.log("Product catalog fetched successfully, items:", (data || []).length);
        })
        .catch(e => {
          console.error("Error fetching product catalog:", e);
          setCatalogError(e.message || "Failed to load product catalog.");
        })
        .finally(() => {
          setLoadingCatalog(false);
        });
    }
    // If we switch away from compare mode, we can clear the catalog to save memory
    if (viewMode !== "compare" && catalog.length > 0) {
      setCatalog([]);
      console.log("Cleared product catalog as not in comparison view.");
    }
  }, [viewMode, userId, catalog.length, loadingCatalog]); // Added catalog.length and loadingCatalog to dependencies

  const resetShopFilters = useCallback(() => {
    setSelectedDepartmentId(SPECIALS_DEPARTMENT_ID);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setShopSearchQuery("");
    setShopCurrentPage(1);
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/api/categories?level=0&store=${shopVendor}`).then(res => res.json()).then(data => {
      setDepartments([{ id: SPECIALS_DEPARTMENT_ID, name: "✨ All Specials", level: 0, parent_id: null }, ...(data || [])]);
      resetShopFilters();
    });
  }, [shopVendor, resetShopFilters]);
  // Effect to fetch past order product IDs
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
        console.log("Past order product IDs fetched:", ids.size); // Debugging log
      }).catch(err => console.error("Error fetching past orders:", err)).finally(() => setLoadingPastOrders(false));
  }, [userId, shopVendor]);

  useEffect(() => {
    if (selectedDepartmentId === null || selectedDepartmentId === SPECIALS_DEPARTMENT_ID) { setCategories([]); setSelectedCategoryId(null); return; }
    fetch(`${API_URL}/api/categories?level=1&parent_id=${selectedDepartmentId}&store=${shopVendor}`).then(res => res.json()).then(data => setCategories(data || []));
    setSelectedCategoryId(null);
  }, [selectedDepartmentId, shopVendor]);

  useEffect(() => {
    if (selectedCategoryId === null) { setSubCategories([]); setSelectedSubCategoryId(null); return; }
    fetch(`${API_URL}/api/categories?parent_id=${selectedCategoryId}&store=${shopVendor}`).then(res => res.json()).then(data => setSubCategories(data || []));
    setSelectedSubCategoryId(null);
  }, [selectedCategoryId, shopVendor]);

  useEffect(() => {
    let activeId = null;
    if (selectedDepartmentId !== SPECIALS_DEPARTMENT_ID) {
      if (selectedSubCategoryId !== null) activeId = selectedSubCategoryId;
      else if (selectedCategoryId !== null) activeId = selectedCategoryId;
      else if (selectedDepartmentId !== null) activeId = selectedDepartmentId;
    }
    setActiveShopCategoryId(activeId);
    setShopCurrentPage(1);
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

const handleNavigateToCompareView = () => {
    const itemsInCartRightNow: GroceryItem[] = [];
    Object.keys(selectedItems).forEach(idStr => {
      const itemId = Number(idStr);
      if (selectedItems[itemId] && selectedItems[itemId].quantity > 0) {
        const itemDetails = allProductsForCart.find(item => item.id === itemId);
        if (itemDetails) {
          itemsInCartRightNow.push(itemDetails);
        }
      }
    });

    // First, set the stable list for comparison
    setItemsForComparison(itemsInCartRightNow);
    // THEN, switch the view
    setViewMode('compare');
};

    useEffect(() => {
        if (Object.keys(comparisonVariants).length > 0) {
            const allAlternatives = Object.values(comparisonVariants).flat();

            const newProductsForContext: GroceryItem[] = allAlternatives.map(alt => ({
                id: alt.id, // Use the db_id from the catalog entry
                item_name: alt.name,
                price: alt.price,
                vendor: alt.store,
                image_url: alt.image_url ?? undefined,
                woolworths_product_id: alt.store === 'woolworths' ? alt.product_id : undefined,
                coles_product_id: alt.store === 'coles' ? alt.product_id : undefined,
                prices: {
                    woolworths: alt.store === 'woolworths' ? [{ price: alt.price, source: 'woolworths' as const }] : [],
                    coles: alt.store === 'coles' ? [{ price: alt.price, source: 'coles' as const }] : [],
                },
                category: 'Alternatives', // Or another suitable category
            }));

            if (newProductsForContext.length > 0) {
                addDynamicProducts(newProductsForContext);
            }
        }
    }, [comparisonVariants, addDynamicProducts]);

  // Main Effect to fetch shop products based on all filters
  useEffect(() => {
    // This guard ensures this fetch only runs when in 'shop' mode.
    if (viewMode !== 'shop') return;

    if (specialsSubFilter === 'on_my_past_orders' && loadingPastOrders) {
      return;
    }

    setIsShopLoading(true);
    const limit = 20;
    let url = `${API_URL}/search_groceries?store=${shopVendor}&page=${shopCurrentPage}&limit=${limit}`;
    const isShowingSpecials = selectedDepartmentId === SPECIALS_DEPARTMENT_ID;

    if (isShowingSpecials) {
      url += '&on_special=true';
      if (specialsSubFilter === 'on_my_past_orders' && pastOrderProductIds.size > 0) {
        url += `&past_order_ids=${Array.from(pastOrderProductIds).join(',')}`;
      }
    } else {
      if (shopSearchQuery) {
        url += `&query=${encodeURIComponent(shopSearchQuery)}`;
      } else if (activeShopCategoryId) {
        url += `&category_db_id=${activeShopCategoryId}`;
      }
    }

    fetch(url)
      .then(res => res.json())
      .then(data => {
        const mappedProducts: ShopProduct[] = (data.results || []).map((p: any) => ({ ...p, vendor: shopVendor }));
        setShopProducts(mappedProducts);
        setShopTotalPages(Math.ceil((data.total_count || 0) / limit));

        if (contextUpdater.current) {
          contextUpdater.current(mappedProducts, shopVendor);
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setIsShopLoading(false));

  }, [viewMode, shopVendor, shopCurrentPage, activeShopCategoryId, shopSearchQuery, specialsSubFilter, pastOrderProductIds, loadingPastOrders]);

  useEffect(() => {
  if (viewMode === 'shop' && shopProducts.length === 0) {
    setShopCurrentPage(1);
  }
}, [viewMode, shopProducts.length]);

  // --- HANDLERS ---
const handleQuantityChange = useCallback((id: number, delta: number, price: number) => {
  setSelectedItems(prev => {
      const currentQuantity = prev[id]?.quantity || 0;
      const newQuantity = Math.max(0, currentQuantity + delta);
      if (newQuantity === 0) {
          const { [id]: _, ...rest } = prev;
          console.log("handleQuantityChange: Removing item, new selectedItems:", Object.keys(rest).length);
          return rest;
      }
      const newState = { ...prev, [id]: { quantity: newQuantity, price } };
      console.log("handleQuantityChange: Updating item, new selectedItems:", Object.keys(newState).length);
      return newState;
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

  const selectAllItems = useCallback(() => {
    // Logic to select all predicted items
    const allGroceries = Object.values(groceries).flat();
    const newSelectedItems: Record<number, SelectedItem> = {};
    allGroceries.forEach(item => {
      if (item && item.id) {
        newSelectedItems[item.id] = { quantity: 1, price: Number(item.price) || 0 };
      }
    });
    setSelectedItems(newSelectedItems);
  }, [groceries, setSelectedItems]);

  const handleComparisonToggle = useCallback((id: number, store: "woolworths" | "coles") => {
    setSelectedComparisonItems(prev => ({
      ...prev,
      [id]: {
        woolworths: store === 'woolworths',
        coles: store === 'coles',
      }
    }));
  }, []);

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

  // Add this line to ensure the selection state in the comparison view updates
  handleComparisonToggle(newItem.id, newItem.store);
};

  // --- MEMOIZED VALUES FOR RENDERING ---
  const useFlattenAndDedupe = (sourceData: GroceriesData) => useMemo(() => {
    const allItems = Object.values(sourceData ?? {}).flat().filter((item): item is GroceryItem => !!item?.id);
    const uniqueItems = new Map<string, GroceryItem>();
    for (const item of allItems) {
      const key = normalizeName(item.item_name);
      if (!key) continue;
      if (uniqueItems.has(key)) {
        const existingItem = uniqueItems.get(key)!;
        const updatedItem = { ...item };
        updatedItem.woolworths_product_id = item.woolworths_product_id || existingItem.woolworths_product_id;
        updatedItem.coles_product_id = item.coles_product_id || existingItem.coles_product_id;
        // Merge prices arrays, ensuring no duplicates and that both woolworths and coles prices are carried over
        updatedItem.prices = {
          woolworths: [...(existingItem.prices?.woolworths || []), ...(item.prices?.woolworths || [])].filter((value, index, self) => index === self.findIndex((t) => t.price === value.price && t.source === value.source)),
          coles: [...(existingItem.prices?.coles || []), ...(item.prices?.coles || [])].filter((value, index, self) => index === self.findIndex((t) => t.price === value.price && t.source === value.source)),
        };

        uniqueItems.set(key, updatedItem);
      } else {
        uniqueItems.set(key, { ...item });
      }
    }
    console.log("Flattened and deduplicated items:", uniqueItems.size); // Debugging log
    return Array.from(uniqueItems.values());
  }, [sourceData]);

  const predictedItemsFlat = useFlattenAndDedupe(groceries);
  const orderedItemsFlat = useFlattenAndDedupe(orderedGroceries);

  const isPastOrdersView = viewMode === 'predicted' && filteredCategory === 'All Past Orders';

  const filteredItems = useMemo(() => {
    // This filter is primarily for 'predicted' view
    if (viewMode !== 'predicted') return [];

    const sourceItems = isPastOrdersView ? orderedItemsFlat : predictedItemsFlat;
    let itemsToDisplay = sourceItems;
    if (filteredCategory !== 'all' && filteredCategory !== 'Next Shop Prediction' && !isPastOrdersView) {
        itemsToDisplay = sourceItems.filter(i => i.category === filteredCategory);
    }
    if (predictedVendorFilter !== 'all') {
      itemsToDisplay = itemsToDisplay.filter(i => predictedVendorFilter === 'woolworths' ? !!i.woolworths_product_id : !!i.coles_product_id);
    }
    console.log("Filtered items for predicted view:", itemsToDisplay.length); // Debugging log
    return itemsToDisplay;
  }, [viewMode, filteredCategory, predictedVendorFilter, predictedItemsFlat, orderedItemsFlat, isPastOrdersView]);

  // Grouped items is only used for `renderPredictedView`, so it correctly uses `filteredItems`
  const groupedItems = useMemo(() => filteredItems.reduce((acc, item) => {
    const cat = item.category || "Uncategorized";
    (acc[cat] = acc[cat] || []).push(item);
    return acc;
  }, {} as Record<string, GroceryItem[]>), [filteredItems]);

  const allAvailableCategories = useMemo(() => {
      const cats = new Set<string>(["all", "Next Shop Prediction", "All Past Orders"]);
      Object.keys(groceries).forEach(cat => cats.add(cat));
      Object.keys(orderedGroceries).forEach(cat => cats.add(cat));
      return Array.from(cats).filter(Boolean).sort();
  }, [groceries, orderedGroceries]);

  // Update cart context
  useEffect(() => { setPredictedItemsInContext(predictedItemsFlat) }, [predictedItemsFlat, setPredictedItemsInContext]);
  useEffect(() => { setOrderedItemsInContext(orderedItemsFlat) }, [orderedItemsFlat, setOrderedItemsInContext]);


// page.tsx

const comparisonPrices = useMemo(() => {
    const prices: Record<number, { woolworths?: number | string; coles?: number | string }> = {};
    // Use the new stable state variable here
    itemsForComparison.forEach(item => {
      prices[item.id] = {
        woolworths: item.prices?.woolworths?.[0]?.price,
        coles: item.prices?.coles?.[0]?.price,
      };
    });
    return prices;
  }, [itemsForComparison]); // And also update the dependency array

const initialComparisonSelections = useMemo(() => {
    const selections: Record<number, { woolworths: boolean; coles: boolean }> = {};
    // Use the new stable state variable here
    itemsForComparison.forEach(item => {
      // Use the prices from `comparisonPrices` for consistent logic
      const woolPrice = Number(comparisonPrices[item.id]?.woolworths);
      const colesPrice = Number(comparisonPrices[item.id]?.coles);

      if (!isNaN(woolPrice) && !isNaN(colesPrice) && woolPrice > 0 && colesPrice > 0) {
        selections[item.id] = {
          woolworths: woolPrice <= colesPrice,
          coles: colesPrice < woolPrice,
        };
      } else if (!isNaN(woolPrice) && woolPrice > 0) {
        selections[item.id] = { woolworths: true, coles: false };
      } else if (!isNaN(colesPrice) && colesPrice > 0) {
        selections[item.id] = { woolworths: false, coles: true };
      } else {
        selections[item.id] = { woolworths: false, coles: false };
      }
    });
    console.log("Initial comparison selections calculated:", selections); // Debugging log
    return selections;
  }, [itemsForComparison, comparisonPrices]); // And update the dependency array here

  // Effect to update selectedComparisonItems when the set of items in the cart changes
  useEffect(() => {
      setSelectedComparisonItems(initialComparisonSelections);
  }, [initialComparisonSelections]);


  const renderPredictedView = () => {
    if (isLoadingGroceries) return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
    if (filteredItems.length === 0) return <div className="text-center py-16 text-gray-500">No items match your filters.</div>;

    const categoryImageMap: Record<string, string> = {
      'fruit & veg': '/images/fruit_and_veg.png',
      'bakery': '/images/bakery.png',
      'dairy, eggs & fridge': '/images/dairy_eggs_fridge.png',
      'deli & chilled meals': '/images/deli_chilled_meals.png',
      'international foods': '/images/international_foods.png',
      'health & wellness': '/images/health_wellness.png',
      'drinks': '/images/drinks.png',
      'poultry, meat & seafood': '/images/poultry_meat_seafood.png',
      'lunch box': '/images/lunch_box.png',
      'pantry': '/images/pantry.png',
      'freezer': '/images/freezer.png',
      'snacks & confectionery': '/images/snacks_confectionary.png',
      // 'drinks' is duplicated, corrected to remove
    };
    const defaultCategoryImage = '/images/default_category.png';

    const itemsWithHeaders: React.ReactNode[] = [];
    let lastCategory: string | null = null;

    // Sort items by category for consistent grouping, then by name
    const sortedFilteredItems = [...filteredItems].sort((a, b) => {
      const catA = a.category || "Uncategorized";
      const catB = b.category || "Uncategorized";
      if (catA !== catB) return catA.localeCompare(catB);
      return a.item_name.localeCompare(b.item_name);
    });

    sortedFilteredItems.forEach((item) => {
      const currentCategory = item.category || "Uncategorized";

      if (currentCategory !== lastCategory) {
        const categoryKey = currentCategory.toLowerCase().replace(/_/g, " ");
        const imageUrl = categoryImageMap[categoryKey] || defaultCategoryImage;

        itemsWithHeaders.push(
          <div key={`header-${currentCategory}`} className="relative rounded-xl shadow-md overflow-hidden group flex flex-col bg-gray-900">
            {/* 1. Background Image */}
            <Image
              src={imageUrl}
              alt={currentCategory}
              fill
              sizes="20vw"
              style={{ objectFit: 'cover' }}
              className="absolute inset-0 z-0 transition-transform duration-300 ease-in-out group-hover:scale-110"
            />
            {/* 2. Overlay and Content Container */}
            <div className="relative z-10 flex flex-col flex-grow p-3 bg-black/40">
              {/* This inner div uses flex-grow to push the text to the center vertically */}
              <div className="flex-grow flex items-center justify-center">
                <h2 className="text-3xl font-bold text-white text-center capitalize drop-shadow-lg">
                  {currentCategory.replace(/_/g, " ")}
                </h2>
              </div>
            </div>
          </div>
        );
        lastCategory = currentCategory;
      }

      const woolworthsPrice = item.prices?.woolworths?.[0]?.price;
      const colesPrice = item.prices?.coles?.[0]?.price;

      itemsWithHeaders.push(
        <ShopProductCard
          key={item.id}
          {...item}
          price={item.price || 0}
          woolworthsPrice={woolworthsPrice}
          colesPrice={colesPrice}
          product_name={item.item_name}
          onQuantityChange={handleQuantityChange}
          selectedQuantity={selectedItems[item.id]?.quantity || 0}
          theme={theme}
          woolworths={!!item.woolworths_product_id}
          coles={!!item.coles_product_id}
          predicted_quantity={isPastOrdersView ? undefined : Math.ceil(Number(item.predicted_quantity) || 0)}
        />
      );
    });

    return (
      <motion.div
        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3"
        layout
      >
        {itemsWithHeaders}
      </motion.div>
    );

  };

  const renderShopView = () => (
    <ShopProductsSection
      products={shopProducts} isLoading={isShopLoading} theme={theme}
      selectedItems={selectedItems} onQuantityChange={handleQuantityChange}
      currentPage={shopCurrentPage} totalPages={shopTotalPages} onPageChange={setShopCurrentPage}
    />
  );

// page.tsx

const renderPriceComparisonView = () => {
    if (loadingCatalog) {
        return <div className="flex justify-center py-8"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
    }
    if (catalogError) {
        return <div className="text-red-500 text-center py-8">Error loading comparison data: {catalogError}</div>;
    }
    // Use the new stable state here
    if (itemsForComparison.length === 0) {
        return <div className="text-center py-16 text-gray-500">Add items to your cart to see price comparisons.</div>;
    }

    return (
      <GlobalPriceComparisonView
        // Pass the stable list from our new state
        items={itemsForComparison}
        catalog={catalog}
        // Still pass the LIVE selectedItems for tracking which item is active
        selectedItems={selectedItems}
        comparisons={comparisonPrices} // This can stay as is
        comparisonVariants={comparisonVariants}
        onToggle={handleComparisonToggle}
        onBack={() => setViewMode("predicted")}
        theme={theme}
        storeFilter={comparisonStoreFilter}
        onUpdateCart={handleUpdateCart}
      />
    );
};

  const contextUpdater = useRef(contextHandleUpdate);
  useEffect(() => {
    contextUpdater.current = contextHandleUpdate;
  }, [contextHandleUpdate]);

  // --- MAIN RETURN STATEMENT ---
  if (sessionLoading || isSetupLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={() => setTheme(t => t === 'light' ? 'dark' : 'light')} onCartClick={() => setShowCart(c => !c)} cartCount={Object.keys(selectedItems).length} />
      <div className="flex h-[calc(100vh-4rem)] pt-16">
        <Sidebar theme={theme} userName={"User"} stats={{ totalItems: 0, totalPrice: 0, predictedSavings: 0 }} />
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-7xl mx-auto">
            {effectiveCompleteSetup ? (
              <>
                 <EnhancedControls
                  viewMode={viewMode} setViewMode={setViewMode} theme={theme} // Updated prop names
                  filteredCategory={filteredCategory} setFilteredCategory={setFilteredCategory}
                  predictedCategories={allAvailableCategories} // Used for predicted & comparison category filters
                  handleSelectAll={selectAllItems} handleSelectNone={() => setSelectedItems({})}
                  predictedVendorFilter={predictedVendorFilter} setPredictedVendorFilter={setPredictedVendorFilter}
                  isPastOrdersView={isPastOrdersView} shopVendor={shopVendor} setShopVendor={setShopVendor}
                  departments={departments} categories={categories} subCategories={subCategories}
                  selectedDepartmentId={selectedDepartmentId} selectedCategoryId={selectedCategoryId}
                  selectedSubCategoryId={selectedSubCategoryId} onShopCategoryChange={handleShopCategoryChange}
                  specialsSubFilter={specialsSubFilter} onSpecialsSubFilterChange={setSpecialsSubFilter}
                  onSearchSubmit={handleSearchSubmit} pastOrderProductIds={pastOrderProductIds}
                  loadingPastOrders={loadingPastOrders} userId={userId}
                  comparisonStoreFilter={comparisonStoreFilter}
                  setComparisonStoreFilter={setComparisonStoreFilter}
                  onNavigateToCompare={handleNavigateToCompareView}
                />

                {viewMode === 'predicted' && renderPredictedView()}
                {viewMode === 'shop' && renderShopView()}
                {viewMode === 'compare' && renderPriceComparisonView()} {/* Corrected to 'compare' */}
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