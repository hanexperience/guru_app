"use client";
import React from "react";
import Image from 'next/image';
import { Filter, CheckSquare, XSquare, ChevronDown } from "lucide-react";
import GrocerySearch from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "./ShopProductsSection";

import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

// Define a new type for the combined view modes
export type AppViewMode = "predicted" | "shop" | "compare";

interface EnhancedControlsProps {
  // General State - Updated to AppViewMode
  viewMode: AppViewMode;
  setViewMode: (val: AppViewMode) => void;
  theme: "light" | "dark";

  // "My Lists" (Predicted) View Props
  filteredCategory: string;
  setFilteredCategory: (val: string) => void;
  predictedCategories?: string[];
  handleSelectAll: () => void;
  handleSelectNone: () => void;
  predictedVendorFilter: "all" | "woolworths" | "coles";
  setPredictedVendorFilter: (val: "all" | "woolworths" | "coles") => void;
  isPastOrdersView: boolean;

  // "Shop Online" View Props
  shopVendor: Vendor;
  setShopVendor: (v: Vendor) => void;
  departments: ApiCategory[];
  categories: ApiCategory[];
  subCategories: ApiCategory[];
  selectedDepartmentId: number | null;
  selectedCategoryId: number | null;
  selectedSubCategoryId: number | null;
  onShopCategoryChange: (level: number, id: number | null) => void;
  specialsSubFilter: string;
  onSpecialsSubFilterChange: (filter: string) => void;
  onSearchSubmit: (query: string) => void;
  pastOrderProductIds: Set<string>;
  loadingPastOrders: boolean;
  userId: string | null;
}

