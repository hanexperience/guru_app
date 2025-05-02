"use client";
import React, { useState, useEffect } from "react";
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
import WoolworthsProductsSection, { WoolworthsProduct } from "./WoolworthsProductsSection";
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

  const [groceries, setGroceries] = useState<GroceriesData | null>(null);
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData | null>(null);
  const { selectedItems, setSelectedItems } = useCart();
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
  const [shopProducts, setShopProducts] = useState<WoolworthsProduct[]>([]);
  const toggleCart = () => setShowCart((prev) => !prev);
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [invoicesUploaded, setInvoicesUploaded] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [redirectOnComplete, setRedirectOnComplete] = useState(false);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [invoicesLoading , setinvoicesLoading ] = useState(0);
  const effectiveInvoicesLoading = DEBUG_FORCE_LOADING ? true : invoicesLoading;
  const effectiveTotalInvoices = DEBUG_FORCE_NO_INVOICES ? 0 : totalInvoices;
  const [showUploader, setShowUploader] = useState(false);


    // 1) rehydrate from localStorage once
    useEffect(() => {
      const saved = localStorage.getItem("myApp_selectedItems")
      if (saved) setSelectedItems(JSON.parse(saved))
      const savedShop = localStorage.getItem("myApp_shopProducts")
      if (savedShop) setShopProducts(JSON.parse(savedShop))
    }, [])
  
    // 2) persist whenever cart changes
    useEffect(() => {
      localStorage.setItem("myApp_selectedItems", JSON.stringify(selectedItems))
    }, [selectedItems])
    useEffect(() => {
      localStorage.setItem("myApp_shopProducts", JSON.stringify(shopProducts))
    }, [shopProducts])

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
    const uid = userId;
  
    // 1) onboarding + invoice count
    async function checkProfileAndInvoices() {
      try {
        const { data: prefs, error: pErr } = await supabase
          .from("users")
          .select("onboarding_complete,onboarding_intro_complete")
          .eq("user_id", uid)
          .maybeSingle();
        if (pErr) throw pErr;
        setShowOnboardingReminder(!prefs?.onboarding_complete);
  
        const { count: invoiceCount, error: iErr } = await supabase
        .from("invoices")
        .select("id", { count: "exact", head: true })
        .eq("user_id", uid);
      
      if (iErr) throw iErr;
      
      setTotalInvoices(invoiceCount ?? 0);  // <-- add THIS line
      const hasInvoices = (invoiceCount ?? 0) > 0;
      setShowInvoiceReminder(!hasInvoices);
        setNotificationCount(
          (!prefs?.onboarding_intro_complete ? 1 : 0) +
          (!hasInvoices ? 1 : 0)
        );
      } catch (err: any) {
        console.error("[ERROR] profile/invoice:", err.message || err);
        setShowOnboardingReminder(true);
        setShowInvoiceReminder(true);
      }
    }

    
