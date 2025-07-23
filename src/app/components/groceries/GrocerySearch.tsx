"use client";

import React, {
  useState,
  useEffect,
  useRef,
  KeyboardEvent,
  MouseEvent,
} from "react";
import Image from "next/image";
import { debounce } from "lodash";
import { Check } from "lucide-react";

import { API_URL } from '@/lib/config';

export type SearchResult = {
  id: string; // Changed from number to string
  product_name: string;
  image_url: string;
  sap_department: string; // This is fetched by the updated API
  price: number | null; // Allow null if price can be null
  brand?: string; // Optional: if you want to use/display it
  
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
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [highlightedSug, setHighlightedSug] = useState(-1);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchResults = async (q: string, categoryIdToFilter?: number | null) => {    if (!q) {
      setResults([]);
      setSuggestions([]);
      onResults?.([]);
      return;
    }
    setLoading(true);

     try {
         // build URL: omit `store` for "all"
         let url = `${API_URL}/search_groceries?query=${encodeURIComponent(q)}`; //
         if (mode !== "all") { //
           url += `&store=${mode}`; //
         }
         if (categoryIdToFilter) { // New part
           url += `&category_db_id=${categoryIdToFilter}`;
         }
         const response = await fetch(url, { credentials: "include" });
         const data = await response.json();
      const fetchedResults = data.results || [];
      const fetchedSuggestions = data.suggestions || [];

      setResults(fetchedResults);
      setSuggestions(fetchedSuggestions);
      onResults?.(fetchedResults);
      setIsOpen(true);
      setHighlighted(-1);
    } catch (error) {
      console.error("Search error", error);
      setResults([]);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const debounced = useRef(debounce(fetchResults, 300)).current;

  useEffect(() => {
    debounced(query);
    return () => debounced.cancel();
  }, [query, mode, categoryId]);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      setHighlightedSug(h => Math.min(h + 1, suggestions.length - 1));
    }
    if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      setHighlightedSug(h => Math.max(h - 1, -1));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedSug >= 0) {
        const sug = suggestions[highlightedSug];
        setQuery(sug);
        fetchResults(sug);
        setIsOpen(false);
      } else if (results[highlighted]) {
        selectItem(results[highlighted]);
      }
    }
    if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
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
          <div className="bg-gray-200 w-10 h-10 rounded" />
          <div className="flex-1 space-y-1">
            <div className="h-3 bg-gray-200 rounded w-3/4" />
            <div className="h-3 bg-gray-200 rounded w-1/2" />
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
        className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-activedescendant={
          isOpen
            ? highlighted === -1
              ? "opt-show-all"
              : `opt-${results[highlighted]?.id}`
            : undefined
        }
      />

      {loading && <LoadingSkeleton />}


{isOpen && suggestions.length > 0 && (
  <div className="suggestions p-2 bg-white border shadow-sm">
    {suggestions.map((sug, idx) => (
            <button
            key={sug}
            className={`px-2 py-1 m-1 rounded ${
              idx === highlightedSug ? "bg-blue-200" : "bg-gray-100"
            }`}
            onMouseEnter={() => setHighlightedSug(idx)}
            onClick={() => {
              console.log("[GrocerySearch] Suggestion clicked:", sug); // DEBUG
              if (onShowAll) {
                console.log("[GrocerySearch] Calling onShowAll with query:", sug); // DEBUG
                onShowAll(sug, results); // `results` is GrocerySearch's internal state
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

      {isOpen && results.length > 0 && (
        <ul
          id="groceries-listbox"
          role="listbox"
          className="absolute top-full left-0 right-0 bg-white shadow-lg max-h-[400px] overflow-y-auto z-10 mt-1"
        >
          <li
            id="opt-show-all"
            role="option"
            aria-selected={highlighted === -1}
            className={`p-2 flex justify-between items-center cursor-pointer hover:bg-gray-100 ${
              highlighted === -1 ? "bg-gray-100" : ""
            } border-b`}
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
              className={`p-2 flex gap-2 items-center cursor-pointer hover:bg-gray-100 ${
                highlighted === idx ? "bg-gray-100" : ""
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
                  className="rounded"
                />
              )}
              <div className="flex-1">
                <p className="font-medium line-clamp-2">{item.product_name}</p>
                <p className="text-sm text-gray-500">{item.sap_department}</p>
              </div>
              <p className="font-semibold text-green-600">
                {item.price != null ? `$${item.price.toFixed(2)}` : "N/A"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
