// ShopProductsSection.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Loader } from "lucide-react"; 
import GrocerySearch, { SearchResult as OriginalSearchResult } from "../components/groceries/GrocerySearch"; 
// SelectedItem should come from a central place, like CartContext or page types
// For now, assuming it's correctly used by ShopProductCard internally if needed by selectedItems prop.
// import { SelectedItem } from "@/contexts/CartContext"; 
import ShopProductCard from '../components/ShopProductCard'; 

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export type Vendor = "woolworths" | "coles"; // Removed "all" as it's usually a filter, not a data source type here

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

export interface ShopProduct { // This type is used for products within this section
  db_id: number;        
  id: string; // Vendor's product_id (from CSV/API)
  vendor: Vendor; // To know which store this product belongs to when updating context
  product_name: string;
  brand?: string;
  price: number | null;
  unit_price?: number | string | null;
  on_special?: boolean; 
  was_price?: number | null;
  save_amount?: number | null;
  image_url?: string | null;
  category_path?: string; 
  woolworths_product_id?: string; // Keep for mapping if needed by cart items
  coles_product_id?: string;    // Keep for mapping
}

// Define SelectedItem for clarity if it's used for the selectedItems prop.
// This should match the structure used in the cart context: { quantity: number, price: number }
type SelectedItemProp = Record<number, { quantity: number; price: number }>;

const SPECIALS_DEPARTMENT_ID = -1

export interface ShopProductsSectionProps {
  initialVendor: Vendor;
  onShopProductsUpdate: (items: ShopProduct[], vendor: Vendor) => void; // Prop for updating context
  theme: "light" | "dark";
  selectedItems: SelectedItemProp; // Keyed by db_id (SERIAL PK)
  onQuantityChange: (db_id: number, delta: number, price: number) => void; 
}

export default function ShopProductsSection({
  initialVendor,
  onShopProductsUpdate, // Prop is now expected
  theme,
  selectedItems,
  onQuantityChange,
}: ShopProductsSectionProps) {
  const [vendor, setVendor] = useState<Vendor>(initialVendor);
  const [products, setProducts] = useState<ShopProduct[]>([]); // Internal state for fetched products
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20; 

  const [departments, setDepartments] = useState<ApiCategory[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]); 
  const [subCategories, setSubCategories] = useState<ApiCategory[]>([]); 

  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<number | null>(null);
  const [isShowingSpecials, setIsShowingSpecials] = useState(true); // New state

  const [activeCategoryFilterId, setActiveCategoryFilterId] = useState<number | null>(null);
  const [currentSearchQuery, setCurrentSearchQuery] = useState("");

  const maxPagesToShow = 7; 

  useEffect(() => {
    async function fetchInitialCategories() {
      try {
        const response = await fetch(`${API_URL}/api/categories?level=0&store=${vendor}`);
        let data: ApiCategory[] = await response.json();
        data = data || [];
        // Prepend "Specials" option if not already there (or handle via API)
        if (!data.find(d => d.id === SPECIALS_DEPARTMENT_ID)) {
          setDepartments([{ id: SPECIALS_DEPARTMENT_ID, name: "✨ All Specials", level: 0, parent_id: null }, ...data]);
        } else {
          setDepartments(data);
        }
      } catch (err) { /* ... */ }
    }
    fetchInitialCategories();
    // Initial load: Set to show specials
    setSelectedDepartmentId(SPECIALS_DEPARTMENT_ID);
    setSelectedCategoryId(null);
    setSelectedSubCategoryId(null);
    setActiveCategoryFilterId(null); // No specific category ID when showing all specials
    setIsShowingSpecials(true);
    setCurrentSearchQuery(""); // Clear any search
    setCurrentPage(1);
  }, [vendor]);

  useEffect(() => {
    if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID) {
      setIsShowingSpecials(true);
      setActiveCategoryFilterId(null); // No category DB ID for "all specials"
      setSelectedCategoryId(null);     // Reset children categories
      setSelectedSubCategoryId(null);
    } else {
      setIsShowingSpecials(false);
      // Logic to set activeCategoryFilterId based on selected dept/cat/subcat
      if (selectedSubCategoryId !== null) setActiveCategoryFilterId(selectedSubCategoryId);
      else if (selectedCategoryId !== null) setActiveCategoryFilterId(selectedCategoryId);
      else if (selectedDepartmentId !== null) setActiveCategoryFilterId(selectedDepartmentId);
      else setActiveCategoryFilterId(null);
    }
    setCurrentPage(1);
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);

  // after your existing useEffect that handles department selection:
