"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Minus, Plus } from "lucide-react";

export type WoolworthsProduct = {
  id: number;               // numeric product_id from DB
  uniqueId: string;         // still available if needed elsewhere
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
  "Specials"
];

interface WoolworthsProductsSectionProps {
  onQuantityChange: (id: number, change: number, price: number) => void;
  selectedItems: Record<number, { quantity: number; price: number }>;
  onShopProductsUpdate?: (products: WoolworthsProduct[]) => void;
}

export default function WoolworthsProductsSection({
  onQuantityChange,
  selectedItems,
  onShopProductsUpdate,
}: WoolworthsProductsSectionProps) {
  const [products, setProducts] = useState<WoolworthsProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Specials");
  const [loading, setLoading] = useState(false);
  const limit = 20;
  const [offset, setOffset] = useState(0);

  // Fetch products on category or offset change
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      try {
        const url = `${API_URL}/get_woolworths_products?category=${encodeURIComponent(selectedCategory)}&limit=${limit}&offset=${offset}`;
        const res = await fetch(url, { credentials: "include" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();

        const mapped = (data.products || [])
          .map((p: any) => ({
            id: Number(p.id),                     // ensure numeric
            uniqueId: `unused-${p.id}`,           // placeholder if ever needed
            product_name: p.product_name,
            brand:         p.brand,
            price:         p.price,
            unit_size:     p.unit_size,
            unit_price:    p.unit_price,
            on_special:    p.on_special,
            was_price:     p.was_price,
            save_amount:   p.save_amount,
            image_url:     p.image_url,
            category_path: p.category_path,
          }))
          .filter((p) => Number.isFinite(p.id));    // drop invalid ids

        setProducts(mapped);
        onShopProductsUpdate?.(mapped);
      } catch (e) {
        console.error("Error fetching Woolworths products:", e);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, [selectedCategory, offset, onShopProductsUpdate]);

  // Category click
  const handleCategoryClick = (category: string) => {
    setSelectedCategory(category);
    setOffset(0);
  };

  // ProductCard now uses numeric id everywhere
  const ProductCard = ({
    product,
  }: {
    product: WoolworthsProduct;
  }) => {
    const qtyEntry = selectedItems?.[product.id];
    const currentQty = qtyEntry?.quantity ?? 0;

    const increment = (e: React.MouseEvent) => {
      e.stopPropagation();
      onQuantityChange(product.id, 1, product.price ?? 0);
    };

    const decrement = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (currentQty > 0) {
        onQuantityChange(product.id, -1, product.price ?? 0);
      }
    };

    const onCardClick = () => {
      if (currentQty === 0) {
        onQuantityChange(product.id, 1, product.price ?? 0);
      }
    };

    return (
      <motion.div
        key={product.id}
        whileHover={{ y: -5 }}
        onClick={onCardClick}
        className="bg-gray-800 rounded-lg overflow-hidden shadow-lg cursor-pointer"
      >
        <div className="relative w-full pt-[70%] overflow-hidden">
          <Image
            src={product.image_url}
            alt={product.product_name}
            fill
            className="object-contain mx-auto"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        </div>
        <div className="p-4">
          <h3 className="text-sm font-semibold mb-2 line-clamp-2 text-white">
            {product.product_name}
          </h3>
          <span className="text-xl font-bold text-white">
            ${product.price !== null ? product.price.toFixed(2) : "N/A"}
          </span>
          <div className="flex items-center justify-between bg-gray-700 rounded-lg p-2 mt-3">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={decrement}
              className="w-8 h-8 flex items-center justify-center rounded bg-gray-600 text-white"
              disabled={currentQty <= 0}
            >
              <Minus size={16} />
            </motion.button>
            <span className="text-lg font-bold text-white">{currentQty}</span>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={increment}
              className="w-8 h-8 flex items-center justify-center rounded bg-gray-600 text-white"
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
      <h2 className="text-2xl font-bold mb-4 text-white">Woolworths Products</h2>

      {/* Category filter */}
      <div className="mb-4 flex flex-wrap gap-2">
        {CATEGORY_OPTIONS.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryClick(cat)}
            className={`px-3 py-1 rounded-full transition-colors ${
              selectedCategory === cat
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center text-white">Loading products...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}
        </div>
      )}

      {/* Load more */}
      <div className="mt-4 flex justify-center">
        <button
          onClick={() => setOffset(offset + limit)}
          className="px-4 py-2 bg-gray-600 text-white rounded"
        >
          Load More
        </button>
      </div>
    </div>
  );
}