export default function EnhancedControls({
  // General - Renamed listView to viewMode
  viewMode, setViewMode, theme,
  // Predicted
  filteredCategory, setFilteredCategory, predictedCategories = [],
  handleSelectAll, handleSelectNone,
  predictedVendorFilter, setPredictedVendorFilter, isPastOrdersView,
  // Shop
  shopVendor, setShopVendor, departments, categories, subCategories,
  selectedDepartmentId, selectedCategoryId, selectedSubCategoryId,
  onShopCategoryChange, specialsSubFilter, onSpecialsSubFilterChange,
  onSearchSubmit, pastOrderProductIds, loadingPastOrders, userId
}: EnhancedControlsProps) {

  const isShowingSpecials = selectedDepartmentId === -1;
  const isDark = theme === 'dark';

  // Theme-aware classes - FIX: Removed 'overflow-hidden'
  const cardClasses = `bg-white rounded-xl shadow-md border ${
    isDark ? 'bg-gray-800 border-gray-600' : 'border-gray-200'
  }`;
  
  const headerClasses = `flex items-center justify-between p-4 border-b ${
    isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
  }`;

  const selectClasses = `p-2 border rounded-lg text-sm focus:ring-2 ${
    isDark 
      ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' 
      : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500'
  }`;

  return (
    <div className="mb-6">
      <div className={cardClasses}>
        
        {/* Mode Toggle + Primary Controls Row */}
        <div className={headerClasses}>
          
          {/* Mode Toggle */}
          <div className={`flex rounded-lg p-1 border ${
            isDark ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'
          }`}>
            <button
              onClick={() => setViewMode("predicted")} // Updated setListView to setViewMode
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                viewMode === "predicted" // Updated listView to viewMode
                  ? "bg-blue-500 text-white shadow-sm"
                  : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              Predictions
            </button>
            <button
              onClick={() => setViewMode("shop")} // Updated setListView to setViewMode
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                viewMode === "shop" // Updated listView to viewMode
                  ? "bg-emerald-500 text-white shadow-sm"
                  : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              Browse Store
            </button>
            {/* New Price Comparison Button */}
            <button
              onClick={() => setViewMode("compare")}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                viewMode === "compare"
                  ? "bg-purple-500 text-white shadow-sm"
                  : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              Price Comparison
            </button>
          </div>

          {/* Store Selection (conditional based on viewMode) */}
          <div className={`flex items-center rounded-lg border overflow-hidden ${
            isDark ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'
          }`}>
            <div className={`px-3 py-2 text-xs font-semibold border-r ${
              viewMode === "predicted" 
                ? isDark ? "bg-blue-900 text-blue-200 border-gray-500" : "bg-blue-50 text-blue-700 border-gray-200"
                : viewMode === "shop"
                ? isDark ? "bg-emerald-900 text-emerald-200 border-gray-500" : "bg-emerald-50 text-emerald-700 border-gray-200"
                : isDark ? "bg-purple-900 text-purple-200 border-gray-500" : "bg-purple-50 text-purple-700 border-gray-200" // For 'compare'
            }`}>
              {viewMode === "predicted" ? "Available At" : viewMode === "shop" ? "Shop At" : "Compare With"}
            </div>
            <div className="flex">
              {/* Conditional rendering for vendor filter based on viewMode */}
              {viewMode === "predicted" || viewMode === "compare" ? ( // Also show for compare view
                (["all", "woolworths", "coles"] as const).map(vendor => (
                  <button
                    key={vendor}
                    onClick={() => setPredictedVendorFilter(vendor)} // This filter will now also control 'compare' view's main filter
                    className={`flex items-center gap-2 px-3 py-2 text-sm border-r last:border-r-0 transition-all ${
                      isDark ? 'border-gray-500' : 'border-gray-200'
                    } ${
                      predictedVendorFilter === vendor
                        ? (viewMode === "predicted" ? "bg-blue-500" : "bg-purple-500") + " text-white" // Different color for compare
                        : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />}
                    {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={16} height={16} />}
                    {vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                  </button>
                ))
              ) : (
                (["woolworths", "coles"] as Vendor[]).map(vendor => (
                  <button
                    key={vendor}
                    onClick={() => setShopVendor(vendor)}
                    className={`flex items-center gap-2 px-4 py-2 text-sm border-r last:border-r-0 transition-all ${
                      isDark ? 'border-gray-500' : 'border-gray-200'
                    } ${
                      shopVendor === vendor
                        ? "bg-emerald-500 text-white"
                        : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />}
                    {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={16} height={16} />}
                    {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Actions (only for predictions, not for shop or compare) */}
          {viewMode === "predicted" && (
            <div className="flex gap-2">
              <button 
                onClick={handleSelectAll} 
                disabled={isPastOrdersView}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  !isPastOrdersView
                    ? "bg-blue-500 hover:bg-blue-600 text-white"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                <CheckSquare size={14} />
                All
              </button>
              <button 
                onClick={handleSelectNone}
                className="flex items-center gap-1 px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors"
              >
                <XSquare size={14} />
                None
              </button>
            </div>
          )}
        </div>

        {/* Secondary Controls Row (conditional based on viewMode) */}
        <div className="p-4">
          {viewMode === "predicted" ? (
            /* Category Filter for Predictions */
            <div className="flex items-center justify-center">
              <div className={`flex items-center rounded-lg border min-w-[280px] ${
                isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className={`flex items-center px-3 py-2 rounded-l-lg border-r ${
                  isDark 
                    ? 'bg-blue-900 text-blue-200 border-gray-600' 
                    : 'bg-blue-50 text-blue-700 border-gray-200'
                }`}>
                  <Filter size={16} className="text-blue-600 mr-1" />
                  <span className="text-sm font-medium">Category</span>
                </div>
                <div className="relative flex-1">
                  <select 
                    value={filteredCategory} 
                    onChange={e => setFilteredCategory(e.target.value)}
                    className={`appearance-none bg-transparent border-none px-3 py-2 text-sm font-medium w-full focus:outline-none ${
                      isDark ? 'text-white' : 'text-gray-700'
                    }`}
                  >
                    {predictedCategories.map(cat => (
                      <option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>
                        {cat === 'all' ? 'All Categories' : cat.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-blue-600" />
                </div>
              </div>
            </div>
          ) : viewMode === "shop" ? (
            /* Browse Controls */
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select 
                  value={selectedDepartmentId ?? ""} 
                  onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)}
                  className={selectClasses}
                >
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>

                {isShowingSpecials ? (
                  <select 
                    value={specialsSubFilter} 
                    onChange={e => onSpecialsSubFilterChange(e.target.value)}
                    className={selectClasses}
                  >
                    <option value="all_current_specials">All Specials</option>
                    <option value="on_my_past_orders" disabled={loadingPastOrders || !userId || pastOrderProductIds.size === 0}>
                      {loadingPastOrders ? "Loading..." : `My Past Orders (${pastOrderProductIds.size})`}
                    </option>
                  </select>
                ) : categories.length > 0 ? (
                  <select 
                    value={selectedCategoryId ?? ""} 
                    onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)}
                    className={selectClasses}
                  >
                    <option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                ) : null}

                {!isShowingSpecials && subCategories.length > 0 && (
                  <select 
                    value={selectedSubCategoryId ?? ""} 
                    onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)}
                    className={selectClasses}
                  >
                    <option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>
                    {subCategories.map(subCat => (
                      <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                    ))}
                  </select>
                )}
              </div>
              
              <GrocerySearch 
                mode={shopVendor} 
                onSelect={(item) => onSearchSubmit(item.product_name)} 
                onShowAll={onSearchSubmit} 
                theme={theme} 
              />
            </div>
          ) : (
            /* Controls for Price Comparison View (can be simple, or reuse existing filters) */
            // For now, we'll just show the category filter, similar to "predicted" view
            <div className="flex items-center justify-center">
              <div className={`flex items-center rounded-lg border min-w-[280px] ${
                isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className={`flex items-center px-3 py-2 rounded-l-lg border-r ${
                  isDark 
                    ? 'bg-purple-900 text-purple-200 border-gray-600' 
                    : 'bg-purple-50 text-purple-700 border-gray-200'
                }`}>
                  <Filter size={16} className="text-purple-600 mr-1" />
                  <span className="text-sm font-medium">Category</span>
                </div>
                <div className="relative flex-1">
                  <select 
                    value={filteredCategory} 
                    onChange={e => setFilteredCategory(e.target.value)}
                    className={`appearance-none bg-transparent border-none px-3 py-2 text-sm font-medium w-full focus:outline-none ${
                      isDark ? 'text-white' : 'text-gray-700'
                    }`}
                  >
                    {predictedCategories.map(cat => ( // Reuse predicted categories for now
                      <option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>
                        {cat === 'all' ? 'All Categories' : cat.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-purple-600" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}