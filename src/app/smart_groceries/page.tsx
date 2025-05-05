"use client";
import React, { useState, useEffect, useCallback } from "react";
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
import ProductCard from "../components/ProductCard";
import EnhancedControls from "../components/EnhancedControls";
import EnhancedTabs from "../components/EnhancedTabs";
import NextShopView from "./NextShopView";
import NavBar from "../components/Header";
import SmartSetupSteps from "../components/dashboard/SmartSetupSteps";
import { useCart } from "@/contexts/CartContext";
import InvoiceUploader from "../components/invoices/InvoiceUploader";

// Define your API endpoint
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
const DEBUG_FORCE_LOADING = false;
const DEBUG_FORCE_NO_INVOICES = false;
const DEBUG_COMPLETE_SETUP = true;

// ==========================
// Type Definitions & Utilities
export type GroceryItem = {
  id: number;
  item_name: string;
  price: string;
  predicted_quantity?: string;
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
  const [priceComparisons, setPriceComparisons] = useState<{ [id: number]: { woolworths?: { price: number }, coles?: { price: number } } }>({});
  const [predictedSavings, setPredictedSavings] = useState(0);
  const [userName, setUserName] = useState("Your Username");
  const [categories, setCategories] = useState<string[]>([]);
  const [showCart, setShowCart] = useState(false);
  const toggleCart = () => setShowCart((prev) => !prev);
  const [extensionInstalled, setExtensionInstalled] = useState(true);
  const [invoicesUploaded, setInvoicesUploaded] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(true);
  const [redirectOnComplete, setRedirectOnComplete] = useState(true);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const effectiveInvoicesLoading = invoicesLoading;
  const effectiveTotalInvoices = DEBUG_FORCE_NO_INVOICES ? 0 : totalInvoices;
  const [showUploader, setShowUploader] = useState(false);
  const [shopVendor, setShopVendor] = useState<"woolworths"|"coles">("woolworths");
  const [shopProductsByVendor, setShopProductsByVendor] = useState<{
    woolworths: ShopProduct[];
    coles:     ShopProduct[];
  }>({
    woolworths: [],
    coles:      [],
  });

  const effectiveCompleteSetup = DEBUG_COMPLETE_SETUP 
  ? true 
  : (extensionInstalled && invoicesUploaded && onboardingComplete);
  useEffect(() => {
    const savedShop = localStorage.getItem("myApp_shopProducts")
    if (!savedShop) return
  
    const parsed = JSON.parse(savedShop)
    if (Array.isArray(parsed)) {
      // old shape — assume it was all Woolworths (or spread however you like)
      setShopProductsByVendor({
        woolworths: parsed,
        coles: [],
      })
    } else {
      // correct shape
      setShopProductsByVendor(parsed)
    }
  }, [])
  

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
    function handleExtensionPing(event: MessageEvent) {
      if (typeof event.data === "string" && event.data.includes("Loaded and waiting for messages")) {
        console.log("[EXTENSION DETECTED] ✅");
        setExtensionInstalled(true);
      }
    }
  
    window.addEventListener("message", handleExtensionPing);
  
    return () => {
      window.removeEventListener("message", handleExtensionPing);
    };
  }, []);


  useEffect(() => {
    if (!session || !userId) return;
    setInvoicesLoading(true);
    const uid = userId;
  

    // 1) pull profile + invoices
    const checkProfileAndInvoices = async () => {
      try {
        const { data: prefs, error: pErr } = await supabase
          .from("users")
          .select("onboarding_complete,onboarding_intro_complete")
          .eq("user_id", uid)
          .maybeSingle();
        if (pErr) throw pErr;

        const { count: invoiceCount, error: iErr } = await supabase
          .from("invoices")
          .select("id", { count: "exact", head: true })
          .eq("user_id", uid);
        if (iErr) throw iErr;

        setTotalInvoices(invoiceCount ?? 0);
        const hasInvoices = (invoiceCount ?? 0) > 0;
        setInvoicesUploaded(hasInvoices);
        setShowInvoiceReminder(!hasInvoices);
        setShowOnboardingReminder(!prefs?.onboarding_complete);
        setNotificationCount(
          (!prefs?.onboarding_intro_complete ? 1 : 0) +
          (!hasInvoices ? 1 : 0)
        );
      } catch (err: any) {
        console.error("[ERROR] profile/invoice:", err);
        setShowOnboardingReminder(true);
        setShowInvoiceReminder(true);
      }
    };

    // 2) fetch + group groceries
    const fetchGroceries = async () => {
      try {
        const [{ data: predicted, error: predErr }, { data: ordered, error: ordErr }] =
          await Promise.all([
            supabase
              .from("predicted_groceries")
              .select("*")
              .eq("user_id", uid),
            supabase
              .from("grocery_items")
              .select("*")
              .eq("user_id", uid),
          ]);
        if (predErr) throw predErr;
        if (ordErr) throw ordErr;

        const attachImage = (arr: any[]) =>
          arr.map(i => ({ ...i, image_url: i.image_url ?? null }));
        const groupBy = (arr: any[]) =>
          arr.reduce((acc, i) => {
            const cat = i.category || "Uncategorized";
            (acc[cat] ??= []).push(i);
            return acc;
          }, {} as Record<string, GroceryItem[]>);

        const groupedPredicted = groupBy(attachImage(predicted || []));
        const groupedOrdered = groupBy(attachImage(ordered || []));

        setGroceries(groupedPredicted);
        setOrderedGroceries(groupedOrdered);
        if (Object.keys(groupedOrdered).length > 0) {
          setActiveTab("ordered");
          setListView("predicted");
        } else {
          setActiveTab("predicted");
          setListView("predicted");
        }

        const catSet = new Set<string>(["all", ...Object.keys(groupedPredicted), ...Object.keys(groupedOrdered)]);
        setCategories(Array.from(catSet));
        setFilteredCategory("all");
      } catch (err) {
        console.error("[ERROR] Fetching groceries failed:", err);
      }
    };

       // 3) kick off both and stop loader when done
       Promise.all([checkProfileAndInvoices(), fetchGroceries()])
         .catch(err => console.error(err))
         .finally(() => setInvoicesLoading(false));
      }, [session, userId]);
  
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

        // …plus both vendors’ shop products
        ...allShopProducts.map((p) => ({
          id: p.id,
          item_name: p.product_name,
          category: "Shop Products",
          price: p.price?.toString() ?? "0",
          woolworths_product_id: p.woolworths_product_id,
          coles_product_id: p.coles_product_id,
          image_url: p.image_url ?? null,
        })),
      ])
    : [];

  // Compute selected items for the SideCart
  const selectedGroceryItems = itemsToRender.filter((item) => selectedItems[item.id]?.quantity > 0);

  // -----------------------
 
  const renderGroceriesView = () => {
    // pick the source data based on listView
    const source =
      listView === "predicted"
        ? groceries ?? {}
        : orderedGroceries ?? {};



  return (
    <div>
    <EnhancedControls
      filteredCategory={filteredCategory}
      setFilteredCategory={setFilteredCategory}
      categories={categories}              // ← pass your categories state here
      listView={listView}
      setListView={setListView}
      handleSelectAll={handleSelectAll}
      handleSelectNone={handleSelectNone}
    />

    </div>
  );
};

