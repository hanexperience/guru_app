"use client";
import React from "react";
import Image from 'next/image';
import { Filter, CheckSquare, XSquare, Layers, ChevronDown } from "lucide-react";
import GrocerySearch from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "./ShopProductsSection";

import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

interface EnhancedControlsProps {
  // General State
  listView: "predicted" | "shop";
  setListView: (val: "predicted" | "shop") => void;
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
  // General
  listView, setListView, theme,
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

  const commonSelectClasses = `w-full p-2 border rounded text-sm ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500 focus:border-emerald-500'}`;
  const isShowingSpecials = selectedDepartmentId === -1;

  return (
    <div className="relative rounded-2xl overflow-hidden mb-6 shadow-lg">
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/90 via-white/85 to-teal-50/90 border border-emerald-100/50 backdrop-blur-lg dark:from-gray-800/90 dark:via-gray-700/85 dark:to-gray-800/90 dark:border-gray-600/30" />
      
      <div className="relative p-6 flex flex-col gap-4">
        {/* --- TOP ROW: VIEW TOGGLE, PRIMARY FILTERS, AND ACTIONS --- */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          
          {/* Left section - View toggle */}
          <div className="flex items-center bg-white/90 rounded-xl p-2 border border-emerald-300/60 shadow-md">
            <div className="bg-gray-100 rounded-lg p-1 flex">
              {[ { value: "predicted", label: "Predictions" }, { value: "shop", label: "Shop Online" } ].map(option => (
                <button key={option.value} onClick={() => setListView(option.value as any)}
                  className={`px-6 py-3 rounded-md text-sm font-semibold transition-all duration-200 ${ listView === option.value ? "bg-emerald-500 text-white shadow-md transform scale-105" : "text-gray-600 hover:bg-white"}`}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Center section - Primary Filters */}
            <div className="flex-2 flex justify-start gap-1 ml-[-58px]">
             {listView === 'predicted' && (
                <div className="flex items-center bg-white/90 rounded-2xl border border-emerald-300/60 shadow-md overflow-hidden">
                  <div className="px-4 py-3 bg-emerald-50 border-r border-emerald-200"><span className="text-sm font-semibold text-emerald-700">Store Filter</span></div>
                  <div className="flex items-center">
                  {(["all", "woolworths", "coles"] as const).map(vendor => (
                    <button key={vendor} onClick={() => setPredictedVendorFilter(vendor)}
                      className={`px-6 py-3 text-sm font-semibold transition-all flex items-center gap-3 border-r last:border-r-0 border-emerald-100 ${ predictedVendorFilter === vendor ? "bg-emerald-500 text-white shadow-md" : "text-gray-700 hover:bg-emerald-50" }`}>
                      {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />}
                      {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={20} height={20} />}
                      <span className="capitalize font-medium">{vendor === 'all' ? 'All Stores' : vendor}</span>
                    </button>
                  ))}
                  </div>
                </div>
             )}
             {listView === 'shop' && (
                <div className="flex items-center bg-white/90 rounded-2xl border border-emerald-300/60 shadow-md overflow-hidden">
                    <div className="px-4 py-3 bg-emerald-50 border-r border-emerald-200"><span className="text-sm font-semibold text-emerald-700">Shop At</span></div>
                    <div className="flex items-center">
                    {(["woolworths", "coles"] as Vendor[]).map(v => (
                        <button key={v} onClick={() => setShopVendor(v)} className={`px-8 py-3 text-sm font-semibold transition-all flex items-center gap-3 border-r last:border-r-0 border-emerald-100 ${ shopVendor === v ? 'bg-emerald-500 text-white shadow-md' : 'text-gray-700 hover:bg-emerald-50' }`}>
                            {v === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />}
                            {v === 'coles' && <Image src={ColesLogo} alt="Coles" width={20} height={20} />}
                            <span className="capitalize font-medium">{v}</span>
                        </button>
                    ))}
                    </div>
                </div>
             )}
          </div>
          
          {/* Right section - Action buttons */}
          <div className="flex items-center gap-3">
            {listView === 'predicted' && (
              <>
                <button onClick={handleSelectAll} disabled={isPastOrdersView} className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 shadow-sm ${ (listView === "predicted" && !isPastOrdersView) ? "bg-emerald-500 hover:bg-emerald-600 text-white hover:shadow-md" : "bg-gray-300 text-gray-500 cursor-not-allowed" }`}><CheckSquare size={16} className="mr-2" /> Select All</button>
                <button onClick={handleSelectNone} className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 shadow-sm bg-red-500 hover:bg-red-600 text-white hover:shadow-md`}><XSquare size={16} className="mr-2" /> Select None</button>
              </>
            )}
          </div>
        </div>

        {/* --- BOTTOM ROW: SECONDARY & ADVANCED FILTERS --- */}
        <div className="border-t border-emerald-200/60 pt-4">
          {listView === 'predicted' ? (
            <div className="flex items-center justify-center">
              <div className="flex items-center bg-white/90 rounded-xl border border-emerald-300/60 shadow-md min-w-[300px]">
                <div className="flex items-center px-4 py-3 bg-emerald-50 rounded-l-xl border-r border-emerald-200">
                  <Filter size={18} className="text-emerald-600 mr-2" /><span className="text-sm font-semibold text-emerald-700">Category</span>
                </div>
                <div className="relative flex-1">
                  <select value={filteredCategory} onChange={e => setFilteredCategory(e.target.value)}
                    className="appearance-none bg-transparent border-none text-gray-700 pl-4 pr-12 py-3 text-sm font-medium w-full focus:outline-none">
                    {predictedCategories.map(cat => ( <option key={cat} value={cat} className="bg-white text-black">{cat === 'all' ? 'All Categories' : cat.replace(/_/g, " ")}</option> ))}
                  </select>
                  <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-600" />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                <select value={selectedDepartmentId ?? ""} onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={commonSelectClasses}>{departments.map(dept => <option key={dept.id} value={dept.id}>{dept.name}</option>)}</select>
                {isShowingSpecials && (<select value={specialsSubFilter} onChange={e => onSpecialsSubFilterChange(e.target.value)} className={commonSelectClasses}><option value="all_current_specials">All Current Specials</option><option value="on_my_past_orders" disabled={loadingPastOrders || !userId || pastOrderProductIds.size === 0}>{loadingPastOrders ? "Loading..." : `On My Past Orders (${pastOrderProductIds.size})`}</option></select>)}
                {!isShowingSpecials && categories.length > 0 && (<select value={selectedCategoryId ?? ""} onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={commonSelectClasses}><option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>{categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}</select>)}
                {!isShowingSpecials && subCategories.length > 0 && (<select value={selectedSubCategoryId ?? ""} onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={commonSelectClasses}><option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>{subCategories.map(subCat => <option key={subCat.id} value={subCat.id}>{subCat.name}</option>)}</select>)}
              </div>
              <GrocerySearch mode={shopVendor} onSelect={(item) => onSearchSubmit(item.product_name)} onShowAll={onSearchSubmit} theme={theme} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}