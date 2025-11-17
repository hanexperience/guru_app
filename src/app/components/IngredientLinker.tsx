// /app/components/IngredientLinker.tsx (NEW FILE)

import React, { useState, useEffect, useCallback } from 'react';
import GrocerySearch, { SearchResult } from '@/app/components/groceries/GrocerySearch'; // Adjust path if needed
import { X, Search, Trash2, CheckCircle, RefreshCw, AlertTriangle, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { API_URL } from '@/lib/config';

// This is the new, complex type for an ingredient in the creator modal
export interface IngredientLinkData {
  id: string; // A unique ID for the React list
  name: string;
  amount: string;
  woolworths_product: SearchResult | null;
  coles_product: SearchResult | null;
}

interface IngredientLinkerProps {
  ingredient: IngredientLinkData;
  onUpdate: (updatedIngredient: IngredientLinkData) => void;
  onRemove: () => void;
  theme: 'light' | 'dark';
}

// This component encapsulates the logic for ONE ingredient row
export default function IngredientLinker({ ingredient, onUpdate, onRemove, theme }: IngredientLinkerProps) {
  const { session } = useSupabaseSession();
  const [isSearching, setIsSearching] = useState<'woolworths' | 'coles' | null>(null);
  const [isAutoSearching, setIsAutoSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState(ingredient.name);

  const handleProductSelect = (product: SearchResult) => {
    if (!isSearching) return;
    
    onUpdate({
      ...ingredient,
      [isSearching === 'woolworths' ? 'woolworths_product' : 'coles_product']: product,
    });
    setIsSearching(null);
  };
  
  // This is the auto-search function
  const runAutoSearch = useCallback(async (store: 'woolworths' | 'coles') => {
    if (!session?.access_token || !ingredient.name) return;
    
    // Don't auto-search if a product is already linked
    const alreadyLinked = store === 'woolworths' ? ingredient.woolworths_product : ingredient.coles_product;
    if (alreadyLinked) return;

    setIsAutoSearching(true);
    let currentSearchTerm = ingredient.name;

    try {
      const params = new URLSearchParams({ query: currentSearchTerm, store: store, limit: '1' });
      const url = `${API_URL}/search_groceries?${params.toString()}`;
      const headers: HeadersInit = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` };
      
      const response = await fetch(url, { headers });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      
      const data = await response.json();
      const bestMatch = data.results?.[0];

      // Only apply the update if the name hasn't changed *during* the search
      if (bestMatch && currentSearchTerm === ingredient.name) {
        onUpdate({
          ...ingredient,
          [store === 'woolworths' ? 'woolworths_product' : 'coles_product']: bestMatch,
        });
      }
    } catch (error) {
      console.error(`Auto-search for ${store} failed:`, error);
    } finally {
      setIsAutoSearching(false);
    }
  }, [session, ingredient.name, ingredient.woolworths_product, ingredient.coles_product, onUpdate]); // Add all dependencies

  // Auto-run search when name changes
  useEffect(() => {
    // Debounce the auto-search
    const handler = setTimeout(() => {
      if (ingredient.name) {
        runAutoSearch('woolworths');
        runAutoSearch('coles');
      }
    }, 500); // 500ms delay

    return () => {
      clearTimeout(handler);
    };
  }, [ingredient.name, runAutoSearch]); // Run when name changes


  const ProductDisplay = ({ store }: { store: 'woolworths' | 'coles' }) => {
    const product = store === 'woolworths' ? ingredient.woolworths_product : ingredient.coles_product;
    
    if (product) {
      return (
        <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg">
          <Image src={product.image_url} alt={product.product_name} width={40} height={40} className="rounded object-contain bg-white" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-green-800 truncate">{product.product_name}</p>
            <p className="text-xs text-gray-500">${product.price?.toFixed(2)}</p>
          </div>
          <button
            onClick={() => {
              setSearchQuery(ingredient.name); // Reset search query on change
              setIsSearching(store);
            }}
            className="p-1 text-gray-400 hover:text-blue-600"
            title="Change product"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      );
    }
    
    if (isAutoSearching) {
       return <div className="flex items-center justify-center gap-2 w-full p-2 bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg text-gray-500">
          <Loader2 size={16} className="animate-spin" />
          <span className="text-xs font-semibold">Searching...</span>
       </div>;
    }

    return (
      <button
        onClick={() => {
          setSearchQuery(ingredient.name); // Set search query on click
          setIsSearching(store);
        }}
        className="flex items-center justify-center gap-2 w-full p-2 bg-red-50 border-2 border-dashed border-red-200 rounded-lg text-red-600 hover:bg-red-100"
      >
        <AlertTriangle size={16} />
        <span className="text-xs font-semibold">Link {store === 'woolworths' ? 'Woolworths' : 'Coles'} Product</span>
      </button>
    );
  };

  if (isSearching) {
    return (
      <div className="p-4 border rounded-lg bg-gray-50">
        <div className="flex justify-between items-center mb-2">
          <h4 className="font-semibold text-sm">Find Product for: "{ingredient.name}"</h4>
          <button onClick={() => setIsSearching(null)} className="p-1 text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>
        <GrocerySearch
          query={searchQuery}
          onQueryChange={setSearchQuery}
          mode={isSearching}
          onSelect={handleProductSelect} // This will call the internal one
          onShowAll={() => {}} // We don't need "show all" here
          theme={theme}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row items-start gap-4 p-4 border rounded-xl bg-white shadow-sm">
      {/* Inputs */}
      <div className="flex-1 w-full lg:w-auto space-y-2">
         <input
          type="text"
          value={ingredient.amount}
          onChange={(e) => onUpdate({ ...ingredient, amount: e.target.value })}
          placeholder="e.g., 1 cup"
          className="w-full p-2 border border-gray-300 rounded-lg text-sm"
        />
        <input
          type="text"
          value={ingredient.name}
          onChange={(e) => onUpdate({ ...ingredient, name: e.target.value })}
          placeholder="e.g., Flour"
          className="w-full p-2 border border-gray-300 rounded-lg text-sm"
        />
      </div>

      {/* Linkers */}
      <div className="flex-1 w-full space-y-2">
        <ProductDisplay store="woolworths" />
      </div>
      <div className="flex-1 w-full space-y-2">
        <ProductDisplay store="coles" />
      </div>

      {/* Remove Button */}
      <button
        onClick={onRemove}
        className="p-2 text-gray-400 hover:text-red-500 lg:ml-2"
        title="Remove ingredient"
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
}