const handleShopProductsUpdate = useCallback(
  (items: ShopProduct[], vendor: Vendor) => {
    setShopProductsByVendor(prev => ({
      ...prev,
      [vendor]: items,
    }));
  },
  [setShopProductsByVendor] // setX is stable, so this is effectively `[]`
);

const handleCartVendorFilterChange = useCallback(
  (vendor: Vendor) => {
    setVendorFilter(vendor);
  },
  [setVendorFilter]
);


// 3) Updated renderShopView
const renderShopView = () => (
  <ShopProductsSection
    vendor={shopVendor}
    onShopProductsUpdate={handleShopProductsUpdate}      // ← stable now
    setCartVendorFilter={handleCartVendorFilterChange}  // ← stable now
    onQuantityChange={handleQuantityChange}             // ← stable now
    selectedItems={selectedItems}
    theme={theme}
  />
);

  // Render for Comparison view
  const renderComparisonView = () => (
    <div>
      <GlobalPriceComparisonView
        items={selectedGroceryItems}
        onBack={() => setViewMode("groceries")}
        selectedItems={globalSelection}
        toggleItemSelection={(itemId, store) =>
          toggleItemSelectionHelper(itemId, store, globalSelection, setGlobalSelection)
        }
        priceComparisons={priceComparisons}
        theme={theme}
      />
    </div>
  );
  
  

  // -----------------------
  // Initialize global selection for Price Comparison when in that view
  useEffect(() => {
    if (viewMode === "comparison") {
      const initialGlobal: { [id: number]: { woolworths: boolean; coles: boolean } } = { ...globalSelection };
      selectedGroceryItems.forEach((item) => {
        if (!initialGlobal[item.id]) {
          initialGlobal[item.id] = { woolworths: false, coles: false };
        }
      });
      if (JSON.stringify(initialGlobal) !== JSON.stringify(globalSelection)) {
        setGlobalSelection(initialGlobal);
      }
    }
  }, [viewMode, selectedGroceryItems, globalSelection]);

  // -----------------------
  // SideCart Drawer functions
  const onClearAll = () => {
    const newSelected = { ...selectedItems };
    Object.keys(newSelected).forEach((id) => {
      newSelected[Number(id)].quantity = 0;
    });
    setSelectedItems(newSelected);
  };
  
  
  // -----------------------
  // Main Render
// ── inside src/app/smart_groceries/page.tsx ──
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
          {viewMode === "comparison" && renderComparisonView()}
          {viewMode === "groceries" && (
  <AnimatePresence mode="wait">
  {effectiveInvoicesLoading ? (
    <motion.div key="loading">…Loading UI…</motion.div>
  ) : !effectiveCompleteSetup ? (
     <motion.div key="setup">
       <SmartSetupSteps
         extensionInstalled={extensionInstalled}
         invoicesUploaded={invoicesUploaded}
         onboardingComplete={onboardingComplete}
         redirectOnComplete={redirectOnComplete}
         onUploadClick={() => setShowUploader(true)}
       />
     </motion.div>
    ) : (
      <motion.div key="nextshop">
        <NextShopView
          groceries={groceries}
          orderedGroceries={orderedGroceries}
          listView={listView}
          setListView={setListView}
          filteredCategory={filteredCategory}
          setFilteredCategory={setFilteredCategory}
          selectedItems={selectedItems}
          setSelectedItems={setSelectedItems}
          handleQuantityChange={handleQuantityChange}
          theme={theme}
        />
      </motion.div>
    )}

    {showUploader && (
      <motion.div key="uploader">
        <InvoiceUploader /* …props… */ />
      </motion.div>
    )}
  </AnimatePresence>
)}        </div>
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
      groceryItems={itemsToRender}
      onQuantityChange={handleQuantityChange}
      onClearAll={clearAllItems}
      vendorFilter={vendorFilter}
      setVendorFilter={setVendorFilter}
      sendToStore={sendToStore}
      sendToBoth={sendToBoth}
    />
  </div>
);
