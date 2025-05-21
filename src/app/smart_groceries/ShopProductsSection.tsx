"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Minus, Plus, Loader,} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import GrocerySearch, { SearchResult } from "../components/groceries/GrocerySearch";
import { SelectedItem } from "@/contexts/CartContext";
export type Vendor = "woolworths" | "coles";
import ShopProductCard from '../components/ShopProductCard';


export interface ShopProduct {
  id: number;
  product_name: string;
  brand?: string;
  price: number | null;
  unit_size?: string;
  unit_price?: number;
  on_special?: boolean;
  was_price?: number | null;
  save_amount?: number | null;
  image_url?: string | null;
  category_path?: string;
  coles_product_id?: string;
  woolworths_product_id?: string;
}

export interface ShopProductsSectionProps {
  initialVendor: Vendor;
  onShopProductsUpdate: (items: ShopProduct[], vendor: Vendor) => void;
  theme: "light" | "dark";
  selectedItems: Record<number, SelectedItem>;
  onQuantityChange: (id: number, delta: number, price: number) => void;
}

export default function ShopProductsSection({
  initialVendor,
  onShopProductsUpdate,
  theme,
  selectedItems,
  onQuantityChange,
}: ShopProductsSectionProps) {
  // Local state
  const [vendor, setVendor] = useState<Vendor>(initialVendor);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showAllResults, setShowAllResults] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage]         = useState(1);
  const [totalPages, setTotalPages]           = useState(1);
  const limit = 20;

  // Default Woolworths categories
  const WOOL_CATEGORY_OPTIONS = [
    "Bakery",
    "Beverages",
    "Canned & Packaged Foods",
    "Condiments & Sauces",
    "Dairy & Eggs",
    "Frozen Foods",
    "Meat & Seafood",
    "Produce",
    "Snacks",
    "Specials",
  ];

  // Update categories when vendor changes
  useEffect(() => {
    setOffset(0);
    setLoading(true);
    if (vendor === "woolworths") {
      setCategories(WOOL_CATEGORY_OPTIONS);
      setSelectedCategory(WOOL_CATEGORY_OPTIONS[0]);
      setLoading(false);
    } else {
      supabase
        .from("coles_products")
        .select("main_category", { distinct: true })
        .then(({ data, error }) => {
          if (error) {
            console.error("Error loading Coles categories:", error);
            setCategories([]);
            setSelectedCategory("");
          } else {
            const uniqueCats = Array.from(
              new Set((data || []).map((r: any) => r.main_category).filter(Boolean))
            );
            setCategories(uniqueCats);
            setSelectedCategory(uniqueCats[0] || "");
          }
        })
        .finally(() => setLoading(false));
    }
  }, [vendor]);

  

  // Fetch products when vendor, category, offset change
  useEffect(() => {
    let isActive = true;
    setLoading(true);
    (async () => {
      try {
        let query = supabase
          .from(vendor === "woolworths" ? "woolworths_products" : "coles_products")
          .select(
            vendor === "woolworths"
              ? `product_id,product_name,brand,price,unit_size,unit_price,on_special,was_price,save_amount,image_url,category_path`
              : `product_id,product_name,price,unit_price,save_amount,image_url,main_category`
          )
          .range(offset, offset + limit - 1);

        if (vendor === "woolworths") {
          if (selectedCategory === "Specials") {
            query = query.eq("on_special", true);
          } else {
            query = query.eq("category_path", selectedCategory);
          }
        } else {
          query = query.eq("main_category", selectedCategory);
        }

        const { data, error } = await query;
        if (error) throw error;

        const mapped: ShopProduct[] = (data || []).map((p: any) => ({
          id: Number(p.product_id),
          product_name: p.product_name,
          brand: p.brand ?? "",
          price: p.price ?? 0,
          unit_size: p.unit_size ?? "",
          unit_price: p.unit_price ?? 0,
          on_special: p.on_special ?? false,
          was_price: p.was_price ?? null,
          save_amount: p.save_amount ?? null,
          image_url: p.image_url ?? null,
          category_path: vendor === "woolworths" ? p.category_path : p.main_category,
          coles_product_id: vendor === "coles" ? String(p.product_id) : undefined,
          woolworths_product_id: vendor === "woolworths" ? String(p.product_id) : undefined,
        }));

        if (isActive) {
          setProducts(mapped);
          onShopProductsUpdate(mapped, vendor);
        }
      } catch (err) {
        console.error("[ERROR] fetching products:", err);
      } finally {
        if (isActive) setLoading(false);
      }
    })();
    return () => {
      isActive = false;
    };
  }, [vendor, selectedCategory, offset, onShopProductsUpdate]);

  // Category change
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCategory(e.target.value);
    setOffset(0);
  };

  // Search select
  const handleSearchSelect = (item: SearchResult) => {
    const newId = Number(item.id);
    const newProd: ShopProduct = {
      id: newId,
      product_name: item.product_name,
      brand: vendor === "woolworths" ? item.sap_brand ?? "" : "",
      price: item.price ?? 0,
      unit_size: "",
      unit_price: 0,
      on_special: false,
      was_price: null,
      save_amount: null,
      image_url: item.image_url ?? null,
      category_path: vendor === "woolworths" ? item.sap_department ?? "" : selectedCategory,
      coles_product_id: vendor === "coles" ? String(item.id) : undefined,
      woolworths_product_id: vendor === "woolworths" ? String(item.id) : undefined,
    };
    setProducts([newProd]);
    onShopProductsUpdate([...products, newProd], vendor);
    onQuantityChange(newId, 1, newProd.price ?? 0);
    setSearchResults([]);
    setShowAllResults(false);
  };

  const ProductCard = ({ product }: { product: ShopProduct }) => {
    const currentQty = selectedItems[product.id]?.quantity || 0;
    const priceNum = product.price ?? 0;
    const category = product.category_path?.split("›").pop() || "Category";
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

       const increment = (e) => { e.stopPropagation(); onQuantityChange(product.id,  1, priceNum); };
       const decrement = (e) => { e.stopPropagation(); onQuantityChange(product.id, -1, priceNum); };

    return (
      <motion.div whileHover={{ scale: 1.02, y: -4 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className={`${glassBg} rounded-xl overflow-hidden cursor-pointer shadow-lg`} style={{ boxShadow: theme === "dark" ? "0 8px 32px rgba(0,0,0,0.2)" : "0 8px 32px rgba(0,0,0,0.08)" }}
        onClick={() => currentQty === 0 && onQuantityChange(product.id, 1, priceNum)}>
        <div className={`relative w-full h-40 ${imgBg} overflow-hidden`}>
          <Image src={product.image_url} alt={product.product_name} fill className="object-contain p-2 opacity-90 mix-blend-multiply"/>
          {product.on_special && (
            <div className="absolute top-2 right-2">
              <motion.div initial={{ rotate: -5 }} animate={{ rotate: 5 }} transition={{ repeat: Infinity, repeatType: "reverse", duration: 1 }}
                className={`px-2 py-1 text-xs font-bold rounded-full ${theme === "dark" ? "bg-red-500/80 text-white" : "bg-red-500 text-white"}`}>SALE</motion.div>
            </div>
          )}
        </div>
        <div className="p-4 space-y-3">
          <motion.span whileHover={{ scale: 1.05 }}
            className={`inline-block px-2 py-1 text-xs font-medium rounded-lg backdrop-blur-md ${theme === "dark" ? "bg-blue-500/20 text-blue-300 border border-blue-500/30" : "bg-blue-50 text-blue-600 border border-blue-200/60"}`}>{category}</motion.span>
          <h3 className={`text-sm font-semibold ${textColor} line-clamp-2`}>{product.product_name}</h3>
          <div className="flex items-baseline space-x-2">
            <span className={`text-lg font-bold ${product.on_special ? (theme === "dark" ? "text-green-400" : "text-green-600") : textColor}`}>${product.price !== null ? product.price.toFixed(2):"N/A"}</span>
            {product.on_special && product.was_price != null && (<span className={`text-sm ${secondaryText} line-through`}>${product.was_price.toFixed(2)}</span>)}
          </div>
          {product.on_special && product.save_amount != null && (
            <motion.div whileHover={{ scale: 1.05 }}
              className={`inline-block px-2 py-1 text-xs font-medium rounded-lg ${theme === "dark" ? "bg-green-500/20 text-green-300 border border-green-500/30" : "bg-green-50 text-green-700 border border-gray-200/60"}`}>
              Save ${Number(product.save_amount).toFixed(2)}
            </motion.div>
          )}
          <div className={`mt-3 flex items-center justify-between ${controlsBg} rounded-lg p-2 backdrop-blur-md`}>
            <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} type="button" onMouseDown={e => e.preventDefault()} onClick={decrement} disabled={currentQty <= 0}
              className={`w-8 h-8 flex items-center justify-center rounded-lg ${buttonBg} disabled:opacity-40 transition-colors`}><Minus size={16}/></motion.button>
            <span className={`text-base font-medium ${textColor}`}>{currentQty}</span>
            <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} type="button" onMouseDown={e => e.preventDefault()} onClick={increment}
              className={`w-8 h-8 flex items-center justify-center rounded-lg ${buttonBg} transition-colors`}><Plus size={16}/></motion.button>
          </div>
        </div>
      </motion.div>
    );
  };
  
  return (
    <div className="w-full px-4 py-8">
      {/* Vendor Toggle */}
      <div className="flex space-x-4 mb-6">
        <button
          onClick={() => setVendor("woolworths")}
          className={vendor === "woolworths"
            ? "bg-green-600 text-white"
            : "bg-gray-200 text-gray-700"}
        >
          Woolworths
        </button>
        <button
          onClick={() => setVendor("coles")}
          className={vendor === "coles"
            ? "bg-red-600 text-white"
            : "bg-gray-200 text-gray-700"}
        >
          Coles
        </button>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <GrocerySearch
          mode={vendor}
          onResults={r => { setSearchResults(r); setShowAllResults(false); }}
          onSelect={handleSearchSelect}
        />
      </div>

      {/* Category Filter */}
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 mb-4 px-4 py-3">
        <select
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value)}
          className={`
            bg-transparent border
            ${theme === "light"
              ? "border-gray-300 text-gray-800"
              : "border-gray-600 text-gray-100"}
            px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition
          `}
        >
          {categories.map((cat, i) => (
            <option key={`${cat}-${i}`} value={cat}>
              {cat === "all" ? "All Categories" : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Loader / Products Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-16">
          <Loader size={48} className="animate-spin text-emerald-500" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map(p => (
            <ShopProductCard
              key={p.id}
              id={p.id}
              image_url={p.image_url ?? undefined}
              product_name={p.product_name}
              price={p.price  ?? 0}
              was_price={p.was_price ?? undefined}
              save_amount={p.save_amount ?? undefined}
              category={p.category_path ?? ''}
              selectedQuantity={selectedItems[p.id]?.quantity || 0}
              onQuantityChange={(id, delta) =>
                onQuantityChange(id, delta, p.price ?? 0)
              }
              theme={theme}
              woolworths={!!p.woolworths_product_id}
              coles={!!p.coles_product_id}
            />
          ))}
        </div>
      )}


      {/* Pagination */}
      <nav className="mt-6 flex justify-center space-x-2">
        <button
          onClick={() => setCurrentPage(cp => Math.max(1, cp - 1))}
          disabled={currentPage === 1}
          className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
        >
          Prev
        </button>

        {[...Array(totalPages)].map((_, i) => {
          const page = i + 1;
          return (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`px-3 py-1 rounded ${
                page === currentPage
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-700"
              }`}
            >
              {page}
            </button>
          );
        })}

        <button
          onClick={() => setCurrentPage(cp => Math.min(totalPages, cp + 1))}
          disabled={currentPage === totalPages}
          className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
        >
          Next
        </button>
      </nav>
    </div>
  );
}