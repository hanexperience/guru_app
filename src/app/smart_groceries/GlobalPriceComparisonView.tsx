// src/app/smart_groceries/GlobalPriceComparisonView.tsx
"use client";
import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Check, CheckCircle, Star, BadgePercent, ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import Fuse from "fuse.js";

// Ensure GroceryItem matches what's passed from page.tsx
export type GroceryItem = {
  id: number; // Primary key from grocery_products table (your DB ID)
  item_name: string;
  price: string | number; // Can be string from backend, or number after conversion
  predicted_quantity?: string | number;
  woolworths_product_id?: string | null; // Store-specific product ID (SKU)
  coles_product_id?: string | null;      // Store-specific product ID (SKU)
  category?: string | null;
  image_url?: string | null;
  prices?: { // This structured prices object is crucial for original cart items
    woolworths: Array<{ price: number; source: string }>;
    coles: Array<{ price: number; source: string }>;
  };
};

export type CatalogEntry = {
  fuseId: string; // Unique ID for Fuse.js
  store: "woolworths" | "coles";
  id: number; // This 'id' should be the primary key of the grocery_products row in the DB
  name: string;
  product_id: string; // The store-specific SKU for this catalog entry
  unit_size: number; // Corrected from unitSize to unit_size to match backend
  price: number;
  matchScore?: number;
  brand?: string;
  image_url?: string; // Add image_url to CatalogEntry as well
};