// 2) fetch + group groceries
async function fetchGroceries() {
  try {
    // load both lists in parallel
    const [
      { data: predicted, error: predErr },
      { data: ordered,   error: ordErr }
    ] = await Promise.all([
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
    if (ordErr)  throw ordErr;

    console.log("RAW predicted:", predicted);
    console.log("RAW ordered: ", ordered);

    // ensure image_url is always present
    const attachImage = (arr: any[]) =>
      arr.map(item => ({ ...item, image_url: item.image_url ?? null }));

    // group by category
    const groupBy = (arr: any[]) =>
      arr.reduce((acc, i) => {
        const cat = i.category || "Uncategorized";
        (acc[cat] ??= []).push(i);
        return acc;
      }, {} as Record<string, GroceryItem[]>);

    const groupedPredicted = groupBy(attachImage(predicted || []));
    const groupedOrdered   = groupBy(attachImage(ordered   || []));

    console.log("Grouped predicted:", groupedPredicted);
    console.log("Grouped ordered:  ", groupedOrdered);

    setGroceries(groupedPredicted);
    setOrderedGroceries(groupedOrdered);

    if (Object.keys(groupedOrdered).length > 0) {
      setActiveTab("ordered");   // optional if you want to keep
      setListView("predicted");       // <-- THIS controls your "Next Shop" tab!!!
    } else {
      setActiveTab("predicted"); // optional
      setListView("predicted");   // fallback to Price Comparison
    }

    // rebuild categories (always include “all”)
    const catSet = new Set<string>(["all"]);
    Object.keys(groupedPredicted).forEach(c => catSet.add(c));
    Object.keys(groupedOrdered).forEach(c => catSet.add(c));
    console.log("🏷️ categories:", Array.from(catSet));
    setCategories(Array.from(catSet));

    // reset filter back to “all” any time categories change
    setFilteredCategory("all");

  } catch (err) {
    console.error("[ERROR] Fetching groceries failed:", err);
  }
}

checkProfileAndInvoices();
fetchGroceries();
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
  
const deduplicateItems = (items: GroceryItem[]): GroceryItem[] => {
  const uniqueItems: { [id: number]: GroceryItem } = {};
  items.forEach((item) => {
    if (!uniqueItems[item.id]) {
      uniqueItems[item.id] = item;
    }
  });
  return Object.values(uniqueItems);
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
  ...shopProducts, 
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
  // sendToStore Function

const sendToStore = (store: "woolworths" | "coles") => {
  const selectedData = Object.entries(selectedItems)
    .filter(([, item]) => item.quantity > 0)
    .map(([id, item]) => {
      const numericId = Number(id);

      // 1) Try your predicted / ordered groceries:
      const groceryItem = getGroceryItemById(numericId, groceries, orderedGroceries);
      if (groceryItem) {
        const vendor_product_code =
          store === "woolworths"
            ? groceryItem.woolworths_product_id
            : groceryItem.coles_product_id;
        return vendor_product_code
          ? {
              item_name: groceryItem.item_name,
              vendor_product_code,
              quantity: item.quantity,
            }
          : null;
      }

      // 2) Fallback to any shop‑product you loaded:
      const shopProduct = shopProducts.find((p) => p.id === numericId);
      if (shopProduct) {
        // here p.id *is* your woolworths_product_id (numeric), so just stringify it
        return {
          item_name: shopProduct.product_name,
          vendor_product_code: String(shopProduct.id),
          quantity: item.quantity,
        };
      }

      return null;
    })
    .filter((x): x is { item_name: string; vendor_product_code: string; quantity: number } => !!x);

  if (selectedData.length === 0) {
    alert(`No valid items selected for ${store}!`);
    return;
  }

  window.postMessage(
    {
      action: `sendTo${store.charAt(0).toUpperCase() + store.slice(1)}`,
      items: selectedData,
    },
    "*"
  );
};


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
  const handleQuantityChange = (id: number, change: number, price: number) => {
    setSelectedItems(prev => {
      const existing = prev[id] || { quantity: 0, price };
      const newQuantity = Math.max(0, existing.quantity + change);
      return {
        ...prev,
        [id]: { quantity: newQuantity, price: existing.price }
      };
    });
  };
  
  const itemsToRender = activeTab
  ? deduplicateItems([
      ...Object.entries(activeTab === "predicted" ? groceries ?? {} : orderedGroceries ?? {})
        .filter(([cat]) => filteredCategory === "all" || cat === filteredCategory)
        .flatMap(([cat, items]) => items.map((item) => ({ ...item, category: cat.trim() }))),
      ...shopProducts.map((p) => ({
        id: p.id,
        item_name: p.product_name,
        category: "Shop Products",
        price: p.price?.toString() ?? "0",
        woolworths_product_id: p.woolworths_product_id,
        coles_product_id: p.coles_product_id,
        image_url: p.image_url ?? null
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
   // Render for Shop Products view. (WoolworthsProductsSection handles its own UI.)
   const renderShopView = () => {
    return (

      <WoolworthsProductsSection
        selectedItems={selectedItems}
        onQuantityChange={(productId: number, change: number, price: number) => {
          setSelectedItems((prev) => {
            const current = prev[productId]?.quantity || 0;
            const newQty = Math.max(0, current + change);
            return { ...prev, [productId]: { quantity: newQty, price } };
          });
        }}
        onShopProductsUpdate={setShopProducts}
        theme={theme}
      />
    );
  };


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
  
  const onSendWoolworths = () => {
    sendToStore("woolworths");
  };

  // -----------------------
  // Main Render
  return (
    <div
      className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"
        } relative z-0 min-h-screen overflow-hidden`}
    >
      {/* Background Effects (non‑interactive, behind everything) */}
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
      <motion.div
        key="loading"
        className="flex flex-col justify-center items-center h-96"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          className="w-12 h-12 border-4 border-green-400 border-t-transparent rounded-full animate-spin"
        />
        <p className="mt-4 text-lg font-semibold text-gray-600">Loading your groceries...</p>
      </motion.div>
    ) : effectiveTotalInvoices === 0 ? (
      <motion.div
        key="setup"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
        <SmartSetupSteps
          extensionInstalled={extensionInstalled}
          invoicesUploaded={invoicesUploaded}
          onboardingComplete={onboardingComplete}
          redirectOnComplete={false}
          onUploadClick={() => setShowUploader(true)} // ✅ when clicked
        />
      </motion.div>
    ) : (
      <motion.div
        key="nextshop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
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

    {/* 🛑 Always render this small InvoiceUploader modal at the end, OUTSIDE the big conditions */}
    {showUploader && (
      <motion.div
      key="uploader"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
    >
      <div className="relative bg-white rounded-2xl shadow-lg p-6 w-[400px]">
        <button
          onClick={() => setShowUploader(false)}
          className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
          title="Close"
        >
          <span className="text-2xl font-bold">&times;</span>
        </button>
    
        <InvoiceUploader
          onSuccess={() => {
            setShowUploader(false);
            router.push("/grocery_unwrapped");
          }}
        />
      </div>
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
      <SideCart
        isOpen={showCart}
        onClose={() => setShowCart(false)}
        selectedItems={selectedItems}
        // ← combine your “core” items with any shopProducts you’ve searched for
        groceryItems={[ 
          ...allItemsLookup, 
          ...shopProducts 
        ]}
        onQuantityChange={handleQuantityChange}
        onClearAll={onClearAll}
        onSendWoolworths={onSendWoolworths}
      />

    </div>
  );
}
