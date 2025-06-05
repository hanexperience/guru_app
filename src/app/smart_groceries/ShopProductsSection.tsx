// ShopProductsSection.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Loader, ShoppingBag } from "lucide-react"; 
import GrocerySearch, { SearchResult as OriginalSearchResult } from "../components/groceries/GrocerySearch"; 
import ShopProductCard from '../components/ShopProductCard'; 
import { supabase } from "@/lib/supabaseClient"; 

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export type Vendor = "woolworths" | "coles";

export interface ApiCategory {
  id: number; 
  name: string;
  level: number;
  parent_id: number | null;
}

export type ApiSearchResult = {
  db_id: number;        
  id: string;        
  product_name: string;
  image_url: string | null;
  sap_department: string | null; 
  price: number | null;
  brand?: string;
  unit_price?: number | string | null; 
  special?: boolean;
  was_price?: number | null;
  save_amount?: number | null;
};

export interface ShopProduct {
  db_id: number;        
  id: string; 
  vendor: Vendor; 
  product_name: string;
  brand?: string;
  price: number | null;
  unit_price?: number | string | null;
  on_special?: boolean; 
  was_price?: number | null;
  save_amount?: number | null;
  image_url?: string | null;
  category_path?: string; 
  woolworths_product_id?: string; 
  coles_product_id?: string;    
}

type SelectedItemProp = Record<number, { quantity: number; price: number }>;

const SPECIALS_DEPARTMENT_ID = -1;
const PAST_ORDERS_SPECIALS_FILTER = "on_my_past_orders";
const ALL_CURRENT_SPECIALS_FILTER = "all_current_specials";

interface UserGroceryItem {
  id: number;
  user_id: string;
  item_name: string;
  woolworths_product_id?: string | null;
  coles_product_id?: string | null;
}

export interface ShopProductsSectionProps {
  initialVendor: Vendor;
  onShopProductsUpdate: (items: ShopProduct[], vendor: Vendor) => void;
  theme: "light" | "dark";
  selectedItems: SelectedItemProp;
  onQuantityChange: (db_id: number, delta: number, price: number) => void; 
  userId: string | null; 
}