useEffect(() => {
  // If user has chosen “specials” (level 0 = -1), skip loading real categories
  if (selectedDepartmentId === SPECIALS_DEPARTMENT_ID) {
    setCategories([]);
    setSelectedCategoryId(null);
    return;
  }

  // If no department is selected, clear out level 1 + level 2
  if (selectedDepartmentId === null) {
    setCategories([]);
    setSelectedCategoryId(null);
    setSubCategories([]);
    setSelectedSubCategoryId(null);
    return;
  }

  // Otherwise, fetch level 1 categories whose parent_id = selectedDepartmentId
  async function fetchL1Categories() {
    try {
      const response = await fetch(
        `${API_URL}/api/categories?level=1&parent_id=${selectedDepartmentId}&store=${vendor}`
      );
      const data: ApiCategory[] = await response.json();
      setCategories(data || []);
      // Reset any previously chosen L1/L2 when department changes
      setSelectedCategoryId(null);
      setSubCategories([]);
      setSelectedSubCategoryId(null);
    } catch (err) {
      console.error("Error fetching L1 categories:", err);
      setCategories([]);
    }
  }
  fetchL1Categories();
}, [selectedDepartmentId, vendor]);


  useEffect(() => {
    if (selectedCategoryId === null) {
      setSubCategories([]);
      setSelectedSubCategoryId(null);
      if (selectedDepartmentId !== null) { // Fallback to department if L1 category is cleared
          setActiveCategoryFilterId(selectedDepartmentId);
      }
      return;
    }
    async function fetchL2Categories() {
      // setLoading(true);
      try {
        const response = await fetch(`${API_URL}/api/categories?parent_id=${selectedCategoryId}`);
        const data: ApiCategory[] = await response.json();
        setSubCategories(data || []);
      } catch (err) { console.error("Error fetching L2 subcategories:", err); setSubCategories([]); }
    }
    fetchL2Categories();
    setActiveCategoryFilterId(selectedCategoryId); 
    setSelectedSubCategoryId(null); 
    setCurrentPage(1);
  }, [selectedCategoryId]);
  
   useEffect(() => {
    if (selectedSubCategoryId !== null) {
        setActiveCategoryFilterId(selectedSubCategoryId);
    } else if (selectedCategoryId !== null) {
        setActiveCategoryFilterId(selectedCategoryId);
    } else if (selectedDepartmentId !== null) {
        setActiveCategoryFilterId(selectedDepartmentId);
    } else {
        setActiveCategoryFilterId(null); // No category selected, fetch all for vendor
    }
    setCurrentPage(1); // Reset page when active filter changes
  }, [selectedDepartmentId, selectedCategoryId, selectedSubCategoryId]);


