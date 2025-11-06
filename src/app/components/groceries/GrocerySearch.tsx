// src/app/components/groceries/GrocerySearch.tsx
"use client";

import React, { useState, useEffect, useCallback, useRef, KeyboardEvent } from "react";
import Image from "next/image";
import { Check, Tag } from "lucide-react";
import { API_URL } from '@/lib/config';
import useSupabaseSession from "@/lib/useSupabaseSession";

export type SearchResult = {
  id: string;
  db_id: number;
  product_name: string;
  image_url: string;
  category_path: string;
  price: number | null;
  brand?: string;
};

export type SearchSuggestion = { 
  id: number; 
  name: string; 
  product_count: number;
  type: 'category' | 'brand';
};

type Props = {
  query: string;
  onQueryChange: (newQuery: string) => void;
  mode: "woolworths" | "coles" | "all";
  onSelect?: (item: SearchResult) => void;
  onShowAll?: (query: string) => void;
  onCategorySelect?: (suggestion: SearchSuggestion) => void;
  theme: 'light' | 'dark';
};

export default function GrocerySearch({
  query,
  onQueryChange,
  mode,
  onSelect,
  onShowAll,
  onCategorySelect,
  theme,
}: Props) {
  const { session } = useSupabaseSession();
  const [results, setResults] = useState<SearchResult[]>([]);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [previouslyPurchased, setPreviouslyPurchased] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const enterPressed = useRef(false);

  const fetchResults = useCallback(async (q: string, signal: AbortSignal) => {
    setLoading(true);
    setIsOpen(true);
    try {
      const params = new URLSearchParams({ query: q, store: mode });
      
      // ⭐️ --- THIS IS THE FIX --- ⭐️
      // Tell the backend we ONLY want fast suggestions, not the full vector search.
      params.set('search_type', 'suggestions');
      
      const url = `${API_URL}/search_groceries?${params.toString()}`;
      console.log('Fetching SUGGESTIONS from URL:', url); // <-- Updated log
      
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;
      
      const response = await fetch(url, { headers, signal });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      
      const data = await response.json();
      setResults(data.results || []); // This will now be empty, which is fine
      setSuggestions(data.suggestions || []);
      setPreviouslyPurchased(data.previouslyPurchased || []);

    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Search fetch aborted');
        return;
      }
      console.error("Search error", error);
      setResults([]);
      setSuggestions([]);
      setPreviouslyPurchased([]);
      setIsOpen(false);
    } finally {
      setLoading(false);
    }
  }, [mode, session]); 

  // ... (rest of the file is unchanged) ...

  useEffect(() => {
    enterPressed.current = false;
    if (query.trim().length < 2) {
      setIsOpen(false);
      return;
    }
    const controller = new AbortController();
    const signal = controller.signal;
    const timerId = setTimeout(() => {
      if (!enterPressed.current) {
        fetchResults(query, signal);
      }
    }, 500);
    return () => {
      clearTimeout(timerId);
      controller.abort();
    };
  }, [query, fetchResults]);
  
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (query.trim().length > 0) {
        enterPressed.current = true;
        onShowAll?.(query);
        setIsOpen(false);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const selectItem = (item: SearchResult) => {
    onSelect?.(item);
    setIsOpen(false);
  };

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    if (suggestion.type === 'category') {
      onCategorySelect?.(suggestion);
    } else {
      onShowAll?.(suggestion.name);
    }
    setIsOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <input
        type="text"
        placeholder="Search groceries..."
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={handleKeyDown}
        className={`w-full px-4 py-3 rounded-lg focus:outline-none ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'}`}
      />
      {isOpen && (
        <div className={`absolute w-full shadow-lg max-h-[450px] overflow-y-auto z-[999] mt-1 rounded-md border ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
      {loading ? (
                  <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
                ) : (
                  (previouslyPurchased.length > 0 || suggestions.length > 0) ? (
                    <ul role="listbox">
                      
                      {/* --- Previously Purchased --- */}
                      {previouslyPurchased.length > 0 && (
                        <div className={`border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                          <li className="px-3 pt-2 pb-1 text-xs font-semibold text-gray-500 dark:text-gray-400">PREVIOUSLY PURCHASED</li>
                          {previouslyPurchased.map((item) => (
                            <li key={item.db_id} className={`p-2 flex gap-2 items-center cursor-pointer ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`} onClick={() => selectItem(item)}>
                              {item.image_url && <Image src={item.image_url} alt={item.product_name} width={40} height={40} className="rounded bg-white object-contain" />}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium line-clamp-2 text-sm">{item.product_name}</p>
                              </div>
                              <p className="font-semibold text-green-500 text-sm">{item.price != null ? `$${item.price.toFixed(2)}` : ""}</p>
                            </li>
                          ))}
                        </div>
                      )}

                      {/* --- Keyword Suggestions (Categories & Brands) --- */}
                      {suggestions.length > 0 && (
                        <div className={`border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                          <li className="px-3 pt-2 pb-1 text-xs font-semibold text-gray-500 dark:text-gray-400">SUGGESTIONS</li>
                        {suggestions.map((suggestion, index) => (
                          <li
                            key={`${suggestion.type}-${suggestion.id}-${index}`}
                            className={`px-3 py-2 text-sm cursor-pointer flex items-center justify-between ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                            onClick={() => handleSuggestionClick(suggestion)}
                          >
                            <div className="flex items-center gap-2">
                              {suggestion.type === 'brand' && (
                                <Tag className="w-4 h-4 text-gray-500" />
                              )}
                              <span>{suggestion.name}</span>
                            </div>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {suggestion.product_count}
                            </span>
                          </li>
                        ))}
                        </div>
                      )}
                  
                  {/* --- Show All --- */}
                  <li className={`p-2 flex justify-between items-center cursor-pointer ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`} 
                      onClick={() => { 
                        onShowAll?.(query); 
                        setIsOpen(false);
                      }}>
                    <span className="text-sm">Display all “{query}” products</span><Check size={16} />
                  </li>
                  
              </ul>
            ) : (
              <div className="p-4 text-center text-sm text-gray-500">No results found for "{query}"</div>
            )
          )}
        </div>
      )}
    </div>
  );
}