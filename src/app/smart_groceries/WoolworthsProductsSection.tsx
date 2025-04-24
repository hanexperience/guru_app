"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Check, Minus, Plus } from "lucide-react";
import { supabase } from '@/lib/supabaseClient'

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

  const ProductCard = ({ product }: { product: WoolworthsProduct }) => {
    const currentQty = selectedItems[product.id]?.quantity || 0;
    const priceNum = product.price ?? 0;
  
    const increment = (e: React.MouseEvent) => {
      e.stopPropagation();
      onQuantityChange(product.id, 1, priceNum);
    };
    const decrement = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (currentQty > 0) onQuantityChange(product.id, -1, priceNum);
    };
    const onCardClick = () => {
      if (currentQty === 0) {
        onQuantityChange(product.id, 1, priceNum);
      }
    };

    // light/dark class variants
    const cardBg = theme === "light"
      ? "bg-white border-gray-200 shadow-sm"
      : "bg-gray-800 border-gray-700 shadow";
    const imgBg = theme === "light" ? "bg-gray-100" : "bg-gray-700";
    const textColor = theme === "light" ? "text-gray-900" : "text-white";
    const secondary = theme === "light" ? "text-gray-600" : "text-gray-300";
    const btnBg = theme === "light" ? "bg-white text-gray-700" : "bg-gray-700 text-gray-300";
    const controlBg = theme === "light"
      ? "bg-gray-50 border-gray-200"
      : "bg-gray-700 border-gray-600";

      return (
        <motion.div
          whileHover={{ scale: 1.02 }}
          className={`${cardBg} rounded-xl overflow-hidden cursor-pointer`}
          onClick={() => currentQty === 0 && onQuantityChange(product.id, 1, priceNum)}
        >
  <div className={`relative w-full h-40 ${imgBg} overflow-hidden`}>
    <Image
      src={product.image_url}
      alt={product.product_name}
      fill
      className="object-contain p-2 opacity-90 mix-blend-multiply"
    />
  </div>
      
          <div className="p-4 space-y-2">
            {/* Category */}
            <span className="inline-block px-2 py-0.5 text-xs font-medium uppercase bg-blue-50 text-blue-600 rounded">
              {product.category_path.split("›").pop()}
            </span>
      
            {/* Name */}
            <h3 className={`text-sm font-semibold ${textColor} line-clamp-2`}>
              {product.product_name}
            </h3>
      
            {/* Price */}
            <div className="flex items-baseline space-x-2">
              <span className={`text-lg font-bold ${textColor}`}>
                ${product.price !== null ? product.price.toFixed(2) : "N/A"}
              </span>
              {product.on_special && product.was_price != null && (
                <span className={`text-sm ${secondary} line-through`}>
                  ${product.was_price.toFixed(2)}
                </span>
              )}
            </div>
      
            {/* Save badge */}
            {product.on_special && product.save_amount != null && (
              <div className="inline-block px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded">
                Save ${Number(product.save_amount).toFixed(2)}
              </div>
            )}
      
            {/* Quantity controls */}
            <div className={`mt-3 flex items-center justify-between ${controlBg} border ${theme === "light" ? "border-gray-200" : "border-gray-600"} rounded-lg p-2`}>
              <button
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={(e) => { e.stopPropagation(); decrement(e); }}
                disabled={currentQty <= 0}
                className={`w-8 h-8 flex items-center justify-center rounded ${btnBg} disabled:opacity-50`}
              >
                <Minus size={16} />
              </button>
              <span className={`text-base font-medium ${textColor}`}>
                {currentQty}
              </span>
              <button
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={(e) => { e.stopPropagation(); increment(e); }}
                className={`w-8 h-8 flex items-center justify-center rounded ${btnBg}`}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </motion.div>
      );
  }      

  return (
    <div className="w-full px-4 py-8">


      {/* Category dropdown */}
      <div className="mb-4">
        <select
          type="button"
          value={selectedCategory}
          onChange={handleCategoryChange}
          className="bg-gray-700 text-white px-3 py-2 rounded-lg"
        >
          {CATEGORY_OPTIONS.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-center text-white">Loading products...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Pagination: Load More */}
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => setOffset(offset + limit)}
          className="px-4 py-2 bg-gray-600 text-white rounded"
        >
          Load More
        </button>
      </div>
    </div>
  );
}
