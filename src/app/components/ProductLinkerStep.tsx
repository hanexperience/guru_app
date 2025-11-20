// /app/components/ProductLinkerStep.tsx

import React, { useState, useEffect, useRef } from 'react';
import { SimpleIngredient } from './CreateRecipeModal'; 
import { SearchResult } from '@/app/components/groceries/GrocerySearch'; 
import { AlertTriangle, Ban, Loader2, RefreshCw, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';
import ProductSearchModal from './ProductSearchModal'; 
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';

// --- STATUS TYPE ---
type LinkStatus = 'idle' | 'searching' | 'found' | 'not_found';

// --- INTERFACE ---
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

// Helper for manual search modal
const cleanIngredientName = (name: string): string => {
  if (!name) return '';
  return name.toLowerCase().replace(/\d+/g, '').replace(/[()]/g, '').replace(/\s\s+/g, ' ').trim();
};

export default function ProductLinkerStep({ ingredients, onIngredientsUpdate, theme, session, setIsLoading }: ProductLinkerStepProps) { 
  
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [searchTarget, setSearchTarget] = useState<{ id: string; store: 'woolworths' | 'coles' } | null>(null);
  const hasAutoSearched = useRef(false);
  
  // Local state for UI feedback
  const [isBatchSearching, setIsBatchSearching] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  // We use a Ref to track the "latest" ingredients state during the async burst.
  const latestIngredientsRef = useRef<LinkedIngredient[]>(ingredients);

  // Sync ref with props whenever props change (from parent updates)
  useEffect(() => {
    latestIngredientsRef.current = ingredients;
  }, [ingredients]);

useEffect(() => {
    const autoSearchAll = async () => {
      
      // 1. WAIT for session. If no session yet, do nothing (but don't mark as done).
      if (!session) return;

      // 2. If we have already searched, stop.
      if (hasAutoSearched.current) return;

      // 3. Identify items to search
      const ingredientsToSearch = ingredients.filter(ing => 
        (ing.ww_status === 'idle' || ing.ww_status === 'not_found') || 
        (ing.coles_status === 'idle' || ing.coles_status === 'not_found')
      );
      
      if (ingredientsToSearch.length === 0) {
        hasAutoSearched.current = true;
        return;
      }
      
      // Mark as searched so we don't loop infinitely
      hasAutoSearched.current = true;
      
      setIsBatchSearching(true); 
      setIsLoading(true); 
      
      // Initialize Progress
      setProgress({ current: 0, total: ingredientsToSearch.length });

      // 2. Set initial "searching" status for UI immediately
      const initialSearchingState = ingredients.map(ing => {
        const needsSearch = ingredientsToSearch.some(searchItem => searchItem.id === ing.id);
        if (needsSearch) {
           return {
             ...ing,
             ww_status: (ing.ww_status === 'idle' || ing.ww_status === 'not_found') ? 'searching' as LinkStatus : ing.ww_status,
             coles_status: (ing.coles_status === 'idle' || ing.coles_status === 'not_found') ? 'searching' as LinkStatus : ing.coles_status,
           };
        }
        return ing;
      });
      
      onIngredientsUpdate(initialSearchingState);
      latestIngredientsRef.current = initialSearchingState;

      // 3. Fire off requests.
      const promises = ingredientsToSearch.map(async (ing) => {
        try {
          const response = await supabase.functions.invoke('find-single-product', {
            body: { ingredientName: ing.name },
          });

          const { data, error } = response;

          const currentList = [...latestIngredientsRef.current];
          const index = currentList.findIndex(i => i.id === ing.id);
          
          if (index !== -1) {
            const currentIng = currentList[index];

            if (error || !data) {
               currentList[index] = { 
                 ...currentIng, 
                 ww_status: 'not_found', 
                 coles_status: 'not_found' 
               };
            } else {
               currentList[index] = {
                 ...currentIng,
                 woolworths_product: data.woolworths_product || null,
                 coles_product: data.coles_product || null,
                 ww_status: data.woolworths_product ? 'found' : 'not_found',
                 coles_status: data.coles_product ? 'found' : 'not_found',
               };
            }
            
            latestIngredientsRef.current = currentList;
            onIngredientsUpdate(currentList);
          }

        } catch (err) {
          console.error(`Search failed for ${ing.name}`, err);
          const currentList = [...latestIngredientsRef.current];
          const index = currentList.findIndex(i => i.id === ing.id);
          if (index !== -1) {
             currentList[index] = { 
               ...currentList[index], 
               ww_status: 'not_found', 
               coles_status: 'not_found' 
             };
             latestIngredientsRef.current = currentList;
             onIngredientsUpdate(currentList);
          }
        } finally {
          setProgress(prev => ({ ...prev, current: prev.current + 1 }));
        }
      });

      await Promise.all(promises);

      setIsBatchSearching(false); 
      setIsLoading(false); 
    };
    
    autoSearchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
}, [session]);

  const handleOpenSearch = (id: string, store: 'woolworths' | 'coles') => {
    setSearchTarget({ id, store });
    setIsSearchModalOpen(true);
  };

const handleIgnore = (id: string, store: 'woolworths' | 'coles') => {
    const newIngredients = ingredients.map(ing => {
        if (ing.id === id) {
            return {
                ...ing,
                // Keep status as 'skipped' to match your validation logic in other files
                [store === 'woolworths' ? 'ww_status' : 'coles_status']: 'skipped' as LinkStatus,
                [store === 'woolworths' ? 'woolworths_product' : 'coles_product']: null
            }
        }
        return ing;
    });
    onIngredientsUpdate(newIngredients);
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
    
    onIngredientsUpdate(newIngredients); 
    setIsSearchModalOpen(false);
    setSearchTarget(null);
  };


  const getTargetIngredientName = () => {
    const rawName = ingredients?.find(ing => ing.id === searchTarget?.id)?.name || '';
    return cleanIngredientName(rawName);
  };

  const progressPercent = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Banner Area */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg transition-all duration-500">
        <div className="flex justify-between items-start mb-2">
          <div className="flex flex-col">
            <p className="text-blue-800 text-sm font-medium">
              {isBatchSearching ? "Finding best matches..." : "Product search complete"}
            </p>
            <p className="text-blue-600 text-xs mt-1">
               Please review the matches below. Click any red or green button to swap the product manually.
            </p>
          </div>
          {isBatchSearching && (
             <span className="text-xs font-bold text-blue-800">{progressPercent}%</span>
          )}
        </div>
        
        {/* Progress Bar */}
        {isBatchSearching && (
          <div className="w-full bg-blue-200 rounded-full h-2.5 mt-2 overflow-hidden">
            <div 
              className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-out" 
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        )}
      </div>

      {/* --- HEADERS (Hidden on Mobile) --- */}
      <div className="hidden md:grid grid-cols-3 gap-4 px-4 pb-1">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">
            Ingredient
        </div>
        <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-2">
            Woolworths
        </div>
        <div className="text-xs font-bold text-red-600 uppercase tracking-wider flex items-center gap-2">
            Coles
        </div>
      </div>

      {/* List Area */}
      <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
        {(ingredients || []).map((ing) => (
          <div 
            key={ing.id} 
            className="grid grid-cols-2 md:grid-cols-3 gap-3 p-3 md:p-4 border rounded-lg items-center bg-white shadow-sm"
          >
            {/* Ingredient Info - Full width on mobile (col-span-2), 1 col on desktop */}
            <div className="col-span-2 md:col-span-1 mb-1 md:mb-0">
              <h4 className="font-semibold text-gray-800 line-clamp-2 text-sm md:text-base">{ing.name}</h4>
              <p className="text-xs text-gray-500">{ing.amount}</p>
            </div>
            
            {/* Woolworths Link - 1 col everywhere */}
            <div className="col-span-1">
              {/* Mobile Label */}
              <div className="md:hidden text-[10px] font-bold text-emerald-600 mb-1">WOOLWORTHS</div>
              <ProductSlot
                product={ing.woolworths_product}
                status={ing.ww_status} 
                store="woolworths"
                onClick={() => handleOpenSearch(ing.id, 'woolworths')}
                onIgnore={() => handleIgnore(ing.id, 'woolworths')}
              />
            </div>
            
            {/* Coles Link - 1 col everywhere */}
            <div className="col-span-1">
              {/* Mobile Label */}
              <div className="md:hidden text-[10px] font-bold text-red-600 mb-1">COLES</div>
              <ProductSlot
                product={ing.coles_product}
                status={ing.coles_status}
                store="coles"
                onClick={() => handleOpenSearch(ing.id, 'coles')}
                onIgnore={() => handleIgnore(ing.id, 'coles')}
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

// --- ProductSlot Component (Updated for better text fitting) ---
const ProductSlot = ({ product, status, store, onClick, onIgnore }: {
  product: SearchResult | null;
  status: LinkStatus;
  store: 'woolworths' | 'coles';
  onClick: () => void;
  onIgnore: () => void;
}) => {
  
  if (status === 'searching') {
    return (
      <div className="flex items-center justify-center gap-1 w-full p-2 h-[50px] md:h-[60px] bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg text-gray-500">
        <Loader2 size={14} className="animate-spin text-blue-500" />
        <span className="text-[10px] md:text-xs font-semibold animate-pulse">Searching...</span>
      </div>
    );
  }

  if (status === 'skipped') {
    return (
      <div className="flex items-center justify-between w-full p-2 h-[50px] md:h-[60px] bg-gray-100 border border-gray-200 rounded-lg">
         <div className="flex items-center gap-1.5 text-gray-400">
            <Ban size={14} />
            <span className="text-[10px] font-medium italic">Ignored</span>
         </div>
         <button onClick={onClick} className="text-[10px] text-blue-600 hover:underline px-1">
            Link
         </button>
      </div>
    )
  }
  
if (status === 'found' && product) {
    return (
      <div 
        className="flex items-center gap-2 p-2 h-[50px] md:h-[60px] bg-green-50 border border-green-200 rounded-lg cursor-pointer hover:bg-green-100 transition-colors group relative"
        onClick={onClick}
      >
        {/* IMAGE FIX: Safe Render */}
<div className="flex-shrink-0 w-8 h-8 md:w-10 md:h-10 relative bg-white rounded flex items-center justify-center overflow-hidden">
     {product.image_url ? (
         <Image 
            src={product.image_url} 
            alt={product.product_name} 
            fill 
            className="object-contain p-0.5" 
         />
     ) : (
         // Shows a nice icon instead of a broken image
         <ImageIcon size={16} className="text-gray-300" />
     )}
</div>

        <div className="flex-1 min-w-0">
          <p className="text-[10px] md:text-xs font-semibold text-green-800 truncate">
            {product.product_name || "Unknown Product"}
          </p>
          {/* Handle Price 0 or missing */}
          <p className="text-[10px] md:text-xs text-gray-500">
             {product.price && product.price > 0 ? `$${product.price.toFixed(2)}` : '-'}
          </p>
        </div>
        
        <button 
            onClick={(e) => { e.stopPropagation(); onIgnore(); }}
            className="p-1 rounded-full bg-white/50 hover:bg-white text-gray-400 hover:text-red-500 flex-shrink-0"
            title="Ignore / Remove Product"
        >
            <Ban size={14} />
        </button>
      </div>
    );
  }

  
  // Not Found / Idle State
  return (
    <div className="flex gap-1 w-full h-[50px] md:h-[60px]">
        <button
            onClick={onClick}
            className="flex-1 flex flex-col items-center justify-center p-1 bg-white border-2 border-dashed border-orange-300 rounded-lg text-orange-600 hover:bg-orange-50 transition-colors"
        >
            <AlertTriangle size={14} className="mb-0.5" />
            <span className="text-[10px] font-bold leading-tight text-center">Link Manual</span>
        </button>
        <button 
            onClick={onIgnore}
            className="w-8 flex items-center justify-center bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg text-gray-400 hover:text-gray-600"
            title="Ignore this product"
        >
            <Ban size={14} />
        </button>
    </div>
  );
};