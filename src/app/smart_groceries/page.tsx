"use client";
import React, { useState, useMemo, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  User,
  CalendarIcon,
  Heart,
  Settings,
  Receipt,
  Minus,
  Plus,
  ShoppingCart,
  MessageCircle,
  Bell,
  Loader, 
  Check,
  Sun,
  Moon,
  Tag,
} from "lucide-react";
import ChatWindow from "@/components/ChatWindow";
import AnimatedLogo from "@/components/AnimatedLogo2";
import ShopProductsSection, { Vendor, ShopProduct } from './ShopProductsSection'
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


// Define your API endpoint
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
const DEBUG_FORCE_LOADING = false;
const DEBUG_FORCE_NO_INVOICES = false;
const DEBUG_COMPLETE_SETUP = false;

// ==========================
// Type Definitions & Utilities
export type GroceryItem = {
  id: number;
  item_name: string;
  price: string;
  predicted_quantity?: string;
  estimated_next_purchase?: string;   // ← add this
  woolworths_product_id?: string;
  coles_product_id?: string;
  category: string;
  image_url?: string; 
};



export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

export default function SmartGroceries() {
  const router = useRouter();


    // 1) Session state
    const [session, setSession] = useState<any>(null)
    const [userId,  setUserId]  = useState<string>('')

  const [theme, setTheme] = useState("light"); // "dark" or "light"
  const { selectedItems, setSelectedItems, vendorFilter, setVendorFilter, sendToStore, sendToBoth } = useCart();
  const [groceries, setGroceries] = useState<GroceriesData | null>(null);
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData | null>(null);
  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  const [activeTab, setActiveTab] = useState<"predicted" | "ordered" | null>(null);
  const [viewMode, setViewMode] = useState<"groceries" | "shop" | "comparison">("groceries");
  const [selectPredictedMode, setSelectPredictedMode] = useState<"none"|"all">("none");
  const [listView, setListView] = useState<"predicted" | "saved">("saved");
  const [sectionSelectMode, setSectionSelectMode] = useState<"none" | "all">("none");
  const [selectMode, setSelectMode] = useState<"all"|"none">("none");
  const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [notificationCount, setNotificationCount] = useState(0);
  const [chatLoading, setChatLoading] = useState(false);
  const [globalSelection, setGlobalSelection] = useState<{ [id: number]: { woolworths: boolean; coles: boolean } }>({});
  const [priceComparisons, setPriceComparisons] = useState<Record<
  number,
  { woolworths: number | null; coles: number | null }
>>({});
  const [predictedSavings, setPredictedSavings] = useState(0);
  const [userName, setUserName] = useState("Your Username");
  const [showCart, setShowCart] = useState(false);
  const toggleCart = () => setShowCart((prev) => !prev);

  const [redirectOnComplete, setRedirectOnComplete] = useState(true);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const effectiveInvoicesLoading = invoicesLoading;
  const [showUploader, setShowUploader] = useState(false);
  const [shopVendor, setShopVendor] = useState<"woolworths"|"coles">("woolworths");
  const { shopProductsByVendor, handleShopProductsUpdate } = useCart();
  const [storeFilter, setStoreFilter] = useState<'all'|'woolworths'|'coles'>('all');
  
    // Setup state
    const [extensionInstalled, setExtensionInstalled] = useState(false);
    const [onboardingComplete, setOnboardingComplete] = useState(false);
    const [invoicesUploaded,   setInvoicesUploaded]   = useState(true);
    const [totalInvoices,      setTotalInvoices]      = useState(0);
    const [isSetupLoading,     setIsSetupLoading]     = useState(true);

    const effectiveCompleteSetup = DEBUG_COMPLETE_SETUP
    ? true
    : (extensionInstalled && invoicesUploaded && onboardingComplete);


    // 1. flatten the two sources
const predictedItemsFlat = useMemo(
  () => Object.values(groceries ?? {}).flat(),
  [groceries]
);
const orderedItemsFlat = useMemo(
  () => Object.values(orderedGroceries ?? {}).flat(),
  [orderedGroceries]
);

// 2. pick which source we’re showing
const itemsToList = listView === "predicted"
  ? predictedItemsFlat
  : orderedItemsFlat;

// 3. filter by the selected category
const filteredItems = useMemo(() => {
  return filteredCategory === "all"
    ? itemsToList
    : itemsToList.filter(item => item.category === filteredCategory);
}, [itemsToList, filteredCategory]);

// 4. group into buckets by `item.category`
const groupedItems = useMemo(() => {
  return filteredItems.reduce((acc, item) => {
    const cat = item.category || "Uncategorized";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {} as Record<string, typeof filteredItems>);
}, [filteredItems]);

// 5. rebuild your category list for the dropdown
const categories = useMemo(
  () => ["all", ...Object.keys(groupedItems)],
  [groupedItems]
);
  // … inside SmartGroceries(), *before* any session‐dependent effects:
useEffect(() => {
  function handleExt(e: MessageEvent) {
    if (e.source === window && e.data?.action === "extensionLoaded") {
      setExtensionInstalled(true);
    }
  }
  window.addEventListener("message", handleExt);
  // ping once immediately
  window.postMessage({ action: "pingExtension" }, "*");
  return () => window.removeEventListener("message", handleExt);
}, []);


  useEffect(() => {
    localStorage.setItem("myApp_selectedItems", JSON.stringify(selectedItems))
  }, [selectedItems])

  useEffect(() => {
    localStorage.setItem("myApp_shopProducts", JSON.stringify(shopProductsByVendor))
  }, [shopProductsByVendor])


  useEffect(() => {
    // Fetch the current session once
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUserId(session?.user?.id ?? '');
    });
  
    // Also listen for changes (e.g. on login/logout)
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUserId(session?.user?.id ?? '');
    });
  
    return () => {
      listener?.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session || !userId) return;
  
    async function bootstrap() {
      // A) ping the extension
      const ext = await new Promise<boolean>(resolve => {
        function onMsg(e: MessageEvent) {
          if (e.source === window && e.data?.action === "extensionLoaded") {
            window.removeEventListener("message", onMsg);
            resolve(true);
          }
        }
        window.addEventListener("message", onMsg);
        window.postMessage({ action: "pingExtension" }, "*");
        setTimeout(() => {
          window.removeEventListener("message", onMsg);
          resolve(false);
        }, 500);
      });
      setExtensionInstalled(ext);
  
      // B) pull onboarding flag + invoice count
      const [{ data: prefs, error: pErr }, { count = 0, error: iErr }] =
        await Promise.all([
          supabase
            .from("users")
            .select("onboarding_complete,onboarding_intro_complete")
            .eq("user_id", userId)
            .maybeSingle(),
          supabase
            .from("invoices")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId),
        ]);
  
      if (!pErr) {
        const hasOnboarded = !!prefs?.onboarding_complete;
        setOnboardingComplete(hasOnboarded);
        setShowOnboardingReminder(!hasOnboarded);
      }
      if (!iErr) {
        setTotalInvoices(count);
        const hasInv = count > 0;
        setInvoicesUploaded(hasInv);
        setShowInvoiceReminder(!hasInv);
      }
  
      // C) done
      setIsSetupLoading(false);
    }
  
    bootstrap();
  }, [session, userId]);


