"use client";
import React from "react";
import Image from 'next/image';
import Toggle from "./Toggle";
import { Filter, CheckSquare, XSquare, Layers, ChevronDown } from "lucide-react";

import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

interface EnhancedControlsProps {
  filteredCategory: string;
  setFilteredCategory: (val: string) => void;
  categories?: string[];
  handleSelectAll: () => void;
  handleSelectNone: () => void;
  listView: "predicted" | "shop";
  setListView: (val: "predicted" | "shop") => void;
  predictedVendorFilter: "all" | "woolworths" | "coles";
  setPredictedVendorFilter: (val: "all" | "woolworths" | "coles") => void;
}

export default function EnhancedControls({
  filteredCategory,
  setFilteredCategory,
  categories = [],
  handleSelectAll,
  handleSelectNone,
  listView,
  setListView,
  predictedVendorFilter,
  setPredictedVendorFilter,
}: EnhancedControlsProps) {

  const isPastOrdersView = filteredCategory === "All Past Orders";

  return (
    <div className="relative rounded-2xl overflow-hidden mb-6 shadow-lg">
      {/* Enhanced gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/90 via-white/85 to-teal-50/90 border border-emerald-100/50 backdrop-blur-lg dark:from-gray-800/90 dark:via-gray-700/85 dark:to-gray-800/90 dark:border-gray-600/30" />
      
      {/* Subtle pattern overlay */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-100/20 to-transparent transform rotate-45"></div>
      </div>
      
      {/* Content */}
      <div className="relative p-6">
        {/* Top row - Main controls */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-4">
          
          {/* Left section - View toggle and category filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {/* View Toggle */}
            <div className="flex items-center bg-white/90 rounded-xl p-2 border border-emerald-300/60 shadow-md">
              <Layers size={20} className="text-emerald-600 mr-4 ml-2" />
              <div className="bg-gray-100 rounded-lg p-1 flex">
                {[
                  { value: "predicted", label: "Predictions", icon: "🔮" },
                  { value: "shop", label: "Shop Online", icon: "🛒" },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setListView(option.value as "predicted" | "shop")}
                    className={`px-6 py-3 rounded-md text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                      listView === option.value
                        ? "bg-emerald-500 text-white shadow-md transform scale-105"
                        : "text-gray-600 hover:bg-white hover:text-emerald-700"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter - Only show in predicted view */}
            {listView === 'predicted' && (
              <div className="flex items-center bg-white/90 rounded-xl border border-emerald-300/60 shadow-md min-w-[200px]">
                <div className="flex items-center px-4 py-3 bg-emerald-50 rounded-l-xl border-r border-emerald-200">
                  <Filter size={18} className="text-emerald-600 mr-2" />
                  <span className="text-sm font-semibold text-emerald-700">Category</span>
                </div>
                <div className="relative flex-1">
                  <select
                    value={filteredCategory}
                    onChange={(e) => setFilteredCategory(e.target.value)}
                    className="appearance-none bg-transparent border-none text-gray-700 pl-4 pr-12 py-3 text-sm font-medium focus:outline-none focus:ring-0 cursor-pointer w-full"
                    aria-label="Filter by category"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat} className="bg-white">
                        {cat === 'all' ? 'All Categories' : cat.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={18} className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none text-emerald-600" />
                </div>
              </div>
            )}
          </div>
          
          {/* Right section - Action buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleSelectAll}
              disabled={listView !== "predicted" || isPastOrdersView}
              className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 shadow-sm ${
                (listView === "predicted" && !isPastOrdersView)
                  ? "bg-emerald-500 hover:bg-emerald-600 text-white hover:shadow-md transform hover:-translate-y-0.5"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-600 dark:text-gray-400"
              }`}
            >
              <CheckSquare size={16} className="mr-2" />
              Select All
            </button>
            
            <button
              onClick={handleSelectNone}
              disabled={listView !== "predicted"}
              className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 shadow-sm ${
                listView === "predicted"
                  ? "bg-red-500 hover:bg-red-600 text-white hover:shadow-md transform hover:-translate-y-0.5"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-600 dark:text-gray-400"
              }`}
            >
              <XSquare size={16} className="mr-2" />
              Select None
            </button>
          </div>
        </div>

        {/* Bottom row - Vendor filter (only in predicted view) */}
        {listView === 'predicted' && (
          <div className="border-t border-emerald-200/60 pt-4">
            <div className="flex items-center justify-center">
              <div className="flex items-center bg-white/90 rounded-2xl border border-emerald-300/60 shadow-md overflow-hidden">
                <div className="px-4 py-3 bg-emerald-50 border-r border-emerald-200">
                  <span className="text-sm font-semibold text-emerald-700">Store Filter:</span>
                </div>
                <div className="flex items-center">
                  {(["all", "woolworths", "coles"] as const).map((vendor, index) => (
                    <button
                      key={vendor}
                      onClick={() => setPredictedVendorFilter(vendor)}
                      className={`px-6 py-3 text-sm font-semibold transition-all duration-200 flex items-center gap-3 border-r last:border-r-0 border-emerald-100 ${
                        predictedVendorFilter === vendor 
                          ? "bg-emerald-500 text-white shadow-md" 
                          : "text-gray-700 hover:bg-emerald-50 hover:text-emerald-700"
                      }`}
                    >
                      {vendor === 'woolworths' && (
                        <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />
                      )}
                      {vendor === 'coles' && (
                        <Image src={ColesLogo} alt="Coles" width={20} height={20} />
                      )}
                      <span className="capitalize font-medium">
                        {vendor === 'all' ? 'All Stores' : vendor}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}