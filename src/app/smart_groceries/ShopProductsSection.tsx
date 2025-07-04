// ShopProductsSection.tsx
"use client";
import React from "react";
import { Loader } from "lucide-react"; 
import ShopProductCard from '../components/ShopProductCard'; 

// --- TYPE EXPORTS ---
export type Vendor = "woolworths" | "coles";
export interface ApiCategory { id: number; name: string; level: number; parent_id: number | null; }
export interface ShopProduct {
  db_id: number;        
  id: string; 
  vendor: Vendor; 
  product_name: string;
  price: number | null;
  image_url?: string | null;
  category_path?: string;
  was_price?: number | null;
  save_amount?: number | null;
  woolworths_product_id?: string; 
  coles_product_id?: string;    
}

// --- NEW, SIMPLIFIED PROPS ---
export interface ShopProductsSectionProps {
  products: ShopProduct[];
  isLoading: boolean;
  theme: "light" | "dark";
  selectedItems: Record<number, { quantity: number; price: number }>;
  onQuantityChange: (db_id: number, delta: number, price: number, wasPrice?: number) => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function ShopProductsSection({
  products,
  isLoading,
  theme,
  selectedItems,
  onQuantityChange,
  currentPage,
  totalPages,
  onPageChange,
}: ShopProductsSectionProps) {

  const Pagination = () => (
    <nav className="mt-8 flex justify-center items-center gap-2">
        <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1} className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-50">Prev</button>
        <span className="text-sm font-medium">Page {currentPage} of {totalPages}</span>
        <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= totalPages} className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-50">Next</button>
    </nav>
  );

  if (isLoading) {
    return <div className="flex justify-center items-center py-16"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  if (products.length === 0) {
    return <div className={`text-center py-10 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>No products found matching your criteria.</div>;
  }


return (
    <div className="w-full">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {products.map(p => (
          <ShopProductCard
            // Use the string 'id' for the key, which is correct
            key={`${p.vendor}-${p.id}`}
            
            // --- FIX 1 ---
            // The card's functionality and cart logic needs the NUMERIC 'db_id'
            id={p.db_id}
            was_price={p.was_price ?? undefined}
            save_amount={p.save_amount ?? undefined}
            image_url={p.image_url ?? undefined}
            product_name={p.product_name}
            price={p.price ?? 0}
            was_price={p.was_price ?? undefined}
            save_amount={p.save_amount ?? undefined}
            category={p.canonical_department ?? "Uncategorized"}

            // --- FIX 2 ---
            // The selectedItems record is keyed by number, so we must use 'db_id'
            selectedQuantity={selectedItems[p.db_id]?.quantity || 0}
            
            // --- FIX 3 ---
            // Pass the original onQuantityChange function directly to the card.
            // Do not redefine it here.
            onQuantityChange={onQuantityChange}
            
            theme={theme}
            woolworths={p.vendor === 'woolworths'}
            coles={p.vendor === 'coles'}
          />
        ))}
      </div>
      {totalPages > 1 && <Pagination />}
    </div>
);
}