// inside your SmartGroceries component, after you’ve initialized session and userId:
// inside SmartGroceries, after your session + userId setup:

async function fetchGroceries() {
  try {
    // 1) Pull both predicted & ordered lists in parallel
    const [
      { data: predicted = [], error: pErr },
      { data: ordered   = [], error: oErr },
    ] = await Promise.all([
      supabase
        .from("predicted_groceries")
        .select("*")
        .eq("user_id", userId),
      supabase
        .from("grocery_items")
        .select("*")
        .eq("user_id", userId),
    ]);
    if (pErr) throw pErr;
    if (oErr) throw oErr;

    // 2) Build lookup: item_name → { next purchase, qty }
    const predMap = new Map<
      string,
      { estimated_next_purchase: string; predicted_quantity: number }
    >();
    predicted.forEach((p: any) => {
      predMap.set(p.item_name, {
        estimated_next_purchase: p.estimated_next_purchase,
        predicted_quantity:      p.predicted_quantity,
      });
    });

    // 3) Normalize any array by attaching image + prediction fields
    const normalize = (arr: any[]) =>
      arr.map(i => ({
        ...i,
        image_url:               i.image_url ?? undefined,
        estimated_next_purchase: predMap.get(i.item_name)?.estimated_next_purchase,
        predicted_quantity:      predMap.get(i.item_name)
                                  ?.predicted_quantity
                                  .toString(),
      }));

    // 4) Group by category
    const groupBy = (arr: any[]) =>
      arr.reduce((acc, item) => {
        const cat = item.category || "Uncategorized";
        ;(acc[cat] ??= []).push(item);
        return acc;
      }, {} as Record<string, GroceryItem[]>);

    const groupedPredicted = groupBy(normalize(predicted));
    const groupedOrdered   = groupBy(normalize(ordered));

    // 5) Update React state
    setGroceries(groupedPredicted);
    setOrderedGroceries(groupedOrdered);

    // Pick default tab based on whether we actually have any predictions
    const hasAnyPrediction = Object.values(groupedPredicted).flat().length > 0;
    setListView(hasAnyPrediction ? "predicted" : "saved");

    // Rebuild the category filter list
    const cats = new Set<string>([
      "all",
      ...Object.keys(groupedPredicted),
      ...Object.keys(groupedOrdered),
    ]);
    setCategories(Array.from(cats));
    setFilteredCategory("all");
  } catch (err) {
    console.error("[ERROR] Fetching groceries failed:", err);
  }
}

