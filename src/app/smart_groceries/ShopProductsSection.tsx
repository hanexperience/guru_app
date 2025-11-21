// ShopProductsSection.tsx
"use client";

import React, {  } from "react";
import { Search } from "lucide-react"; 
import ShopProductCard from '../components/ShopProductCard'; 
import CustomLoader from '../components/CustomLoader';

// --- TYPE EXPORTS ---
export type Vendor = "woolworths" | "coles";
export interface ApiCategory { id: number | null; name: string; level: number; parent_id: number | null; }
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
  canonical_department?: string; 
  size?: string; // <-- ADD THIS FIELD
}

// --- PROPS INTERFACE ---
export interface ShopProductsSectionProps {
  products: ShopProduct[];
  isLoading: boolean;
  theme: "light" | "dark";
  selectedItems: Record<number, { quantity: number; price: number }>;
  onQuantityChange: (db_id: number, delta: number, price: number, wasPrice?: number, itemName?: string) => void; // <-- Add itemName  onShowHistory: (id: number, name: string) => void;
  title?: string; 
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onImageClick: (url: string, name: string) => void;
}

const MemoizedShopProductCard = React.memo(ShopProductCard);

export default function ShopProductsSection({
  products,
  isLoading,
  theme,
  selectedItems,
  onQuantityChange,
  onShowHistory,
  title,
  currentPage,
  totalPages,
  onPageChange,
  onImageClick,
}: ShopProductsSectionProps) {

  
  const Pagination = () => (
    <nav className="mt-8 flex justify-center items-center gap-2">
        <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1} className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-50">Prev</button>
        <span className="text-sm font-medium">Page {currentPage} of {totalPages}</span>
        <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= totalPages} className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-50">Next</button>
    </nav>
  );
  

  if (isLoading) {
    return <div className="flex justify-center items-center py-16"><CustomLoader className="mr-3" size={48} speed="fast" /></div>;
  }

  if (!isLoading && products.length === 0) {
    return (
        <div className={`text-center py-16 px-6 rounded-lg ${theme === 'dark' ? 'bg-gray-800/50 text-gray-400' : 'bg-gray-100/50 text-gray-500'}`}>
            <Search size={52} className="mx-auto mb-4 text-gray-400" />
            <h3 className={`text-xl font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>No products found</h3>
            <p className="mt-2 text-sm">Find your products through the category dropdown or search for items.</p>
        </div>
    );
  }

  const displayTitle = title || (products[0]?.canonical_department) || "Products";

  return (
    <div className="w-full space-y-6">
      <h2 className={`text-2xl font-bold mb-4 pl-2 border-l-4 ${theme === 'dark' ? 'border-emerald-500 text-gray-100' : 'border-emerald-500 text-gray-800'}`}>
        {displayTitle}
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {products.map(p => (
          <MemoizedShopProductCard
            key={`${p.vendor}-${p.id}`}
            id={p.db_id}
            was_price={p.was_price ?? undefined}
            save_amount={p.save_amount ?? undefined}
            image_url={p.image_url ?? undefined}
            product_name={p.product_name}
            price={p.price ?? 0}
            category={p.category_path ?? "Uncategorized"}
            selectedQuantity={selectedItems[p.db_id]?.quantity || 0}
            onQuantityChange={(db_id, delta, price, wasPrice) => onQuantityChange(db_id, delta, price, wasPrice, p.product_name)}            onShowHistory={onShowHistory}
            theme={theme}
            woolworths={p.vendor === 'woolworths'}
            coles={p.vendor === 'coles'}
            size={p.size}
            onImageClick={onImageClick}
          />
        ))}
      </div>
      {totalPages > 1 && <Pagination />}
    </div>
    
  );
}