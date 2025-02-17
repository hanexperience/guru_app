"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ShoppingCart, Package, AlertCircle } from "lucide-react";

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

  // Store selected items: item ID -> { quantity, price }
  const [selectedItems, setSelectedItems] = useState<{ [key: number]: SelectedItem }>({});

  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  // Fetch groceries and initialize each item with quantity=1
  useEffect(() => {
    async function checkSessionAndFetchGroceries() {
      console.log("[DEBUG] Checking session...");
      if (!API_URL) {
        console.error("[ERROR] API URL is not set.");
        return;
      }

      try {
        // 1) Check session
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
        if (!response.ok) {
          console.warn("[WARNING] No active session, redirecting to login...");
          router.push("/login");
          return;
        }

        const data = await response.json();
        console.log("[DEBUG] User Logged In:", data.user_id);
        setUserId(data.user_id);

        // 2) Fetch groceries
        console.log("[DEBUG] Fetching groceries for user:", data.user_id);
        const groceriesResponse = await fetch(`${API_URL}/get_predicted_groceries`, {
          method: "GET",
          credentials: "include",
        });
        if (!groceriesResponse.ok) {
          throw new Error("Failed to fetch groceries");
        }
        const groceriesData = await groceriesResponse.json();
        console.log("[DEBUG] Groceries Data:", groceriesData);

        setGroceries(groceriesData.predicted_groceries);

        // 3) Initialize each item with quantity=1
        const initialSelectedItems: { [key: number]: SelectedItem } = {};
        Object.values(groceriesData.predicted_groceries).forEach((items) => {
          items.forEach((item) => {
            const parsedPrice = parseFloat(item.price) || 0;
            initialSelectedItems[item.id] = { quantity: 1, price: parsedPrice };
          });
        });
        setSelectedItems(initialSelectedItems);

      } catch (error) {
        console.error("[ERROR] Session or Data Fetching Failed:", error);
      }
    }
    checkSessionAndFetchGroceries();
  }, [router]);

  // Recalculate total price when selectedItems change
  useEffect(() => {
    let total = 0;
    for (const id in selectedItems) {
      const { quantity, price } = selectedItems[id];
      total += price * quantity;
    }
    setTotalPrice(total);
  }, [selectedItems]);

  // Helpers
  const isUrgent = (date: string) => {
    const diff = (new Date(date).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
    return diff <= 3;
  };

  const filterByCategory = (category: string) => {
    setFilteredCategory(category);
  };

  // Increment or decrement the quantity
  const handleIncrement = (id: number) => {
    setSelectedItems((prev) => {
      const existing = prev[id];
      return {
        ...prev,
        [id]: {
          ...existing,
          quantity: existing.quantity + 1,
        },
      };
    });
  };

  const handleDecrement = (id: number) => {
    setSelectedItems((prev) => {
      const existing = prev[id];
      // if quantity is already 0, do nothing
      const newQty = existing.quantity > 0 ? existing.quantity - 1 : 0;
      return {
        ...prev,
        [id]: {
          ...existing,
          quantity: newQty,
        },
      };
    });
  };

  // Send selected items to store
  const sendToStore = (store: "woolworths" | "coles") => {
    if (!groceries) return;

    const selectedData: { vendor_product_code: string; quantity: number }[] = [];
    Object.entries(groceries).forEach(([_, items]) => {
      items.forEach((item) => {
        const itemState = selectedItems[item.id];
        if (itemState && itemState.quantity > 0) {
          const productId = store === "woolworths" ? item.woolworths_product_id : item.coles_product_id;
          if (productId) {
            selectedData.push({ vendor_product_code: productId, quantity: itemState.quantity });
          }
        }
      });
    });

    if (selectedData.length === 0) {
      alert(`No valid items selected for ${store}!`);
      return;
    }
    console.log(`[DEBUG] Sending to ${store}:`, selectedData);

    window.postMessage(
      { action: store === "woolworths" ? "sendToWoolworths" : "sendToColes", items: selectedData },
      "*"
    );
  };


  

  return (
    <>
      {/* Navigation Icons fixed at the top of the viewport */}
      <div className="fixed top-0 left-0 w-full z-50">
        <div className="relative w-full max-w-7xl mx-auto p-4">
          <div className="flex items-center justify-end space-x-4">
            <motion.div 
              whileHover={{ scale: 1.1 }}
              className="backdrop-blur-md bg-white/10 p-2 rounded-xl cursor-pointer"
              onClick={() => router.push("/dashboard")}
            >
              <Image 
                src="/dashboard-icon.png" 
                alt="Dashboard" 
                width={40} 
                height={40} 
                className="rounded-lg"
              />
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.1 }}
              className="backdrop-blur-md bg-white/10 p-2 rounded-xl cursor-pointer"
              onClick={() => router.push("/profile")}
            >
              <Image 
                src="/profile-icon.png" 
                alt="Profile" 
                width={40} 
                height={40} 
                className="rounded-lg"
              />
            </motion.div>
          </div>
        </div>
      </div>
  
      {/* Main content container, with top padding to avoid overlap */}
      <div className="min-h-screen pt-20 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col items-center p-6 relative">

      {/* Decorative background elements */}
      <div className="absolute inset-0 bg-[url('/static/noise.png')] opacity-5" />
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-black/10 to-black/30" />

      {/* Main content container with glass effect */}
{/* Main content container with glass effect */}
<div className="relative w-full max-w-7xl backdrop-blur-xl bg-white/10 rounded-2xl p-8 shadow-2xl">
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="text-center mb-12"
  >
    <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent mb-4">
      Smart Groceries
    </h1>
    <div className="inline-block backdrop-blur-md bg-white/20 px-6 py-3 rounded-full">
      <span className="text-2xl font-medium text-white">
        Total: <span className="text-green-300">${totalPrice.toFixed(2)}</span>
      </span>
    </div>
  </motion.div>

  {/* Invoice Banner */}
  <div className="mb-6 w-full">
    {(!groceries || Object.keys(groceries).length === 0) ? (
      <div className="p-6 border border-gray-500 rounded-lg text-center">
        <p className="text-gray-300 mb-4">
          We need your invoices to generate your personalized grocery list. Please upload your invoices.
        </p>
        <button
          onClick={() => router.push("/invoices")}
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg"
        >
          Upload Invoices
        </button>
      </div>
    ) : (
      <div className="flex justify-between items-center bg-gray-800/50 p-4 rounded-lg">
        <p className="text-gray-300">
          Want to update your grocery data? Upload more invoices to refresh your insights.
        </p>
        <button
          onClick={() => router.push("/invoices")}
          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
        >
          Upload More Invoices
        </button>
      </div>
    )}
  </div>

            {/* Grid of grocery items */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {groceries && Object.entries(groceries)
                .filter(([category]) => filteredCategory === "all" || category === filteredCategory)
                .map(([category, items]) =>
                  items.map((item) => {
                    const urgent = isUrgent(item.estimated_next_purchase);
                    const { quantity } = selectedItems[item.id] || { quantity: 0 };

                    return (
                      <motion.div
                        key={item.id}
                        className={`backdrop-blur-md rounded-xl overflow-hidden transition-all duration-300
                          ${quantity > 0 ? "bg-green-400/10 ring-2 ring-green-400/50" : "bg-red-400/10 ring-2 ring-red-400/50"}

                            urgent ? "bg-red-400/10 ring-2 ring-red-400/50" : "bg-white/10"}`}
                        whileHover={{ scale: 1.02, translateY: -5 }}
                      >
                        <div className="p-4">
                          <div className="relative w-full pt-[100%] rounded-lg overflow-hidden mb-4">
                            <Image
                              src={
                                item.woolworths_product_id
                                  ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
                                  : "/static/no-image.jpg"
                              }
                              alt={item.item_name}
                              fill
                              className="object-cover"
                            />
                          </div>

                          <h3 className="text-lg font-semibold text-white mb-2">{item.item_name}</h3>
                          
                          <div className="flex justify-between items-center mb-4">
                            <span className="text-green-300 font-medium">
                              ${item.price !== "N/A" ? item.price : "Unknown"}
                            </span>
                            {urgent && (
                              <div className="flex items-center text-red-300">
                                <AlertCircle size={16} className="mr-1" />
                                <span className="text-sm">Running Low</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between bg-black/20 rounded-lg p-2">
                            <button
                              onClick={() => handleDecrement(item.id)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
                            >
                              -
                            </button>
                            <span className="text-lg font-medium text-white">{quantity}</span>
                            <button
                              onClick={() => handleIncrement(item.id)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
                            >
                              +
                            </button>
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
    </div>
    </>
  );
}