// Trigger fetchGroceries whenever session + userId are ready
useEffect(() => {
  if (!session || !userId) return;
  fetchGroceries();
}, [session, userId]);


  

// 2. Helper to pull grams/kg out of a name
function parseGrams(name: string): number {
  const kg = name.match(/(\d+(?:\.\d+)?)\s?kg/i);
  if (kg) return parseFloat(kg[1]) * 1000;
  const g = name.match(/(\d+(?:\.\d+)?)\s?g/i);
  return g ? parseFloat(g[1]) : 0;
}

// 3. catalog state
const [catalog, setCatalog] = useState<CatalogEntry[]>([]);

/// page.tsx (inside your useEffect for loadCatalog)
useEffect(() => {
  if (viewMode !== "comparison") return;

  async function loadCatalog() {
    const [colesRes, woolRes] = await Promise.all([
      fetch(`${API_URL}/coles_products`).then((r) => r.json()),
      fetch(`${API_URL}/woolworths_products`).then((r) => r.json()),
    ]);

    const merged: CatalogEntry[] = [
      ...colesRes.map((p: any) => ({
        fuseId: `c_${p.id}`,
        store: "coles" as const,
        id: p.id,
        name: p.name.toLowerCase().replace(/[^a-z0-9\s]/gi, "").trim(), // 👈 normalized
        unitSize: parseGrams(p.name),
        price: p.price,
      })),
      ...woolRes.map((p: any) => ({
        fuseId: `w_${p.id}`,
        store: "woolworths" as const,
        id: p.id,
        name: p.name.toLowerCase().replace(/[^a-z0-9\s]/gi, "").trim(), // 👈 normalized
        unitSize: parseGrams(p.name),
        price: p.price,
      })),
    ];

    setCatalog(merged);
  }

  loadCatalog();
}, [viewMode]);

    
  function selectAllDbItems() {
    if (!orderedGroceries) return;
    // flatten every category into one array
    const allDb = Object.values(orderedGroceries).flat();
    setSelectedItems(prev => {
      const next = { ...prev };
      allDb.forEach(item => {
        // if we haven’t seen this id yet, give it an entry at qty=0
        if (!(item.id in next)) {
          next[item.id] = {
            quantity: 0,
            price: parseFloat(item.price) || 0
          };
        }
      });
      return next;
    });
  }
  
  const allShopProducts = (["woolworths", "coles"] as Vendor[])
  .flatMap(v => shopProductsByVendor[v] ?? [])

  const allDbPredicted  = Object.values(groceries        ?? {}).flat();
  const allDbOrdered    = Object.values(orderedGroceries ?? {}).flat();

  const allProductsForCart: GroceryItem[] = [
    ...allDbPredicted,
    ...allDbOrdered,
    ...allShopProducts,
  ];

  const deduplicateItems = (items: GroceryItem[]): GroceryItem[] => {
    const unique: Record<number, GroceryItem> = {};
    items.forEach((i) => {
      if (!unique[i.id]) unique[i.id] = i;
    });
    return Object.values(unique);
  };

