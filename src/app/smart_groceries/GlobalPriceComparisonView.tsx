"use client";
import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Check } from "lucide-react";

export type GroceryItem = {
  id: number;
  item_name: string;
  price: string;
  predicted_quantity?: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
  // we expect SmartGroceries to pass along `category`
  category?: string;
};

export type SelectedItem = { quantity: number; price: number };

export type GlobalPriceComparisonViewProps = {
  items: GroceryItem[];
  onBack: () => void;
  selectedItems: { [id: number]: { woolworths: boolean; coles: boolean } };
  toggleItemSelection: (itemId: number, store: "woolworths" | "coles") => void;
  priceComparisons: {
    [id: number]: { woolworths?: { price: number }; coles?: { price: number } };
  };
  theme: "dark" | "light";
};

const GlobalPriceComparisonView: React.FC<GlobalPriceComparisonViewProps> = ({
  items,
  onBack,
  selectedItems,
  toggleItemSelection,
  priceComparisons,
  theme,
}) => {
  // build category list + include "all"
  const categories = useMemo(() => {
    const setCats = new Set<string>();
    items.forEach((i) => {
      const cat = i.category?.trim() || "Uncategorized";
      setCats.add(cat);
    });
    return ["all", ...Array.from(setCats)];
  }, [items]);

  // local state for filter
  const [filteredCategory, setFilteredCategory] = useState("all");

  // filter items
  const filteredItems = useMemo(() => {
    if (filteredCategory === "all") return items;
    return items.filter(
      (i) => (i.category?.trim() || "Uncategorized") === filteredCategory
    );
  }, [items, filteredCategory]);

  const itemCardClasses =
    theme === "dark"
      ? "bg-gray-800 rounded-xl overflow-hidden shadow-lg"
      : "bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200";

  return (
    <div className="rounded-xl p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Price Comparison</h2>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
        >
          Back to List
        </button>
      </div>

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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => {
          const sel = selectedItems[item.id] || {};
          const comp = priceComparisons[item.id] || {};
          const woolPrice = comp.woolworths?.price;
          const colesPrice = comp.coles?.price;
          let saving = 0;
          if (sel.woolworths && woolPrice != null && colesPrice != null) {
            saving = colesPrice > woolPrice ? colesPrice - woolPrice : 0;
          } else if (sel.coles && woolPrice != null && colesPrice != null) {
            saving = woolPrice > colesPrice ? woolPrice - colesPrice : 0;
          }

          return (
            <motion.div key={item.id} className={itemCardClasses}>
              <div className="relative w-full h-48 overflow-hidden">
                <Image
                  src={
                    item.woolworths_product_id
                      ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
                      : item.coles_product_id
                      ? `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(
                          0
                        )}/${item.coles_product_id}.jpg`
                      : "/api/placeholder/200/200"
                  }
                  alt={item.item_name}
                  fill
                  className="object-contain mx-auto"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />
              </div>
              <div className="p-4">
                <h3 className="text-lg font-semibold mb-2 line-clamp-2">
                  {item.item_name}
                </h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="rounded-lg p-3 text-center bg-gray-700">
                    <p className="text-sm text-gray-400 mb-1">Woolworths</p>
                    <p className="text-lg font-bold text-green-400">
                      {woolPrice != null ? `$${woolPrice.toFixed(2)}` : "N/A"}
                    </p>
                  </div>
                  <div className="rounded-lg p-3 text-center bg-gray-700">
                    <p className="text-sm text-gray-400 mb-1">Coles</p>
                    <p className="text-lg font-bold text-red-400">
                      {colesPrice != null ? `$${colesPrice.toFixed(2)}` : "N/A"}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggleItemSelection(item.id, "woolworths")}
                    className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                      sel.woolworths
                        ? "bg-green-600 text-white"
                        : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                    }`}
                  >
                    {sel.woolworths ? <Check size={20} /> : "Woolworths"}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggleItemSelection(item.id, "coles")}
                    className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                      sel.coles
                        ? "bg-red-600 text-white"
                        : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                    }`}
                  >
                    {sel.coles ? <Check size={20} /> : "Coles"}
                  </motion.button>
                </div>
                {saving > 0 && (
                  <div className="mt-2 text-right">
                    <span className="text-lg font-bold text-green-500">
                      You saved: ${saving.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default GlobalPriceComparisonView;
