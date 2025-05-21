"use client";

import React, {
  useState,
  useEffect,
  useRef,
  KeyboardEvent,
  MouseEvent,
} from "react";
import { supabase } from "@/lib/supabaseClient";
import Image from "next/image";
import { debounce } from "lodash";
import { Check } from "lucide-react";

export type SearchResult = {
  id: number;
  product_name: string;
  image_url: string;
  sap_department: string;
  price: number;
};

type Props = {
  mode: "woolworths" | "coles";
  onResults?: (results: SearchResult[]) => void;
  onSelect?: (item: SearchResult) => void;
  onShowAll?: (query: string, allResults: SearchResult[]) => void;
};

export default function GrocerySearch({
  mode,
  onResults,
  onSelect,
  onShowAll,
}: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 1) Fetch from Supabase (debounced)
  const fetchResults = async (q: string) => {
    if (!q) {
      setResults([]);
      onResults?.([]);
      return;
    }
    setLoading(true);

    const table =
      mode === "woolworths" ? "woolworths_products" : "coles_products";

    // Simple ilike search; you could swap to .textSearch(...) or pg_trgm
    const { data, error } = await supabase
      .from<SearchResult>(table)
      .select("id,product_name,image_url,sap_department,price")
      .or(`product_name.ilike.%${q}%,sap_department.ilike.%${q}%`)
      .limit(50); // cap results

    setLoading(false);

    if (error) {
      console.error("Search error", error);
      setResults([]);
      onResults?.([]);
      return;
    }
    setResults(data || []);
    onResults?.(data || []);
    setIsOpen(true);
    setHighlighted(-1);
  };

  const debounced = useRef(debounce(fetchResults, 300)).current;

  useEffect(() => {
    debounced(query);
    // close on mode change
    return () => debounced.cancel();
  }, [query, mode]);

  // 2) Keyboard nav
  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "ArrowDown") {
            e.preventDefault();
            // clamp so h ∈ [-1 .. results.length-1]
            setHighlighted((h) => Math.min(h + 1, results.length - 1));
          }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, -1));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (highlighted === -1) {
        // “Show all”
        if (results.length > 1) {
          onShowAll?.(query, results);
          setQuery("");
          setIsOpen(false);
        }
      } else if (results[highlighted]) {
        selectItem(results[highlighted]);
      }
    }
    if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  // 3) Click outside to close
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(e.target as Node)
      ) {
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
    setIsOpen(false);
  };

  // 4) A brief skeleton
  const LoadingSkeleton = () => (
    <ul className="space-y-2 p-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <li
          key={i}
          className="animate-pulse flex items-center space-x-2"
        >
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
    <div ref={rootRef} className="relative" role="combobox" aria-expanded={isOpen}>
      <input
        ref={inputRef}
        type="text"
        placeholder="Search groceries..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-controls="groceries-listbox"
        aria-activedescendant={
          isOpen
            ? highlighted === -1
              ? "opt-show-all"
              : `opt-${results[highlighted]?.id}`
            : undefined
        }
      />

      {loading && <LoadingSkeleton />}

      {isOpen && results.length > 0 && (
        <ul
          id="groceries-listbox"
          role="listbox"
          className="absolute top-full left-0 right-0 bg-white shadow-lg max-h-[400px] sm:max-h-[600px] overflow-y-auto z-10 mask-image-[linear-gradient(to_bottom,black_75%,transparent)]"
        >
          {/* Show All */}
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
                <p className="font-medium line-clamp-2">
                  {item.product_name}
                </p>
                <p className="text-sm text-gray-500">
                  {item.sap_department}
                </p>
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