const getGroceryItemById = (
  id: number,
  groceries: GroceriesData | null,
  orderedGroceries: GroceriesData | null
): GroceryItem | undefined => {
  let allItems: GroceryItem[] = [];
  if (groceries) allItems = allItems.concat(Object.values(groceries).flat());
  if (orderedGroceries) allItems = allItems.concat(Object.values(orderedGroceries).flat());
  return allItems.find((item) => item.id === id);
};

  
const allItemsLookup = [
  ...Object.values(groceries ?? {}).flat(),
  ...Object.values(orderedGroceries ?? {}).flat(),
  ...allShopProducts,      // ← now defined!
];


  function selectAllItems() {
    if (!groceries) return;
    const allItems = Object.values(groceries).flat();
    const filled: { [key: number]: SelectedItem } = {};
    allItems.forEach(item => {
      const qty = item.predicted_quantity
        ? Math.ceil(parseFloat(item.predicted_quantity))
        : 0;
      filled[item.id] = { quantity: qty, price: parseFloat(item.price) || 0 };
    });
    setSelectedItems(filled);
  }
  // -----------------------
  // Select All and Clear All functions
  const clearAllItems = () => {
    const cleared: { [key: number]: SelectedItem } = {};
    Object.keys(selectedItems).forEach(k => {
      const id = Number(k);
      cleared[id] = { quantity: 0, price: selectedItems[id].price };
    });
    setSelectedItems(cleared);
  };
  
  // -----------------------
  // Load Theme
  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "dark";
    setTheme(storedTheme as "dark" | "light");
  }, []);
  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);
  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));



  // -----------------------
  // Compute Total Price
  useEffect(() => {
    const total = Object.values(selectedItems).reduce((sum, { quantity, price }) => sum + quantity * price, 0);
    setTotalPrice(total);
  }, [selectedItems]);

    // Compute totalItems
    const totalItems = Object.values(selectedItems).reduce(
      (sum, item) => sum + item.quantity,
      0
    );

    // Package into the SidebarStats shape
    const stats: SidebarStats = {
      totalItems,
      totalPrice,
      predictedSavings,
    };
  // -----------------------
  



  // -----------------------
  // Handle Chat Submission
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
        setChatResponse("⚠️ Failed to get a response. Please try again.");
      }
    } catch (error) {
      setChatResponse("⚠️ Network error. Please try again.");
    } finally {
      setChatLoading(false);
      setChatInput("");
    }
  };

  // -----------------------
  // Handle Quantity Change for Items (for both Groceries and Shop Products)
  const handleQuantityChange = useCallback(
    (id: number, change: number, price: number) => {
      setSelectedItems(prev => {
        const existing = prev[id] || { quantity: 0, price };
        const newQuantity = Math.max(0, existing.quantity + change);
        return {
          ...prev,
          [id]: { quantity: newQuantity, price: existing.price }
        };
      });
    },
    [setSelectedItems]
  );

  const itemsToRender = activeTab
    ? deduplicateItems([
        // predicted vs ordered groceries
        ...Object.entries(
          activeTab === "predicted" ? groceries ?? {} : orderedGroceries ?? {}
        )
          .filter(
            ([cat]) => filteredCategory === "all" || cat === filteredCategory
          )
          .flatMap(([cat, items]) =>
            items.map((item) => ({ ...item, category: cat.trim() }))
          ),

          ...allShopProducts.map((p) => ({
            id: p.id,
            item_name: p.product_name ?? "",
            price: p.price?.toString() ?? "0",
            predicted_quantity: "1",
            woolworths_product_id: p.woolworths_product_id,
            coles_product_id: p.coles_product_id,
            category: p.category_path ?? "Shop Products",
            image_url: p.image_url ?? null,
          }))
          
      ])
    : [];

