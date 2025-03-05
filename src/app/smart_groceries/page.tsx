"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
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
} from "lucide-react";
import ChatWindow from "@/components/ChatWindow";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export type GroceryItem = {
  id: number;
  item_name: string;
  price: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
};

export type GroceriesData = Record<string, GroceryItem[]>;

export type SelectedItem = {
  quantity: number;
  price: number;
};

// ------------------ GlobalPriceComparisonView Component ------------------
type GlobalPriceComparisonViewProps = {
  items: GroceryItem[];
  onBack: () => void;
  selectedItems: { [id: number]: { woolworths: boolean; coles: boolean } };
  toggleItemSelection: (itemId: number, store: "woolworths" | "coles") => void;
};

function GlobalPriceComparisonView({ items, onBack, selectedItems, toggleItemSelection }: GlobalPriceComparisonViewProps) {
  const [comparisons, setComparisons] = useState<{ [id: number]: { 
    woolworths?: { price: number; availability: boolean }; 
    coles?: { price: number; availability: boolean } 
  } }>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchComparisons() {
      try {
        const ids = items.map((item) => item.id).join(",");
        const res = await fetch(`${API_URL}/compare_prices?ids=${ids}`, { credentials: "include" });
        const data = await res.json();
        setComparisons(data);
      } catch (error) {
        console.error("Failed to fetch price comparisons", error);
      } finally {
        setLoading(false);
      }
    }
    fetchComparisons();
  }, [items]);

  if (loading) return <p>Loading price comparisons...</p>;

  return (
    <div className="bg-gray-900 rounded-xl p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-white">Price Comparison</h2>
        <button 
          onClick={onBack} 
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
        >
          Back to List
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => {
          const comp = comparisons[item.id] || {};
          const woolworthsPrice = comp.woolworths?.price;
          const colesPrice = comp.coles?.price;
          return (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-gray-800 rounded-xl overflow-hidden shadow-lg"
            >
              {/* Product Image */}
              <div className="relative w-full h-48 overflow-hidden">
                <Image 
                  src={
                    item.woolworths_product_id
                      ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
                      : item.coles_product_id
                        ? `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(0)}/${item.coles_product_id}.jpg`
                        : "/api/placeholder/200/200"
                  }
                  alt={item.item_name}
                  fill
                  className="object-contain mx-auto"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
              </div>
              {/* Product Details */}
              <div className="p-4">
                <h3 className="text-lg font-semibold text-white mb-2 line-clamp-2">
                  {item.item_name}
                </h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-gray-700 rounded-lg p-3 text-center">
                    <p className="text-sm text-gray-400 mb-1">Woolworths</p>
                    <p className="text-lg font-bold text-green-400">
                      {woolworthsPrice ? `$${woolworthsPrice.toFixed(2)}` : "N/A"}
                    </p>
                  </div>
                  <div className="bg-gray-700 rounded-lg p-3 text-center">
                    <p className="text-sm text-gray-400 mb-1">Coles</p>
                    <p className="text-lg font-bold text-red-400">
                      {colesPrice ? `$${colesPrice.toFixed(2)}` : "N/A"}
                    </p>
                  </div>
                </div>
                {/* Selection Buttons */}
                <div className="grid grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggleItemSelection(item.id, "woolworths")}
                    className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                      selectedItems[item.id]?.woolworths 
                        ? "bg-green-600 text-white" 
                        : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                    }`}
                  >
                    {selectedItems[item.id]?.woolworths ? <Check size={20} /> : "Woolworths"}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggleItemSelection(item.id, "coles")}
                    className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                      selectedItems[item.id]?.coles 
                        ? "bg-red-600 text-white" 
                        : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                    }`}
                  >
                    {selectedItems[item.id]?.coles ? <Check size={20} /> : "Coles"}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ------------------ Main SmartGroceries Component ------------------
export default function SmartGroceries() {
  const router = useRouter();
  const [groceries, setGroceries] = useState<GroceriesData | null>(null);
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<{ [key: number]: SelectedItem }>({});
  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  const [activeTab, setActiveTab] = useState<"predicted" | "ordered">("predicted");
  const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [showGlobalComparison, setShowGlobalComparison] = useState(false);

  // Lift the global selection state here for both grid and comparison views.
  const [globalSelection, setGlobalSelection] = useState<{ [id: number]: { woolworths: boolean; coles: boolean } }>({});

  useEffect(() => {
    async function checkProfileAndInvoices() {
      try {
        const sessionResponse = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
        if (sessionResponse.ok) {
          const userData = await sessionResponse.json();
          setShowOnboardingReminder(!userData.onboarding_complete);
          const invoiceResponse = await fetch(`${API_URL}/get_user_invoices`, {
            method: "GET",
            credentials: "include",
          });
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
        const allCategories = [
          ...new Set([
            ...Object.keys(predictedData.predicted_groceries),
            ...Object.keys(orderedData.ordered_groceries),
          ]),
        ];
        setCategories(["all", ...allCategories]);
      } catch (error) {
        console.error("[ERROR] Fetching groceries failed:", error);
      }
    }
    fetchGroceries();
  }, []);

  // NEW: Build globalSelection from both predicted and ordered groceries
  useEffect(() => {
    if (groceries && orderedGroceries) {
      const allPredicted = Object.values(groceries).flat();
      const allOrdered = Object.values(orderedGroceries).flat();
      const combined = [...allPredicted, ...allOrdered];
      const initialSelection = combined.reduce((acc, item) => {
        acc[item.id] = { woolworths: false, coles: false };
        return acc;
      }, {} as { [id: number]: { woolworths: boolean; coles: boolean } });
      setGlobalSelection(initialSelection);
    }
  }, [groceries, orderedGroceries]);

  useEffect(() => {
    if (groceries && orderedGroceries) {
      const initialPredicted = Object.values(groceries)
        .flatMap((items) =>
          items.map((item) => ({
            [item.id]: { quantity: 0, price: parseFloat(item.price) || 0 },
          }))
        )
        .reduce((acc, curr) => ({ ...acc, ...curr }), {});
      const initialOrdered = Object.values(orderedGroceries)
        .flatMap((items) =>
          items.map((item) => ({
            [item.id]: { quantity: 0, price: parseFloat(item.price) || 0 },
          }))
        )
        .reduce((acc, curr) => ({ ...acc, ...curr }), {});
      setSelectedItems({ ...initialPredicted, ...initialOrdered });
    }
  }, [groceries, orderedGroceries]);

  useEffect(() => {
    const total = Object.values(selectedItems).reduce(
      (sum, { quantity, price }) => sum + quantity * price,
      0
    );
    setTotalPrice(total);
  }, [selectedItems]);

  const handleQuantityChange = (id: number, change: number, price: number) => {
    setSelectedItems((prev) => {
      const existing = prev[id] || { quantity: 0, price };
      const newQuantity = Math.max(0, existing.quantity + change);
      return { ...prev, [id]: { quantity: newQuantity, price } };
    });
  };

  // New function for toggling global selection from the price comparison view.
  const toggleGlobalSelection = (itemId: number, store: "woolworths" | "coles") => {
    setGlobalSelection((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [store]: !prev[itemId][store],
      },
    }));
  };

  // Updated sendToStore function to use the active tab's items
  const sendToStore = (store: "woolworths" | "coles") => {
    const sourceGroceries = activeTab === "predicted" ? groceries : orderedGroceries;
    if (!sourceGroceries) return;
    const selectedData = Object.entries(globalSelection)
      .filter(([id, selection]) => selection[store])
      .map(([id]) => {
        let foundItem: GroceryItem | undefined;
        Object.values(sourceGroceries).forEach((group) => {
          const item = group.find((itm) => itm.id === Number(id));
          if (item) foundItem = item;
        });
        return foundItem;
      })
      .filter((item): item is GroceryItem => !!item)
      .map((item) => ({
        vendor_product_code: store === "woolworths" ? item.woolworths_product_id : item.coles_product_id,
        quantity: 1,
      }))
      .filter((item) => item.vendor_product_code);
    if (selectedData.length === 0) {
      alert(`No valid items selected for ${store}!`);
      return;
    }
    window.postMessage(
      { action: `sendTo${store.charAt(0).toUpperCase() + store.slice(1)}`, items: selectedData },
      "*"
    );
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
        setChatResponse("⚠️ Failed to get a response. Please try again.");
      }
    } catch (error) {
      setChatResponse("⚠️ Network error. Please try again.");
    } finally {
      setChatLoading(false);
      setChatInput("");
    }
  };

  // Helper function to get the product image
  const getProductImage = (item: GroceryItem) => {
    const woolworthsImageUrl = item.woolworths_product_id
      ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
      : null;
    const colesImageUrl = item.coles_product_id
      ? `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(0)}/${item.coles_product_id}.jpg`
      : null;
    return woolworthsImageUrl || colesImageUrl || "/api/placeholder/200/200";
  };

  return (
    <div className="relative min-h-screen bg-gray-900 text-white overflow-hidden">
      {/* Background Effects */}
      <motion.div
        animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl"
      />

      {/* Top Navigation */}
      <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
            Grocery List
          </div>
          <div className="flex items-center space-x-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
              onClick={() => router.push("/dashboard")}
            >
              <LayoutDashboard size={20} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
              onClick={() => router.push("/profile")}
            >
              <User size={20} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
              onClick={() => router.push("/settings")}
            >
              <Settings size={20} />
            </motion.button>
          </div>
        </div>
      </nav>

      {/* Sidebar */}
      <div className="flex min-h-screen pt-16">
        <motion.div
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="hidden lg:block w-64 h-full bg-black/20 backdrop-blur-md border-r border-white/10"
        >
          <div className="p-4">
            <div className="flex items-center space-x-3 mb-8 p-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                <User size={24} />
              </div>
              <div>
                <p className="font-medium">Your Username</p>
                <p className="text-xs text-gray-400">Premium Member</p>
              </div>
            </div>
            <nav className="space-y-1">
              {[
                { icon: <LayoutDashboard size={18} />, label: "Dashboard", active: false, href: "/dashboard" },
                { icon: <ShoppingCart size={18} />, label: "Groceries", active: false, href: "/smart_groceries" },
                { icon: <Receipt size={18} />, label: "Invoices", active: true, href: "/invoices" },
                { icon: <CalendarIcon size={18} />, label: "Calendar", active: false, href: "/calendar" },
                { icon: <Heart size={18} />, label: "Meals", active: false, href: "/nutrition_dashboard" },
              ].map((item, index) => (
                <motion.a
                  key={index}
                  whileHover={{ x: 5 }}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    item.active ? "bg-white/10 text-white" : "text-gray-300 hover:bg-white/5"
                  }`}
                  href={item.href}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.active && (
                    <motion.div
                      layoutId="activeTab"
                      className="w-1 h-6 bg-gradient-to-b from-blue-400 to-purple-400 rounded-full ml-auto"
                    />
                  )}
                </motion.a>
              ))}
            </nav>
            <div className="mt-8 p-3">
              <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
              <div className="space-y-3">
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-sm text-gray-400">Total Items</p>
                  <p className="text-xl font-bold">
                    {Object.values(selectedItems).reduce((acc, item) => acc + (item.quantity || 0), 0)}
                  </p>
                </div>
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-sm text-gray-400">Estimated Cost</p>
                  <p className="text-xl font-bold text-green-400">${totalPrice.toFixed(2)}</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-sm text-gray-400">Predicted Savings</p>
                  <p className="text-xl font-bold text-blue-400">$12.45</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-6xl mx-auto">
            <div className="mb-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
                <div>
                  <h1 className="text-3xl font-bold mb-2">Your Grocery List</h1>
                  <p className="text-gray-400">Plan your shopping with AI-powered recommendations</p>
                </div>
                <div className="flex gap-3 mt-4 md:mt-0">
                  {(["predicted", "ordered"] as const).map((tab) => (
                    <motion.button
                      key={tab}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab(tab)}
                      className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                        activeTab === tab
                          ? "bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white"
                          : "bg-black/30 text-gray-300 border border-white/10"
                      }`}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)} Groceries
                    </motion.button>
                  ))}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowGlobalComparison(!showGlobalComparison)}
                    className="px-5 py-2.5 rounded-xl backdrop-blur-md transition-all bg-black/30 text-gray-300 border border-white/10"
                  >
                    {showGlobalComparison ? "Hide" : "Global Price Comparison"}
                  </motion.button>
                </div>
              </div>
              <div className="mb-8">
                <label htmlFor="categorySelect" className="block text-sm font-medium text-gray-400 mb-2">
                  Filter by Category:
                </label>
                <select
                  id="categorySelect"
                  value={filteredCategory}
                  onChange={(e) => setFilteredCategory(e.target.value)}
                  className="bg-black/30 border border-white/10 rounded-xl px-4 py-2 text-white appearance-none pr-10 backdrop-blur-md w-full"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Conditionally render Global Price Comparison View or Grocery Grid */}
            {showGlobalComparison ? (
              <GlobalPriceComparisonView
                items={Object.values(activeTab === "predicted" ? groceries! : orderedGroceries!).flat()}
                onBack={() => setShowGlobalComparison(false)}
                selectedItems={globalSelection}
                toggleItemSelection={toggleGlobalSelection}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 mb-8">
                {(activeTab === "predicted" ? groceries : orderedGroceries) &&
                  Object.entries(activeTab === "predicted" ? groceries! : orderedGroceries!)
                    .filter(([category]) => filteredCategory === "all" || category === filteredCategory)
                    .flatMap(([_, items]) =>
                      items.map((item) => {
                        const woolworthsImageUrl = item.woolworths_product_id
                          ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
                          : null;
                        const colesImageUrl = item.coles_product_id
                          ? `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(0)}/${item.coles_product_id}.jpg`
                          : null;
                        const productImage = woolworthsImageUrl || colesImageUrl || "/api/placeholder/200/200";
                        return (
                          <motion.div key={item.id} className="bg-gray-800 rounded-lg overflow-hidden shadow-lg">
                            {/* Product Image */}
                            <div className="relative w-full pt-[70%] overflow-hidden">
                              <Image
                                src={productImage}
                                alt={item.item_name}
                                fill
                                className="object-contain mx-auto"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent"></div>
                            </div>
                            {/* Product Details */}
                            <div className="p-4">
                              <h3 className="text-sm font-semibold text-white mb-2 line-clamp-2">
                                {item.item_name}
                              </h3>
                              <div className="flex justify-between items-center mb-4">
                                <span className="text-lg text-green-400 font-medium">
                                  ${item.price !== "N/A" ? item.price : "?"}
                                </span>
                              </div>
                              <div className="flex items-center justify-between bg-black/40 backdrop-blur-sm rounded-lg p-2">
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => handleQuantityChange(item.id, -1, parseFloat(item.price))}
                                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                                >
                                  <Minus size={16} />
                                </motion.button>
                                <span className="text-lg font-medium text-white">
                                  {selectedItems[item.id]?.quantity || 0}
                                </span>
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => handleQuantityChange(item.id, 1, parseFloat(item.price))}
                                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                                >
                                  <Plus size={16} />
                                </motion.button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })
                    )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Fixed Bottom Action Bar (Only one set of "Send" buttons here) */}
      <div className="fixed bottom-0 left-0 right-0 bg-black/50 backdrop-blur-md border-t border-white/10 py-4 z-40">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="hidden lg:block">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-gray-400 text-sm">Total Items</p>
                  <p className="text-lg font-bold">
                    {Object.values(selectedItems).reduce((acc, item) => acc + (item.quantity || 0), 0)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Total Price</p>
                  <p className="text-lg font-bold text-green-400">${totalPrice.toFixed(2)}</p>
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

      {/* Chat Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-20 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
      >
        <MessageCircle size={24} />
      </motion.button>

      {/* Chat Window */}
      <ChatWindow
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        chatInput={chatInput}
        setChatInput={setChatInput}
        chatResponse={chatResponse}
        chatLoading={chatLoading}
        handleChatSubmit={handleChatSubmit}
      />
    </div>
  );
}
