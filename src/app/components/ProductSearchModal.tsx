// /app/components/ProductSearchModal.tsx (FIXED)

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, Search } from 'lucide-react';
import Image from 'next/image'; 
// --- REMOVE GrocerySearch imports ---
// import GrocerySearch, { SearchResult, SearchSuggestion } from '@/app/components/groceries/GrocerySearch';
import { SearchResult } from '@/app/components/groceries/GrocerySearch'; // <-- Keep SearchResult
import { API_URL } from '@/lib/config';
import { Session } from '@supabase/supabase-js';

// Define the shape of a full product, which matches SearchResult for simplicity
type ShopProduct = SearchResult;

interface ProductSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductSelect: (product: ShopProduct) => void;
  store: 'woolworths' | 'coles';
  ingredientName: string; // This will now be the *cleaned* name
  theme: 'light' | 'dark';
  session: Session | null;
}

export default function ProductSearchModal({ isOpen, onClose, onProductSelect, store, ingredientName, theme, session }: ProductSearchModalProps) {
  // Use the cleaned ingredientName as the default search query
  const [searchQuery, setSearchQuery] = useState(ingredientName);
  const [submittedQuery, setSubmittedQuery] = useState(ingredientName);
  
  const [searchResults, setSearchResults] = useState<ShopProduct[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // When the modal opens, reset the search query to the ingredient name
  useEffect(() => {
    if (isOpen) {
      setSearchQuery(ingredientName);
      setSubmittedQuery(ingredientName);
    }
  }, [isOpen, ingredientName]);
useEffect(() => {
        if (!isOpen) return;
        
        // FIX 1: Guard clause - Don't search if empty!
        if (!submittedQuery || !submittedQuery.trim()) {
          setSearchResults([]);
          return; 
        }

        const fetchFullResults = async () => {
          setIsLoading(true);
          setError(null);
          
          if (!session) {
            setError("Please log in to search.");
            setIsLoading(false);
            return;
          }
          
          try {
            // FIX 2: Ensure limit is a number, not a string '20'
            const { data, error } = await supabase.functions.invoke('find-groceries', {
                body: { 
                    query: submittedQuery, 
                    store: store, 
                    limit: 20, // Changed from '20' to 20
                    search_type: 'best_match' 
                }
            });
    
            if (error) throw new Error(error.message);

        // The Edge Function returns the data directly
        const validResults = (data.results || []).filter((p: any) => p.price && p.price > 0);
        setSearchResults(validResults);

      } catch (err: any) {
        console.error("Search Error:", err);
        setError("Failed to load products. Please try again.");
        setSearchResults([]);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchFullResults();

  }, [isOpen, submittedQuery, store, session]);

  // Handle when user hits "Enter" in the search bar
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(searchQuery);
  };
  
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 border-b flex justify-between items-center flex-shrink-0">
              <h3 className="text-lg font-bold text-gray-800">
                Find Product for: <span className="text-blue-600">{ingredientName}</span>
              </h3>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100"><X size={20} /></button>
            </div>

            {/* --- NEW SEARCH BAR --- */}
            <form onSubmit={handleSearchSubmit} className="p-4 border-b flex-shrink-0">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for a product..."
                  className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'
                  }`}
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Search size={20} />
                </button>
              </div>
            </form>
            {/* --- END NEW SEARCH BAR --- */}
            
            {/* Results */}
            <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
              {isLoading ? (
                <div className="flex justify-center items-center h-full">
                  <Loader2 size={32} className="animate-spin text-blue-600" />
                </div>
              ) : error ? (
                <div className="text-center text-red-500">{error}</div>
              ) : searchResults.length === 0 ? (
                <div className="text-center text-gray-500">
                  <Search size={48} className="mx-auto mb-4" />
                  No products found for "{submittedQuery}".
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {searchResults.map((product) => (
                    <motion.div
                      key={product.db_id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="cursor-pointer"
                      onClick={() => onProductSelect(product)}
                    >
                      <div className="bg-white rounded-lg shadow border border-gray-200 p-3 h-full flex flex-col hover:shadow-md hover:border-blue-500 transition-all">
                        <div className="relative w-full h-32">
                          <Image 
                            src={product.image_url} 
                            alt={product.product_name} 
                            fill
                            className="mx-auto object-contain" 
                            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          />
                        </div>
                        <p className="text-sm font-semibold mt-2 line-clamp-2 h-10">{product.product_name}</p>
                        <p className="text-lg font-bold text-green-600 mt-auto">${product.price?.toFixed(2)}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}