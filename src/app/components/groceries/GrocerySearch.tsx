"use client";

import React, {
  useState,
  useEffect,
  useRef,
  KeyboardEvent,
  MouseEvent,
  useCallback,
  useMemo,
} from "react";
import Image from "next/image";
import { debounce } from "lodash";
import { Check } from "lucide-react";

import { API_URL } from '@/lib/config';
import useSupabaseSession from "@/lib/useSupabaseSession";

export type SearchResult = {
  id: string;
  product_name: string;
  image_url: string;
  sap_department: string;
  price: number | null;
  brand?: string;
};

type Props = {
  mode: "woolworths" | "coles" | "all";
  onResults?: (results: SearchResult[]) => void;
  onSelect?:  (item:    SearchResult)   => void;
  onShowAll?: (query: string, allResults: SearchResult[]) => void;
  categoryId?: number | null;
  theme: 'light' | 'dark';
};

export default function GrocerySearch({
  mode,
  onResults,
  onSelect,
  onShowAll,
  categoryId,
  theme,
}: Props) {
  const { session } = useSupabaseSession();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [highlightedSug, setHighlightedSug] = useState(-1);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchResults = useCallback(async (q: string, categoryIdToFilter?: number | null) => {
    if (!q) {
      setResults([]);
      setSuggestions([]);
      onResults?.([]);
      setIsOpen(false); // Close dropdown if query is cleared
      return;
    }
    setLoading(true);
    setIsOpen(true); // Open the dropdown immediately to show the loader

    try {
      const params = new URLSearchParams();
      params.append('query', q);

      if (mode !== "all") {
        params.append('store', mode);
      }
      if (categoryIdToFilter) {
        params.append('category_db_id', categoryIdToFilter.toString());
      }

      const url = `${API_URL}/search_groceries?${params.toString()}`;

      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      } else {
        console.warn("Search fetch initiated without an access token.");
      }

      const response = await fetch(url, { headers });
      
      if (!response.ok) {
        throw new Error(`Request failed with status: ${response.status}`);
      }
      
      const data = await response.json();
      const fetchedResults = data.results || [];
      const fetchedSuggestions = data.suggestions || [];

      setResults(fetchedResults);
      setSuggestions(fetchedSuggestions);
      onResults?.(fetchedResults);
      setHighlighted(-1);
    } catch (error) {
      console.error("Search error", error);
      setResults([]);
      setSuggestions([]);
      setIsOpen(false); // Close dropdown on error
    } finally {
      setLoading(false);
    }
  }, [session, mode, onResults]);
  
  // FIX: The debounced function is now created with `useMemo` and depends on our stable `fetchResults` function.
  const debouncedFetch = useMemo(() => debounce(fetchResults, 300), [fetchResults]);

  useEffect(() => {
    debouncedFetch(query, categoryId);
    return () => debouncedFetch.cancel();
  }, [query, categoryId, debouncedFetch]);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted(h => Math.min(h + 1, results.length)); // Allow highlighting "Show All"
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted(h => Math.max(h - 1, -1));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (highlighted === -1) {
        // User has "Display all" highlighted or just hit enter on the query
        onShowAll?.(query, results);
        setQuery("");
        setIsOpen(false);
      } else if (results[highlighted]) {
        // User selected a specific item
        selectItem(results[highlighted]);
      }
    }
    if (e.key === "Escape") {
      setIsOpen(false);
    }
  };


  useEffect(() => {
    const onClick = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("touchstart", onClick);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("touchstart", onClick);
    }
  }, []);

  const selectItem = (item: SearchResult) => {
    onSelect?.(item);
    setQuery("");
    setResults([]);
    setSuggestions([]);
    setIsOpen(false);
  };

  const LoadingSkeleton = () => (
    <ul className="space-y-2 p-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <li key={i} className="animate-pulse flex items-center space-x-2">
          <div className={`rounded ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'} w-10 h-10`} />
          <div className="flex-1 space-y-1">
            <div className={`h-3 rounded w-3/4 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`} />
            <div className={`h-3 rounded w-1/2 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`} />
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <div
      ref={rootRef}
      className="relative"
      role="combobox"
      aria-expanded={isOpen}
      aria-controls="groceries-listbox"
    >
      <input
        ref={inputRef}
        type="text"
        placeholder="Search groceries..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        className={`w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white focus:ring-blue-500' : 'bg-white border-gray-300 text-gray-900 focus:ring-blue-500'}`}
        aria-activedescendant={
          isOpen
            ? highlighted === -1
              ? "opt-show-all"
              : `opt-${results[highlighted]?.id}`
            : undefined
        }
      />

      {isOpen && (
        <div className={`absolute top-full left-0 right-0 shadow-lg max-h-[450px] overflow-y-auto z-10 mt-1 rounded-md border ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          {loading ? (
            <LoadingSkeleton />
          ) : (
            <>
              {suggestions.length > 0 && (
                <div className={`suggestions p-2 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                  {suggestions.map((sug, idx) => (
                          <button
                          key={sug}
                          className={`px-2 py-1 m-1 rounded text-sm ${
                            idx === highlightedSug 
                              ? (theme === 'dark' ? 'bg-blue-600 text-white' : 'bg-blue-200 text-blue-800') 
                              : (theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-700')
                          }`}
                          onMouseEnter={() => setHighlightedSug(idx)}
                          onClick={() => {
                            if (onShowAll) {
                              onShowAll(sug, results);
                            }
                            setQuery(sug); 
                            setIsOpen(false);
                          }}
                        >
                          {sug}
                        </button>
                  ))}
                </div>
              )}

              {results.length > 0 ? (
                <ul id="groceries-listbox" role="listbox">
                  <li
                    id="opt-show-all"
                    role="option"
                    aria-selected={highlighted === -1}
                    className={`p-2 flex justify-between items-center cursor-pointer ${
                      highlighted === -1 
                        ? (theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100') 
                        : (theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100')
                    } border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}
                    onMouseEnter={() => setHighlighted(-1)}
                    onClick={() => {
                      onShowAll?.(query, results);
                      setQuery("");
                      setIsOpen(false);
                    }}
                  >
                    <span>Display all “{query}” products</span>
                    <Check size={16} />
                  </li>

                  {results.map((item, idx) => (
                    <li
                      key={item.id}
                      id={`opt-${item.id}`}
                      role="option"
                      aria-selected={highlighted === idx}
                      className={`p-2 flex gap-2 items-center cursor-pointer ${
                        highlighted === idx 
                          ? (theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100') 
                          : (theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100')
                      }`}
                      onMouseEnter={() => setHighlighted(idx)}
                      onClick={() => selectItem(item)}
                    >
                      {item.image_url && (
                        <Image
                          src={item.image_url}
                          alt=""
                          width={40}
                          height={40}
                          className="rounded bg-white"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium line-clamp-2">{item.product_name}</p>
                        <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{item.sap_department}</p>
                      </div>
                      <p className="font-semibold text-green-500">
                        {item.price != null ? `$${item.price.toFixed(2)}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                 !loading && <div className="p-4 text-center text-sm text-gray-500">No results found for "{query}"</div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}