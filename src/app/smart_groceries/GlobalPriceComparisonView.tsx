// src/app/smart_groceries/GlobalPriceComparisonView.tsx
"use client";
import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Check, CheckCircle, Star, BadgePercent } from "lucide-react";
import Fuse from "fuse.js";

export type GroceryItem = {
  id: number;
  item_name: string;
  price: string;
  predicted_quantity?: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
  category?: string;
};

export type CatalogEntry = {
  fuseId: string;
  store: "woolworths" | "coles";
  id: number;
  name: string;
  unitSize: number;
  price: number;
  matchScore?: number;
};

export type GlobalPriceComparisonViewProps = {
  items: GroceryItem[];
  catalog?: CatalogEntry[];
  selectedItems: Record<number, { woolworths: boolean; coles: boolean }>;
  comparisons: Record<number, { woolworths?: number | string; coles?: number | string }>;
  onToggle: (id: number, store: "woolworths" | "coles") => void;
  onBack: () => void;
  theme: "light" | "dark";
};

function parseGrams(name: string): number {
  const kg = name.match(/(\d+(?:\.\d+)?)\s?kg/i);
  if (kg) return parseFloat(kg[1]) * 1000;
  const g = name.match(/(\d+(?:\.\d+)?)\s?g/i);
  return g ? parseFloat(g[1]) : 0;
}

function normalize(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9\s]/gi, "").trim();
}