export type GlobalPriceComparisonViewProps = {
  items: GroceryItem[]; // These are the items from the cart in page.tsx (GroceryItem[])
  catalog?: CatalogEntry[]; // The full catalog fetched from your backend
  selectedItems: Record<number, { woolworths: boolean; coles: boolean }>; // User's preference for store (keyed by GroceryItem.id)
  comparisons: Record<number, { woolworths?: number | string; coles?: number | string }>; // Actual price data for original items (keyed by GroceryItem.id)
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
  items, // Cart items (GroceryItem[])
  catalog = [], // All catalog entries (CatalogEntry[])
  selectedItems, // User's store selection for each cart item
  comparisons, // Price data for original cart items (derived from GroceryItem.prices in page.tsx)
  onToggle,
  onBack,
  theme,
}) => {
  // Debugging: Log props received by GlobalPriceComparisonView
  console.log("GlobalPriceComparisonView received items (cart):", items.length, items);
  console.log("GlobalPriceComparisonView received catalog (all products):", catalog.length, catalog);
  console.log("GlobalPriceComparisonView received selectedItems (user pref for cart item ID):", selectedItems);
  console.log("GlobalPriceComparisonView received comparisons (price data for cart item ID):", comparisons);


  const categories = useMemo(() => {
    const setCats = new Set<string>();
    items.forEach((i) => {
      setCats.add(i.category?.trim() || "Uncategorized");
    });
    return ["all", ...Array.from(setCats)].sort();
  }, [items]);

  const [filteredCategory, setFilteredCategory] = useState<string>("all");
  const [storeFilter, setStoreFilter] = useState<"all" | "woolworths" | "coles">("all");
  const [similarMatches, setSimilarMatches] = useState<Record<number, CatalogEntry[]>>({}); // Other similar items found by Fuse
  const [exactMatchesFromCatalog, setExactMatchesFromCatalog] = useState<Record<number, { woolworths?: CatalogEntry; coles?: CatalogEntry }>>({}); // Direct catalog matches for original items
  const [showAllSimilar, setShowAllSimilar] = useState<boolean>(false);
  const [activeIndices, setActiveIndices] = useState<Record<number, number>>({}); // Which variant is active for each card

  const filteredItems = useMemo(() => {
    console.log("Filtering items inside GlobalPriceComparisonView. Current category filter:", filteredCategory, "store filter:", storeFilter);
    let filtered = filteredCategory === "all"
      ? items
      : items.filter((i) => (i.category?.trim() || "Uncategorized") === filteredCategory);

    if (storeFilter !== "all") {
      filtered = filtered.filter(item => {
        const selected = selectedItems[item.id];
        // Only include if a selection has been made for this item AND it matches the store filter
        return selected && selected[storeFilter];
      });
    }
    console.log("Filtered items for display in render (before mapping variants):", filtered.length, filtered);
    return filtered;
  }, [items, filteredCategory, storeFilter, selectedItems]);

  useEffect(() => {
    console.log("Running Fuse.js and exact matching effect...");
    if (!catalog?.length) {
      console.log("Catalog is empty, skipping matching.");
      setSimilarMatches({});
      setExactMatchesFromCatalog({});
      // Do not clear activeIndices here, as it will reset the user's current view for each card
      return;
    }

    const fuse = new Fuse(catalog, {
      keys: ["name", "brand", "unit_size"], // Corrected to unit_size
      threshold: 0.3, // Can be adjusted - lower threshold means stricter matches
      ignoreLocation: true,
      includeScore: true,
    });

    const newExactMatches: typeof exactMatchesFromCatalog = {};
    const newSimilarMatches: typeof similarMatches = {}; // For other similar items

    items.forEach((item) => { // Iterate over the cart items (GroceryItem[])
      const rawItemName = normalize(item.item_name || "");
      let foundExactWool: CatalogEntry | undefined;
      let foundExactColes: CatalogEntry | undefined;
      const otherSimilar: CatalogEntry[] = [];

      // 1. Find the exact matching catalog entries for the *original item's* Supabase primary key ID
      // This links the GroceryItem (from cart) to its specific CatalogEntry representations.
      // A GroceryItem can have entries in both Woolworths and Coles in the catalog.
      foundExactWool = catalog.find(ce => ce.store === 'woolworths' && ce.id === item.id);
      foundExactColes = catalog.find(ce => ce.store === 'coles' && ce.id === item.id);

      if(foundExactWool) console.log(`Exact Woolworths CE found for G_Item ID ${item.id}:`, foundExactWool);
      if(foundExactColes) console.log(`Exact Coles CE found for G_Item ID ${item.id}:`, foundExactColes);

      newExactMatches[item.id] = {
        woolworths: foundExactWool,
        coles: foundExactColes
      };

      // 2. Use Fuse.js to find *other similar* items (not the exact ones we just found)
      // Fuse.js is for finding conceptually similar items, not just direct ID matches.
      const fuseResults = fuse.search(rawItemName);
      fuseResults.forEach(r => {
        const ce = r.item;
        // Exclude the exact matches we just found using their primary DB ID and store
        const isExactWool = (foundExactWool && ce.id === foundExactWool.id && ce.store === 'woolworths');
        const isExactColes = (foundExactColes && ce.id === foundExactColes.id && ce.store === 'coles');

        // Only add if it's not an exact match AND the score is good
        if (!isExactWool && !isExactColes && r.score !== undefined && r.score <= 0.4) { // Increased strictness
          otherSimilar.push({ ...ce, matchScore: r.score });
        }
      });

      otherSimilar.sort((a, b) => a.matchScore! - b.matchScore!);
      newSimilarMatches[item.id] = otherSimilar.slice(0, showAllSimilar ? 10 : 5); // Limit similar matches displayed

      if (newSimilarMatches[item.id].length > 0) {
        console.log(`Found ${newSimilarMatches[item.id].length} other similar (non-exact) matches for "${rawItemName}" (ID: ${item.id})`);
      } else {
        console.log(`No other similar matches found for "${rawItemName}" (ID: ${item.id})`);
      }
    });

    setExactMatchesFromCatalog(newExactMatches);
    setSimilarMatches(newSimilarMatches);

    // Keep active indices as they are if they exist, otherwise default to 0.
    // This prevents the card from "jumping" when similar matches are recalculated.
    setActiveIndices(prev => {
      const newIndices = { ...prev };
      items.forEach(item => {
        if (newIndices[item.id] === undefined) {
          newIndices[item.id] = 0; // Default to the original item
        }
      });
      return newIndices;
    });

    console.log("Matching complete. New exact matches:", newExactMatches, "New similar matches:", newSimilarMatches);

  }, [catalog, items, showAllSimilar]); // Dependencies for this effect

  // This effect sets initial store selection based on `comparisons`
  // and ensures `selectedItems` in parent `page.tsx` is initialized.
  // This is crucial for the "nothing displayed" issue if `selectedItems` isn't set.
  useEffect(() => {
    console.log("Running initial store selection effect...");
    items.forEach((item) => {
      // Check if this item already has a selection in the parent's state
      const hasExistingSelection = selectedItems[item.id]?.woolworths || selectedItems[item.id]?.coles;

      if (!hasExistingSelection) {
        const comp = comparisons[item.id] || {}; // Price data from parent
        const woolPrice = Number(comp.woolworths);
        const colesPrice = Number(comp.coles);

        // Check if both prices are valid numbers for comparison
        if (!isNaN(woolPrice) && !isNaN(colesPrice) && woolPrice > 0 && colesPrice > 0) {
          if (woolPrice <= colesPrice) { // Use <= to default to Woolworths on equality
            onToggle(item.id, "woolworths");
          } else {
            onToggle(item.id, "coles");
          }
        } else if (!isNaN(woolPrice) && woolPrice > 0) {
             onToggle(item.id, "woolworths");
        } else if (!isNaN(colesPrice) && colesPrice > 0) {
            onToggle(item.id, "coles");
        }
      }
    });
  }, [items, comparisons, selectedItems, onToggle]); // Dependencies for this effect


  const setActiveIndex = (itemId: number, index: number) => {
    setActiveIndices(prev => ({
      ...prev,
      [itemId]: index
    }));
    console.log(`Setting active index for item ${itemId} to ${index}`);
  };

  const getActiveIndex = (itemId: number) => {
    return activeIndices[itemId] || 0; // Default to 0 if not set
  };

  const getImageUrl = (store: "woolworths" | "coles", productId: string | null | undefined, genericImageUrl?: string | null) => {
    // productId here is the store-specific SKU, not the primary DB ID
    if (!productId) {
      console.warn(`No productId for image for store: ${store}. Using generic or default placeholder.`);
      return genericImageUrl || "https://placehold.co/200x200/cccccc/000000?text=No+Image";
    }

    // Debugging: Log image URL generation
    // console.log(`Generating image URL for store: ${store}, Product ID (SKU): ${productId}`);

    return store === "woolworths"
      ? `https://assets.woolworths.com.au/images/1005/${productId}.jpg?impolicy=wowsmkqiema&w=200&h=200`
      : `https://cdn.productimages.coles.com.au/productimages/${String(productId).charAt(0)}/${productId}.jpg`;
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
          className={`flex items-center gap-2 text-lg font-medium transition ${isDarkMode ? 'text-gray-300 hover:text-blue-400' : 'text-gray-700 hover:text-blue-500'}`}
        >
          <ArrowLeft size={20} />
          <span>Back to List</span>
        </button>
        <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Smart Price Comparison</h2>
      </div>

      <div className={`flex flex-wrap gap-3 p-4 rounded-xl shadow-sm border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gradient-to-r from-blue-50/20 to-purple-50/20 border-gray-200'}`}>
        <div className="flex flex-1 gap-2 min-w-[200px]">
          {["all", "woolworths", "coles"].map((sf) => (
            <button
              key={sf}
              onClick={() => setStoreFilter(sf as any)}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                storeFilter === sf
                  ? sf === "woolworths"
                    ? "bg-green-600 text-white shadow-md"
                    : sf === "coles"
                    ? "bg-red-600 text-white shadow-md"
                    : "bg-blue-600 text-white shadow-md" // Default 'all' filter
                  : isDarkMode
                    ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                    : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {sf === "all" ? "All Stores" : sf.charAt(0).toUpperCase() + sf.slice(1)}
            </button>
          ))}
        </div>

        <select
          value={filteredCategory}
          onChange={(e) => setFilteredCategory(e.target.value)}
          className={`px-4 py-2 rounded-lg border focus:ring-emerald-500 focus:border-emerald-500 ${
            isDarkMode
              ? "bg-gray-700 border-gray-600 text-white"
              : "bg-white border-gray-300 text-gray-700"
          }`}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat} className={isDarkMode ? 'bg-gray-700' : 'bg-white'}>
              {cat === "all" ? "All Categories" : cat.replace(/_/g, " ")}
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowAllSimilar((prev) => !prev)}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            showAllSimilar
              ? "bg-purple-600 text-white shadow-md"
              : isDarkMode
                ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                : "bg-white text-gray-700 hover:bg-gray-100"
          }`}
        >
          {showAllSimilar ? "Show Best Matches" : "Show More Matches"}
        </button>
      </div>

      {/* Conditional rendering for no items based on filteredItems */}
      {filteredItems.length === 0 && (
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <div className={`p-6 rounded-full mb-4 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
            <BadgePercent size={48} className="text-gray-400" />
          </div>
          <h3 className={`text-xl font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>No items found for comparison</h3>
          <p className={`text-gray-500 max-w-md ${isDarkMode ? 'text-gray-400' : ''}`}>
            Try adjusting your category or store filters, or add more items to your cart that have comparison data.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => { // 'item' here is a GroceryItem from the cart
          const exactWoolCatalogEntry = exactMatchesFromCatalog[item.id]?.woolworths;
          const exactColesCatalogEntry = exactMatchesFromCatalog[item.id]?.coles;
          const otherSims = similarMatches[item.id] || [];

          // Construct the variants array: [OriginalItem, ExactWoolworthsCE, ExactColesCE, ...OtherSimilarCEs]
          // The order matters for setActiveIndex.
          const variants: Array<GroceryItem | CatalogEntry> = [item]; // Always start with the original cart item (index 0)

          // Add exact catalog matches if they exist
          if (exactWoolCatalogEntry) {
              variants.push(exactWoolCatalogEntry);
          }
          if (exactColesCatalogEntry) {
              variants.push(exactColesCatalogEntry);
          }

          // Add other similar items, ensuring no duplicates based on (id, store)
          otherSims.forEach(sim => {
              const isAlreadyIncluded = variants.some(v =>
                  ('id' in v && v.id === sim.id && 'store' in v && v.store === sim.store)
              );
              if (!isAlreadyIncluded) {
                  variants.push(sim);
              }
          });

          const activeIndex = getActiveIndex(item.id);
          const active = variants[activeIndex]; // 'active' can be GroceryItem or CatalogEntry

          // Debugging: Log active variant for each card
          // console.log(`Rendering card for item ID: ${item.id}, Active Variant Index: ${activeIndex}`, active);

          const activeName = (active as GroceryItem).item_name || (active as CatalogEntry).name || "Unnamed";

          // Determine the display store and product ID for the active variant
          let effectiveDisplayStore: "woolworths" | "coles" = "woolworths"; // Default
          let activeProductIdForImage: string | null = null; // Store-specific SKU for image URL
          let activeImageUrl: string | null = null; // Direct image URL from data

          if (active && 'store' in active && (active.store === 'woolworths' || active.store === 'coles')) {
              // Active variant is a CatalogEntry
              effectiveDisplayStore = active.store;
              activeProductIdForImage = String((active as CatalogEntry).product_id);
              activeImageUrl = (active as CatalogEntry).image_url; // Use its own image_url
          } else if (active) {
              // Active variant is the original GroceryItem (activeIndex === 0)
              if (selectedItems[item.id]?.woolworths || item.woolworths_product_id) {
                  effectiveDisplayStore = "woolworths";
                  activeProductIdForImage = item.woolworths_product_id;
              } else if (selectedItems[item.id]?.coles || item.coles_product_id) {
                  effectiveDisplayStore = "coles";
                  activeProductIdForImage = item.coles_product_id;
              }
              activeImageUrl = item.image_url; // Use its own image_url
          }

          const imageUrl = getImageUrl(effectiveDisplayStore, activeProductIdForImage, activeImageUrl);


          // Determine prices for display
          // If active is a CatalogEntry, use its price and source for its own price display.
          // Otherwise, if active is the original GroceryItem, use the `comparisons` prop.
          let displayWoolPrice: number | null = null;
          let displayColesPrice: number | null = null;

          if ('store' in active && active.store === 'woolworths') {
            displayWoolPrice = Number(active.price);
            displayColesPrice = comparisons[item.id]?.coles != null ? Number(comparisons[item.id].coles) : null;
          } else if ('store' in active && active.store === 'coles') {
            displayColesPrice = Number(active.price);
            displayWoolPrice = comparisons[item.id]?.woolworths != null ? Number(comparisons[item.id].woolworths) : null;
          } else { // It's the original GroceryItem
            displayWoolPrice = comparisons[item.id]?.woolworths != null ? Number(comparisons[item.id].woolworths) : null;
            displayColesPrice = comparisons[item.id]?.coles != null ? Number(comparisons[item.id].coles) : null;
          }

          // Calculate price difference (only if both prices are valid numbers)
          const priceDiff = (displayWoolPrice !== null && displayColesPrice !== null && !isNaN(displayWoolPrice) && !isNaN(displayColesPrice) && (displayWoolPrice > 0 || displayColesPrice > 0))
            ? ((displayWoolPrice - displayColesPrice) / Math.max(displayWoolPrice, displayColesPrice) * 100)
            : null;

          const isOriginalItemActive = activeIndex === 0;

          return (
            <motion.div
              key={item.id} // Use original item's ID as key for consistent rendering
              className={`${itemCardClasses} overflow-visible relative`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {/* Similarity badge */}
              {!isOriginalItemActive && active.matchScore !== undefined && ( // Only show if not original and matchScore exists
                <div className={`absolute -top-3 -right-3 z-10 rounded-full px-3 py-1 text-xs font-bold shadow-lg ${
                  active.matchScore! <= 0.1 ? 'bg-emerald-500 text-white' : 'bg-yellow-500 text-white'
                }`}>
                  {(1 - active.matchScore) * 100 < 100 ? `${((1 - active.matchScore) * 100).toFixed(0)}% Similar` : 'Perfect Match'}
                </div>
              )}

              <div className="relative w-full h-48 overflow-hidden bg-white p-2">
                <Image src={imageUrl} alt={activeName} fill className="object-contain mx-auto p-2" onError={(e) => e.currentTarget.src = "https://placehold.co/200x200/cccccc/000000?text=No+Image"} />

                {/* Store badge for active item */}
                {effectiveDisplayStore && (
                    <div className="absolute top-2 left-2 bg-black/60 text-white px-2 py-1 rounded text-xs">
                    {effectiveDisplayStore === "woolworths" ? "Woolworths" : "Coles"}
                    </div>
                )}

                {/* Other Similar Items indicator (ONLY if the active variant is the original item) */}
                {isOriginalItemActive && otherSims.length > 0 && (
                  <div className="absolute top-2 right-2">
                    <div className="flex items-center gap-1 bg-yellow-500/80 text-white px-2 py-1 rounded text-xs">
                        <Star size={12} />
                        <span>{otherSims.length} Similar</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Similar items preview (thumbnail navigation) */}
              {variants.length > 1 && (
                <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 flex gap-1 justify-center z-20">
                  {variants.slice(0, 5).map((variant, idx) => { // Limit visible thumbnails
                    let variantStoreForThumb: "woolworths" | "coles" = "woolworths";
                    let variantProductIdForThumb: string | null = null;
                    let variantImageUrlForThumb: string | null = null;

                    if ('store' in variant && (variant.store === 'woolworths' || variant.store === 'coles')) {
                        variantStoreForThumb = variant.store;
                        variantProductIdForThumb = String((variant as CatalogEntry).product_id);
                        variantImageUrlForThumb = (variant as CatalogEntry).image_url;
                    } else { // Original GroceryItem
                        if (item.woolworths_product_id) { variantStoreForThumb = "woolworths"; variantProductIdForThumb = item.woolworths_product_id; }
                        else if (item.coles_product_id) { variantStoreForThumb = "coles"; variantProductIdForThumb = item.coles_product_id; }
                        variantImageUrlForThumb = item.image_url;
                    }

                    const thumbnailUrl = getImageUrl(variantStoreForThumb, variantProductIdForThumb, variantImageUrlForThumb);

                    return (
                      <motion.button
                        key={`${item.id}-${idx}`} // Unique key for button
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
                            onError={(e) => e.currentTarget.src = "https://placehold.co/32x32/cccccc/000000?text=X"} // Small placeholder for thumbnails
                          />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}

              <div className="p-4 pt-5">
                <h3 className={`text-lg font-semibold mb-2 line-clamp-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{activeName}</h3>

                {/* Price comparison */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className={`text-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <p className={`text-sm mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Woolworths</p>
                    <p className={`text-lg font-bold ${displayWoolPrice !== null ? 'text-green-500' : 'text-gray-400'}`}>
                      {displayWoolPrice !== null && !isNaN(displayWoolPrice) ? `$${displayWoolPrice.toFixed(2)}` : "N/A"}
                    </p>
                  </div>
                  <div className={`text-center p-2 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    <p className={`text-sm mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Coles</p>
                    <p className={`text-lg font-bold ${displayColesPrice !== null ? 'text-red-500' : 'text-gray-400'}`}>
                      {displayColesPrice !== null && !isNaN(displayColesPrice) ? `$${displayColesPrice.toFixed(2)}` : "N/A"}
                    </p>
                  </div>
                </div>

                {/* Price difference */}
                {priceDiff !== null && !isNaN(priceDiff) && (
                  <div className={`text-center mb-4 p-2 rounded-lg ${
                    priceDiff < 0
                      ? (isDarkMode ? 'bg-green-700/30 text-green-400' : 'bg-green-100 text-green-700')
                      : priceDiff > 0
                      ? (isDarkMode ? 'bg-red-700/30 text-red-400' : 'bg-red-100 text-red-700')
                      : (isDarkMode ? 'bg-gray-700/30 text-gray-400' : 'bg-gray-100 text-gray-700')
                  }`}>
                    <div className="flex items-center justify-center gap-2">
                      <BadgePercent size={16} />
                      <span className="font-bold">
                        {priceDiff < 0
                          ? `Woolworths is ${Math.abs(priceDiff).toFixed(1)}% cheaper`
                          : priceDiff > 0
                          ? `Coles is ${Math.abs(priceDiff).toFixed(1)}% cheaper`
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
                    onClick={() => onToggle(item.id, "woolworths")} // Always pass the original item's ID
                    className={`flex items-center justify-center py-2 px-3 rounded-lg transition-all ${
                      selectedItems[item.id]?.woolworths
                        ? "bg-green-600 text-white shadow-md"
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
                    onClick={() => onToggle(item.id, "coles")} // Always pass the original item's ID
                    className={`flex items-center justify-center py-2 px-3 rounded-lg transition-all ${
                      selectedItems[item.id]?.coles
                        ? "bg-red-600 text-white shadow-md"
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
                        isDarkMode ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-gray-200 text-gray-700'
                      }`}
                    >
                      <ChevronLeft size={16} />
                      <span>Prev</span>
                    </button>
                    <span className={`px-2 py-1 rounded-full ${
                      isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-700'
                    }`}>
                      {activeIndex + 1} / {variants.length}
                    </span>
                    <button
                      onClick={() => setActiveIndex(item.id, (activeIndex + 1) % variants.length)}
                      className={`flex items-center gap-1 px-2 py-1 rounded ${
                        isDarkMode ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-gray-200 text-gray-700'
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
    </div>
  );
};

export default GlobalPriceComparisonView;