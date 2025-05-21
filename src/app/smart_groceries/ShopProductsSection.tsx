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
import ShopControls, { Vendor } from "../components/shoponline/ShopControls";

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
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage]         = useState(1);
  const [totalPages, setTotalPages]           = useState(1);
  const [canonicalCategories, setCanonicalCategories] = useState<
    { id: number; name: string }[]
  >([]);  const limit = 20;
  const [categories, setCategories]           = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const maxPagesToShow = 10;
  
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

useEffect(() => {
    setLoading(true);
    setCurrentPage(1);
  
    const table = vendor === "woolworths"
      ? "woolworths_products"
      : "coles_products";
  
    supabase
      .from(table)
      .select(
        `canonical_category_id,
         canonical_category:categories(id,name)`,
        { distinct: true }
      )
      .gt("price", 0)
      .then(({ data, error }) => {
        if (error) {
          console.error("Error loading categories:", error);
          setCanonicalCategories([]);
          setCategories(["all"]);
          return;
        }
  
        // Map & dedupe just in case
        const cats = (data || [])
          .map((r: { canonical_category_id: number; canonical_category: { name: string } | null }) => ({
            id: r.canonical_category_id,
            name: r.canonical_category?.name || "",
          }))
          .filter((c): c is { id: number; name: string } => c.id !== undefined && c.name !== "")
          // dedupe by id
          .reduce<{ [id: number]: { id: number; name: string } }>(
            (acc, c) => ({ ...acc, [c.id]: c }),
            {}
          );
          
        const uniqueCats = Object.values(cats);
        setCanonicalCategories(uniqueCats);
        const names = uniqueCats.map(c => c.name);
        setCategories(names);
        setSelectedCategory(names[0] ?? "");
      })
      .finally(() => setLoading(false));
  }, [vendor]);
  
  useEffect(() => {
    let active = true;
    setLoading(true);
  
    (async () => {
      const table = vendor === "woolworths"
        ? "woolworths_products"
        : "coles_products";
  
      // find the ID for the selectedCategory
      const catObj = canonicalCategories.find(c => c.name === selectedCategory);
  
      // start building the query
      let query = supabase
        .from(table)
        .select(
          vendor === "woolworths"
            ? `product_id,product_name,brand,price,unit_size,unit_price,on_special,was_price,save_amount,image_url,canonical_category:categories(name)`
            : `product_id,product_name,price,unit_price,save_amount,image_url,canonical_category:categories(name)`,
          { count: "exact" }
        )
        .gt("price", 0)
        .range((currentPage - 1) * limit, currentPage * limit - 1);
  
      // if not “all”, add the category filter
      if (selectedCategory !== "all" && catObj) {
        query = query.eq("canonical_category_id", catObj.id);
      }
  
      const { data, count, error } = await query;
      if (error) throw error;
      if (!active) return;
  
      const total = count || 0;
      setTotalPages(Math.max(1, Math.ceil(total / limit)));
  
      const mapped = (data || []).map((p: any) => ({
        id: Number(p.product_id),
        product_name: p.product_name,
        price: p.price ?? 0,
        was_price: p.was_price ?? null,
        save_amount: p.save_amount ?? null,
        image_url: p.image_url ?? null,
        woolworths_product_id: vendor === "woolworths" ? String(p.product_id) : undefined,
        coles_product_id:      vendor === "coles"       ? String(p.product_id) : undefined,
        // you only need this for display inside the card
        category_path: p.canonical_category?.name ?? "Uncategorized",
      }));
  
      setProducts(mapped);
      onShopProductsUpdate(mapped, vendor);
    })()
      .catch(err => console.error("[ERROR] fetching page:", err))
      .finally(() => active && setLoading(false));
  
    return () => {
      active = false;
    };
  }, [vendor, selectedCategory, currentPage, canonicalCategories]);
  

  const pagesToShow = React.useMemo<(number | "ellipsis")[]>(() => {
    if (totalPages <= maxPagesToShow + 1) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    } else {
      return [
        ...Array.from({ length: maxPagesToShow }, (_, i) => i + 1),
        "ellipsis",
        totalPages,
      ];
    }
  }, [totalPages]);
  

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
    <div className="w-full">
      {/* Vendor Toggle */}
      <ShopControls
  vendor={vendor}
  setVendor={setVendor}
  filteredCategory={selectedCategory}
  setFilteredCategory={setSelectedCategory}
  categories={categories}
/>

      {/* Search Bar */}
      <div className="mb-6">
        <GrocerySearch
          mode={vendor}
          onResults={r => { setSearchResults(r); setShowAllResults(false); }}
          onSelect={handleSearchSelect}
        />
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
              category={p.canonical_category_name}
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
<nav className="mt-6 flex flex-col items-center space-y-2">
  {/* Page X of Y */}
  <div className="text-sm text-gray-600">
    Page {currentPage} of {totalPages}
  </div>

  <div className="flex items-center space-x-2">
    {/* Prev */}
    <button
      onClick={() => setCurrentPage((cp) => Math.max(1, cp - 1))}
      disabled={currentPage === 1}
      className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
    >
      Prev
    </button>

    {/* Page buttons */}
    {pagesToShow.map((p, idx) =>
      p === "ellipsis" ? (
        <span key={`ell-${idx}`} className="px-2 text-gray-500">
          …
        </span>
      ) : (
        <button
          key={p}
          onClick={() => setCurrentPage(p)}
          className={`px-3 py-1 rounded ${
            p === currentPage
              ? "bg-blue-600 text-white"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          {p}
        </button>
      )
    )}

    {/* Next */}
    <button
      onClick={() => setCurrentPage((cp) => Math.min(totalPages, cp + 1))}
      disabled={currentPage === totalPages}
      className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
    >
      Next
    </button>
  </div>
</nav>


    </div>
  );
}