export default function ShopProductsSection({
  initialVendor,
  onShopProductsUpdate,
  theme,
  selectedItems,
  onQuantityChange,
  userId, 
}: ShopProductsSectionProps) {
  const [vendor, setVendor] = useState<Vendor>(initialVendor);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20; 

  const [departments, setDepartments] = useState<ApiCategory[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]); 
  const [subCategories, setSubCategories] = useState<ApiCategory[]>([]); 

  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(SPECIALS_DEPARTMENT_ID);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);
  const [isShowingSpecials, setIsShowingSpecials] = useState(true);

  const [activeCategoryFilterId, setActiveCategoryFilterId] = useState<number | null>(null);
  const [currentSearchQuery, setCurrentSearchQuery] = useState("");

  const [pastOrderProductIds, setPastOrderProductIds] = useState<Set<string>>(new Set());
  const [loadingPastOrders, setLoadingPastOrders] = useState(false);
  const [specialsSubFilter, setSpecialsSubFilter] = useState<string>(ALL_CURRENT_SPECIALS_FILTER);

  const maxPagesToShow = 7; 

  useEffect(() => {
    async function fetchPastOrders() {
      if (!userId) {
        console.log("[ShopProductsSection] No userId, clearing pastOrderProductIds.");
        setPastOrderProductIds(new Set()); 
        return;
      }
      setLoadingPastOrders(true);
      console.log(`[ShopProductsSection] Fetching past orders for userId: ${userId}`);
      try {
        const { data, error } = await supabase
          .from('grocery_items')
          .select('woolworths_product_id, coles_product_id')
          .eq('user_id', userId);

        if (error) throw error;

        const ids = new Set<string>();
        if (data) {
          data.forEach((item: Partial<UserGroceryItem>) => {
            if (item.woolworths_product_id) ids.add(item.woolworths_product_id);
            if (item.coles_product_id) ids.add(item.coles_product_id);
          });
        }
        setPastOrderProductIds(ids);
        console.log("[ShopProductsSection] Fetched past order product IDs:", Array.from(ids));
      } catch (err) {
        console.error("[ShopProductsSection] Error fetching past orders:", err);
        setPastOrderProductIds(new Set());
      } finally {
        setLoadingPastOrders(false);
      }
    }
    fetchPastOrders();
  }, [userId, vendor]); 


  useEffect(() => {
    async function fetchInitialCategories() {
      try {
        const response = await fetch(`${API_URL}/api/categories?level=0&store=${vendor}`);
        let data: ApiCategory[] = await response.json();
        data = data || [];
        if (!data.find(d => d.id === SPECIALS_DEPARTMENT_ID)) {
          setDepartments([{ id: SPECIALS_DEPARTMENT_ID, name: "✨ All Specials", level: 0, parent_id: null }, ...data]);
        } else {
          setDepartments(data);
        }
      } catch (err) { console.error("[ShopProductsSection] Error fetching L0 categories:", err); }
    }
    fetchInitialCategories();
    setSelectedDepartmentId(SPECIALS_DEPARTMENT_ID);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setActiveCategoryFilterId(null); 
    setIsShowingSpecials(true);
    setSpecialsSubFilter(ALL_CURRENT_SPECIALS_FILTER); 
    setCurrentSearchQuery(""); 
    setCurrentPage(1);
  }, [vendor]);

  useEffect(() => {
    if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID) {
      setIsShowingSpecials(true);
      setActiveCategoryFilterId(null); 
      setSelectedCategoryId(null);     
      setSelectedSubCategoryId(null);
    } else {
      setIsShowingSpecials(false);
      // When switching away from "All Specials", reset specialsSubFilter to avoid confusion
      // The actual API call for non-specials won't use it, but good for UI state consistency.
      setSpecialsSubFilter(ALL_CURRENT_SPECIALS_FILTER); 
      if (selectedSubCategoryId !== null) setActiveCategoryFilterId(selectedSubCategoryId);
      else if (selectedCategoryId !== null) setActiveCategoryFilterId(selectedCategoryId);
      else if (selectedDepartmentId !== null) setActiveCategoryFilterId(selectedDepartmentId);
      else setActiveCategoryFilterId(null);
    }
    setCurrentPage(1);
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

  useEffect(() => {
    if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID || selectedDepartmentId === null) {
      setCategories([]);
      setSelectedCategoryId(null);
      return;
    }
    async function fetchL1Categories() {
      try {
        const response = await fetch(`${API_URL}/api/categories?level=1&parent_id=${selectedDepartmentId}&store=${vendor}`);
        const data: ApiCategory[] = await response.json();
        setCategories(data || []);
        setSelectedCategoryId(null);
        setSubCategories([]);
        setSelectedSubCategoryId(null);
      } catch (err) { console.error("[ShopProductsSection] Error fetching L1 categories:", err); setCategories([]); }
    }
    fetchL1Categories();
  }, [selectedDepartmentId, vendor]);

  useEffect(() => {
    if (selectedCategoryId === null) {
      setSubCategories([]);
      setSelectedSubCategoryId(null);
      return;
    }
    async function fetchL2Categories() {
      try {
        const response = await fetch(`${API_URL}/api/categories?parent_id=${selectedCategoryId}&store=${vendor}`);
        const data: ApiCategory[] = await response.json();
        setSubCategories(data || []);
      } catch (err) { console.error("[ShopProductsSection] Error fetching L2 subcategories:", err); setSubCategories([]); }
    }
    fetchL2Categories();
    setSelectedSubCategoryId(null); 
    setCurrentPage(1);
  }, [selectedCategoryId, vendor]);
  
   useEffect(() => {
    if (selectedSubCategoryId !== null) {
        setActiveCategoryFilterId(selectedSubCategoryId);
    }
    // If selectedSubCategoryId becomes null (e.g. parent category changed),
    // rely on the selectedDepartmentId effect to set the activeCategoryFilterId correctly.
    setCurrentPage(1); 
  }, [selectedSubCategoryId]);


  // `processedProducts` is no longer needed for client-side filtering of past order specials,
  // as the API will handle it. It now just directly uses `products`.
  const processedProducts = products;


  useEffect(() => {
    let active = true;
    setLoading(true);

    async function loadProducts() {
      try {
        let url = `${API_URL}/search_groceries?store=${vendor}&page=${currentPage}&limit=${limit}`;

        if (isShowingSpecials) {
          url += `&on_special=true`;
          // NEW: Add past_order_ids if that filter is active
          if (specialsSubFilter === PAST_ORDERS_SPECIALS_FILTER && pastOrderProductIds.size > 0) {
            url += `&past_order_ids=${Array.from(pastOrderProductIds).join(',')}`;
            console.log(`[ShopProductsSection] Adding past_order_ids to URL. IDs: ${Array.from(pastOrderProductIds).join(',')}`);
          } else if (specialsSubFilter === PAST_ORDERS_SPECIALS_FILTER && pastOrderProductIds.size === 0 && userId) {
            // If user wants past order specials but has no past orders, effectively show no results for this specific filter.
            // Option 1: Send no request / show "no past orders" message (handled by UI logic later)
            // Option 2: Send request that API will interpret as "no results for this filter" (e.g. API returns empty if past_order_ids is required but empty)
            // For now, we'll let it send the request without past_order_ids if the set is empty, API should handle general specials then.
            // Or, we can prevent the fetch if this specific filter is active and IDs are empty, which is better.
             console.log("[ShopProductsSection] 'Specials on Past Orders' selected, but no past order IDs. Fetching general specials.");
             // To strictly show NOTHING if this filter is on and no IDs, we'd setProducts([]) here and return.
             // However, the current backend logic if past_order_ids_list is empty will add "1=0", leading to 0 results.
          }
        } else { // Not showing specials, so it's a category or search query
          url += `&query=${encodeURIComponent(currentSearchQuery)}`;
          if (activeCategoryFilterId !== null && activeCategoryFilterId !== SPECIALS_DEPARTMENT_ID) {
            url += `&category_db_id=${activeCategoryFilterId}`;
          }
        }
        
        console.log("[ShopProductsSection] Fetching products with URL:", url);
        
        // Optimization: If filtering for past order specials and pastOrderProductIds is empty (and user is logged in),
        // we know the API will return 0 results for that specific condition, so we can avoid the fetch.
        if (isShowingSpecials && specialsSubFilter === PAST_ORDERS_SPECIALS_FILTER && pastOrderProductIds.size === 0 && userId) {
            console.log("[ShopProductsSection] Optimization: Skipping API call for 'Specials on Past Orders' as pastOrderProductIds is empty for the user.");
            if (active) {
                setProducts([]);
                setTotalPages(1); // Or 0 if preferred
                setLoading(false);
            }
            return; // Exit early
        }

        const response = await fetch(url);
        if (!response.ok) throw new Error(`API request failed: ${response.status} for URL: ${url}`);
        
        const data: { results: ApiSearchResult[]; total_count?: number; error?: string; } = await response.json();
        if (!active) return;
        if (data.error) throw new Error(data.error);

        const mappedProducts: ShopProduct[] = (data.results || []).map((p) => ({
          db_id: p.db_id,
          id: p.id, 
          vendor: vendor,
          product_name: p.product_name,
          brand: p.brand,
          price: p.price,
          image_url: p.image_url,
          category_path: p.sap_department,
          unit_price: p.unit_price,
          on_special: p.special,
          was_price: p.was_price,
          save_amount: p.save_amount,
          woolworths_product_id: vendor === "woolworths" ? p.id : undefined,
          coles_product_id: vendor === "coles" ? p.id : undefined,
        }));
        
        console.log("[ShopProductsSection_DEBUG] loadProducts: Fetched mappedProducts IDs:", mappedProducts.map(mp => mp.id));
        setProducts(mappedProducts);

        if (typeof data.total_count === "number") {
          setTotalPages(Math.max(1, Math.ceil(data.total_count / limit)));
        } else {
          // Fallback if total_count is not provided, more prone to pagination issues with filtered results
          setTotalPages((prev) => mappedProducts.length < limit ? currentPage : currentPage + 1 );
        }

        if (onShopProductsUpdate) {
          onShopProductsUpdate(mappedProducts, vendor);
        }
      } catch (err: any) { 
        console.error("[ShopProductsSection] Error loading products:", err); 
        if (active) {
          setProducts([]); 
          setTotalPages(1);
        }
      } 
      finally { if (active) setLoading(false); }
    }

    loadProducts();
    return () => { active = false; };
  }, [ vendor, activeCategoryFilterId, currentPage, currentSearchQuery, limit, onShopProductsUpdate, isShowingSpecials, specialsSubFilter, pastOrderProductIds, userId ]); // Added specialsSubFilter, pastOrderProductIds, userId

  const pagesToShow = useMemo<(number | "ellipsis")[]>(() => {
    if (totalPages <= 1) return [];
    if (totalPages <= maxPagesToShow) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | "ellipsis")[] = [];
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);
    if (endPage === totalPages) startPage = Math.max(1, totalPages - maxPagesToShow + 1);
    if (startPage > 1) pages.push(1);
    if (startPage > 2) pages.push("ellipsis");
    for (let i = startPage; i <= endPage; i++) pages.push(i);
    if (endPage < totalPages - 1) pages.push("ellipsis");
    if (endPage < totalPages) pages.push(totalPages);
    return pages;
  }, [totalPages, currentPage, maxPagesToShow]);

  const handleVendorChange = (newVendor: Vendor) => {
    setVendor(newVendor);
  };

  const createCategoryChangeHandler = (level: number) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value ? parseInt(e.target.value) : null;
    setCurrentSearchQuery(""); 

    if (level === 0) { 
      setSelectedDepartmentId(value);
      if (value !== SPECIALS_DEPARTMENT_ID) {
        setIsShowingSpecials(false);
        setSpecialsSubFilter(ALL_CURRENT_SPECIALS_FILTER); 
      } else {
        setIsShowingSpecials(true); 
      }
    } else if (level === 1) { 
      setSelectedCategoryId(value);
      setIsShowingSpecials(false);
      setSpecialsSubFilter(ALL_CURRENT_SPECIALS_FILTER);
    } else if (level === 2) { 
      setSelectedSubCategoryId(value);
      setIsShowingSpecials(false);
      setSpecialsSubFilter(ALL_CURRENT_SPECIALS_FILTER);
    }
  };

  const handleSpecialsSubFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSpecialsSubFilter(e.target.value);
    setCurrentPage(1); 
  };
  
  const handleSearchSubmit = useCallback((query: string) => { 
    setCurrentSearchQuery(query);
    setIsShowingSpecials(false); 
    setSpecialsSubFilter(ALL_CURRENT_SPECIALS_FILTER);
    setSelectedDepartmentId(null); 
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setActiveCategoryFilterId(null);
  }, []);

  const commonSelectClasses = `p-2 border rounded text-sm ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500 focus:border-emerald-500'}`;

  return (
    <div className="w-full p-4">
      <div className={`controls-area mb-6 p-4 rounded-lg shadow ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          <div className={`vendor-toggle flex items-center space-x-1 p-1 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
            {(["woolworths", "coles"] as Vendor[]).map((v) => (
              <button
                key={v}
                onClick={() => handleVendorChange(v)}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${vendor === v ? "bg-emerald-500 text-white shadow" : `${theme === 'dark' ? 'text-gray-300 hover:bg-gray-600' : 'text-gray-700 hover:bg-gray-300'}`}`}
              >
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>

          <select value={selectedDepartmentId ?? ""} onChange={createCategoryChangeHandler(0)} className={commonSelectClasses}>
            {departments.map(dept => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
          </select>

          {isShowingSpecials && (
            <select value={specialsSubFilter} onChange={handleSpecialsSubFilterChange} className={commonSelectClasses}>
              <option value={ALL_CURRENT_SPECIALS_FILTER}>All Current Specials</option>
              <option value={PAST_ORDERS_SPECIALS_FILTER} disabled={loadingPastOrders || (!userId || pastOrderProductIds.size === 0) }> 
                {loadingPastOrders ? "Loading Past Orders..." : 
                  (!userId ? "Log in to see" :
                    (pastOrderProductIds.size === 0 && !loadingPastOrders ? "No Past Orders Found" : `Specials on My Past Orders (${pastOrderProductIds.size})`)
                  )
                }
              </option>
            </select>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            {selectedDepartmentId !== SPECIALS_DEPARTMENT_ID && selectedDepartmentId !== null && categories.length > 0 && (
              <select value={selectedCategoryId ?? ""} onChange={createCategoryChangeHandler(1)} className={commonSelectClasses}>
                <option value="">All L1 Categories in {departments.find(d=>d.id ===selectedDepartmentId)?.name}</option>
                {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
            )}

            {selectedDepartmentId !== SPECIALS_DEPARTMENT_ID && selectedCategoryId !== null && subCategories.length > 0 && (
              <select value={selectedSubCategoryId ?? ""} onChange={createCategoryChangeHandler(2)} className={commonSelectClasses}>
                <option value="">All L2 Sub-Categories in {categories.find(c=>c.id ===selectedCategoryId)?.name}</option>
                {subCategories.map(subCat => <option key={subCat.id} value={subCat.id}>{subCat.name}</option>)}
              </select>
            )}
        </div>
        
        <GrocerySearch
            mode={vendor}
            onResults={() => {}}
            onSelect={(item: OriginalSearchResult) => handleSearchSubmit(item.product_name)} 
            onShowAll={(query) => handleSearchSubmit(query)}
            theme={theme}
        />
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-16"><Loader size={48} className="animate-spin text-emerald-500" /></div>
      ) : processedProducts.length === 0 ? (
        <div className={`text-center py-10 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
            {isShowingSpecials && specialsSubFilter === PAST_ORDERS_SPECIALS_FILTER 
              ? (!userId ? "Please log in to see specials on your past orders." 
                  : (pastOrderProductIds.size === 0 && !loadingPastOrders ? "You have no past orders recorded to check for specials." 
                      : "None of your previously ordered items are currently on special."))
              : "No products found matching your criteria."
            }
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {processedProducts.map(p => (
            <ShopProductCard
              key={`${p.vendor}-${p.db_id}`}
              id={p.db_id}
              image_url={p.image_url ?? undefined}
              product_name={p.product_name}
              price={p.price ?? 0}
              was_price={p.was_price ?? undefined}
              save_amount={p.save_amount ?? undefined}
              category={p.category_path ?? "Uncategorized"} 
              selectedQuantity={selectedItems[p.db_id]?.quantity || 0}
              onQuantityChange={(id, delta) => onQuantityChange(id, delta, p.price ?? 0)}
              theme={theme}
              woolworths={p.vendor === 'woolworths'}
              coles={p.vendor === 'coles'}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && !loading && processedProducts.length > 0 && (
        <nav className="mt-8 flex flex-col items-center space-y-2">
          <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            Page {currentPage} of {totalPages} 
            {/* The following part of the message might be confusing now with API filtering, adjust if needed */}
            {/* {isShowingSpecials && specialsSubFilter === PAST_ORDERS_SPECIALS_FILTER && products.length !== processedProducts.length && 
              ` (showing ${processedProducts.length} of ${products.length} specials fetched this page)`} */}
          </div>
          <div className="flex items-center space-x-1 sm:space-x-2">
            <button onClick={() => setCurrentPage(cp => Math.max(1, cp - 1))} disabled={currentPage === 1} className={`px-3 py-1 rounded transition-colors ${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500' : 'bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400'}`}>Prev</button>
            {pagesToShow.map((pageNumber, idx) =>
              pageNumber === "ellipsis" ? ( <span key={`ell-${idx}`} className={`px-2 py-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>…</span> ) 
              : ( <button key={pageNumber} onClick={() => setCurrentPage(pageNumber)} className={`px-3 py-1 rounded transition-colors ${pageNumber === currentPage ? "bg-emerald-500 text-white font-semibold" : `${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}`}>{pageNumber}</button> )
            )}
            <button onClick={() => setCurrentPage(cp => Math.min(totalPages, cp + 1))} disabled={currentPage === totalPages} className={`px-3 py-1 rounded transition-colors ${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500' : 'bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400'}`}>Next</button>
          </div>
        </nav>
      )}
    </div>
  );
}