// 1) dedupe the full cart (predicted + ordered + next‑shop)
const uniqueCart = deduplicateItems(allProductsForCart);

// 2) pick out only the ones the user actually added (quantity > 0)
const selectedGroceryItems = uniqueCart.filter(
  item => selectedItems[item.id]?.quantity > 0
);
// 2) Then, inside your SmartGroceries component, add this helper *below* your hooks:
function renderGroceriesView() {
  const predictedItems = Object.values(groceries ?? {}).flat();
  const orderedItems   = Object.values(orderedGroceries ?? {}).flat();

  const showingPredicted = listView === "predicted";
  return (
    <div>
      {/* 1) If we’re on Predicted and _there are no_ predictedItems, show the inline uploader */}
      {showingPredicted && predictedItems.length === 0 && (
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
              onSuccess={() => {
                setInvoicesUploaded(true);
                fetchGroceries();
              }}
            />
          </div>
        </motion.div>
      )}

      {/* 2) Your existing controls */}
      <EnhancedControls
        filteredCategory={filteredCategory}
        setFilteredCategory={setFilteredCategory}
        categories={categories}
        listView={listView}
        setListView={setListView}
        handleSelectAll={selectAllItems}
        handleSelectNone={clearAllItems}
      />

{/* 3) The grid: if showingPredicted use predictedItems else use orderedItems */}
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
        {(showingPredicted ? predictedItems : orderedItems).map(item => (
          <ShopProductCard
            key={item.id}
            id={item.id}
            image_url={item.image_url}
            product_name={item.product_name}
            price={parseFloat(item.price as string) || 0}
            was_price={item.was_price}
            save_amount={item.save_amount}
            category={item.category_path}
            selectedQuantity={selectedItems[item.id]?.quantity || 0}
            onQuantityChange={handleQuantityChange}
            theme={theme}
            woolworths={!!item.woolworths_product_id}
            coles={!!item.coles_product_id}
            estimated_next_purchase={item.estimated_next_purchase}
            predicted_quantity={Math.ceil(Number(item.predicted_quantity) || 0)}
          />
        ))}
      </div>
    </div>
  );
}

const handleCartVendorFilterChange = useCallback(
  (vendor: Vendor) => {
    setVendorFilter(vendor);
  },
  [setVendorFilter]
);


// 3) Updated renderShopView
const renderShopView = () => (
    <ShopProductsSection
      initialVendor={shopVendor}
      onShopProductsUpdate={handleShopProductsUpdate}
      theme={theme}
      selectedItems={selectedItems}
      onQuantityChange={handleQuantityChange}
    />
);

function toggleItemSelectionHelper(
  itemId: number,
  store: "woolworths" | "coles",
  selection: typeof globalSelection,
  setSelection: React.Dispatch<React.SetStateAction<typeof globalSelection>>
) {
  setSelection((prev) => ({
    ...prev,
    [itemId]: {
      ...prev[itemId],
      [store]: !prev[itemId]?.[store],
    },
  }));
}

  // 1) Compute a stable “key” so the effect only fires when the actual IDs change:
const idsKey = useMemo(
  () => selectedGroceryItems.map(i => i.id).sort().join(","), 
  [selectedGroceryItems]
);