const GlobalPriceComparisonView: React.FC<GlobalPriceComparisonViewProps> = ({
  items,
  catalog = [],
  selectedItems,
  comparisons,
  onToggle,
  onBack,
  theme,
}) => {
  const categories = useMemo(() => {
    const setCats = new Set<string>();
    items.forEach((i) => {
      setCats.add(i.category?.trim() || "Uncategorized");
    });
    return ["all", ...Array.from(setCats)];
  }, [items]);

  const [filteredCategory, setFilteredCategory] = useState<string>("all");
  const [storeFilter, setStoreFilter] = useState<"all" | "woolworths" | "coles">("all");
  const [similarMatches, setSimilarMatches] = useState<Record<number, CatalogEntry[]>>({});
  const [showAllSimilar, setShowAllSimilar] = useState<boolean>(false);

  const filteredItems = useMemo(() => {
    if (filteredCategory === "all") return items;
    return items.filter((i) => (i.category?.trim() || "Uncategorized") === filteredCategory);
  }, [items, filteredCategory]);

  useEffect(() => {
    if (!catalog?.length) return;

    const fuse = new Fuse(catalog, {
      keys: ["name", "brand", "unitSize"],
      threshold: 0.5,
      ignoreLocation: true,
      includeScore: true,
    });

    const matches: typeof similarMatches = {};
    items.forEach((item) => {
      const raw = normalize(item.item_name ?? (item as any).product_name ?? "");
      const results = fuse
        .search(raw)
        .filter((r) => r.item.fuseId !== `${r.item.store[0]}_${item.id}`)
        .filter((r) => r.score !== undefined)
        .sort((a, b) => a.score! - b.score!)
        .slice(0, showAllSimilar ? 5 : 3)
        .map((r) => ({ ...r.item, matchScore: r.score }));

      matches[item.id] = results;
    });

    setSimilarMatches(matches);
  }, [catalog, items, showAllSimilar]);

  useEffect(() => {
    items.forEach((item) => {
      const sel = selectedItems[item.id];
      const comp = comparisons[item.id] || {};
      if (!sel && comp.woolworths != null && comp.coles != null) {
        onToggle(item.id, Number(comp.woolworths) < Number(comp.coles) ? "woolworths" : "coles");
      }
    });
  }, [items, comparisons, selectedItems, onToggle]);

  const itemCardClasses =
    theme === "dark"
      ? "bg-gray-800 rounded-xl overflow-hidden shadow-lg"
      : "bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Price Comparison</h2>
        <button onClick={onBack} className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition">
          Back
        </button>
      </div>

      <div className="flex space-x-2">
        {["all", "woolworths", "coles"].map((sf) => (
          <button
            key={sf}
            onClick={() => setStoreFilter(sf as any)}
            className={`px-3 py-1 rounded ${
              storeFilter === sf
                ? "bg-blue-500 text-white"
                : "bg-gray-700 text-gray-300 hover:bg-gray-600"
            }`}
          >
            {sf === "all" ? "All Stores" : sf.charAt(0).toUpperCase() + sf.slice(1)}
          </button>
        ))}
        <button
          onClick={() => setShowAllSimilar((prev) => !prev)}
          className="ml-auto px-3 py-1 rounded bg-gray-700 text-gray-300 hover:bg-gray-600"
        >
          {showAllSimilar ? "Show Only Closest" : "Show All Matches"}
        </button>
      </div>

      <div>
        <select
          value={filteredCategory}
          onChange={(e) => setFilteredCategory(e.target.value)}
          className="bg-gray-700 text-white px-3 py-2 rounded-lg"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === "all" ? "All Categories" : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => {
          const sims = similarMatches[item.id] || [];
          const variants = [item, ...sims];
          const [activeIndex, setActiveIndex] = useState(0);
          const active = variants[activeIndex];
          const isOriginal = activeIndex === 0;

          const activeName = active.item_name || (active as any).product_name || active.name || "Unnamed";

          const activeStore = isOriginal
            ? selectedItems[item.id]?.woolworths
              ? "woolworths"
              : "coles"
            : active.store;

          const woolPrice = activeStore === "woolworths"
            ? Number(comparisons[item.id]?.woolworths ?? active.price)
            : null;

          const colesPrice = activeStore === "coles"
            ? Number(comparisons[item.id]?.coles ?? active.price)
            : null;

          const woolId = active.woolworths_product_id || (activeStore === "woolworths" ? String(active.id) : null);
          const colesId = active.coles_product_id || (activeStore === "coles" ? String(active.id) : null);

          const imageUrl = woolId
            ? `https://assets.woolworths.com.au/images/1005/${woolId}.jpg?impolicy=wowsmkqiema&w=200&h=200`
            : colesId
            ? `https://cdn.productimages.coles.com.au/productimages/${colesId.charAt(0)}/${colesId}.jpg`
            : "/api/placeholder/200/200";

          return (
            <motion.div key={item.id} className={itemCardClasses} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <div className="relative w-full h-48 overflow-hidden">
                <Image src={imageUrl} alt={activeName} fill className="object-contain mx-auto" />
                <div className="absolute top-2 right-2">
                  {sims.length === 0 ? (
                    <CheckCircle size={20} className="text-green-400" title="Perfect match" />
                  ) : (
                    <Star size={20} className="text-yellow-400" title="Similar items available" />
                  )}
                </div>
              </div>

              <div className="p-4">
                <h3 className="text-lg font-semibold mb-2 line-clamp-2">{activeName}</h3>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onToggle(item.id, "woolworths")}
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
                    onClick={() => onToggle(item.id, "coles")}
                    className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                      selectedItems[item.id]?.coles
                        ? "bg-red-600 text-white"
                        : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                    }`}
                  >
                    {selectedItems[item.id]?.coles ? <Check size={20} /> : "Coles"}
                  </motion.button>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-2">
                  <div className="text-center">
                    <p className="text-sm text-gray-400 mb-1">Woolworths</p>
                    <p className="text-lg font-bold text-green-400">{woolPrice !== null ? `$${woolPrice.toFixed(2)}` : "N/A"}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-gray-400 mb-1">Coles</p>
                    <p className="text-lg font-bold text-red-400">{colesPrice !== null ? `$${colesPrice.toFixed(2)}` : "N/A"}</p>
                  </div>
                </div>

                {variants.length > 1 && (
                  <div className="flex justify-between mt-3 text-xs text-gray-400">
                    <button onClick={() => setActiveIndex((prev) => (prev - 1 + variants.length) % variants.length)} className="hover:underline">
                      ◀ Prev
                    </button>
                    <span>{activeIndex + 1} / {variants.length}</span>
                    <button onClick={() => setActiveIndex((prev) => (prev + 1) % variants.length)} className="hover:underline">
                      Next ▶
                    </button>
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
