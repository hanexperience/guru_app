// components/GrocerySearch.tsx
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import Image from 'next/image';
import { debounce } from 'lodash';
import { Check } from 'lucide-react';

export type SearchResult = {
  id: number;
  product_name: string;
  image_url: string;
  sap_department: string;
  price: number;
};

type Props = {
  mode: 'woolworths' | 'coles';
  /** Called on every result update */
  onResults?: (results: SearchResult[]) => void;
  /** Called when the user clicks a specific item */
  onSelect?: (item: SearchResult) => void;
  onShowAll?: (query: string, allResults: SearchResult[]) => void;
};

export default function GrocerySearch({ mode, onResults, onSelect, onShowAll }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchResults = async (q: string) => {
    if (!q) {
      setResults([]);
      onResults && onResults([]);
      return;
    }
    setLoading(true);
    const table = mode === 'woolworths' ? 'woolworths_products' : 'coles_products';
    const { data, error } = await supabase
      .from<SearchResult>(table)
      .select('id, product_name, image_url, sap_department, price')
      .or(`product_name.ilike.%${q}%,sap_department.ilike.%${q}%`);
    setLoading(false);
    if (error) {
      console.error('Search error', error);
      setResults([]);
      onResults && onResults([]);
      return;
    }
    setResults(data || []);
    onResults && onResults(data || []);
  };

  const debouncedFetch = useRef(debounce(fetchResults, 300)).current;

  useEffect(() => {
    debouncedFetch(query);
  }, [query, mode, debouncedFetch]);

  const handleSelect = (item: SearchResult) => {
    onSelect && onSelect(item);
    // clear input and results to close the dropdown
    setQuery('');
    setResults([]);
  };

  return (
    <div className="relative">
      <input
        type="text"
        placeholder="Search groceries..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full px-4 py-2 rounded-lg border"
      />
      {loading && (
        <div className="absolute top-full mt-2 bg-white p-2 rounded shadow">
          Loading...
        </div>
      )}
      {results.length > 0 && (
        <div className="absolute top-full left-0 right-0 bg-white shadow-lg max-h-60 overflow-y-auto z-10">
          
         <div
           key="show-all"
           className="p-2 flex items-center justify-between hover:bg-gray-100 cursor-pointer border-b"
           onClick={() => {
             onShowAll && onShowAll(query, results);
             setQuery('');
             setResults([]);
           }}
         >
           <span>Display all “{query}” products</span>
           <Check size={16} />
         </div>
          {results.map(item => (
            <div
              key={item.id}
              className="p-2 flex gap-2 items-center hover:bg-gray-100 cursor-pointer"
              onClick={() => handleSelect(item)}
            >
              {item.image_url && (
                <Image
                  src={item.image_url}
                  alt={item.product_name}
                  width={40}
                  height={40}
                />
              )}
              <div>
                <p>{item.product_name}</p>
                <p className="text-sm text-gray-500">{item.sap_department}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
