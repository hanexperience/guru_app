"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react"; 
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  MessageCircle,
  Loader, 
} from "lucide-react";
import ChatWindow from "@/components/ChatWindow";
import AnimatedLogo from "@/components/AnimatedLogo2";
import ShopProductsSection, { Vendor, ShopProduct as ImportedShopProductType } from './ShopProductsSection' // Renamed import
import GlobalPriceComparisonView from "./GlobalPriceComparisonView";
import SideCart from "./SideCart";
import Sidebar from "../components/Sidebar";
import { supabase } from '@/lib/supabaseClient'
import EnhancedControls from "../components/EnhancedControls";
import EnhancedTabs from "../components/EnhancedTabs";
import NextShopView from "./NextShopView";
import NavBar from "../components/Header";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import InvoiceUploader from "../components/invoices/InvoiceUploader";
import { useCart } from "@/contexts/CartContext";
import ShopProductCard from '../components/ShopProductCard';
import PersonalizedAdvisor from '../components/PersonalizedAdvisor';
import CombinedShopView from "./CombinedShopview";
import useSupabaseSession from '@/lib/useSupabaseSession'
// import type { ShopProduct as ImportedShopProduct } from './ShopProductsSection'; // Use imported type - now ImportedShopProductType

// Define your API endpoint
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
const DEBUG_FORCE_LOADING = false;
const DEBUG_FORCE_NO_INVOICES = false;
const DEBUG_COMPLETE_SETUP = false;

// This ShopProduct type is for data coming directly from the DB/API if it differs from ImportedShopProductType
type ShopProduct = {
  id: number // Assuming this is db_id
  product_name?: string
  price?: number
  unit_size?: string
  woolworths_product_id?: string
  coles_product_id?: string
  category_path?: string
  image_url?: string
}
// ==========================
// Type Definitions & Utilities

export type GroceryItem = {
  id: number; // THIS MUST BE THE db_id (SERIAL PK from grocery_products or equivalent)
  item_name: string;
  price: number; // Changed to number
  predicted_quantity?: number; // Changed to number
  estimated_next_purchase?: string;
  woolworths_product_id?: string; 
  coles_product_id?: string;    
  category: string;
  image_url?: string;
};

export type GroceriesData = Record<string, GroceryItem[]>; // Values are arrays of GroceryItem
export type SelectedItem = { quantity: number; price: number }; // price here is number, good.