// 2) Build the effect
useEffect(() => {
  // only on Comparison mode…
  if (viewMode !== "comparison") return;
  // …and only if there’s actually _something_ selected
  if (!idsKey) {
    console.log("⚠️ No side‑cart items to compare:", selectedGroceryItems);
    return;
  }

  // 3) Build a safe payload that falls back if item_name is missing
  const payload = selectedGroceryItems.map(item => {
    const isShopProduct = (item as any).product_name && !(item as any).item_name;
    return {
      groceryId: item.id,
      woolworthsId: item.woolworths_product_id ?? (isShopProduct ? (item as any).woolworths_product_id : null),
      colesId: item.coles_product_id ?? (isShopProduct ? (item as any).coles_product_id : null),
      itemName: item.item_name ?? (item as any).product_name ?? "",
    };
  });
  

  console.log("▶️ compare_prices payload:", payload);

  fetch(`${API_URL}/compare_prices`, {
    method:      "POST",
    credentials: "include",
    headers:     { "Content-Type": "application/json" },
    body:        JSON.stringify({ items: payload }),
  })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(data => {
      console.log("✅ compare_prices response:", data);
      setPriceComparisons(data);
    })
    .catch(err => console.error("❌ compare_prices error:", err));
}, [viewMode, idsKey]);  // <— note: no `selectedGroceryItems` here



  // -----------------------
  // SideCart Drawer functions
  const onClearAll = () => {
    const newSelected = { ...selectedItems };
    Object.keys(newSelected).forEach((id) => {
      newSelected[Number(id)].quantity = 0;
    });
    setSelectedItems(newSelected);
  };
  
  
  // 1) Early‐return “loader in your shell” while we’re waiting
  if (isSetupLoading) {
    return (
      <div className={`${
        theme === "dark"
          ? "bg-gray-900 text-white"
          : "bg-gray-50 text-gray-900"
      } relative z-0 min-h-screen overflow-hidden`}>
    {/* Background Effects */}
    <motion.div
      animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
      transition={{ duration: 10, repeat: Infinity }}
      className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(to right, #7dd3fc, #a78bfa)"
            : "linear-gradient(to right, #d1fae5, #cffafe)",
      }}
    />
    <motion.div
      animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
      transition={{ duration: 8, repeat: Infinity }}
      className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(to right, #60a5fa, #8b5cf6)"
            : "linear-gradient(to right, #e0f2fe, #c7d2fe)",
      }}
    />

    <NavBar
          theme={theme}
          toggleTheme={toggleTheme}
          onCartClick={toggleCart}
          cartCount={Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0)}
        />

        <div className="flex h-screen pt-16">
          <Sidebar theme={theme} userName={userName} stats={stats} />

          {/* Spinner in the <main> slot */}
          <main className="flex-1 flex items-center justify-center">
            <Loader size={48} className="animate-spin text-emerald-500" />
          </main>
        </div>
      </div>
    );  
  }   

