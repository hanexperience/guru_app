"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function SmartGroceries() {
  const [groceries, setGroceries] = useState<Record<string, { id: number; name: string; price: number; category: string }[]> | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  const selectedData: { vendor_product_code: string; quantity: number }[] = [];

  useEffect(() => {
    const fetchGroceries = async () => {
      try {
        const response = await fetch(`${API_URL}/predicted_groceries?user_id=123`);
        const data = await response.json();
        setGroceries(data.predicted_groceries);
      } catch (error) {
        console.error("[ERROR] Failed to fetch groceries", error);
      }
    };
  
    fetchGroceries();
  }, []);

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
    const selectedData: { vendor_product_code: string; quantity: number }[] = [];
  
    Object.entries(groceries || {}).forEach(([category, items]) => {
          (items as { 
            id: number;
            name: string;
            price: number;
            woolworths_product_id: string;
            coles_product_id: string;
          }[]).forEach((item) => {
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
  
    console.log(`[DEBUG] Sending to ${store}:`, selectedData); // ✅ Now actually using `selectedData`
  
    // ✅ Ensure selectedData is used before sending
    window.postMessage(
      { action: store === "woolworths" ? "sendToWoolworths" : "sendToColes", items: selectedData },
      "*"
    );
  };
  
  
  return (
    // Removed 'justify-center' so that the container grows naturally with content.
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
        {groceries &&
          Object.keys(groceries).map((category) => (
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
      <div className="w-full max-w-7xl overflow-visible">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 w-full overflow-visible">
          {groceries &&
            Object.entries(groceries)
              .filter(([category]) => filteredCategory === "all" || category === filteredCategory)
              .map(([category, items]: [string, any]) =>
                items.map((item: any) => {
                  const urgent = isUrgent(item.estimated_next_purchase);
                  return (
                    <motion.div
                      key={item.id}
                      className={`relative p-4 rounded-lg cursor-pointer transition-all duration-300
                        ${
                          selectedItems.has(item.id)
                            ? "border-4 border-green-400 bg-green-900/50 shadow-lg shadow-green-500/50"
                            : urgent
                            ? "border-4 border-red-500 bg-red-900/50 shadow-lg shadow-red-500/50"
                            : "border border-transparent bg-gray-800"
                        }`}
                      onClick={() => toggleSelection(item.id, parseFloat(item.price) || 0)}
                      whileHover={{ scale: 1.05, zIndex: 10 }}
                    >
                      <div className="absolute top-2 left-2 bg-green-400 text-white px-1 py-1 text-xs">
                        {category}
                      </div>

                      {/* Product Image */}
                      {item.woolworths_product_id && item.woolworths_product_id !== "N/A" ? (
                      <Image
                      src={`https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`}
                      alt={item.item_name}
                      width={200}
                      height={200}
                      className="object-cover rounded-lg mt-1"
                    />

                      ) : (
                        <Image
                        src="/static/no-image.jpg"
                        alt="No image available"
                        width={200}
                        height={200}
                        className="object-cover rounded-lg mt-2"
                      />
                      )}

                      <h3 className="text-sm font-semibold mt-2">{item.item_name}</h3>
                      <p className="text-xs text-gray-300">
                        Price: ${item.price !== "N/A" ? item.price : "Unknown"}
                      </p>
                      <p className={`text-xs mt-1 font-semibold ${urgent ? "text-red-400" : "text-gray-400"}`}>
                        Next Purchase: {item.estimated_next_purchase !== "N/A" ? item.estimated_next_purchase : "Unknown"}
                      </p>
                    </motion.div>
                  );
                })
              )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-6 mt-8">
        <motion.button
          onClick={() => sendToStore("woolworths")}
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
