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
  setIsLoading: (isLoading: boolean) => void;
}

// Helper function to clean name (This is no longer needed here,
// as the server-side function does it. But we keep it for the manual search modal)
const cleanIngredientName = (name: string): string => {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/\d+/g, '') // Remove numbers
    .replace(/[()]/g, '') // Remove parentheses
    .replace(/\s\s+/g, ' ') // Collapse multiple spaces
    .trim();
};

export default function ProductLinkerStep({ ingredients, onIngredientsUpdate, theme, session, setIsLoading }: ProductLinkerStepProps) { 
  
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [searchTarget, setSearchTarget] = useState<{ id: string; store: 'woolworths' | 'coles' } | null>(null);
  const hasAutoSearched = useRef(false);
  
  // We use a local state for the banner, but the prop for the button
  const [isBatchSearching, setIsBatchSearching] = useState(false);

  // --- START: THIS IS THE NEW, STREAMING SEARCH LOGIC ---
  useEffect(() => {
    const autoSearchAll = async () => {
      
      if (!session || hasAutoSearched.current) {
        return;
      }

      const ingredientsToSearch = ingredients.filter(
        ing => ing.ww_status === 'idle' || ing.coles_status === 'idle'
      );
      
      if (ingredientsToSearch.length === 0) {
        hasAutoSearched.current = true;
        return;
      }
      
      hasAutoSearched.current = true;
      setIsBatchSearching(true); // For the blue banner spinner
      setIsLoading(true); // Tell parent we are loading
      console.log(`Starting parallel auto-search for ${ingredientsToSearch.length} products...`);

      // 1. Set all 'idle' ingredients to 'searching' in one update
      const searchingIngredients = ingredients.map(ing => 
        (ing.ww_status === 'idle' || ing.coles_status === 'idle')
          ? { ...ing, ww_status: 'searching', coles_status: 'searching' }
          : ing
      );
      onIngredientsUpdate(searchingIngredients); 

      // 2. Create an array of promises, one for each ingredient
      const searchPromises = ingredientsToSearch.map(ing => {
        return supabase.functions.invoke('find-single-product', {
          body: { ingredientName: ing.name },
        })
        .then(response => {
          const { data, error } = response;
          if (error) throw new Error(error.message); // Let the .catch handle it
          
          // --- SUCCESS: Update this ONE ingredient ---
          onIngredientsUpdate(prevIngredients => 
            prevIngredients.map(item =>
              item.id === ing.id
                ? {
                    ...item,
                    woolworths_product: data.woolworths_product || null,
                    coles_product: data.coles_product || null,
                    ww_status: data.woolworths_product ? 'found' : 'not_found',
                    coles_status: data.coles_product ? 'found' : 'not_found',
                  }
                : item
            )
          );
        })
        .catch(error => {
          // --- FAILURE: Update this ONE ingredient to 'not_found' ---
          console.error(`Failed to search for ${ing.name}:`, error);
          onIngredientsUpdate(prevIngredients =>
            prevIngredients.map(item =>
              item.id === ing.id
                ? { ...item, ww_status: 'not_found', coles_status: 'not_found' }
                : item
            )
          );
        });
      });
      
      try {
        // 3. Wait for all parallel searches to finish (or fail)
        await Promise.allSettled(searchPromises);
        
        console.log("All parallel searches complete.");
        
      } catch (error) {
        // This catch is mainly for "Promise.allSettled" itself failing, which is rare.
        // Individual errors are handled in the .catch() above.
        console.error("Auto-search wrapper failed:", error);
        toast.error(`Auto-search failed: ${error.message}`);
      } finally {
        setIsBatchSearching(false); // For the blue banner spinner
        setIsLoading(false); // Tell parent we are done
      }
    };
    
    autoSearchAll();
    
  }, [session, ingredients, onIngredientsUpdate, setIsLoading]);
  // --- END: NEW SEARCH LOGIC ---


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
    // Use the gentler cleaner for the manual search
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
          {/* Add a check for price, just in case */}
          {product.price && product.price > 0 && (
            <p className="text-xs text-gray-500">${product.price.toFixed(2)}</p>
          )}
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