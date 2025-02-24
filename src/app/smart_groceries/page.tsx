"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ShoppingCart, AlertCircle, Bell, Settings, Home, MessageCircle, User } from "lucide-react";
import ChatWindow from "@/components/ChatWindow";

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
    const total = Object.values(selectedItems).reduce(
      (sum, { quantity, price }) => sum + price * quantity,
      0
    );
    setTotalPrice(total);
  }, [selectedItems]);

  const isUrgent = (date: string) => {
    const diff = (new Date(date).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
    return diff <= 3;
  };

  const handleQuantityChange = (id: number, change: number) => {
    setSelectedItems((prev) => {
      const existing = prev[id] || { quantity: 0, price: 0 };
      return {
        ...prev,
        [id]: {
          ...existing,
          quantity: Math.max(0, existing.quantity + change)
        }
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
  {/* ✅ Onboarding Notification */}
  {showOnboardingReminder && (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-yellow-500 text-black p-4 rounded-lg shadow-lg">
      🌟 Complete your profile to get personalized recommendations!
      <button
        className="ml-4 underline font-bold"
        onClick={() => router.push("/grocery-onboarding")}
      >
        Complete Now →
      </button>
    </div>
  )}

  {/* ✅ Invoice Notification */}
  {showInvoiceReminder && (
    <div className="fixed top-16 left-1/2 transform -translate-x-1/2 z-50 bg-red-600 text-white p-4 rounded-lg shadow-lg">
      🚨 No invoices found. Upload invoices to generate grocery insights.
      <button
        className="ml-4 underline font-bold"
        onClick={() => router.push("/invoices")}
      >
        Upload Now →
      </button>
    </div>
  )}

      {/* Animated Background Gradients */}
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
      
  
      {/* Navigation Bar */}
      <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent"
            >
              Smart Groceries
            </motion.div>
            <div className="flex items-center space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
                onClick={() => router.push("/dashboard")}
              >
                <Home size={20} />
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
              >
                <Bell size={20} />
              </motion.button>
            </div>
          </div>
        </div>
      </nav>

            {showOnboardingReminder && (
          <div className="mb-4 p-4 bg-yellow-600 text-white rounded-lg">
              ⚠️ Your profile is incomplete. Complete onboarding for full access.
              <button
                  className="ml-4 underline"
                  onClick={() => router.push("/grocery-onboarding")}
              >
                  Complete Now
              </button>
          </div>
      )}

      {showInvoiceReminder && (
          <div className="mb-4 p-4 bg-red-600 text-white rounded-lg">
              🚨 No invoices found. Upload invoices to generate grocery insights.
              <button
                  className="ml-4 underline"
                  onClick={() => router.push("/upload_invoice")}
              >
                  Upload Now
              </button>
          </div>
      )}

      {/* Main Content */}
      <main className="relative pt-24 px-4 pb-12">
        <div className="max-w-7xl mx-auto">
          {/* Header with Total */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="inline-block backdrop-blur-md bg-black/30 px-8 py-4 rounded-2xl border border-white/10">
              <span className="text-2xl font-medium">
                Total: <span className="text-green-400">${totalPrice.toFixed(2)}</span>
              </span>
            </div>
          </motion.div>
  
          {/* Invoice Banner */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            {!groceries || Object.keys(groceries).length === 0 ? (
              <div className="p-6 bg-black/30 border border-white/10 rounded-xl backdrop-blur-md text-center">
                <p className="text-gray-300 mb-4">
                  We need your invoices to generate your personalized grocery list.
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => router.push("/invoices")}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-3 rounded-lg"
                >
                  Upload Invoices
                </motion.button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row justify-between items-center bg-black/30 p-6 rounded-xl border border-white/10 backdrop-blur-md">
                <p className="text-gray-300 mb-4 sm:mb-0">
                  Want to update your grocery data? Upload more invoices to refresh your insights.
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => router.push("/invoices")}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-3 rounded-lg"
                >
                  Upload More Invoices
                </motion.button>
              </div>
            )}
          </motion.div>
  
          {/* Tab Switcher */}
          <div className="flex justify-center gap-4 mb-8">
            {["predicted", "ordered"].map((tab) => (
              <motion.button
                key={tab}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveTab(tab as "predicted" | "ordered")}
                className={`px-6 py-3 rounded-xl backdrop-blur-md transition-all ${
                  activeTab === tab
                    ? "bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white"
                    : "bg-black/30 text-gray-300 border border-white/10"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)} Groceries
              </motion.button>
            ))}
          </div>
  
          {/* Category Filters */}
          <div className="flex flex-wrap gap-3 justify-center mb-8">
            {categories.map((category) => (
              <motion.button
                key={category}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setFilteredCategory(category)}
                className={`px-4 py-2 rounded-lg backdrop-blur-md transition-all ${
                  filteredCategory === category
                    ? "bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white"
                    : "bg-black/30 text-gray-300 border border-white/10"
                }`}
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </motion.button>
            ))}
          </div>
  
          {/* Grocery Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
                        whileHover={{ scale: 1.02, translateY: -5 }}
                        className={`
                          relative overflow-hidden rounded-xl backdrop-blur-md
                          ${quantity > 0 ? "bg-green-500/10" : "bg-black/30"}
                          ${urgent ? "ring-2 ring-red-500/50" : "border border-white/10"}
                        `}
                      >
                        <div className="p-6">
                          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-black/30 text-gray-300 mb-4">
                            {category}
                          </span>
  
                          <div className="relative w-full pt-[100%] rounded-lg overflow-hidden mb-4">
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
                          </div>
  
                          <h3 className="text-lg font-semibold text-white mb-3">{item.item_name}</h3>
  
                          <div className="flex justify-between items-center mb-4">
                            <span className="text-green-400 font-medium">
                              ${item.price !== "N/A" ? item.price : "Unknown"}
                            </span>
                            {urgent && (
                              <div className="flex items-center text-red-400">
                                <AlertCircle size={16} className="mr-1" />
                                <span className="text-sm">Running Low</span>
                              </div>
                            )}
                          </div>
  
                          <div className="flex items-center justify-between bg-black/20 rounded-lg p-2">
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleQuantityChange(item.id, -1)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                            >
                              -
                            </motion.button>
                            <span className="text-lg font-medium text-white">{quantity}</span>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleQuantityChange(item.id, 1)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                            >
                              +
                            </motion.button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
          </div>
  
          {/* Store action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-12">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => sendToStore("woolworths")}
              className="px-8 py-4 rounded-xl backdrop-blur-md bg-gradient-to-r from-green-500/80 to-green-600/80 text-white font-semibold shadow-lg flex items-center justify-center gap-2 hover:from-green-500/90 hover:to-green-600/90 transition-colors"
            >
              <ShoppingCart size={20} />
              Send to Woolworths
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => sendToStore("coles")}
              className="px-8 py-4 rounded-xl backdrop-blur-md bg-gradient-to-r from-red-500/80 to-red-600/80 text-white font-semibold shadow-lg flex items-center justify-center gap-2 hover:from-red-500/90 hover:to-red-600/90 transition-colors"
            >
              <ShoppingCart size={20} />
              Send to Coles
            </motion.button>
          </div>
          </div>
      </main>
      {/* Chat Button */}
      <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsChatOpen(true)}
                className="fixed bottom-4 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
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