return (
  <div
    className={`${
      theme === "dark"
        ? "bg-gray-900 text-white"
        : "bg-gray-50 text-gray-900"
    } relative z-0 min-h-screen overflow-hidden`}
  >
    {/* Background Effects */}
    <motion.div
      animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
      transition={{ duration: 10, repeat: Infinity }}
      className="pointer-events-none absolute z-[-10] top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(to right, #7dd3fc, #a78bfa)"
            : "linear-gradient(to right, #d1fae5, #cffafe)",
      }}
    />
    <motion.div
      animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
      transition={{ duration: 8, repeat: Infinity }}
      className="pointer-events-none absolute z-[-10] top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
      style={{
        background:
          theme === "dark"
            ? "linear-gradient(to right, #60a5fa, #8b5cf6)"
            : "linear-gradient(to right, #e0f2fe, #c7d2fe)",
      }}
    />

    <NavBar
      theme={theme}
      toggleTheme={toggleTheme}
      onCartClick={toggleCart}
      cartCount={Object.values(selectedItems).reduce((sum, i) => sum + i.quantity, 0)}
    />
{/* Main Layout with Sidebar */}
<div className="flex h-screen pt-16">
  <Sidebar theme={theme} userName={userName} stats={stats} />


      {/* Integrate Advisor 
      <div className="mt-8">
        <PersonalizedAdvisor />
      </div>*/}

  <main className="flex-1 overflow-y-auto px-4 py-6">
    <div className="max-w-6xl mx-auto">
      {/* TABS + ACTIONS */}
      <EnhancedTabs
        viewMode={viewMode}
        setViewMode={setViewMode}
        onSelectAll={selectAllItems}
        onSelectNone={clearAllItems}
      />

      {viewMode === "shop" && renderShopView()}

      {viewMode === "comparison" && (
        <GlobalPriceComparisonView
          items={selectedGroceryItems}
          catalog={catalog}                          // ← here!
          selectedItems={globalSelection}
          comparisons={priceComparisons}
          onToggle={toggleItemSelectionHelper}
          theme={theme}
          onBack={() => setViewMode("shop")}
        />
      )}


          {viewMode === "groceries" && (
            <AnimatePresence mode="wait">
              {effectiveInvoicesLoading ? (
                <motion.div key="loading">…Loading UI…</motion.div>
              ) : !onboardingComplete || !extensionInstalled ? (
                // Steps 1 & 2: onboarding + extension
                <motion.div key="setup">
                <SmartSetupSteps
                  userId={userId}
                  extensionInstalled={extensionInstalled}
                  invoicesUploaded={invoicesUploaded}
                  onboardingComplete={onboardingComplete}
                  redirectOnComplete={redirectOnComplete}
                  onUploadClick={() => {}}
                />
                </motion.div>
              ) : !invoicesUploaded ? (
                // Compact header + points, then uploader
                <motion.div key="uploader-compact" className="max-w-6xl mx-auto px-4">
                  {/* Only header + points */}
                  <SmartSetupSteps
                    userId={userId}
                    extensionInstalled={extensionInstalled}
                    invoicesUploaded={invoicesUploaded}
                    onboardingComplete={onboardingComplete}
                    redirectOnComplete={redirectOnComplete}
                    onUploadClick={() => {}}
                  />

                  {/* Invoice uploader underneath */}
                  <div className="mt-6 bg-white rounded-xl shadow p-6">
                    <InvoiceUploader
                      extensionInstalled={extensionInstalled}
                      onSuccess={() => {
                        setInvoicesUploaded(true);
                        fetchGroceries(); // reload predictions right away
                      }}
                    />
                  </div>
                </motion.div>
              ) : (            // Step 4: show grocery list / predictions + category filter
            <motion.div key="nextshop">
              {/* controls + category tabs */}
              <EnhancedControls
                filteredCategory={filteredCategory}
                setFilteredCategory={setFilteredCategory}
                categories={categories}      // ← new memo’d list
                listView={listView}
                setListView={setListView}
                handleSelectAll={selectAllItems}
                handleSelectNone={clearAllItems}
              />

              {/* inline uploader banner for empty Predicted tab */}
              {listView === "predicted" &&
                Object.values(groceries ?? {}).flat().length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-8"
                  >
                    <div className="p-6 bg-white rounded-xl">
                      <h3 className="text-lg font-semibold mb-2 text-gray-800">
                        Sync Invoices
                      </h3>
                      <p className="mb-4 text-gray-700">
                        We need 5 past invoices to generate your grocery predictions.
                      </p>
                      <InvoiceUploader
                      extensionInstalled={extensionInstalled}
                      onSuccess={() => {
                        setInvoicesUploaded(true);
                        fetchGroceries();
                      }}
/>
                    </div>
                  </motion.div>
                )}

    {Object.entries(groupedItems).map(([category, items]) => (
      <section key={category} className="mb-8">
        <h2 className="text-lg font-semibold mb-4">
          {category}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        {items.map(item => {
        const priceNum = parseFloat(item.price as string) || 0;
        return (
          <ShopProductCard
            key={item.id}
            id={item.id}
            image_url={item.image_url}
            product_name={item.item_name}
            price={priceNum}
            category={item.category}
            selectedQuantity={selectedItems[item.id]?.quantity || 0}
            onQuantityChange={(id, delta) =>
              handleQuantityChange(id, delta, priceNum)
            }
            theme={theme}
            woolworths={!!item.woolworths_product_id}
            coles={!!item.coles_product_id}
            estimated_next_purchase={item.estimated_next_purchase}
            predicted_quantity={Math.ceil(
              Number(item.predicted_quantity) || 0
            )}
          />
        );
      })}
    </div>
  </section>
))}

              </motion.div>
              )}
        </AnimatePresence>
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

    {/* Your fixed SideCart invocation, with real props: */}
    <SideCart
      isOpen={showCart}
      onClose={toggleCart}
      selectedItems={selectedItems}
      groceryItems={allProductsForCart}
      onQuantityChange={handleQuantityChange}
      onClearAll={clearAllItems}
      vendorFilter={vendorFilter}
      setVendorFilter={setVendorFilter}
      sendToStore={sendToStore}
      sendToBoth={sendToBoth}
    />
  </div>
);
}
