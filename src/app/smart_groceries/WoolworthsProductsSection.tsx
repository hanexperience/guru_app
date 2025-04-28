"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Check, Minus, Plus } from "lucide-react";
import { supabase } from '@/lib/supabaseClient'
import GrocerySearch, { SearchResult } from '../components/GrocerySearch';


export type WoolworthsProduct = {
  id: number;
  product_name: string;
  brand: string;
  price: number | null;
  unit_size: string;
  unit_price: string;
  on_special: boolean;
  was_price: number | null;
  save_amount: number | null;
  image_url: string;
  category_path: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

const CATEGORY_OPTIONS = [
  "Easter",
  "Fruit & Veg",
  "Poultry, Meat & Seafood",
  "Deli & Chilled Meals",
  "Dairy, Eggs & Fridge",
  "Bakery",
  "Lunch Box",
  "Freezer",
  "Pantry",
  "International Foods",
  "Drinks",
  "Baby",
  "Pet",
  "Specials",
];

interface WoolworthsProductsSectionProps {
  theme: "light" | "dark";
  onQuantityChange: (id: number, change: number, price: number) => void;
  selectedItems: Record<number, { quantity: number; price: number }>;
  onShopProductsUpdate?: (products: WoolworthsProduct[]) => void;
}

export default function WoolworthsProductsSection({
  theme,
  onQuantityChange,
  selectedItems,
  onShopProductsUpdate,
}: WoolworthsProductsSectionProps) {
  const [products, setProducts] = useState<WoolworthsProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("Specials");
  const [loading, setLoading] = useState(false);
  const limit = 20;
  const [offset, setOffset] = useState(0);
  const [session, setSession] = useState<any>(null)
  const [shopProducts, setShopProducts] = useState<WoolworthsProduct[]>([]);
  const [searchResults, setSearchResults]   = useState<SearchResult[]>([]);
  const [showAllResults, setShowAllResults] = useState(false);
  const [nestedCategories, setNestedCategories] = useState<Record<string,string[]>>({});
  const [hoveredCategory, setHoveredCategory] = useState<string|null>(null);

   // Load Supabase session once on mount
   useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setSession(session)
      })
      .catch((err) => {
        console.error('Error loading session:', err)
      })
  }, [])

  useEffect(() => {
    let isActive = true
    setLoading(true)
  
    async function fetchProducts() {
      try {
        // build your base query
        let query = supabase
          .from('woolworths_products')
          .select(`
            product_id,
            product_name,
            brand,
            price,
            unit_size,
            unit_price,
            on_special,
            was_price,
            save_amount,
            image_url,
            category_path
          `)
  
        // if Special, use on_special
        if (selectedCategory === 'Specials') {
          query = query.eq('on_special', true)
        } else {
          query = query.eq('category_path', selectedCategory)
        }
  
        const { data, error } = await query.range(offset, offset + limit - 1)
        if (error) throw error
  
        const mapped = (data || []).map((p: any) => ({
          id:           p.product_id,
          product_name: p.product_name,
          brand:        p.brand,
          price:        p.price,
          unit_size:    p.unit_size,
          unit_price:   p.unit_price,
          on_special:   p.on_special,
          was_price:    p.was_price,
          save_amount:  p.save_amount,
          image_url:    p.image_url,
          category_path:p.category_path,
        }))
  
        if (isActive) {
          setProducts(mapped)
          onShopProductsUpdate?.(mapped)
        }
      } catch (err) {
        console.error('[ERROR] fetching products:', err)
      } finally {
        if (isActive) setLoading(false)
      }
    }
  
    fetchProducts()
    return () => { isActive = false }
  }, [selectedCategory, offset, onShopProductsUpdate])
  
  

  // Handle dropdown change
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCategory(e.target.value);
    setOffset(0);
  };

  
  // 2) When you pick a search result, replace products with exactly that one
  const handleSearchSelect = (item: SearchResult) => {
    const newProd: WoolworthsProduct = {
      id:            item.id,
      product_name:  item.product_name,
      brand:         "",
      price:         item.price ?? null,
      unit_size:     "",
      unit_price:    "",
      on_special:    false,
      was_price:     null,
      save_amount:   null,
      image_url:     item.image_url,
      category_path: item.sap_department || "",
    };
    setProducts([newProd]);
    onShopProductsUpdate?.(prev => [...prev, newProd]);
    onQuantityChange(newProd.id, 1, newProd.price ?? 0);
    setSearchResults([]);
    setShowAllResults(false)
  };

  const ProductCard = ({ product }: { product: WoolworthsProduct }) => {
    const currentQty = selectedItems[product.id]?.quantity || 0;
    const priceNum = product.price ?? 0;
  
    // Extract the last segment of the category path
    const category = product.category_path?.split("›").pop() || "Category";
  
    // Glassmorphic styles
    const glassBg = theme === "dark"
      ? "bg-gray-800/40 backdrop-blur-md border border-gray-700/50"
      : "bg-white/70 backdrop-blur-md border border-gray-200/50";
    const textColor = theme === "dark" ? "text-gray-100" : "text-gray-800";
    const secondaryText = theme === "dark" ? "text-gray-400" : "text-gray-500";
    const imgBg = theme === "dark" ? "bg-gray-700/30" : "bg-gray-100/70";
    const controlsBg = theme === "dark"
      ? "bg-gray-700/50 border-gray-600/50"
      : "bg-gray-100/70 border-gray-200/50";
    const buttonBg = theme === "dark"
      ? "bg-gray-800/70 hover:bg-gray-900/70 text-gray-300"
      : "bg-white/80 hover:bg-gray-50 text-gray-700";
  
    // Quantity handlers
    const increment = (e: React.MouseEvent) => {
      e.stopPropagation();
      onQuantityChange(product.id, currentQty + 1, priceNum);
    };
    const decrement = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (currentQty > 0) {
        onQuantityChange(product.id, currentQty - 1, priceNum);
      }
    };
  
    return (
      <motion.div
        whileHover={{ scale: 1.02, y: -4 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className={`${glassBg} rounded-xl overflow-hidden cursor-pointer shadow-lg`}
        style={{
          boxShadow: theme === "dark"
            ? "0 8px 32px rgba(0, 0, 0, 0.2)"
            : "0 8px 32px rgba(0, 0, 0, 0.08)"
        }}
        onClick={() => currentQty === 0 && onQuantityChange(product.id, 1, priceNum)}
      >
        {/* Image */}
        <div className={`relative w-full h-40 ${imgBg} overflow-hidden`}>
          <Image
            src={product.image_url}
            alt={product.product_name}
            fill
            className="object-contain p-2 opacity-90 mix-blend-multiply"
          />
  
          {product.on_special && (
            <div className="absolute top-2 right-2">
              <motion.div
                initial={{ rotate: -5 }}
                animate={{ rotate: 5 }}
                transition={{ repeat: Infinity, repeatType: "reverse", duration: 1 }}
                className={`px-2 py-1 text-xs font-bold rounded-full ${
                  theme === "dark" ? "bg-red-500/80 text-white" : "bg-red-500 text-white"
                }`}
              >
                SALE
              </motion.div>
            </div>
          )}
        </div>
  
        {/* Content */}
        <div className="p-4 space-y-3">
          {/* Category Tag */}
          <motion.span
            whileHover={{ scale: 1.05 }}
            className={`inline-block px-2 py-1 text-xs font-medium rounded-lg backdrop-blur-md ${
              theme === "dark"
                ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                : "bg-blue-50 text-blue-600 border border-blue-200/60"
            }`}
          >
            {category}
          </motion.span>
  
          {/* Name */}
          <h3 className={`text-sm font-semibold ${textColor} line-clamp-2`}>
            {product.product_name}
          </h3>
  
          {/* Price */}
          <div className="flex items-baseline space-x-2">
            <span className={`text-lg font-bold ${
              product.on_special
                ? (theme === "dark" ? "text-green-400" : "text-green-600")
                : textColor
            }`}>
              ${product.price !== null ? product.price.toFixed(2) : "N/A"}
            </span>
            {product.on_special && product.was_price != null && (
              <span className={`text-sm ${secondaryText} line-through`}>
                ${product.was_price.toFixed(2)}
              </span>
            )}
          </div>
  
          {/* Save Badge */}
          {product.on_special && product.save_amount != null && (
            <motion.div
              whileHover={{ scale: 1.05 }}
              className={`inline-block px-2 py-1 text-xs font-medium rounded-lg ${
                theme === "dark"
                  ? "bg-green-500/20 text-green-300 border border-green-500/30"
                  : "bg-green-50 text-green-700 border border-green-200/60"
              }`}
            >
              Save ${Number(product.save_amount).toFixed(2)}
            </motion.div>
          )}
  
          {/* Quantity Controls */}
          <div className={`mt-3 flex items-center justify-between ${controlsBg} rounded-lg p-2 backdrop-blur-md`}>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={decrement}
              disabled={currentQty <= 0}
              className={`w-8 h-8 flex items-center justify-center rounded-lg ${buttonBg} disabled:opacity-40 transition-colors`}
            >
              <Minus size={16} />
            </motion.button>
  
            <span className={`text-base font-medium ${textColor}`}>
              {currentQty}
            </span>
  
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={increment}
              className={`w-8 h-8 flex items-center justify-center rounded-lg ${buttonBg} transition-colors`}
            >
              <Plus size={16} />
            </motion.button>
          </div>
        </div>
      </motion.div>
    );
  };
  
  return (
    <div className="w-full px-4 py-8">
      {/* ─── 1) SEARCH BAR ─────────────────────────────────────────── */}
      <div className="mb-6">
        <GrocerySearch
          mode="woolworths"
          onResults={(results) => {
            setSearchResults(results);
            setShowAllResults(false);
          }}
          onSelect={handleSearchSelect}
        />
      </div>
{/* ─── 2) CATEGORY FILTER (Styled + Nested) ─────────────────────────────── */}
<div className="relative flex flex-col sm:flex-row sm:items-center gap-4 mb-4 px-4 py-3">
  <select
    value={selectedCategory}
    onChange={(e) => {
      handleCategoryChange(e);
      setOffset(0);
    }}
    className={`
      w-full
      bg-transparent
      border
      ${theme === "light" ? "border-gray-300 text-gray-800" : "border-gray-600 text-gray-100"}
      px-3 py-2
      rounded-lg
      focus:outline-none
      focus:ring-2 focus:ring-blue-500
      transition
    `}
  >
    {/* Top-level “Specials” */}
    <option value="Specials">Specials</option>
    {/* Loop main categories */}
    {CATEGORY_OPTIONS.filter((c) => c !== "Specials").map((main) => (
      <React.Fragment key={main}>
        {/* Main category */}
        <option value={main}>
          {main}
        </option>
        {/* Sub-categories (indented) */}
        {(nestedCategories[main] || []).map((sub) => (
          <option key={`${main}/${sub}`} value={`${main}/${sub}`}>
            {`— ${sub}`}
          </option>
        ))}
      </React.Fragment>
    ))}
  </select>
</div>


  
      {/* ─── 3) PRODUCTS GRID ───────────────────────────────────────── */}
      {loading ? (
        <p className="text-center text-white">Loading products...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
  
      {/* ─── 4) LOAD MORE ───────────────────────────────────────────── */}
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => setOffset(offset + limit)}
          className="px-6 py-2 bg-gray-600 text-white rounded-lg shadow hover:bg-gray-500 transition"
        >
          Load More
        </button>
      </div>
    </div>
  );
  
}
