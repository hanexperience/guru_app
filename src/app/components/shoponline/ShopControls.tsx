"use client";

import React from "react";
import { Filter, Layers } from "lucide-react";

export type Vendor = "woolworths" | "coles" | "all";

interface ShopControlsProps {
  vendor: Vendor;
  setVendor: (v: Vendor) => void;
  filteredCategory: string;
  setFilteredCategory: (c: string) => void;
  categories: string[];
}

export default function ShopControls({
  vendor,
  setVendor,
  filteredCategory,
  setFilteredCategory,
  categories,
}: ShopControlsProps) {
  return (
    <div className="relative rounded-xl overflow-hidden mb-6">
      {/* Glass background */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-white/80 to-white/50 border border-gray-200/30 backdrop-blur-md"
        style={{ boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}
      />
      <div className="relative p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Category filter (unchanged) */}
        <div className="flex items-center space-x-2">
          <Filter size={18} className="text-blue-600" />
          <div className="relative">
            <select
              value={filteredCategory}
              onChange={e => setFilteredCategory(e.target.value)}
              className="appearance-none bg-white/70 border border-gray-200 text-gray-800 pl-3 pr-8 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all hover:bg-white"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg width="12" height="6" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M1 1L6 5L11 1"
                  stroke="#6B7280"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Vendor toggle as a two-button group */}
        
        <div className="flex rounded-lg overflow-hidden border border-gray-200">
          <button
            onClick={() => setVendor("woolworths")}
            className={`px-4 py-2 font-medium transition ${
              vendor === "woolworths"
                ? "bg-green-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            Woolworths
          </button>
          <button
            onClick={() => setVendor("coles")}
            className={`px-4 py-2 font-medium transition ${
              vendor === "coles"
                ? "bg-red-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            Coles
          </button>
          <button
            onClick={() => setVendor("all")}
            className={`px-4 py-2 font-medium transition ${
              vendor === "all"
                ? "bg-gray-800 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            All
          </button>
        </div>
      </div>
    </div>
  );
}