useEffect(() => {
  let active = true;
  setLoading(true);

  async function loadProducts() {
    try {
      // BUILD A CORRECT URL (no stray <span> tags or literal {…} blocks)
      let url = `${API_URL}/search_groceries?store=${vendor}&page=${currentPage}&limit=${limit}`;

      if (isShowingSpecials) {
        url += `&on_special=true`;
      } else {
        // if you're doing a search or category filter:
        url += `&query=${encodeURIComponent(currentSearchQuery)}`;
        if (activeCategoryFilterId !== null) {
          url += `&category_db_id=${activeCategoryFilterId}`;
        }
      }

      // DEBUG: log the exact URL you're hitting
      console.log("[ShopProductsSection] Fetching products with URL:", url);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data: {
        results: ApiSearchResult[];
        total_count?: number;
        error?: string;
        suggestions?: string[];
      } = await response.json();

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

      setProducts(mappedProducts);

      if (typeof data.total_count === "number") {
        setTotalPages(Math.max(1, Math.ceil(data.total_count / limit)));
      } else {
        setTotalPages((_) =>
          mappedProducts.length < limit ? currentPage : currentPage + 1
        );
      }

      if (onShopProductsUpdate) {
        onShopProductsUpdate(mappedProducts, vendor);
      }
    } catch (err: any) {
      console.error("[ShopProductsSection] Error loading products:", err);
    } finally {
      if (active) setLoading(false);
    }
  }

  loadProducts();
  return () => {
    active = false;
  };
}, [
  vendor,
  activeCategoryFilterId,
  currentPage,
  currentSearchQuery,
  limit,
  onShopProductsUpdate,
  isShowingSpecials,
]);

  const pagesToShow = useMemo<(number | "ellipsis")[]>(() => {
    // ... pagination logic (seems fine) ...
    if (totalPages <= 1) return [];
    if (totalPages <= maxPagesToShow) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | "ellipsis")[] = [];
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

    // Adjust startPage if endPage is at totalPages limit to show maxPagesToShow
    if (endPage === totalPages) {
        startPage = Math.max(1, totalPages - maxPagesToShow + 1);
    }
    
    if (startPage > 1) pages.push(1);
    if (startPage > 2) pages.push("ellipsis");

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    if (endPage < totalPages - 1) pages.push("ellipsis");
    if (endPage < totalPages) pages.push(totalPages);
    
    return pages;
  }, [totalPages, currentPage, maxPagesToShow]);

  const handleVendorChange = (newVendor: Vendor) => {
    setVendor(newVendor);
    // Resets are handled by individual useEffects that depend on 'vendor' or selected IDs
  };

  const createCategoryChangeHandler = (level: number) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value ? parseInt(e.target.value) : null;
    setCurrentSearchQuery(""); // Clear search query on any category change

    if (level === 0) {
      setSelectedDepartmentId(value);
      // If "All Departments" (value is null) or a real department is chosen, it's not "All Specials" mode anymore.
      // If the chosen value IS SPECIALS_DEPARTMENT_ID, the isShowingSpecials effect will handle it.
      if (value !== SPECIALS_DEPARTMENT_ID) {
        setIsShowingSpecials(false);
      }
    } else if (level === 1) {
      setSelectedCategoryId(value);
      setIsShowingSpecials(false); // Selecting a sub-category means not "All Specials"
    } else if (level === 2) {
      setSelectedSubCategoryId(value);
      setIsShowingSpecials(false); // Selecting a sub-category means not "All Specials"
    }
  };
  
  const handleSearchSubmit = useCallback((query: string) => { 
    setCurrentSearchQuery(query);
    setIsShowingSpecials(false); // A search overrides specials view
  }, []);

  return (
    <div className="w-full p-4">
      <div className={`controls-area mb-6 p-4 rounded-lg shadow ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`}>
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div className={`vendor-toggle flex items-center space-x-1 p-1 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
            {(["woolworths", "coles"] as Vendor[]).map((v) => (
              <button
                key={v}
                onClick={() => handleVendorChange(v)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors
                  ${vendor === v 
                    ? "bg-emerald-500 text-white shadow" 
                    : `${theme === 'dark' ? 'text-gray-300 hover:bg-gray-600' : 'text-gray-700 hover:bg-gray-300'}`
                  }`}
              >
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
        <select value={selectedDepartmentId ?? ""} onChange={createCategoryChangeHandler(0)} className={`...`}>
          {departments.map(dept => 
            <option key={dept.id} value={dept.id}>
              {dept.name}
            </option>
          )}
        </select>
 
            {selectedDepartmentId && categories.length > 0 && (
              <select value={selectedCategoryId ?? ""} onChange={createCategoryChangeHandler(1)} className={`p-2 border rounded text-sm ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500 focus:border-emerald-500'}`}>
                <option value="">All L1 Categories</option>
                {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
            )}

            {selectedCategoryId && subCategories.length > 0 && (
              <select value={selectedSubCategoryId ?? ""} onChange={createCategoryChangeHandler(2)} className={`p-2 border rounded text-sm ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500 focus:border-emerald-500'}`}>
                <option value="">All L2 Sub-Categories</option>
                {subCategories.map(subCat => <option key={subCat.id} value={subCat.id}>{subCat.name}</option>)}
              </select>
            )}
        </div>
        <GrocerySearch
            mode={vendor} // Pass current vendor to search
            onResults={() => {}}
            onSelect={(item: OriginalSearchResult) => {
                handleSearchSubmit(item.product_name); 
            }}
            onShowAll={(query) => { 
              handleSearchSubmit(query); 
            }}
            theme={theme} // Pass theme if GrocerySearch supports it
        />
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-16">
          <Loader size={48} className="animate-spin text-emerald-500" />
        </div>
      ) : products.length === 0 ? (
        <div className={`text-center py-10 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
            No products found matching your criteria. Try adjusting filters or search term.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {products.map(p => ( // p is ShopProduct
            <ShopProductCard
              key={`${p.vendor}-${p.db_id}`} // More unique key if db_id could overlap across vendors (though it shouldn't if it's a global product PK)
              id={p.db_id} // This must be the SERIAL PK (db_id)
              // db_id={p.db_id} // Redundant if 'id' prop is already db_id
              image_url={p.image_url ?? undefined}
              product_name={p.product_name}
              price={p.price ?? 0}
              was_price={p.was_price ?? undefined}
              save_amount={p.save_amount ?? undefined}
              category={p.category_path ?? "Uncategorized"} 
              selectedQuantity={selectedItems[p.db_id]?.quantity || 0}
              onQuantityChange={(id, delta) => // id here will be p.db_id from ShopProductCard
                onQuantityChange(id, delta, p.price ?? 0) // Call the main handler
              }
              theme={theme}
              woolworths={p.vendor === 'woolworths'} // Set based on the product's vendor
              coles={p.vendor === 'coles'}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && !loading && products.length > 0 && ( // Also check products.length
        <nav className="mt-8 flex flex-col items-center space-y-2">
          <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            Page {currentPage} of {totalPages}
          </div>
          <div className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={() => setCurrentPage(cp => Math.max(1, cp - 1))}
              disabled={currentPage === 1}
              className={`px-3 py-1 rounded transition-colors ${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500' : 'bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400'}`}
            > Prev
            </button>
            {pagesToShow.map((pageNumber, idx) =>
              pageNumber === "ellipsis" ? (
                <span key={`ell-${idx}`} className={`px-2 py-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>…</span>
              ) : (
                <button
                  key={pageNumber}
                  onClick={() => setCurrentPage(pageNumber)}
                  className={`px-3 py-1 rounded transition-colors ${
                    pageNumber === currentPage
                      ? "bg-emerald-500 text-white font-semibold"
                      : `${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`
                  }`}
                > {pageNumber}
                </button>
              )
            )}
            <button
              onClick={() => setCurrentPage(cp => Math.min(totalPages, cp + 1))}
              disabled={currentPage === totalPages}
              className={`px-3 py-1 rounded transition-colors ${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500' : 'bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400'}`}
            > Next
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}