export default function SmartGroceries() {
  const router = useRouter();

  // 1) Session state
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const initialViewDeterminedRef = useRef(false);
  const hasFetchedGroceriesRef = useRef(false);  
  const fetchedForUserIdRef = useRef<string | null>(null); 


  // CORRECTED: Single source of truth for the list view state
  const [currentListView, setCurrentListView] = useState<"predicted" | "saved" | "shop">("predicted");

  // Your logging wrapper for setting the list view state
  const setListViewWrapper = (newView: "predicted" | "saved" | "shop", caller?: string) => {
    const stackLines = new Error().stack?.split('\n') || [];
    const callSite = stackLines.length > 2 ? stackLines[2].trim() : 'unknown location';
    console.log(`[setListViewWrapper] Attempting to change from ${currentListView} to ${newView}. Called by: ${caller || 'unknown'}. From: ${callSite}`);
    setCurrentListView(newView);
  };

  // REMOVED: const [listView] = useState<"predicted" | "saved" | "shop">("predicted");
  // This was redundant and causing issues. Use currentListView and setListViewWrapper.

  const [loadingGroceries, setLoadingGroceries] = useState(false);
  const [groceriesError, setGroceriesError] = useState<string | null>(null);
  const [vendor, setVendor] = useState<"woolworths" | "coles">("woolworths");
  const [theme, setTheme] = useState("light"); // "dark" or "light"
  const {
    selectedItems,
    setSelectedItems,
    vendorFilter,
    setVendorFilter,
    sendToStore,
    sendToBoth,
    shopProductsByVendor,
    handleShopProductsUpdate: handleShopProductsUpdateFromContext,
    setPredictedItemsInContext,
    setOrderedItemsInContext,
  } = useCart();
  const [groceries, setGroceries] = useState<GroceriesData>({});
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData>({});

  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  // const [activeTab, setActiveTab] = useState<"predicted" | "ordered" | null>(null); // Likely deprecated, ensure it's not conflicting
  const [viewMode, setViewMode] = useState<"groceries" | "shop" | "comparison">("groceries");

  
  // listView is used by EnhancedControls, maps to "predicted", "saved", "shop"
  const [listView, setListView] = useState<"predicted" | "saved" | "shop">("predicted");


  const [selectPredictedMode, setSelectPredictedMode] = useState<"none"|"all">("none");
  const [sectionSelectMode, setSectionSelectMode] = useState<"none" | "all">("none");
  const [selectMode, setSelectMode] = useState<"all"|"none">("none"); // Generic select mode
  
  const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [notificationCount, setNotificationCount] = useState(0);
  const [chatLoading, setChatLoading] = useState(false);
  
  const [globalSelection, setGlobalSelection] = useState<{ [id: number]: { woolworths: boolean; coles: boolean } }>({});
  const [priceComparisons, setPriceComparisons] = useState<Record<
    number, { woolworths: number | null; coles: number | null }
  >>({});
  const [predictedSavings, setPredictedSavings] = useState(0);
  const [userName, setUserName] = useState("Your Username"); // Consider fetching this
  const [showCart, setShowCart] = useState(false);
  
  const toggleCart = () => setShowCart((prev) => !prev);
  const [redirectOnComplete, setRedirectOnComplete] = useState(true); // For onboarding/setup
  const [invoicesLoading, setInvoicesLoading] = useState(false); // For invoice processing UI
  const effectiveInvoicesLoading = invoicesLoading; // Could be combined with other loading states
  const [showUploader, setShowUploader] = useState(false); // For inline invoice uploader
  
  const [shopVendor, setShopVendor] = useState<"woolworths"|"coles">("woolworths"); // For ShopProductsSection
  // const { shopProductsByVendor, handleShopProductsUpdate } = useCart(); // Already destructured
  
  const [storeFilter, setStoreFilter] = useState<'all'|'woolworths'|'coles'>('all'); // For cart filtering, potentially
  const [isLoadingGroceries, setIsLoadingGroceries] = useState(true); // Specific to initial grocery load

  // Setup state
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [invoicesUploaded,   setInvoicesUploaded]   = useState(true); // Default to true to show content initially
  const [totalInvoices,      setTotalInvoices]      = useState(0);
  const [isSetupLoading,     setIsSetupLoading]     = useState(true); // For initial setup checks

  const effectiveCompleteSetup = DEBUG_COMPLETE_SETUP
    ? true
    : (extensionInstalled && invoicesUploaded && onboardingComplete);


  // Memoized flat lists (these are your processed GroceryItem[])
  const predictedItemsFlat: GroceryItem[] = useMemo(
    () => Object.values(groceries ?? {}).flat().filter((item): item is GroceryItem => item != null && typeof item.id === 'number'),
    [groceries]
  );
  const orderedItemsFlat: GroceryItem[] = useMemo(
    () => Object.values(orderedGroceries ?? {}).flat().filter((item): item is GroceryItem => item != null && typeof item.id === 'number'),
    [orderedGroceries]
  );

    // CORRECTED: Use currentListView here
  const itemsToList = currentListView === "predicted" ? predictedItemsFlat : orderedItemsFlat;


  const filteredItems = useMemo(() => {
    return filteredCategory === "all"
      ? itemsToList
      : itemsToList.filter(item => item.category === filteredCategory);
  }, [itemsToList, filteredCategory]);

  const groupedItems = useMemo(() => {
    return filteredItems.reduce((acc, item) => {
      const cat = item.category || "Uncategorized";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {} as Record<string, GroceryItem[]>); // Ensure type correctness
  }, [filteredItems]);

  const categories = useMemo(() => {
    const cats = new Set<string>([
      "all",
      ...Object.keys(groceries),
      ...Object.keys(orderedGroceries),
    ]);
    return Array.from(cats);
  }, [groceries, orderedGroceries]);

  useEffect(() => {
    function handleExt(e: MessageEvent) {
      if (e.source === window && e.data?.action === "extensionLoaded") {
        setExtensionInstalled(true);
      }
    }
    window.addEventListener("message", handleExt);
    window.postMessage({ action: "pingExtension" }, "*");
    return () => window.removeEventListener("message", handleExt);
  }, []);

  useEffect(() => {
    localStorage.setItem("myApp_selectedItems", JSON.stringify(selectedItems));
  }, [selectedItems]);

  useEffect(() => {
    localStorage.setItem("myApp_shopProducts", JSON.stringify(shopProductsByVendor));
  }, [shopProductsByVendor]);

  useEffect(() => {
    if (!userId) return; 
    async function bootstrap() {
      setIsSetupLoading(true); // Start loading
      const ext = await new Promise<boolean>(resolve => {
        function onMsg(e: MessageEvent) {
          if (e.data?.action === 'extensionLoaded') {
            window.removeEventListener('message', onMsg);
            resolve(true);
          }
        }
        window.addEventListener('message', onMsg);
        window.postMessage({ action: 'pingExtension' }, '*');
        setTimeout(() => {
          window.removeEventListener('message', onMsg);
          resolve(false);
        }, 500);
      });
      setExtensionInstalled(ext);

      try {
        const [{ data: prefsData, error: prefsError }, { count: invCount, error: countError }] = await Promise.all([
          supabase
            .from('users')
            .select('onboarding_complete')
            .eq('user_id', userId)
            .maybeSingle(),
          supabase
            .from('invoices')
            .select('id', { head: true, count: 'exact' })
            .eq('user_id', userId),
        ]);

        if (prefsError) throw prefsError;
        if (countError) throw countError;

        const hasOnboarded = !!prefsData?.onboarding_complete;
        setOnboardingComplete(hasOnboarded);
        setShowOnboardingReminder(!hasOnboarded);

        setTotalInvoices(invCount ?? 0);
        setInvoicesUploaded((invCount ?? 0) > 0);
        setShowInvoiceReminder((invCount ?? 0) === 0);

      } catch (error) {
        console.error("Error bootstrapping setup state:", error);
        // Set to sensible defaults or show error state
      } finally {
        setIsSetupLoading(false); // Stop loading
      }
    }
    bootstrap();
}, [userId, supabase]);

  useEffect(() => {
    if (!session || !userId) {
      console.log("[Grocery useEffect] No session or userId, returning.");
      // Reset flags if session/user is lost, to allow re-fetch when they become available
      hasFetchedGroceriesRef.current = false;
      fetchedForUserIdRef.current = null;
      return;
    }

    // Condition to skip fetching:
    // If data has been successfully fetched before AND it was for the current userId
    if (hasFetchedGroceriesRef.current && fetchedForUserIdRef.current === userId) {
      console.log(`[Grocery useEffect] Groceries already fetched for userId: ${userId}. Skipping re-fetch.`);
      // Ensure loading state is false if we skip fetching
      setIsLoadingGroceries(false);
      return;
    }

    (async () => {
      console.log(`[Grocery useEffect] Starting to fetch groceries for userId: ${userId}. (Has fetched before for this session: ${hasFetchedGroceriesRef.current}, for user: ${fetchedForUserIdRef.current})`);
      setIsLoadingGroceries(true);
      setGroceriesError(null);
      try {
        await fetch(`${API_URL}/login`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: userId }),
        });
        const [predRes, ordRes] = await Promise.all([
          fetch(`${API_URL}/get_predicted_groceries`, { credentials: "include" }),
          fetch(`${API_URL}/get_ordered_groceries`, { credentials: "include" }),
        ]);

        if (!predRes.ok) throw new Error(`Predicted groceries fetch failed: ${predRes.statusText}`);
        if (!ordRes.ok) throw new Error(`Ordered groceries fetch failed: ${ordRes.statusText}`);

        const { predicted_groceries } = await predRes.json();
        const { ordered_groceries } = await ordRes.json();

        setGroceries(predicted_groceries || {});
        setOrderedGroceries(ordered_groceries || {});
        console.log("[Grocery useEffect] Groceries data fetched and set successfully.");

        // Mark that data has been fetched successfully for this user
        hasFetchedGroceriesRef.current = true;
        fetchedForUserIdRef.current = userId;

        // Logic to set the initial view tab (runs only once per component mount after first successful data load)
        if (!initialViewDeterminedRef.current) {
          const hasPredictedData = Object.values(predicted_groceries || {}).flat().length > 0;
          console.log(`[Grocery useEffect] Initial view determination: hasPredictedData=${hasPredictedData}.`);
          setListViewWrapper(hasPredictedData ? "predicted" : "saved", "Grocery useEffect initial load");
          initialViewDeterminedRef.current = true;
          console.log(`[Grocery useEffect] initialViewDeterminedRef.current set to true.`);
        } else {
          console.log(`[Grocery useEffect] Initial view already determined. Current view: ${currentListView}`);
        }

      } catch (e: any) {
        console.error("[ERROR] fetching groceries:", e);
        setGroceriesError(e.message || "Failed to load groceries.");
        // If fetching fails, we might want to allow another attempt next time.
        // Keeping hasFetchedGroceriesRef.current as false (or resetting it) would achieve this.
        // For simplicity, we are currently only setting it to true on success.
        // If a fetch fails, it will try again if the effect re-runs (e.g. tab focus if deps change).
      } finally {
        setIsLoadingGroceries(false);
        console.log("[Grocery useEffect] Finished grocery fetching process.");
      }
    })();
  }, [session, userId, setListViewWrapper]);

  // New useEffect to update the CartContext when page-level data changes
  useEffect(() => {
    if (predictedItemsFlat.length > 0 || Object.keys(groceries).length > 0) { // Update if there's data or if groceries object isn't empty
        console.log("[Page.tsx] Updating predicted items in context:", predictedItemsFlat.length);
        setPredictedItemsInContext(predictedItemsFlat);
    } else {
        // If groceries become empty after having data, clear context too
        // Or if it's initial load and no data, this will send empty array
        setPredictedItemsInContext([]); 
    }
  }, [predictedItemsFlat, groceries, setPredictedItemsInContext]);

  useEffect(() => {
    if (orderedItemsFlat.length > 0 || Object.keys(orderedGroceries).length > 0) {
        console.log("[Page.tsx] Updating ordered items in context:", orderedItemsFlat.length);
        setOrderedItemsInContext(orderedItemsFlat);
    } else {
        setOrderedItemsInContext([]);
    }
  }, [orderedItemsFlat, orderedGroceries, setOrderedItemsInContext]);
  function parseGrams(name: string): number {
    const kgMatch = name.match(/(\d+(?:\.\d+)?)\s*kg/i);
    if (kgMatch) return parseFloat(kgMatch[1]) * 1000;
    const gMatch = name.match(/(\d+(?:\.\d+)?)\s*g/i);
    return gMatch ? parseFloat(gMatch[1]) : 0;
  }
  
  interface CatalogEntry {
      fuseId: string;
      store: 'coles' | 'woolworths';
      id: string | number; // product_id from vendor (string) or db_id (number)
      name: string; // normalized name
      unitSize: number; // in grams
      price: number;
  }
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);

  useEffect(() => {
    if (viewMode !== "comparison") return;
    async function loadCatalog() {
      try {
        const [colesRes, woolRes] = await Promise.all([
          fetch(`${API_URL}/coles_products`).then((r) => r.ok ? r.json() : Promise.reject(`Coles fetch failed: ${r.status}`)),
          fetch(`${API_URL}/grocery_products`).then((r) => r.ok ? r.json() : Promise.reject(`Woolworths fetch failed: ${r.status}`)),
        ]);

        const merged: CatalogEntry[] = [
          ...(colesRes || []).map((p: any) => ({
            fuseId: `c_${p.id}`,
            store: "coles" as const,
            id: p.id, // This is vendor product_id
            name: (p.name || "").toLowerCase().replace(/[^a-z0-9\s]/gi, "").trim(),
            unitSize: parseGrams(p.name || ""),
            price: p.price,
          })),
          ...(woolRes || []).map((p: any) => ({
            fuseId: `w_${p.id}`,
            store: "woolworths" as const,
            id: p.id, // This is vendor product_id
            name: (p.name || "").toLowerCase().replace(/[^a-z0-9\s]/gi, "").trim(),
            unitSize: parseGrams(p.name || ""),
            price: p.price,
          })),
        ];
        setCatalog(merged);
      } catch (error) {
        console.error("Error loading catalog for comparison:", error);
        setCatalog([]); // Reset or handle error
      }
    }
    loadCatalog();
  }, [viewMode]);

  // Use handleShopProductsUpdateFromContext from useCart
  const handleShopProductsUpdate = useCallback((items: ImportedShopProductType[], vendor: Vendor) => {
    handleShopProductsUpdateFromContext(items,vendor);
  }, [handleShopProductsUpdateFromContext]);


  function selectAllDbItems() {
    if (!orderedGroceries) return;
    const allDb = Object.values(orderedGroceries).flat().filter((item): item is GroceryItem => item != null && item.id !== undefined);
    setSelectedItems(prev => {
      const next = { ...prev };
      allDb.forEach(item => {
        if (!(item.id in next)) { // item.id is db_id
          next[item.id] = {
            quantity: 1, // Default to 1 when selecting, or use predicted_quantity if available/relevant
            price: item.price || 0 
          };
        } else { // If item already exists, ensure its quantity becomes at least 1 if it was 0
          if (next[item.id].quantity === 0) {
            next[item.id].quantity = 1;
          }
        }
      });
      return next;
    });
  }
  
  const allDbPredicted = useMemo(() => 
    Object.values(groceries ?? {}).flat().filter((i): i is GroceryItem => i != null), 
    [groceries]
  );
  const allDbOrdered = useMemo(() => 
    Object.values(orderedGroceries ?? {}).flat().filter((i): i is GroceryItem => i != null), 
    [orderedGroceries]
  );

  const shopGroceryItems: GroceryItem[] = useMemo(() => 
    (['woolworths','coles'] as Vendor[])
    .flatMap(v => shopProductsByVendor[v] ?? [])
    .map((p: ImportedShopProductType): GroceryItem => ({ 
      id: p.db_id, 
      item_name: p.product_name ?? 'Unknown product',
      price: p.price ?? 0, 
      category: p.category_path ?? 'Shop Products',
      image_url: p.image_url ?? undefined,
      woolworths_product_id: p.vendor === 'woolworths' ? p.id : (p.woolworths_product_id || undefined),
      coles_product_id: p.vendor === 'coles' ? p.id : (p.coles_product_id || undefined),
      predicted_quantity: undefined, // Shop items don't have predictions by default
      estimated_next_purchase: undefined,
    })), [shopProductsByVendor]);

  // This is the master list for the cart to lookup item details. It should contain unique items by db_id.
  const allProductsForCart: GroceryItem[] = useMemo(() => {
    const uniqueMap: Record<number, GroceryItem> = {};
    [...allDbPredicted, ...allDbOrdered, ...shopGroceryItems].forEach(item => {
      if (item.id !== undefined && !uniqueMap[item.id]) {
        uniqueMap[item.id] = item;
      }
    });
    return Object.values(uniqueMap);
  }, [allDbPredicted, allDbOrdered, shopGroceryItems]);
  
  // This is used by SideCart
  function deduplicateItems(items: GroceryItem[]): GroceryItem[] {
    const unique: Record<number, GroceryItem> = {};
    items.forEach(i => {
      if (i.id !== undefined && !unique[i.id]) { // i.id here must be the db_id
        unique[i.id] = i;
      }
    });
    return Object.values(unique);
  }

  const getGroceryItemById = useCallback((
    id: number, // This must be db_id
  ): GroceryItem | undefined => {
    return allProductsForCart.find((item) => item.id === id);
  }, [allProductsForCart]);
  
  // Select all items from the "predicted" list
  function selectAllItems() { // Renamed from selectAllPredicted for clarity
    const itemsToSelect = Object.values(groceries ?? {}).flat().filter((item): item is GroceryItem => item != null && item.id !== undefined);
    const filled: { [key: number]: SelectedItem } = {};
    itemsToSelect.forEach(item => { 
      const qty = item.predicted_quantity ? Math.ceil(item.predicted_quantity) : 1;
      filled[item.id] = { quantity: qty, price: item.price || 0 };
    });
    setSelectedItems(filled);
  }

  const clearAllItems = () => {
    const cleared: { [key: number]: SelectedItem } = {};
    Object.keys(selectedItems).forEach(k => {
      const id = Number(k);
      cleared[id] = { quantity: 0, price: selectedItems[id].price };
    });
    setSelectedItems(cleared);
  };
  
  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "dark";
    setTheme(storedTheme as "dark" | "light");
  }, []);

  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);
  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  useEffect(() => {
    const total = Object.values(selectedItems).reduce((sum, { quantity, price }) => sum + quantity * price, 0);
    setTotalPrice(total);
  }, [selectedItems]);

  const totalItemsInCart = Object.values(selectedItems).reduce( // Renamed to avoid conflict
    (sum, item) => sum + item.quantity,
    0
  );

  interface SidebarStats { // Define this type if not already globally available
    totalItems: number;
    totalPrice: number;
    predictedSavings: number;
  }
  const stats: SidebarStats = {
    totalItems: totalItemsInCart,
    totalPrice,
    predictedSavings,
  };
  
  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    setChatLoading(true);
    try {
      const response = await fetch(`${API_URL}/ai_assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: chatInput }),
        credentials: "include",
      });
      const data = await response.json();
      if (response.ok) {
        setChatResponse(data.reply);
      } else {
        setChatResponse(data.error || "⚠️ Failed to get a response. Please try again.");
      }
    } catch (error) {
      setChatResponse("⚠️ Network error. Please try again.");
    } finally {
      setChatLoading(false);
      setChatInput("");
    }
  };
  
  // This is the primary quantity change handler for the page.
  // It uses setSelectedItems from useCart context.
  const handleQuantityChange = useCallback(
    (id: number, change: number, price: number) => { // id is db_id
      setSelectedItems(prev => {
        const existing = prev[id] || { quantity: 0, price: price }; // Use NEWLY passed price if item is new
        const newQuantity = Math.max(0, existing.quantity + change); // existing.quantity should be a number
        
        // If newQuantity is 0 and item existed, we can remove it or keep it with qty 0.
        // Current behavior keeps it with qty 0.
        return {
          ...prev,
          [id]: { quantity: newQuantity, price: existing.price } // Always use the price stored in cart once item is added.
        };
      });
    },
    [setSelectedItems] 
  );

  const uniqueCartItemsForDisplay = deduplicateItems(allProductsForCart); // For SideCart's groceryItems prop

  const selectedGroceryItemsForComparison = useMemo(() => 
    uniqueCartItemsForDisplay.filter(item => selectedItems[item.id]?.quantity > 0),
    [uniqueCartItemsForDisplay, selectedItems]
  );
  
  // `fetchGroceries` is not defined here, it's part of useEffect. 
  // If needed for InvoiceUploader success, it should trigger a re-fetch via useEffect dependencies.
  const handleInvoiceUploadSuccess = () => {
    setInvoicesUploaded(true);
    // To refresh groceries, we can update a dependency of the grocery fetching useEffect,
    // for example, by fetching the userId again or a dedicated refresh trigger state.
    // For now, assuming the existing useEffect for fetching groceries will cover it if `session` or `userId` changes.
    // Or, more explicitly:
    if (session && userId) { // Re-trigger the grocery fetch logic
        (async () => {
            setIsLoadingGroceries(true); setGroceriesError(null);
            try {
                const [predRes, ordRes] = await Promise.all([
                    fetch(`${API_URL}/get_predicted_groceries`, { credentials: "include" }),
                    fetch(`${API_URL}/get_ordered_groceries`,   { credentials: "include" }),
                ]);
                if (!predRes.ok || !ordRes.ok) throw new Error("Fetch failed after invoice upload");
                const { predicted_groceries } = await predRes.json();
                const { ordered_groceries   } = await ordRes.json();
                setGroceries(predicted_groceries || {});
                setOrderedGroceries(ordered_groceries || {});
            } catch (e:any) { console.error("[ERROR] re-fetching groceries:", e); setGroceriesError(e.message); }
            finally { setIsLoadingGroceries(false); }
        })();
    }
  };


  function renderGroceriesView() {
    // Use the memoized flat lists: predictedItemsFlat, orderedItemsFlat
    const itemsToDisplay = listView === 'predicted' ? predictedItemsFlat : orderedItemsFlat;
  
    // Filter these items by the selected category for display
    const currentDisplayItems = filteredCategory === "all"
      ? itemsToDisplay
      : itemsToDisplay.filter(item => item.category === filteredCategory);
  
    const showInlineUploader = listView === 'predicted' && predictedItemsFlat.length === 0 && !isLoadingGroceries && !invoicesUploaded;
  
    return (
      <div>
        {showInlineUploader && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <div className="p-6 bg-black/30 border border-white/10 rounded-xl backdrop-blur-md">
              <h3 className="text-lg font-semibold mb-2 text-white">
                No Predictions Yet
              </h3>
              <p className="mb-4 text-gray-200">
                Upload your past invoices so we can generate your grocery predictions.
              </p>
              <InvoiceUploader
                extensionInstalled={extensionInstalled}
                onSuccess={handleInvoiceUploadSuccess} // Use the new handler
              />
            </div>
          </motion.div>
        )}
  
        {/* EnhancedControls uses 'listView' for its state of "predicted" | "saved" | "shop" */}
        <EnhancedControls
          filteredCategory={filteredCategory}
          setFilteredCategory={setFilteredCategory}
          categories={categories} // categories from useMemo
          listView={listView}     // Current view state ("predicted", "saved", "shop")
          setListView={setListView} // Setter for "predicted", "saved", "shop"
          handleSelectAll={selectAllItems} // selectAllItems for "predicted" items
          handleSelectNone={clearAllItems}
          vendor={vendor} // This vendor is for the shop view in EnhancedControls if it's used there
          setVendor={setVendor} // This setVendor is for the shop view
        />
  
        {isLoadingGroceries && listView !== 'shop' ? (
            <div className="flex justify-center py-8">
              <Loader size={48} className="animate-spin text-emerald-500" />
            </div>
        ) : listView === 'shop' ? (
              <ShopProductsSection
                initialVendor={shopVendor} // Or simply `vendor` if `shopVendor` is the same as the general `vendor` state
                onShopProductsUpdate={handleShopProductsUpdate} // Pass the handler from context
                theme={theme}
                selectedItems={selectedItems}
                onQuantityChange={handleQuantityChange}
                userId={userId}
              />
        ) : (
          currentDisplayItems.length === 0 && !isLoadingGroceries ? (
            <div className="text-center py-10 text-gray-500 dark:text-gray-400">
              No {listView === 'predicted' ? 'predicted' : 'saved'} items found for this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 mt-4">
              {currentDisplayItems.map(item => (
                <ShopProductCard
                  key={item.id} // item.id is db_id
                  id={item.id}  // item.id is db_id
                  image_url={item.image_url} 
                  product_name={item.item_name}
                  price={item.price || 0} // item.price is number
                  // was_price and save_amount are not on GroceryItem type, add if needed or handle in card
                  category={item.category}
                  selectedQuantity={selectedItems[item.id]?.quantity || 0}
                  onQuantityChange={handleQuantityChange} // page's handler
                  theme={theme}
                  woolworths={!!item.woolworths_product_id}
                  coles={!!item.coles_product_id}
                  estimated_next_purchase={item.estimated_next_purchase}
                  predicted_quantity={item.predicted_quantity ? Math.ceil(item.predicted_quantity) : undefined}
                />
              ))}
            </div>
          )
        )}
      </div>
    );
  }

  const handleCartVendorFilterChange = useCallback(
    (newVendor: Vendor) => { // Vendor here is 'woolworths' | 'coles'
      setVendorFilter(newVendor); // This is from useCart context for SideCart
    },
    [setVendorFilter]
  );

  const renderShopView = () => (
      <ShopProductsSection
        initialVendor={shopVendor} 
        onShopProductsUpdate={handleShopProductsUpdate}
        theme={theme}
        selectedItems={selectedItems}
        onQuantityChange={handleQuantityChange} 
        userId={userId}
      />
  );

  function toggleItemSelectionHelper(
    itemId: number, // This should be db_id
    store: "woolworths" | "coles",
    selection: typeof globalSelection, // This state seems specific to comparison view
    setSelection: React.Dispatch<React.SetStateAction<typeof globalSelection>>
  ) {
    setSelection((prev) => ({
      ...prev,
      [itemId]: {
        ...(prev[itemId] || { woolworths: false, coles: false }), // Ensure previous state for item exists
        [store]: !prev[itemId]?.[store],
      },
    }));
  }
  
  const idsKeyForComparison = useMemo( // Renamed to avoid conflict
    () => selectedGroceryItemsForComparison.map(i => i.id).sort().join(","), 
    [selectedGroceryItemsForComparison]
  );

  useEffect(() => {
    if (viewMode !== "comparison" || !idsKeyForComparison) {
      if (viewMode === "comparison" && !idsKeyForComparison) {
        console.log("⚠️ No side‐cart items to compare:", selectedGroceryItemsForComparison);
      }
      return;
    }
  
    const payload = selectedGroceryItemsForComparison.map(item => {
      // item is GroceryItem, item.id is db_id
      return {
        groceryId: item.id, 
        woolworthsId: item.woolworths_product_id || null,
        colesId: item.coles_product_id || null,
        itemName: item.item_name || "",
      };
    });
    
    console.log("▶️ compare_prices payload:", payload);
    if (payload.length === 0) {
        setPriceComparisons({}); // Clear comparisons if no items
        return;
    }
  
    fetch(`${API_URL}/compare_prices`, {
      method:      "POST",
      credentials: "include",
      headers:     { "Content-Type": "application/json" },
      body:        JSON.stringify({ items: payload }),
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
        return res.json();
      })
      .then(data => {
        console.log("✅ compare_prices response:", data);
        setPriceComparisons(data);
      })
      .catch(err => {
          console.error("❌ compare_prices error:", err);
          setPriceComparisons({}); // Clear or set error state for comparisons
      });
  }, [viewMode, idsKeyForComparison, selectedGroceryItemsForComparison]); // selectedGroceryItemsForComparison is needed if payload depends on it directly

  const onClearAllInSideCart = () => { // Renamed to be specific to SideCart call
    const newSelected = { ...selectedItems };
    Object.keys(newSelected).forEach((idStr) => { // idStr is string key
      const id = Number(idStr);
      if (newSelected[id]) { // Check if item exists
        newSelected[id].quantity = 0;
      }
    });
    setSelectedItems(newSelected);
  };
  
  if (sessionLoading || isSetupLoading) { // Combined loading state for initial shell
    const loadingText = sessionLoading ? "Authenticating..." : "Loading setup...";
    return (
      <div className={`${
        theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"
      } relative z-0 min-h-screen overflow-hidden flex flex-col items-center justify-center`}>
        <Loader size={48} className="animate-spin text-emerald-500" />
        <p className="mt-4 text-lg">{loadingText}</p>
      </div>
    );  
  }   

  // Main return
  return (
    <div className={`${ theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} relative z-0 min-h-screen overflow-hidden`}>
      {/* Background Effects ... */}
      <motion.div
        animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{ background: theme === "dark" ? "linear-gradient(to right, #7dd3fc, #a78bfa)" : "linear-gradient(to right, #d1fae5, #cffafe)"}}
      />
      <motion.div
        animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{ background: theme === "dark" ? "linear-gradient(to right, #60a5fa, #8b5cf6)" : "linear-gradient(to right, #e0f2fe, #c7d2fe)"}}
      />

      <NavBar
        theme={theme}
        toggleTheme={toggleTheme}
        onCartClick={toggleCart}
        cartCount={totalItemsInCart}
      />

      <div className="flex h-[calc(100vh-4rem)] pt-16"> {/* Adjusted height for NavBar */}
        <Sidebar theme={theme} userName={userName} stats={stats} />

        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-7xl mx-auto"> {/* Increased max-width slightly */}
            { !effectiveCompleteSetup && viewMode !== 'comparison' && (
                 <SmartSetupSteps
                    extensionInstalled={extensionInstalled}
                    onboardingComplete={onboardingComplete}
                    invoicesUploaded={invoicesUploaded}
                    totalInvoices={totalInvoices}
                    onUploadClick={() => {/* TODO: Trigger modal or view for InvoiceUploader */}}
                    onGuideClick={() => {/* TODO: Link to guide */}}
                    onRefresh={() => { /* TODO: Function to re-check setup status */ }}
                 />
            )}

            { effectiveCompleteSetup && viewMode === "groceries" && renderGroceriesView() }
            { effectiveCompleteSetup && viewMode === "shop" && renderShopView() }
            
            { viewMode === "comparison" && (
              <GlobalPriceComparisonView
                items={selectedGroceryItemsForComparison} // Already filtered for quantity > 0
                catalog={catalog}                       
                selectedItems={globalSelection} // This is for the checkboxes in comparison view
                comparisons={priceComparisons}
                onToggle={toggleItemSelectionHelper} // For comparison view checkboxes
                theme={theme}
                onBack={() => setViewMode("groceries")} // Or 'shop' if preferred
              />
            )}

            { groceriesError && effectiveCompleteSetup && viewMode !== 'comparison' && (
                <div className="text-center py-10 text-red-500 dark:text-red-400">
                    <p>Error loading groceries: {groceriesError}</p>
                    <button 
                        onClick={handleInvoiceUploadSuccess} // Re-fetch groceries
                        className="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                        Retry
                    </button>
                </div>
            )}

          </div>
        </main>
      </div>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-20 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
      >
        <MessageCircle size={24} />
      </motion.button>

      <ChatWindow
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        chatInput={chatInput}
        setChatInput={setChatInput}
        chatResponse={chatResponse}
        chatLoading={chatLoading}
        handleChatSubmit={handleChatSubmit}
      />

      <SideCart
        isOpen={showCart}
        onClose={toggleCart}
        selectedItems={selectedItems} // { db_id: { quantity, price } }
        groceryItems={allProductsForCart} // GroceryItem[] - master list of all potential items
        onQuantityChange={handleQuantityChange} // page's main handler
        onClearAll={onClearAllInSideCart} // specific clear for side cart
        vendorFilter={vendorFilter} // from context
        setVendorFilter={handleCartVendorFilterChange} // page's handler for context update
        sendToStore={sendToStore} // from context
        sendToBoth={sendToBoth}   // from context
      />
    </div>
  );
}