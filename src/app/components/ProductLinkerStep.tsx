// /app/components/ProductLinkerStep.tsx (UPDATED)

import React, { useState, useEffect, useRef } from 'react';
import { SimpleIngredient } from './CreateRecipeModal'; 
import { SearchResult } from '@/app/components/groceries/GrocerySearch'; 
import { CheckCircle, AlertTriangle, Link2, Loader2, RefreshCw } from 'lucide-react';
import Image from 'next/image';
import ProductSearchModal from './ProductSearchModal'; 
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';

// --- NEW STATUS TYPE ---
type LinkStatus = 'idle' | 'searching' | 'found' | 'not_found';

// --- UPDATED INTERFACE ---
export interface LinkedIngredient extends SimpleIngredient {
  woolworths_product: SearchResult | null;
  coles_product: SearchResult | null;
  ww_status: LinkStatus;
  coles_status: LinkStatus;
}

interface ProductLinkerStepProps {
  ingredients: LinkedIngredient[]; 
  onIngredientsUpdate: (linkedIngredients: LinkedIngredient[]) => void;
  theme: 'light' | 'dark';
  session: Session | null;
  setIsLoading: (isLoading: boolean) => void; // <-- 1. ADD NEW PROP
}

// Helper function to clean name
const cleanIngredientName = (name: string): string => {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/\d+/g, '') // Remove numbers
    .replace(/(cup|tbsp|tsp|\bg\b|\bkg\b|ml|\bl\b|oz|ounce|pound|each|of)s?\b/g, '') // Remove units
    .replace(/[()]/g, '') // Remove parentheses
    .replace(/\s\s+/g, ' ') // Collapse multiple spaces
    .trim();
};

