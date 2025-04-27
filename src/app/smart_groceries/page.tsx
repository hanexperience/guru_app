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


// Define your API endpoint
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";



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

  const [theme, setTheme] = useState("light");
  const [groceries, setGroceries] = useState<GroceriesData | null>(null);
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData | null>(null);
  const [selectedItems, setSelectedItems] = useState<{ [key: string]: SelectedItem }>({});
  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  const [activeTab, setActiveTab] = useState<"predicted" | "past">("predicted");
  const [viewMode, setViewMode] = useState<"predicted" | "all">("predicted");
  const [selectPredictedMode, setSelectPredictedMode] = useState<"none"|"all">("none");
  const [listView, setListView] = useState<"predicted" | "saved">("predicted");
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
  // at the top of your component


  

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
  ...Object.values(orderedGroceries ?? {}).flat()
];



// Select ALL predicted items (qty = 1, price preserved)
const handleSelectAll = () => {
  if (!groceries) return;
  // clone the existing selections so we don't lose items from the other tab
  const updated = { ...selectedItems };
  // for every predicted item, set its qty = Math.ceil(predicted_quantity)
  Object.values(groceries).flat().forEach(item => {
    const price = parseFloat(item.price) || 0;
    const qty = item.predicted_quantity
      ? Math.ceil(Number(item.predicted_quantity))
      : 0;
    updated[item.id] = { quantity: qty, price };
  });
  setSelectedItems(updated);
  setSelectPredictedMode("all");       // if you track the toggle state
};


// Select NONE (qty = 0, price preserved)
const handleSelectNone = () => {
  if (!groceries) return;
  const updated = { ...selectedItems };
  Object.values(groceries).flat().forEach(item => {
    const prev = updated[item.id] || { price: parseFloat(item.price as any)||0, quantity:0};
    updated[item.id] = { quantity: 0, price: prev.price };
  });
  setSelectedItems(updated);
  setSelectMode("none");
};
// ==========================
// Reusable Components
// ==========================

