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

// Define your API endpoint
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

// ==========================
// Type Definitions & Utilities
// ==========================
export type GroceryItem = {
  id: number;
  item_name: string;
  price: string;
  predicted_quantity?: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
};

export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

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

// -------------------------
// Main SmartGroceries Component
// -------------------------
export default function SmartGroceries() {
  const router = useRouter();
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [groceries, setGroceries] = useState<GroceriesData | null>(null);
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData | null>(null);
  const [selectedItems, setSelectedItems] = useState<{ [key: string]: SelectedItem }>({});
  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  const [activeTab, setActiveTab] = useState<"predicted" | "past">("predicted");
  const [viewMode, setViewMode] = useState<"groceries" | "shop" | "comparison">("groceries");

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

  // -----------------------
  // Select All and Clear All functions
  const selectAllItems = () => {
    const newSelected = { ...selectedItems };
    const allItems = deduplicateItems(
      Object.entries(activeTab === "predicted" ? groceries ?? {} : orderedGroceries ?? {})
        .flatMap(([cat, items]) => items.map((item) => ({ ...item, category: cat.trim() })))
    );
    allItems.forEach((item) => {
      newSelected[item.id] = { quantity: 1, price: parseFloat(item.price) || 0 };
    });
    setSelectedItems(newSelected);
  };

  const clearAllItems = () => {
    const newSelected = { ...selectedItems };
    const itemsToClear = deduplicateItems(
      Object.entries(activeTab === "predicted" ? groceries ?? {} : orderedGroceries ?? {})
        .flatMap(([cat, items]) => items.map((item) => ({ ...item, category: cat.trim() })))
    );
    itemsToClear.forEach((item) => {
      newSelected[item.id] = { quantity: 0, price: parseFloat(item.price) || 0 };
    });
    setSelectedItems(newSelected);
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
  // Fetch Session Info
  useEffect(() => {
    async function checkProfileAndInvoices() {
      try {
        const sessionResponse = await fetch(`${API_URL}/check_session`, { method: "GET", credentials: "include" });
        if (sessionResponse.ok) {
          const userData = await sessionResponse.json();
          setUserName(userData.user_id);
          setShowOnboardingReminder(!userData.onboarding_complete);
          const invoiceResponse = await fetch(`${API_URL}/get_user_invoices`, { method: "GET", credentials: "include" });
          if (invoiceResponse.ok) {
            const invoiceData = await invoiceResponse.json();
            setShowInvoiceReminder(invoiceData.invoices?.length === 0);
          } else {
            setShowInvoiceReminder(true);
          }
        }
      } catch (error) {
        console.error("[ERROR] Failed to check profile or invoices:", error);
      }
    }
    checkProfileAndInvoices();
  }, []);

  // -----------------------
  // Fetch Groceries Data
  useEffect(() => {
    async function fetchGroceries() {
      try {
        const [predictedRes, orderedRes] = await Promise.all([
          fetch(`${API_URL}/get_predicted_groceries`, { credentials: "include" }),
          fetch(`${API_URL}/get_ordered_groceries`, { credentials: "include" }),
        ]);
        if (!predictedRes.ok || !orderedRes.ok) throw new Error("Failed to fetch groceries");
        const predictedData = await predictedRes.json();
        const orderedData = await orderedRes.json();
        setGroceries(predictedData.predicted_groceries);
        setOrderedGroceries(orderedData.ordered_groceries);
      } catch (error) {
        console.error("[ERROR] Fetching groceries failed:", error);
      }
    }
    fetchGroceries();
  }, []);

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
    setSelectedItems((prev) => {
      const existing = prev[id] || { quantity: 0, price };
      const newQuantity = Math.max(0, existing.quantity + change);
      return { ...prev, [id]: { quantity: newQuantity, price } };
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
      const categoryList = Object.keys(groceries);
      setCategories(["all", ...categoryList]);
      if (!filteredCategory) setFilteredCategory("all");
    }
  }, [groceries]);

  // -----------------------
  // Outer view mode render functions

  // Render for Groceries view using the local ProductCard defined below
  const renderGroceriesView = () => {
    return (
      <div>
        <CategoriesFilter categories={categories} filteredCategory={filteredCategory} onCategoryChange={setFilteredCategory} />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 mb-8">
          {deduplicateItems(
            Object.entries(activeTab === "predicted" ? groceries ?? {} : orderedGroceries ?? {})
              .filter(([cat]) => filteredCategory === "all" || cat === filteredCategory)
              .flatMap(([cat, items]) => items.map((item) => ({ ...item, category: cat.trim() })))
          ).map((item) => (
            <div key={item.id}>
              <ProductCard
                item={item}
                selectedQuantity={selectedItems[item.id]?.quantity || 0}
                onQuantityChange={handleQuantityChange}
                theme={theme}
                category={item.category}
              />
            </div>
          ))}
        </div>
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
      />
    );
  };

  // Render for Comparison view
  const renderComparisonView = () => {
    return (
      <div>
        <CategoriesFilter categories={categories} filteredCategory={filteredCategory} onCategoryChange={setFilteredCategory} />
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
  };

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
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} relative min-h-screen overflow-hidden`}>
      {/* Background Effects */}
      <motion.div
        animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{
          background: theme === "dark" ? "linear-gradient(to right, #7dd3fc, #a78bfa)" : "linear-gradient(to right, #d1fae5, #cffafe)",
        }}
      />
      <motion.div
        animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{
          background: theme === "dark" ? "linear-gradient(to right, #60a5fa, #8b5cf6)" : "linear-gradient(to right, #e0f2fe, #c7d2fe)",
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
            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={() => setViewMode("comparison")}
              className="bg-gray-700 text-white px-4 py-2 rounded-lg"
            >
              Compare Prices
            </motion.button>
          </div>
        </div>
      </nav>
      {/* Main Layout with Sidebar */}
      <div className="flex h-screen pt-16">
        <motion.div
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="hidden lg:block w-64 h-full backdrop-blur-md border-r"
          style={{
            backgroundColor: theme === "dark" ? "rgba(17, 24, 39, 0.7)" : "rgba(255,255,255,0.7)",
            borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
          }}
        >
          <div className="p-4">
            <div className="flex items-center space-x-3 mb-8 p-2">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{
                  background: theme === "dark" ? "linear-gradient(to right, #3b82f6, #8b5cf6)" : "linear-gradient(to right, #86efac, #6ee7b7)",
                }}
              >
                <User className={theme === "dark" ? "text-white" : "text-gray-900"} size={24} />
              </div>
              <div>
                <p className="font-medium">{userName}</p>
                <p className="text-xs">{theme === "dark" ? "Premium Member" : "Member"}</p>
              </div>
            </div>
            <nav className="space-y-1">
              {[
                { icon: <LayoutDashboard size={18} />, label: "Dashboard", active: false, href: "/dashboard" },
                { icon: <ShoppingCart size={18} />, label: "Groceries", active: viewMode === "groceries" || viewMode === "comparison", href: "/smart_groceries" },
                { icon: <Receipt size={18} />, label: "Invoices", active: false, href: "/invoices" },
                { icon: <CalendarIcon size={18} />, label: "Calendar", active: false, href: "/calendar" },
                { icon: <Heart size={18} />, label: "Meals", active: false, href: "/nutrition_dashboard" },
              ].map((item, index) => (
                <motion.a
                  key={index}
                  whileHover={{ x: 5 }}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    item.active
                      ? theme === "dark"
                        ? "bg-gray-700 text-white"
                        : "bg-gray-200"
                      : theme === "dark"
                      ? "text-gray-300 hover:bg-gray-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                  href={item.href}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.active && (
                    <motion.div layoutId="activeTab" className="w-1 h-6 bg-gradient-to-b from-blue-400 to-purple-400 rounded-full ml-auto" />
                  )}
                </motion.a>
              ))}
            </nav>
            <div className="mt-8 p-3">
              <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
              <div className="space-y-3">
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-sm text-gray-400">Total Items</p>
                  <p className="text-xl font-bold">{Object.values(selectedItems).reduce((acc, item) => acc + item.quantity, 0)}</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-sm text-gray-400">Total Price</p>
                  <p className="text-xl font-bold text-green-400">${totalPrice.toFixed(2)}</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-sm text-gray-400">Predicted Savings</p>
                  <p className="text-xl font-bold text-blue-400">${predictedSavings.toFixed(2)}</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex gap-3 mb-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setViewMode("groceries")}
                className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                  viewMode === "groceries" ? "bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white" : "bg-gray-800 text-gray-300 border border-gray-700"
                }`}
              >
                Groceries
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setViewMode("shop")}
                className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                  viewMode === "shop" ? "bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white" : "bg-gray-800 text-gray-300 border border-gray-700"
                }`}
              >
                Shop Products
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setViewMode("comparison")}
                className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                  viewMode === "comparison" ? "bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white" : "bg-gray-800 text-gray-300 border border-gray-700"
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
  groceryItems={itemsToRender}    // includes shopProducts
  onQuantityChange={handleQuantityChange}
  onClearAll={onClearAll}
  onSendWoolworths={onSendWoolworths}
/>
    </div>
  );
}

// -------------------------
// Local ProductCard Component for Groceries view
// -------------------------
type ProductCardProps = {
  item: GroceryItem;
  selectedQuantity: number;
  onQuantityChange: (id: number, change: number, price: number) => void;
  theme: "dark" | "light";
  category?: string;
};

const ProductCard: React.FC<ProductCardProps> = ({
  item,
  selectedQuantity,
  onQuantityChange,
  theme,
  category,
}) => {
  const itemCardClasses =
    theme === "dark"
      ? "bg-gray-800 rounded-lg overflow-hidden shadow-lg"
      : "bg-white rounded-lg overflow-hidden shadow-sm border border-gray-200";
  const quantityToggleClasses =
    theme === "dark"
      ? "w-8 h-8 flex items-center justify-center rounded-lg bg-gray-700 text-white hover:bg-gray-600 transition-colors"
      : "w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-gray-200 text-gray-900 hover:bg-gray-100 transition-colors";
  const categoryBadgeClasses =
    theme === "dark"
      ? "absolute top-2 left-2 px-2 py-1 bg-blue-500/70 text-white text-xs rounded-full backdrop-blur-sm"
      : "absolute top-2 left-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full";
  const woolworthsImageUrl = item.woolworths_product_id
    ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
    : null;
  const colesImageUrl = item.coles_product_id
    ? `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(0)}/${item.coles_product_id}.jpg`
    : null;
  const productImage = woolworthsImageUrl || colesImageUrl || "/api/placeholder/200/200";

  return (
    <motion.div className={itemCardClasses} whileHover={{ y: -5 }} transition={{ type: "spring", stiffness: 300 }}>
      <div className="relative w-full pt-[70%] overflow-hidden">
        <Image src={productImage} alt={item.item_name} fill className="object-contain mx-auto" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent"></div>
        {category && (
          <div className={categoryBadgeClasses}>
            <div className="flex items-center space-x-1">
              <Tag size={12} />
              <span>{category}</span>
            </div>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className={`text-sm font-semibold mb-2 line-clamp-2 ${theme === "dark" ? "text-white" : "text-gray-800"}`}>
          {item.item_name}
        </h3>
        <div className="flex justify-between items-center mb-2">
          <span className={`text-lg font-medium ${theme === "dark" ? "text-green-400" : "text-green-600"}`}>
            ${item.price !== "N/A" ? parseFloat(item.price).toFixed(2) : "?"}
          </span>
        </div>
        {/* Store Indicator Icons for Groceries */}
        <div className="flex space-x-1 mb-2">
          {item.woolworths_product_id && (
            <div
              className={`w-5 h-5 rounded-full ${theme === "dark" ? "bg-green-600/30" : "bg-green-100"} flex items-center justify-center`}
            >
              <span className={`text-xs font-bold ${theme === "dark" ? "text-green-400" : "text-green-700"}`}>
                W
              </span>
            </div>
          )}
          {item.coles_product_id && (
            <div
              className={`w-5 h-5 rounded-full ${theme === "dark" ? "bg-red-600/30" : "bg-red-100"} flex items-center justify-center`}
            >
              <span className={`text-xs font-bold ${theme === "dark" ? "text-red-400" : "text-red-700"}`}>
                C
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between bg-gray-800 backdrop-blur-sm rounded-lg p-2">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onQuantityChange(item.id, -1, parseFloat(item.price))}
            className={quantityToggleClasses}
            disabled={selectedQuantity <= 0}
          >
            <Minus size={16} />
          </motion.button>
          <span className="text-lg font-bold text-white">{selectedQuantity || 0}</span>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onQuantityChange(item.id, 1, parseFloat(item.price))}
            className={quantityToggleClasses}
          >
            <Plus size={16} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};