export default function ProductLinkerStep({ ingredients, onIngredientsUpdate, theme, session, setIsLoading }: ProductLinkerStepProps) { // <-- 2. GET NEW PROP
  
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [searchTarget, setSearchTarget] = useState<{ id: string; store: 'woolworths' | 'coles' } | null>(null);
  const hasAutoSearched = useRef(false);
  
  // We use a local state for the banner, but the prop for the button
  const [isBatchSearching, setIsBatchSearching] = useState(false);

  useEffect(() => {
    const autoSearchAll = async () => {
      
      if (!session || hasAutoSearched.current) {
        return;
      }

      const needsSearch = ingredients.some(ing => ing.ww_status === 'idle' || ing.coles_status === 'idle');
      if (!needsSearch) {
        hasAutoSearched.current = true;
        return;
      }
      
      hasAutoSearched.current = true;
      setIsBatchSearching(true); // For the blue banner spinner
      setIsLoading(true); // <-- 3. TELL PARENT WE ARE LOADING
      console.log("Starting auto-search for products...");

      const ingredientsToSearch = ingredients.map(ing => ({
        ...ing,
        ww_status: ing.ww_status === 'idle' ? 'searching' : ing.ww_status,
        coles_status: ing.coles_status === 'idle' ? 'searching' : ing.coles_status,
      }));
      onIngredientsUpdate(ingredientsToSearch); 

      try {
        const ingredientNames = ingredientsToSearch.map(ing => ing.name);
        const { data, error } = await supabase.functions.invoke('batch-find-products', {
          body: { ingredientNames },
        });

        if (error) throw error;
        
        const results = data.results;
        if (!results || results.length !== ingredients.length) {
          throw new Error("Batch search returned mismatched results.");
        }

        const updatedIngredients = ingredientsToSearch.map((ing, index) => {
          const result = results[index];
          return {
            ...ing,
            woolworths_product: result.woolworths_product || null,
            coles_product: result.coles_product || null,
            ww_status: result.woolworths_product ? 'found' : 'not_found',
            coles_status: result.coles_product ? 'found' : 'not_found',
          };
        });
      
        onIngredientsUpdate(updatedIngredients); 
        
      } catch (error: any) {
        console.error("Auto-search failed:", error);
        toast.error(`Auto-search failed: ${error.message}`);
        const failedIngredients = ingredientsToSearch.map(ing => ({
          ...ing,
          ww_status: ing.ww_status === 'searching' ? 'not_found' : ing.ww_status,
          coles_status: ing.coles_status === 'searching' ? 'not_found' : ing.coles_status,
        }));
        onIngredientsUpdate(failedIngredients);
      } finally {
        setIsBatchSearching(false); // For the blue banner spinner
        setIsLoading(false); // <-- 4. TELL PARENT WE ARE DONE
      }
    };
    
    autoSearchAll();
    
  }, [session, ingredients, onIngredientsUpdate, setIsLoading]); // <-- 5. ADD setIsLoading


  const handleOpenSearch = (id: string, store: 'woolworths' | 'coles') => {
    setSearchTarget({ id, store });
    setIsSearchModalOpen(true);
  };

  const handleProductSelect = (product: SearchResult) => {
    if (!searchTarget) return;

    const newIngredients = ingredients.map(ing => {
      if (ing.id === searchTarget.id) {
        return {
          ...ing,
          [searchTarget.store === 'woolworths' ? 'woolworths_product' : 'coles_product']: product,
          [searchTarget.store === 'woolworths' ? 'ww_status' : 'coles_status']: 'found' as LinkStatus,
        };
      }
      return ing;
    });
    
    onIngredientsUpdate(newIngredients); // Update parent
    
    setIsSearchModalOpen(false);
    setSearchTarget(null);
  };

  const getTargetIngredientName = () => {
    const rawName = ingredients.find(ing => ing.id === searchTarget?.id)?.name || '';
    return cleanIngredientName(rawName);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-blue-800 text-sm">
          We're finding the best matches for your ingredients. You can change any product.
        </p>
        {isBatchSearching && <Loader2 size={18} className="animate-spin text-blue-800" />}
      </div>
      
      <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2">
        {ingredients.map((ing) => ( 
          <div key={ing.id} className="grid grid-cols-3 gap-4 p-4 border rounded-lg items-center">
            {/* Ingredient Info */}
            <div className="col-span-1">
              <h4 className="font-semibold text-gray-800">{ing.name}</h4>
              <p className="text-sm text-gray-500">{ing.amount}</p>
            </div>
            
            {/* Woolworths Link */}
            <div className="col-span-1">
              <ProductSlot
                product={ing.woolworths_product}
                status={ing.ww_status} 
                store="woolworths"
                onClick={() => handleOpenSearch(ing.id, 'woolworths')}
              />
            </div>
            
            {/* Coles Link */}
            <div className="col-span-1">
              <ProductSlot
                product={ing.coles_product}
                status={ing.coles_status}
                store="coles"
                onClick={() => handleOpenSearch(ing.id, 'coles')}
              />
            </div>
          </div>
        ))}
      </div>

      {/* The Nested Search Modal */}
      <ProductSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onProductSelect={handleProductSelect}
        store={searchTarget?.store || 'woolworths'}
        ingredientName={getTargetIngredientName()} 
        theme={theme}
        session={session}
      />
    </div>
  );
}

// --- ProductSlot Component (Unchanged) ---
const ProductSlot = ({ product, status, store, onClick }: {
  product: SearchResult | null;
  status: LinkStatus;
  store: 'woolworths' | 'coles';
  onClick: () => void;
}) => {
  
  if (status === 'searching') {
    return (
      <div className="flex items-center justify-center gap-2 w-full p-2 h-[60px] bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg text-gray-500">
        <Loader2 size={16} className="animate-spin" />
        <span className="text-xs font-semibold">Searching...</span>
      </div>
    );
  }

  if (status === 'found' && product) {
    return (
      <div className="flex items-center gap-2 p-2 h-[60px] bg-green-50 border border-green-200 rounded-lg">
        <Image src={product.image_url} alt={product.product_name} width={40} height={40} className="rounded object-contain bg-white flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-green-800 truncate">{product.product_name}</p>
          <p className="text-xs text-gray-500">${product.price?.toFixed(2)}</p>
        </div>
        <button
          onClick={onClick}
          className="p-1 text-gray-400 hover:text-blue-600 flex-shrink-0"
          title="Change product"
        >
          <RefreshCw size={16} />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onClick}
      className="flex items-center justify-center gap-2 w-full p-2 h-[60px] bg-red-50 border-2 border-dashed border-red-200 rounded-lg text-red-600 hover:bg-red-100"
    >
      <AlertTriangle size={16} />
      <span className="text-xs font-semibold">
        {status === 'not_found' ? 'Not Found. Link Manually' : 'Link Product'}
      </span>
    </button>
  );
};