// Toggle Component
type ToggleOption = { value: string; label: string };
type ToggleProps = {
  options: ToggleOption[];
  value: string;
  onChange: (value: string) => void;
  theme: "dark" | "light";
};
const Toggle: React.FC<ToggleProps> = ({ options, value, onChange, theme }) => {
  const toggleWidth = 100 / options.length;
  const activeIndex = options.findIndex((option) => option.value === value);
  return (
    <div
      className={`relative h-10 rounded-full cursor-pointer ${
        theme === "dark" ? "bg-gray-700" : "bg-gray-200"
      }`}
      style={{ width: `${options.length * 80}px` }}
    >
      <motion.div
        className={`absolute top-0.5 bottom-0.5 rounded-full transition-all duration-300 ${
          theme === "dark" ? "bg-blue-500" : "bg-blue-400"
        }`}
        style={{ width: `${toggleWidth}%`, left: `${activeIndex * toggleWidth}%` }}
        layout
      />
      <div className="flex justify-between items-center h-full relative z-10">
        {options.map((option) => (
          <div
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 text-center text-xs font-semibold ${
              value === option.value
                ? "text-white"
                : theme === "dark"
                ? "text-gray-300"
                : "text-gray-600"
            }`}
          >
            {option.label}
          </div>
        ))}
      </div>
    </div>
  );
};


// CategoriesFilter Component
const CategoriesFilter: React.FC<{
  categories: string[];
  filteredCategory: string;
  onCategoryChange: (category: string) => void;
}> = ({ categories, filteredCategory, onCategoryChange }) => {
  return (
    <div className="mb-6 px-3">
      <h3 className="text-lg font-semibold mb-2">Categories</h3>
      <nav className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => onCategoryChange(category)}
            className={`px-3 py-1 rounded-full transition-colors ${
              filteredCategory === category
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            {category === "all" ? "All Categories" : category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}
      </nav>
    </div>
  );
};


  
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


    // Update Categories from groceries
    useEffect(() => {
      if (groceries) {
        const categoryList = Object.keys(groceries);
        setCategories(["all", ...categoryList]);
        if (!filteredCategory) setFilteredCategory("all");
      }
    }, [groceries]);
  // -----------------------
  
  

  // -----------------------
  // Initialize selectedItems when groceries are fetched
  useEffect(() => {
    if (groceries || orderedGroceries) {
      const newItems: { [key: string]: SelectedItem } = { ...selectedItems };
      const mergeData = (data: GroceriesData, defaultQty: number) => {
        Object.values(data).flat().forEach((item) => {
          if (newItems[item.id] === undefined) {
            newItems[item.id] = {
              quantity: item.predicted_quantity ? Math.ceil(parseFloat(item.predicted_quantity)) : defaultQty,
              price: parseFloat(item.price) || 0,
            };
          }
        });
      };
      if (groceries) mergeData(groceries, 0);
      if (orderedGroceries) mergeData(orderedGroceries, 0);
      setSelectedItems(newItems);
    }
  }, [groceries, orderedGroceries]);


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
  // Fetch Price Comparisons when Cart panel is open
  useEffect(() => {
    if (showCart && viewMode === "comparison") {
      const cartItemIds = Object.entries(selectedItems)
        .filter(([_, item]) => item.quantity > 0)
        .map(([id]) => id)
        .join(",");
      if (cartItemIds) {
        fetch(`${API_URL}/compare_prices?ids=${cartItemIds}`, { credentials: "include" })
          .then((res) => res.json())
          .then((data) => {
            console.log("Price comparison data:", data);
            setPriceComparisons(data);
          })
          .catch((err) => console.error("Error fetching price comparisons", err));
      }
    }
  }, [showCart, viewMode, selectedItems]);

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
  
  // -----------------------
  // Compute itemsToRender by merging groceries (or ordered groceries) with shop products.
  const itemsToRender = deduplicateItems([
    ...Object.entries(activeTab === "predicted" ? groceries ?? {} : orderedGroceries ?? {})
      .filter(([cat]) => filteredCategory === "all" || cat === filteredCategory)
      .flatMap(([cat, items]) => items.map((item) => ({ ...item, category: cat.trim() }))),
    ...shopProducts,
  ]);

  // Compute selected items for the SideCart
  const selectedGroceryItems = itemsToRender.filter((item) => selectedItems[item.id]?.quantity > 0);

  // -----------------------
  // Helper for toggling selection in Price Comparison view
  const toggleItemSelectionHelper = (
    itemId: number,
    store: "woolworths" | "coles",
    globalSel: { [id: number]: { woolworths: boolean; coles: boolean } },
    setGlobalSel: React.Dispatch<React.SetStateAction<{ [id: number]: { woolworths: boolean; coles: boolean } }>>
  ) => {
    setGlobalSel((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [store]: !prev[itemId]?.[store],
      },
    }));
  };

  // -----------------------
  // Update Categories from groceries
  useEffect(() => {
    if (groceries) {
      // build a fresh map id → {quantity:0, price}
      const allItems = deduplicateItems(
        Object.values(groceries).flat()
      );
      const zeroed: { [key: number]: SelectedItem } = {};
      allItems.forEach(item => {
        zeroed[item.id] = {
          quantity: 0,
          price: parseFloat(item.price) || 0
        };
      });
      setSelectedItems(zeroed);
    }
  }, [groceries]);
  
  const renderGroceriesView = () => {
    // pick the source data based on listView
    const source =
      listView === "predicted"
        ? groceries ?? {}
        : orderedGroceries ?? {};


        const itemsToRender = deduplicateItems(
          Object.entries(source)
            .filter(([cat]) =>
              filteredCategory === "all" || cat === filteredCategory
            )
            .flatMap(([cat, items]) =>
              items.map((item) => ({ ...item, category: cat.trim() }))
            )
        );

  return (
    <div>
      {/* Category dropdown */}
      <div className="mb-4">
        <select
          value={filteredCategory}
          onChange={(e) => setFilteredCategory(e.target.value)}
          className="bg-gray-700 text-white px-3 py-2 rounded-lg"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === "all"
                ? "All Categories"
                : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </option>
          ))}
        </select>
      </div>
  
      {/* Select All / None Toggle */}
      <div className="mb-4 flex gap-2">
        <Toggle
          options={[
            { value: "predicted", label: "Predicted" },
            { value: "saved",     label: "Saved Items" },
          ]}
          value={listView}
          onChange={(v) => {
            setListView(v as any);
            // when you switch lists, reset the select toggle
            setSectionSelectMode("none");

          }}
          theme={theme}
        />
      </div>

{/* Select All / None Buttons */}
<div className="mb-4 flex gap-2">
  <button
    onClick={handleSelectAll}
    disabled={listView !== "predicted"}
    className={`
      px-4 py-2 rounded text-white
      ${listView === "predicted" ? "bg-blue-500 hover:bg-blue-600" : "bg-gray-700 opacity-50 cursor-not-allowed"}
    `}
  >
    Select All
  </button>
  <button
    onClick={handleSelectNone}
    disabled={listView !== "predicted"}
    className={`
      px-4 py-2 rounded text-white
      ${listView === "predicted" ? "bg-blue-500 hover:bg-blue-600" : "bg-gray-700 opacity-50 cursor-not-allowed"}
    `}
  >
    Select None
  </button>
</div>

 
  
      {/* Grid of Product Cards */}
      {itemsToRender.length > 0 ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
      {itemsToRender.map(item => (
        <ProductCard
          key={item.id}
          item={item}
          category={item.category}
          theme="dark"
          selectedQuantity={selectedItems[item.id]?.quantity || 0}
          onQuantityChange={handleQuantityChange}
        />
      ))}
    </div>

      ) : (
        <div className="text-center text-gray-400 mt-10">
          No items found in this category.
        </div>
      )}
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
      {/* Navigation */}
      <nav
        className="fixed top-0 w-full backdrop-blur-lg border-b z-50"
        style={{
          backgroundColor: theme === "dark" ? "rgba(17, 24, 39, 0.7)" : "rgba(255,255,255,0.7)",
          borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10">
              <AnimatedLogo />
            </div>
            <div className="text-xl font-bold">Smart Groceries</div>
          </div>
          <div className="flex items-center space-x-4">
            <button onClick={toggleTheme} className={`p-2 rounded-full transition-colors ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}>
              {theme === "dark" ? <Sun size={20} className="text-yellow-500" /> : <Moon size={20} className="text-gray-700" />}
            </button>
            <motion.button whileHover={{ scale: 1.05 }} className={`relative p-2 rounded-full transition-colors ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}>
              <Bell size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
              {notificationCount > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-xs text-white rounded-full px-1.5">
                  {notificationCount}
                </span>
              )}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              className={`p-2 rounded-full transition-colors ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}
              onClick={() => router.push("/profile")}
            >
              <User size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              className={`p-2 rounded-full transition-colors ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}
              onClick={() => router.push("/settings")}
            >
              <Settings size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
            </motion.button>
            <motion.button whileHover={{ scale: 1.05 }} onClick={toggleCart} className="bg-gray-700 text-white px-4 py-2 rounded-lg">
              Cart ({Object.values(selectedItems).reduce((acc, item) => acc + item.quantity, 0)})
            </motion.button>

          </div>
        </div>
      </nav>
      {/* Main Layout with Sidebar */}
      <div className="flex h-screen pt-16">
      <Sidebar theme={theme} userName={userName} stats={stats} />
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex gap-3 mb-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setViewMode("groceries")}
                className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                  viewMode === "groceries" ? "bg-gradient-to-br from-emerald-500/30 to-green-400/20" : "bg-gray-800 text-gray-300 border border-gray-700"
                }`}
              >
                Next Shop
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setViewMode("shop")}
                className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                  viewMode === "shop" ? "bg-gradient-to-br from-emerald-500/30 to-green-400/20" : "bg-gray-800 text-gray-300 border border-gray-700"
                }`}
              >
                Woolworths
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setViewMode("comparison")}
                className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                  viewMode === "comparison" ? "bg-gradient-to-br from-emerald-500/30 to-green-400/20" : "bg-gray-800 text-gray-300 border border-gray-700"
                }`}
              >
                Price Comparison
              </motion.button>
            </div>

            {viewMode === "groceries" && renderGroceriesView()}
            {viewMode === "shop" && renderShopView()}
            {viewMode === "comparison" && renderComparisonView()}
            <div className="flex gap-3 mb-4">
              <button onClick={selectAllItems} className="bg-blue-500 text-white px-4 py-2 rounded">
                Select All
              </button>
              <button onClick={clearAllItems} className="bg-red-500 text-white px-4 py-2 rounded">
                Clear All
              </button>
            </div>
          </div>
        </main>
      </div>
      <div className="fixed bottom-0 left-0 right-0 bg-gray-800 backdrop-blur-md border-t border-gray-700 py-4 z-40">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="hidden lg:block">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-gray-400 text-sm">Total Items</p>
                  <p className="text-lg font-bold">{Object.values(selectedItems).reduce((acc, item) => acc + item.quantity, 0)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Total Price</p>
                  <p className="text-lg font-bold text-green-400">${totalPrice.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Predicted Savings</p>
                  <p className="text-xl font-bold text-blue-400">${predictedSavings.toFixed(2)}</p>
                </div>
              </div>
            </div>
            <div className="flex gap-4 w-full sm:w-auto">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => sendToStore("woolworths")}
                className="flex-1 sm:flex-initial px-8 py-3 rounded-xl backdrop-blur-md bg-gradient-to-r from-green-500/80 to-green-600/80 text-white font-medium shadow-lg flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingCart size={18} />
                Send to Woolworths
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => sendToStore("coles")}
                className="flex-1 sm:flex-initial px-8 py-3 rounded-xl backdrop-blur-md bg-gradient-to-r from-red-500/80 to-red-600/80 text-white font-medium shadow-lg flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingCart size={18} />
                Send to Coles
              </motion.button>
            </div>
          </div>
        </div>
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
        groceryItems={allItemsLookup}
        onQuantityChange={handleQuantityChange}
        onClearAll={onClearAll}
        onSendWoolworths={onSendWoolworths}
      />
    </div>
  );
}
