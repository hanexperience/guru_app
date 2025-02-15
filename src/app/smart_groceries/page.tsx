/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";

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

export default function SmartGroceries() {
  const router = useRouter();
  const [groceries, setGroceries] = useState<GroceriesData | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function checkSessionAndFetchGroceries() {
      console.log("[DEBUG] Checking session...");
      if (!API_URL) {
        console.error("[ERROR] API URL is not set.");
        return;
      }

      try {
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
      } catch (error) {
        console.error("[ERROR] Session or Data Fetching Failed:", error);
      }
    }

    checkSessionAndFetchGroceries();
  }, [router]);

  const toggleSelection = (id: number, price: number) => {
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
        setTotalPrice((prevPrice) => prevPrice - price);
      } else {
        newSet.add(id);
        setTotalPrice((prevPrice) => prevPrice + price);
      }
      return newSet;
    });
  };

  const isUrgent = (date: string) => {
    const diff = (new Date(date).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
    return diff <= 3;
  };

  const filterByCategory = (category: string) => {
    setFilteredCategory(category);
  };


  const sendToStore = (store: "woolworths" | "coles") => {
    const selectedData: { vendor_product_code: string; quantity: number }[] = []; // ✅ Moved inside function
  
    Object.entries(groceries || {}).forEach(([_, items]) => {
      items.forEach((item) => {
        if (selectedItems.has(item.id)) {
          const productId = store === "woolworths" ? item.woolworths_product_id : item.coles_product_id;
          if (productId) {
            selectedData.push({ vendor_product_code: productId, quantity: 1 });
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
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black flex flex-col items-center p-6 relative">
      <motion.h1
        className="text-4xl font-extrabold text-center mb-8 bg-gradient-to-r from-blue-400 to-green-400 bg-clip-text text-transparent"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        🛍️ Smart Groceries
      </motion.h1>

      <div className="mb-6 text-2xl font-semibold text-white">
        Total Selected: <span className="text-green-400">${totalPrice.toFixed(2)}</span>
      </div>

      {/* Empty State Check */}
      {!groceries || Object.keys(groceries).length === 0 ? (
        <p className="text-gray-300">No groceries available. Try uploading an invoice.</p>
      ) : (
        <>
          {/* Category Filter Buttons */}
          <div className="flex flex-wrap gap-4 justify-center mb-6">
            <button
              className={`px-4 py-2 rounded-lg transition ${
                filteredCategory === "all" ? "bg-blue-500 text-white" : "bg-gray-700 text-gray-300"
              }`}
              onClick={() => filterByCategory("all")}
            >
              All
            </button>
            {Object.keys(groceries).map((category) => (
              <button
                key={category}
                className={`px-4 py-2 rounded-lg transition ${
                  filteredCategory === category ? "bg-blue-500 text-white" : "bg-gray-700 text-gray-300"
                }`}
                onClick={() => filterByCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Grocery Items Grid */}
          <div className="w-full max-w-7xl">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {Object.entries(groceries)
                .filter(([category]) => filteredCategory === "all" || category === filteredCategory)
                .map(([category, items]) =>
                  items.map((item) => {
                    const urgent = isUrgent(item.estimated_next_purchase);
                    return (
                      <motion.div
                      key={item.id}
                      className={`relative p-4 rounded-lg cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl flex flex-col items-center justify-center text-center
                        ${
                          selectedItems.has(item.id)
                            ? "border-4 border-green-400 bg-green-900/50"
                            : urgent
                            ? "border-4 border-red-500 bg-red-900/50"
                            : "border border-gray-700 bg-gray-800"
                        }`}
                      onClick={() => toggleSelection(item.id, parseFloat(item.price) || 0)}
                      whileHover={{ scale: 1.05, zIndex: 10 }}
                      style={{ width: "200px", height: "280px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}
                      >
                      {/* ✅ Centered Image Inside a Square Container */}
                      <div className="w-32 h-32 flex justify-center items-center overflow-hidden rounded-lg bg-gray-900">
                      <Image
                          src={
                            item.woolworths_product_id
                              ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
                              : "/static/no-image.jpg"
                          }
                          alt={item.item_name}
                          width={128} // ✅ Square image dimensions
                          height={128}
                          className="object-cover rounded-lg"
                        />
                      </div>
                    
                      {/* ✅ Centered Item Details */}
                      <div className="mt-2 flex flex-col items-center text-center w-full">
                      <h3 className="text-sm font-semibold text-white">{item.item_name}</h3>
                      <p className="text-sm text-gray-300">
                      Price:{" "}
                          <span className="font-bold text-green-400">
                            ${item.price !== "N/A" ? item.price : "Unknown"}
                          </span>
                        </p>
                        <p
                          className={`text-xs mt-1 font-semibold ${
                            urgent ? "text-red-400" : "text-gray-400"
                          }`}
                        >
                          Next Purchase: {item.estimated_next_purchase !== "N/A" ? item.estimated_next_purchase : "Unknown"}
                        </p>
                      </div>
                    </motion.div>
                    

                    );
                  })
                )}
            </div>
          </div>
        </>
      )}

<div className="flex gap-6 mt-8">
      <motion.button
        onClick={() => sendToStore("sendToStore")}
        className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-lg shadow-lg"
        whileHover={{ scale: 1.05 }}
      >
        Send to Woolworths 🛒
      </motion.button>
      <motion.button
        onClick={() => sendToStore("coles")}
        className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-lg shadow-lg"
        whileHover={{ scale: 1.05 }}
      >
        Send to Coles 🛍️
      </motion.button>
    </div>
    </div>
  );
}
