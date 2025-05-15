// src/app/smart_groceries/GlobalPriceComparisonView.tsx
"use client";
import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Check, CheckCircle, Star, BadgePercent, ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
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
  const [activeIndices, setActiveIndices] = useState<Record<number, number>>({});

  const filteredItems = useMemo(() => {
    let filtered = filteredCategory === "all" 
      ? items 
      : items.filter((i) => (i.category?.trim() || "Uncategorized") === filteredCategory);
    
    if (storeFilter !== "all") {
      filtered = filtered.filter(item => {
        const selected = selectedItems[item.id];
        return selected && selected[storeFilter];
      });
    }
    
    return filtered;
  }, [items, filteredCategory, storeFilter, selectedItems]);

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

  const setActiveIndex = (itemId: number, index: number) => {
    setActiveIndices(prev => ({
      ...prev,
      [itemId]: index
    }));
  };

  const getActiveIndex = (itemId: number) => {
    return activeIndices[itemId] || 0;
  };

  const getImageUrl = (store: "woolworths" | "coles", id: string | null) => {
    if (!id) return "/api/placeholder/200/200";
    
    return store === "woolworths"
      ? `https://assets.woolworths.com.au/images/1005/${id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
      : `https://cdn.productimages.coles.com.au/productimages/${id.charAt(0)}/${id}.jpg`;
  };

  const isDarkMode = theme === "dark";
  
  const itemCardClasses = isDarkMode
    ? "bg-gray-800 rounded-xl overflow-hidden shadow-lg"
    : "bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-lg font-medium hover:text-blue-500 transition"
        >
          <ArrowLeft size={20} />
          <span>Back to List</span>
        </button>
        <h2 className="text-2xl font-bold">Smart Price Comparison</h2>
      </div>

      <div className="flex flex-wrap gap-3 p-4 rounded-xl bg-gradient-to-r from-blue-100/20 to-purple-100/20 backdrop-blur-sm shadow-sm border border-white/20 mb-6">
        <div className="flex flex-1 gap-2 min-w-[200px]">
          {["all", "woolworths", "coles"].map((sf) => (
            <button
              key={sf}
              onClick={() => setStoreFilter(sf as any)}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                storeFilter === sf
                  ? sf === "woolworths" 
                    ? "bg-green-500 text-white shadow-md"
                    : sf === "coles"
                    ? "bg-red-500 text-white shadow-md"
                    : "bg-blue-500 text-white shadow-md"
                  : "bg-white/10 backdrop-blur-sm hover:bg-white/20"
              }`}
            >
              {sf === "all" ? "All Stores" : sf.charAt(0).toUpperCase() + sf.slice(1)}
            </button>
          ))}
        </div>
        
        <select
          value={filteredCategory}
          onChange={(e) => setFilteredCategory(e.target.value)}
          className={`px-4 py-2 rounded-lg border ${
            isDarkMode 
              ? "bg-gray-800 border-gray-700" 
              : "bg-white border-gray-200"
          }`}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === "all" ? "All Categories" : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </option>
          ))}
        </select>
        
        <button
          onClick={() => setShowAllSimilar((prev) => !prev)}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            showAllSimilar
              ? "bg-purple-500 text-white"
              : "bg-white/10 hover:bg-white/20"
          }`}
        >
          {showAllSimilar ? "Show Only Best Matches" : "Show All Matches"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => {
          const sims = similarMatches[item.id] || [];
          const variants = [item, ...sims];
          const activeIndex = getActiveIndex(item.id);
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

          const imageUrl = getImageUrl(
            activeStore as "woolworths" | "coles", 
            activeStore === "woolworths" ? woolId : colesId
          );

          // Calculate price difference
          const priceDiff = woolPrice !== null && colesPrice !== null 
            ? ((woolPrice - colesPrice) / Math.max(woolPrice, colesPrice) * 100).toFixed(1)
            : null;

          return (
            <motion.div 
              key={item.id} 
              className={`${itemCardClasses} overflow-visible`} 
              whileHover={{ scale: 1.02 }} 
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {/* Similarity badge */}
              {!isOriginal && (
                <div className="absolute -top-3 -right-3 z-10 bg-yellow-500 text-white rounded-full px-3 py-1 text-xs font-bold shadow-lg">
                  {(active.matchScore && (1 - active.matchScore) * 100).toFixed(0)}% Similar
                </div>
              )}
              
              <div className="relative w-full h-48 overflow-hidden bg-white p-2">
                <Image src={imageUrl} alt={activeName} fill className="object-contain mx-auto p-2" />
                
                {/* Store badge */}
                <div className="absolute top-2 left-2 bg-black/60 text-white px-2 py-1 rounded text-xs">
                  {activeStore === "woolworths" ? "Woolworths" : "Coles"}
                </div>
                
                {/* Similarity indicator */}
                <div className="absolute top-2 right-2">
                  {sims.length === 0 ? (
                    <div className="flex items-center gap-1 bg-green-500/80 text-white px-2 py-1 rounded text-xs">
                      <CheckCircle size={12} />
                      <span>Perfect Match</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 bg-yellow-500/80 text-white px-2 py-1 rounded text-xs">
                      <Star size={12} />
                      <span>{sims.length} Similar</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Similar items preview */}
              {variants.length > 1 && (
                <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 flex gap-1 justify-center">
                  {variants.slice(0, 5).map((variant, idx) => {
                    const variantStore = idx === 0 
                      ? selectedItems[item.id]?.woolworths ? "woolworths" : "coles"
                      : variant.store;
                    
                    const variantWoolId = idx === 0 ? item.woolworths_product_id : null;
                    const variantColesId = idx === 0 ? item.coles_product_id : null;
                    
                    const variantId = variantStore === "woolworths" 
                      ? variantWoolId || (idx > 0 ? String(variant.id) : null)
                      : variantColesId || (idx > 0 ? String(variant.id) : null);
                    
                    const thumbnailUrl = getImageUrl(variantStore as "woolworths" | "coles", variantId);
                    
                    return (
                      <motion.button
                        key={idx}
                        onClick={() => setActiveIndex(item.id, idx)}
                        className={`w-8 h-8 rounded-full overflow-hidden border-2 ${
                          activeIndex === idx 
                            ? 'border-blue-500 shadow-lg' 
                            : 'border-gray-300 opacity-70'
                        }`}
                        whileHover={{ scale: 1.2 }}
                      >
                        <div className="relative w-full h-full bg-white">
                          <Image
                            src={thumbnailUrl}
                            alt=""
                            fill
                            className="object-contain p-1"
                          />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}

              <div className="p-4 pt-5">
                <h3 className="text-lg font-semibold mb-2 line-clamp-2">{activeName}</h3>

                {/* Price comparison */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className={`text-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <p className="text-sm text-gray-400 mb-1">Woolworths</p>
                    <p className={`text-lg font-bold ${woolPrice !== null ? 'text-green-400' : 'text-gray-400'}`}>
                      {woolPrice !== null ? `$${woolPrice.toFixed(2)}` : "N/A"}
                    </p>
                  </div>
                  <div className={`text-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <p className="text-sm text-gray-400 mb-1">Coles</p>
                    <p className={`text-lg font-bold ${colesPrice !== null ? 'text-red-400' : 'text-gray-400'}`}>
                      {colesPrice !== null ? `$${colesPrice.toFixed(2)}` : "N/A"}
                    </p>
                  </div>
                </div>

                {/* Price difference */}
                {priceDiff && (
                  <div className={`text-center mb-4 p-2 rounded-lg ${
                    Number(priceDiff) < 0 
                      ? 'bg-green-500/20 text-green-400' 
                      : Number(priceDiff) > 0 
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    <div className="flex items-center justify-center gap-2">
                      <BadgePercent size={16} />
                      <span className="font-bold">
                        {Number(priceDiff) < 0 
                          ? `Woolworths is ${Math.abs(Number(priceDiff))}% cheaper` 
                          : Number(priceDiff) > 0 
                          ? `Coles is ${Math.abs(Number(priceDiff))}% cheaper`
                          : 'Same price'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Store selection buttons */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onToggle(item.id, "woolworths")}
                    className={`flex items-center justify-center py-2 px-3 rounded-lg transition-all ${
                      selectedItems[item.id]?.woolworths
                        ? "bg-green-500 text-white shadow-md"
                        : isDarkMode 
                          ? "bg-gray-700 text-gray-300 hover:bg-gray-600" 
                          : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                    }`}
                  >
                    {selectedItems[item.id]?.woolworths ? (
                      <div className="flex items-center gap-2">
                        <Check size={16} />
                        <span>Selected</span>
                      </div>
                    ) : "Woolworths"}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onToggle(item.id, "coles")}
                    className={`flex items-center justify-center py-2 px-3 rounded-lg transition-all ${
                      selectedItems[item.id]?.coles
                        ? "bg-red-500 text-white shadow-md"
                        : isDarkMode 
                          ? "bg-gray-700 text-gray-300 hover:bg-gray-600" 
                          : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                    }`}
                  >
                    {selectedItems[item.id]?.coles ? (
                      <div className="flex items-center gap-2">
                        <Check size={16} />
                        <span>Selected</span>
                      </div>
                    ) : "Coles"}
                  </motion.button>
                </div>

                {/* Navigation for alternatives */}
                {variants.length > 1 && (
                  <div className="flex justify-between items-center mt-3 text-sm">
                    <button 
                      onClick={() => setActiveIndex(item.id, (activeIndex - 1 + variants.length) % variants.length)}
                      className={`flex items-center gap-1 px-2 py-1 rounded ${
                        isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-200'
                      }`}
                    >
                      <ChevronLeft size={16} />
                      <span>Prev</span>
                    </button>
                    <span className={`px-2 py-1 rounded-full ${
                      isDarkMode ? 'bg-gray-700' : 'bg-gray-200'
                    }`}>
                      {activeIndex + 1} / {variants.length}
                    </span>
                    <button 
                      onClick={() => setActiveIndex(item.id, (activeIndex + 1) % variants.length)}
                      className={`flex items-center gap-1 px-2 py-1 rounded ${
                        isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-200'
                      }`}
                    >
                      <span>Next</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
      
      {filteredItems.length === 0 && (
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <div className={`p-6 rounded-full mb-4 ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <BadgePercent size={48} className="text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No items found</h3>
          <p className="text-gray-500 max-w-md">
            Try changing your category filter or store selection to see more items
          </p>
        </div>
      )}
    </div>
  );
};

export default GlobalPriceComparisonView;