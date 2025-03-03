"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LayoutDashboard, User, BarChart2, CalendarIcon, Heart, Settings, Receipt, FileText, Minus, Plus, ChevronDown, AlertCircle, ShoppingCart, MessageCircle } from "lucide-react";import ChatWindow from "@/components/ChatWindow";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

type GroceryItem = {
  id: number;
  item_name: string;
  price: string;
  estimated_next_purchase: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
};

type GroceriesData = Record<string, GroceryItem[]>;
type SelectedItem = {
  quantity: number;
  price: number;
};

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

      // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  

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
          fetch(`${API_URL}/get_ordered_groceries`, { credentials: "include" })
        ]);

        if (!predictedRes.ok || !orderedRes.ok) throw new Error("Failed to fetch groceries");

        const predictedData = await predictedRes.json();
        const orderedData = await orderedRes.json();

        setGroceries(predictedData.predicted_groceries);
        setOrderedGroceries(orderedData.ordered_groceries);

        const allCategories = [
          ...new Set([
            ...Object.keys(predictedData.predicted_groceries),
            ...Object.keys(orderedData.ordered_groceries)
          ])
        ];
        setCategories(["all", ...allCategories]);
      } catch (error) {
        console.error("[ERROR] Fetching groceries failed:", error);
      }
    }
    fetchGroceries();
  }, []);
  
  useEffect(() => {
    if (groceries && orderedGroceries) {
        const initialPredicted = Object.values(groceries)
            .flatMap((items) =>
                items.map((item) => ({
                    [item.id]: { quantity: 0, price: parseFloat(item.price) || 0 }
                }))
            )
            .reduce((acc, curr) => ({ ...acc, ...curr }), {});

        const initialOrdered = Object.values(orderedGroceries)
            .flatMap((items) =>
                items.map((item) => ({
                    [item.id]: { quantity: 0, price: parseFloat(item.price) || 0 }
                }))
            )
            .reduce((acc, curr) => ({ ...acc, ...curr }), {});

        setSelectedItems({ ...initialPredicted, ...initialOrdered });
    }
}, [groceries, orderedGroceries]);


  const isUrgent = (date: string) => {
    const diff = (new Date(date).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
    return diff <= 3;
  };

  useEffect(() => {
    const total = Object.values(selectedItems).reduce(
        (sum, { quantity, price }) => sum + (quantity * price),
        0
    );
    setTotalPrice(total);
}, [selectedItems]);


const handleQuantityChange = (id: number, change: number, price: number) => {
  setSelectedItems((prev) => {
      const existing = prev[id] || { quantity: 0, price: price };
      const newQuantity = Math.max(0, existing.quantity + change);  // Allow zero

      return {
          ...prev,
          [id]: { quantity: newQuantity, price: price }
      };
  });
};


  const sendToStore = (store: "woolworths" | "coles") => {
    if (!groceries) return;

    const selectedData = Object.entries(groceries).flatMap(([_, items]) =>
      items
        .filter((item) => selectedItems[item.id]?.quantity > 0)
        .map((item) => ({
          vendor_product_code: store === "woolworths" ? item.woolworths_product_id : item.coles_product_id,
          quantity: selectedItems[item.id].quantity
        }))
        .filter((item) => item.vendor_product_code)
    );

    if (selectedData.length === 0) {
      alert(`No valid items selected for ${store}!`);
      return;
    }

    window.postMessage(
      { action: `sendTo${store.charAt(0).toUpperCase() + store.slice(1)}`, items: selectedData },
      "*"
    );
  };

    // Chat submission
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


  return (
    <div className="relative min-h-screen bg-gray-900 text-white overflow-hidden">
      {/* Background effects - keep consistent with dashboard */}
      <motion.div
        animate={{ 
          opacity: [0.3, 0.6, 0.3],
          scale: [1, 1.2, 1],
          rotate: [0, 45, 0]
        }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ 
          opacity: [0.2, 0.5, 0.2],
          scale: [1.2, 1, 1.2],
          rotate: [0, -45, 0]
        }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl"
      />
  
      {/* Header with navigation - assume it exists elsewhere */}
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


      
  
      {/* Main Content */}
      <div className="flex min-h-screen pt-16">
        {/* Sidebar with categories - new addition */}
        <motion.div
  initial={{ x: -100, opacity: 0 }}
  animate={{ x: 0, opacity: 1 }}
  className="hidden lg:block w-64 h-full bg-black/20 backdrop-blur-md border-r border-white/10"
>
  <div className="p-4">
    {/* Dashboard Navigation */}
    <div className="mb-6">
      <nav className="space-y-1">
        {[
          { icon: <LayoutDashboard size={18} />, label: "Dashboard", active: false, href: "/dashboard" },
          { icon: <ShoppingCart size={18} />, label: "Groceries", active: false, href: "/smart_groceries" },
          { icon: <Receipt size={18} />, label: "Invoices", active: true, href: "/upload_invoice" },
          //{ icon: <BarChart2 size={18} />, label: "Analytics", active: false, href: "/analytics" },
          { icon: <CalendarIcon size={18} />, label: "Calendar", active: false, href: "/calendar" },
          { icon: <Heart size={18} />, label: "Health", active: false, href: "/nutrition_dashboard" }  // Added Health item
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
    </div>

    {/* Categories and Shop Stats */}
    <div>
      <h3 className="text-lg font-semibold mb-6 px-3">Categories</h3>
      <nav className="space-y-1">
        {categories.map((category) => (
          <motion.button
            key={category}
            whileHover={{ x: 5 }}
            onClick={() => setFilteredCategory(category)}
            className={`flex items-center w-full text-left space-x-3 px-3 py-2 rounded-lg transition-colors ${
              filteredCategory === category 
                ? "bg-white/10 text-white" 
                : "text-gray-300 hover:bg-white/5"
            }`}
          >
            <span>{category.charAt(0).toUpperCase() + category.slice(1)}</span>
            {filteredCategory === category && (
              <motion.div 
                layoutId="activeCategory"
                className="w-1 h-6 bg-gradient-to-b from-blue-400 to-purple-400 rounded-full ml-auto" 
              />
            )}
          </motion.button>
        ))}
      </nav>
      <div className="mt-8 p-3">
        <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
        <div className="space-y-3">
          <div className="bg-black/30 rounded-lg p-3">
            <p className="text-sm text-gray-400">Total Items</p>
            <p className="text-xl font-bold">{Object.values(selectedItems).reduce((acc, item) => acc + (item.quantity || 0), 0)}</p>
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
  </div>
</motion.div>

  
        {/* Main content area */}
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-6xl mx-auto">
            {/* Header and controls on one row */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
              <div>
                <h1 className="text-3xl font-bold mb-2">Your Grocery List</h1>
                <p className="text-gray-400">Plan your shopping with AI-powered recommendations</p>
              </div>
              
              {/* Mobile Total Display */}
              <div className="lg:hidden mt-4 md:mt-0 bg-black/30 backdrop-blur-md px-6 py-3 rounded-xl border border-white/10">
                <span className="text-xl font-medium">
                  Total: <span className="text-green-400">${totalPrice.toFixed(2)}</span>
                </span>
              </div>
            </div>
  
            {/* Tab Switcher + Mobile Category Filter */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
              <div className="flex gap-3">
                {["predicted", "ordered"].map((tab) => (
                  <motion.button
                    key={tab}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab(tab as "predicted" | "ordered")}
                    className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                      activeTab === tab
                        ? "bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white"
                        : "bg-black/30 text-gray-300 border border-white/10"
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)} Groceries
                  </motion.button>
                ))}
              </div>
              
              {/* Mobile-only category filter dropdown */}
              <div className="lg:hidden relative">
                <select 
                  value={filteredCategory}
                  onChange={(e) => setFilteredCategory(e.target.value)}
                  className="bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white appearance-none pr-10 backdrop-blur-md"
                >
                  {categories.map(category => (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
  
            {/* Invoice Banner */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              {!groceries || Object.keys(groceries).length === 0 ? (
                <div className="p-6 bg-black/30 border border-white/10 rounded-xl backdrop-blur-md">
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="flex-shrink-0 w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center">
                      <Receipt size={32} className="text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold mb-2">No Groceries Found</h3>
                      <p className="text-gray-300">
                        We need your invoices to generate your personalized grocery list.
                      </p>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => router.push("/invoices")}
                      className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-3 rounded-lg whitespace-nowrap"
                    >
                      Upload Invoices
                    </motion.button>
                  </div>
                </div>
              ) : (
                <div className="p-6 bg-black/30 border border-white/10 rounded-xl backdrop-blur-md">
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="flex-shrink-0 w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center">
                      <FileText size={32} className="text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold mb-2">Need More Accurate Data?</h3>
                      <p className="text-gray-300">
                        Upload more invoices to refresh your insights and improve recommendations.
                      </p>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => router.push("/invoices")}
                      className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-3 rounded-lg whitespace-nowrap"
                    >
                      Upload More Invoices
                    </motion.button>
                  </div>
                </div>
              )}
            </motion.div>
    
            {/* Grocery Grid - Improved layout and card design */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 mb-8">
              {(activeTab === "predicted" ? groceries : orderedGroceries) &&
                Object.entries(activeTab === "predicted" ? groceries! : orderedGroceries!)
                  .filter(([category]) => filteredCategory === "all" || category === filteredCategory)
                  .map(([category, items]) =>
                    items.map((item, index) => {
                      const urgent = isUrgent(item.estimated_next_purchase);
                      const { quantity = 0 } = selectedItems[item.id] || {};
    
                      return (
                        <motion.div
                          key={`${category}-${item.id || index}`}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05, duration: 0.3 }}
                          whileHover={{ scale: 1.02, translateY: -5 }}
                          className={`
                            relative rounded-xl backdrop-blur-md
                            ${quantity > 0 ? "bg-green-500/10" : "bg-black/30"}
                            ${urgent ? "ring-2 ring-red-500/50" : "border border-white/10"}
                            overflow-hidden
                          `}
                        >
                          {/* Category Tag */}
                          <span className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full text-xs font-medium bg-black/50 backdrop-blur-sm text-gray-300">
                            {category}
                          </span>
                          
                          {/* Urgency Indicator */}
                          {urgent && (
                            <span className="absolute top-3 right-3 z-10 bg-red-500/80 text-white text-xs px-2 py-1 rounded-full flex items-center">
                              <AlertCircle size={12} className="mr-1" />
                              Low
                            </span>
                          )}
  
                          {/* Image */}
                          <div className="relative w-full pt-[70%] overflow-hidden">
                            <Image
                              src={
                                item.woolworths_product_id
                                  ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
                                  : "/api/placeholder/200/200"
                              }
                              alt={item.item_name}
                              fill
                              className="object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                          </div>
                          
  
                          {/* Content */}
                          <div className="p-4">
                            <h3 className="text-sm font-semibold text-white mb-2 line-clamp-2">{item.item_name}</h3>
    
                            <div className="flex justify-between items-center mb-4">
                              <span className="text-lg text-green-400 font-medium">
                                ${item.price !== "N/A" ? item.price : "?"}
                              </span>
                            </div>
    
                            {/* Quantity Controls */}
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
    
            {/* Store action buttons - Improved style and layout */}
            <div className="fixed bottom-0 left-0 right-0 bg-black/50 backdrop-blur-md border-t border-white/10 py-4 z-40">
              <div className="max-w-6xl mx-auto px-4">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
                  {/* Total and item count - desktop view */}
                  <div className="hidden lg:block">
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="text-gray-400 text-sm">Total Items</p>
                        <p className="text-lg font-bold">{Object.values(selectedItems).reduce((acc, item) => acc + (item.quantity || 0), 0)}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Total Price</p>
                        <p className="text-lg font-bold text-green-400">${totalPrice.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Action buttons */}
                  <div className="flex gap-4 w-full sm:w-auto">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => sendToStore("woolworths")}
                      className="flex-1 sm:flex-initial px-8 py-3 rounded-xl backdrop-blur-md bg-gradient-to-r from-green-500/80 to-green-600/80 text-white font-medium shadow-lg flex items-center justify-center gap-2 hover:from-green-500/90 hover:to-green-600/90 transition-colors"
                    >
                      <ShoppingCart size={18} />
                      Send to Woolworths
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => sendToStore("coles")}
                      className="flex-1 sm:flex-initial px-8 py-3 rounded-xl backdrop-blur-md bg-gradient-to-r from-red-500/80 to-red-600/80 text-white font-medium shadow-lg flex items-center justify-center gap-2 hover:from-red-500/90 hover:to-red-600/90 transition-colors"
                    >
                      <ShoppingCart size={18} />
                      Send to Coles
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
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