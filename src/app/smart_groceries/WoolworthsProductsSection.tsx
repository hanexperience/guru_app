"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Minus, Plus } from "lucide-react";

export type WoolworthsProduct = {
  id: number; // original numeric conversion (may not be unique)
  uniqueId: string; // composite id for this specific product card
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
  onQuantityChange?: (productId: string, quantity: number, price: number) => void;
  selectedItems?: { [id: string]: { quantity: number; price: number } };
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

  // Default handler if none provided.
  const defaultQuantityHandler = (id: string, qty: number, price: number) => {
    window.postMessage({ action: "addProductToCart", productId: id, quantity: qty, price }, "*");
  };
  // Use the provided onQuantityChange or default.
  const handleQuantityChange = onQuantityChange || defaultQuantityHandler;

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      try {
        const url = `${API_URL}/get_woolworths_products?category=${encodeURIComponent(selectedCategory)}&limit=${limit}&offset=${offset}`;
        const res = await fetch(url, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          // Map each product and add a composite uniqueId using the original id and the index
          const mappedProducts = (data.products || []).map((p: any, index: number) => {
            const parsedId = Number(p.woolworths_product_id);
            const id = isNaN(parsedId) ? p.woolworths_product_id : parsedId;
            return {
              ...p,
              id, // original (may repeat)
              uniqueId: `shop-${id}-${index}`, // composite unique id
            };
          });
          setProducts(mappedProducts);
          if (onShopProductsUpdate) {
            onShopProductsUpdate(mappedProducts);
          }
        } else {
          console.error("Failed to fetch products", res.status);
        }
      } catch (error) {
        console.error("Error fetching Woolworths products:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, [selectedCategory, offset, onShopProductsUpdate]);

  const handleCategoryClick = (category: string) => {
    setSelectedCategory(category);
    setOffset(0);
  };

  // Product Card for shop products.
  const ProductCard = ({ product }: { product: WoolworthsProduct }) => {
    // Use composite uniqueId from product
    const currentQty = selectedItems ? selectedItems[product.uniqueId]?.quantity || 0 : 0;

    const increment = (e: React.MouseEvent) => {
      e.stopPropagation();
      handleQuantityChange(product.uniqueId, 1, product.price ?? 0);
    };

    const decrement = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (currentQty > 0) {
        handleQuantityChange(product.uniqueId, -1, product.price ?? 0);
      }
    };

    const onCardClick = () => {
      if (currentQty === 0) {
        handleQuantityChange(product.uniqueId, 1, product.price ?? 0);
      }
    };

    const displayedQuantity = currentQty;

    return (
      <motion.div
        key={product.uniqueId}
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
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent"></div>
        </div>
        <div className="p-4">
          <h3 className="text-sm font-semibold mb-2 line-clamp-2 text-white">
            {product.product_name}
          </h3>
          <div className="flex justify-between items-center mb-2">
            {product.on_special ? (
              <div>
                <span className="text-xl font-bold text-red-600">
                  ${product.price !== null ? Number(product.price).toFixed(2) : "N/A"}
                </span>
                {product.was_price !== null && (
                  <span className="text-sm line-through text-gray-500 ml-2">
                    ${Number(product.was_price).toFixed(2)}
                  </span>
                )}
                {product.save_amount !== null && (
                  <span className="text-sm text-green-600 ml-2">
                    Save ${Number(product.save_amount).toFixed(2)}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xl font-bold text-white">
                ${product.price !== null ? Number(product.price).toFixed(2) : "N/A"}
              </span>
            )}
          </div>
          {product.unit_size && <p className="text-xs text-gray-400 mb-2">{product.unit_size}</p>}
          <div className="flex items-center justify-between bg-gray-700 rounded-lg p-2">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={decrement}
              className="w-8 h-8 flex items-center justify-center rounded bg-gray-600 text-white"
              disabled={displayedQuantity <= 0}
            >
              <Minus size={16} />
            </motion.button>
            <span className="text-lg font-bold text-white">{displayedQuantity}</span>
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
      {/* Category filter buttons */}
      <div className="mb-4 flex flex-wrap gap-2">
        {CATEGORY_OPTIONS.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryClick(cat)}
            className={`px-3 py-1 rounded-full transition-colors ${
              selectedCategory === cat ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-700"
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
          {products.map((product, index) => (
            <ProductCard key={`${product.uniqueId}`} product={product} onQuantityChange={handleQuantityChange} theme="dark" />
          ))}
        </div>
      )}
      {/* Pagination: Load More */}
      <div className="mt-4 flex justify-center">
        <button onClick={() => setOffset(offset + limit)} className="px-4 py-2 bg-gray-600 text-white rounded">
          Load More
        </button>
      </div>
    </div>
  );
}
