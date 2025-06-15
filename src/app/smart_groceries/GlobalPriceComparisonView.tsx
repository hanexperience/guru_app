"use client";
import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Check, Star, BadgePercent, ChevronLeft, ChevronRight, ArrowLeft, RefreshCw } from "lucide-react";
import Fuse from "fuse.js";

// Type definitions
export type GroceryItem = {
  id: number;
  item_name: string;
  price: string | number;
  woolworths_product_id?: string | null;
  coles_product_id?: string | null;
  image_url?: string | null;
};

export type CatalogEntry = {
  store: "woolworths" | "coles";
  id: number;
  name: string;
  product_id: string;
  price: number;
  brand?: string;
  image_url?: string;
  matchScore?: number;
};

// Main component props
export type GlobalPriceComparisonViewProps = {
  items: GroceryItem[];
  catalog?: CatalogEntry[];
  selectedItems: Record<number, { woolworths: boolean; coles: boolean }>;
  onToggle: (id: number, store: "woolworths" | "coles") => void;
  onBack: () => void;
  theme: "light" | "dark";
  storeFilter: "all" | "woolworths" | "coles"; 
  onUpdateCart: (originalItemId: number, newItem: CatalogEntry) => void;
};

const GlobalPriceComparisonView: React.FC<GlobalPriceComparisonViewProps> = ({
  items,
  catalog = [],
  selectedItems,
  onToggle,
  onBack,
  theme,
  storeFilter,
  onUpdateCart,
}) => {
  const [comparisonData, setComparisonData] = useState<Record<number, {
    woolworths?: CatalogEntry;
    coles?: CatalogEntry;
    similar: CatalogEntry[];
  }>>({});
  
  const [activeIndices, setActiveIndices] = useState<Record<number, number>>({});

  const handleSwap = (originalItemId: number, newItem: CatalogEntry) => {
  const quantity = selectedItems[originalItemId]?.quantity || 1;
  onUpdateCart(originalItemId, newItem);
};



  const fuse = useMemo(() => {
    if (!catalog.length) return null;
    return new Fuse(catalog, {
      keys: [{ name: 'name', weight: 0.7 }, { name: 'brand', weight: 0.3 }],
      includeScore: true,
      minMatchCharLength: 3,
      threshold: 0.6,
      ignoreLocation: true,
    });
  }, [catalog]);

  useEffect(() => {
    if (!fuse || !items.length) return;

    const newComparisonData: typeof comparisonData = {};
    for (const cartItem of items) {
    const searchResults = fuse.search(cartItem.item_name);

    // Brand and name normalization
    const normalizedCartName = cartItem.item_name.toLowerCase().split(" ")[0];

    // Filter by name similarity and optionally by brand or size keywords
    const filteredResults = searchResults
      .map(r => ({ ...r.item, matchScore: r.score }))
      .filter(item => {
        const normalizedName = item.name.toLowerCase();
        return normalizedName.includes(normalizedCartName); // same root name
      });

    const bestWoolMatch = filteredResults
      .filter(r => r.store === 'woolworths')
      .sort((a, b) => (a.matchScore ?? 1) - (b.matchScore ?? 1))[0];

    const bestColesMatch = filteredResults
      .filter(r => r.store === 'coles')
      .sort((a, b) => (a.matchScore ?? 1) - (b.matchScore ?? 1))[0];

    const otherSimilar = filteredResults
      .filter(item => item.id !== bestWoolMatch?.id && item.id !== bestColesMatch?.id)
      .slice(0, 5);

          newComparisonData[cartItem.id] = {
            woolworths: bestWoolMatch,
            coles: bestColesMatch,
            similar: otherSimilar,
          };
        }
        setComparisonData(newComparisonData);
      }, [items, fuse]);

  const getImageUrl = (item: GroceryItem | CatalogEntry | undefined) => {
    const defaultImage = "https://placehold.co/200x200/cccccc/000000?text=No+Image";
    if (!item) return defaultImage;
    if (item.image_url) return item.image_url;

    let store: 'woolworths' | 'coles' | undefined;
    let productId: string | undefined | null;

    if ('store' in item) {
        store = item.store;
        productId = item.product_id;
    } else {
        if (item.woolworths_product_id) store = 'woolworths';
        else if (item.coles_product_id) store = 'coles';
        productId = item.woolworths_product_id || item.coles_product_id;
    }

    if (store && productId && typeof productId === 'string' && productId.trim() !== '') {
        if (store === "woolworths") return `https://assets.woolworths.com.au/images/1005/${productId}.jpg?impolicy=wowsmkqiema&w=200&h=200`;
        return `https://cdn.productimages.coles.com.au/productimages/${productId.charAt(0)}/${productId}.jpg`;
    }
    return defaultImage;
  };
  
    const filteredItems = useMemo(() => {
      if (storeFilter === "all") return items;
      return items.filter(item => selectedItems[item.id]?.[storeFilter]);
    }, [items, selectedItems, storeFilter]);


  const isDarkMode = theme === "dark";

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className={`flex items-center gap-2 text-lg font-medium transition ${isDarkMode ? 'text-gray-300 hover:text-blue-400' : 'text-gray-700 hover:text-blue-500'}`}>
          <ArrowLeft size={20} />
          <span>Back to List</span>
        </button>
        <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Smart Price Comparison</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredItems.map((cartItem) => {
          const matches = comparisonData[cartItem.id];
          if (!matches) return null;

          const { woolworths: woolworthsEntry, coles: colesEntry, similar } = matches;
          
          // FIX: Correctly construct the variants array to include all alternatives
          const variants: Array<GroceryItem | CatalogEntry> = [cartItem];
          const addedIds = new Set<number>([cartItem.id]);

          if (woolworthsEntry && !addedIds.has(woolworthsEntry.id)) {
            variants.push(woolworthsEntry);
            addedIds.add(woolworthsEntry.id);
          }
          if (colesEntry && !addedIds.has(colesEntry.id)) {
            variants.push(colesEntry);
            addedIds.add(colesEntry.id);
          }
          similar.forEach(s => {
            if (!addedIds.has(s.id)) {
              variants.push(s);
              addedIds.add(s.id);
            }
          });
          
          const activeIndex = activeIndices[cartItem.id] || 0;
          const activeVariant = variants[activeIndex] || cartItem;

          const displayWoolPrice = woolworthsEntry?.price;
          const displayColesPrice = colesEntry?.price;
          const priceDiff = (displayWoolPrice && displayColesPrice) ? ((displayWoolPrice - displayColesPrice) / Math.max(displayWoolPrice, displayColesPrice) * 100) : null;
          const activeName = 'item_name' in activeVariant ? activeVariant.item_name : activeVariant.name;
          const activePrice = 'price' in activeVariant ? activeVariant.price : cartItem.price;
          const isOriginalItemActive = !('store' in activeVariant);
          const isSwapped = selectedItems[cartItem.id] == null && selectedItems[activeVariant.id] != null;

          return (
              <motion.div
                key={cartItem.id}
                className={`flex flex-col rounded-xl overflow-hidden shadow-sm border ${
                  isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                } ${isSwapped ? 'ring-2 ring-purple-400' : ''}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
>              <div className="relative w-full h-48 bg-white p-2">
                <Image src={getImageUrl(activeVariant)} alt={activeName} fill className="object-contain mx-auto p-2" />
                 {!isOriginalItemActive && 'matchScore' in activeVariant && (
                   <div className="absolute top-2 right-2 flex items-center gap-1 bg-yellow-400/80 text-black px-2 py-1 rounded-full text-xs font-bold shadow-lg">
                    <Star size={12} className="text-yellow-900" /><span>{((1 - (activeVariant.matchScore ?? 0)) * 100).toFixed(0)}% Match</span>
                  </div>
                )}
              </div>

              <div className="p-4 flex flex-col flex-grow">
                <div className="mb-2">
                    <h3 className={`text-lg font-semibold line-clamp-2 h-14 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{activeName}</h3>
                    <p className={`font-semibold text-md ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>${Number(activePrice).toFixed(2)}</p>
                </div>
                
                {variants.length > 1 && (
                  <div className="flex justify-between items-center my-2 text-sm">
                    <span className="text-xs text-purple-500 font-semibold">
                    {isSwapped ? "Swapped Item" : activeIndex === 0 ? "Your Item" : `Alternative ${activeIndex}`}
                  </span>
                    <button onClick={() => setActiveIndices(p => ({...p, [cartItem.id]: (activeIndex - 1 + variants.length) % variants.length}))} className="px-2 py-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"><ChevronLeft size={16} /></button>
                    <span className="font-semibold text-gray-600 dark:text-gray-300">{isOriginalItemActive ? 'Your Item' : `Alternative ${activeIndex}`}</span>
                    <button onClick={() => setActiveIndices(p => ({...p, [cartItem.id]: (activeIndex + 1) % variants.length}))} className="px-2 py-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"><ChevronRight size={16} /></button>
                  </div>
                )}

                {!isOriginalItemActive && (
                  <button onClick={() => handleSwap(cartItem.id, activeVariant)} className={`w-full my-2 py-2 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${isDarkMode ? 'bg-indigo-600 text-white hover:bg-indigo-500' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'}`}>
                    <RefreshCw size={14} />
                    Update Cart with this Item
                  </button>
                )}

                <div className="flex-grow"></div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className={`text-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <p className={`text-xs font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Best Woolworths Price</p>
                    <p className={`text-lg font-bold ${displayWoolPrice ? 'text-green-500' : 'text-gray-400'}`}>{displayWoolPrice ? `$${displayWoolPrice.toFixed(2)}` : "N/A"}</p>
                  </div>
                  <div className={`text-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <p className={`text-xs font-semibold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Best Coles Price</p>
                    <p className={`text-lg font-bold ${displayColesPrice ? 'text-red-500' : 'text-gray-400'}`}>{displayColesPrice ? `$${displayColesPrice.toFixed(2)}` : "N/A"}</p>
                  </div>
                </div>
                {priceDiff !== null && (
                  <div className={`text-center mb-4 p-2 rounded-lg font-bold text-sm ${ priceDiff < 0 ? 'bg-green-100 text-green-700 dark:bg-green-700/30 dark:text-green-400' : priceDiff > 0 ? 'bg-red-100 text-red-700 dark:bg-red-700/30 dark:text-red-400' : 'bg-gray-100 text-gray-700 dark:bg-gray-700/30 dark:text-gray-400' }`}>
                    <div className="flex items-center justify-center gap-2"><BadgePercent size={16} /><span>{priceDiff < 0 ? `Woolworths is ${Math.abs(priceDiff).toFixed(0)}% cheaper` : priceDiff > 0 ? `Coles is ${priceDiff.toFixed(0)}% cheaper` : 'Same price'}</span></div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <motion.button whileTap={{ scale: 0.95 }} onClick={() => onToggle(cartItem.id, "woolworths")} disabled={!displayWoolPrice} className={`flex items-center justify-center py-2 px-3 rounded-lg transition-all text-sm font-semibold ${ selectedItems[cartItem.id]?.woolworths ? "bg-green-600 text-white shadow-md" : `border border-green-500 text-green-500 hover:bg-green-500 hover:text-white disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-green-500` }`}>
                    {selectedItems[cartItem.id]?.woolworths && <Check size={16} className="mr-1"/>} Select
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.95 }} onClick={() => onToggle(cartItem.id, "coles")} disabled={!displayColesPrice} className={`flex items-center justify-center py-2 px-3 rounded-lg transition-all text-sm font-semibold ${ selectedItems[cartItem.id]?.coles ? "bg-red-600 text-white shadow-md" : `border border-red-500 text-red-500 hover:bg-red-500 hover:text-white disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-red-500` }`}>
                     {selectedItems[cartItem.id]?.coles && <Check size={16} className="mr-1"/>} Select
                  </motion.button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default GlobalPriceComparisonView;
