"use client";
import React, { useState } from "react";
import Image from 'next/image';
import { Filter, CheckSquare, XSquare, ChevronDown, BadgePercent, ShoppingCart, TrendingUp, BarChart3, ChevronRight } from "lucide-react";
import GrocerySearch from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "./ShopProductsSection";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";

import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

export type AppViewMode = "predicted" | "shop" | "compare";

interface EnhancedControlsProps {
  // General State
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

  // "Price Comparison" View Props
  comparisonStoreFilter: "all" | "woolworths" | "coles";
  setComparisonStoreFilter: (val: "all" | "woolworths" | "coles") => void;
  onNavigateToCompare: () => void;
}

export default function EnhancedControls({
  viewMode, setViewMode, theme,
  filteredCategory, setFilteredCategory, predictedCategories = [],
  handleSelectAll, handleSelectNone,
  predictedVendorFilter, setPredictedVendorFilter, isPastOrdersView,
  shopVendor, setShopVendor, departments, categories, subCategories,
  selectedDepartmentId, selectedCategoryId, selectedSubCategoryId,
  onShopCategoryChange, specialsSubFilter, onSpecialsSubFilterChange,
  onSearchSubmit, pastOrderProductIds, loadingPastOrders, userId,
  comparisonStoreFilter, setComparisonStoreFilter, onNavigateToCompare,
}: EnhancedControlsProps) {

  const isMobileApp = useIsMobileApp();
  const [expandedCard, setExpandedCard] = useState<AppViewMode | null>(null);

  const isShowingSpecials = selectedDepartmentId === -1;
  const isDark = theme === 'dark';

  // Mobile card data with soft pastel colors
  const mobileCards = [
    {
      id: "predicted" as AppViewMode,
      title: "My Predictions",
      description: "AI-powered shopping suggestions",
      icon: TrendingUp,
      gradient: "from-blue-100 to-indigo-200",
      darkGradient: "from-blue-900/30 to-indigo-900/30",
      accentColor: "blue-500",
      textColor: "blue-700",
      darkTextColor: "blue-300"
    },
    {
      id: "shop" as AppViewMode,
      title: "Browse Store",
      description: "Shop products online",
      icon: ShoppingCart,
      gradient: "from-emerald-100 to-green-200",
      darkGradient: "from-emerald-900/30 to-green-900/30",
      accentColor: "emerald-500",
      textColor: "emerald-700",
      darkTextColor: "emerald-300"
    },
    {
      id: "compare" as AppViewMode,
      title: "Price Comparison",
      description: "Compare prices across stores",
      icon: BarChart3,
      gradient: "from-purple-100 to-pink-200",
      darkGradient: "from-purple-900/30 to-pink-900/30",
      accentColor: "purple-500",
      textColor: "purple-700",
      darkTextColor: "purple-300"
    }
  ];

  // Helper object for comparison filter labels
  const comparisonFilterLabels: Record<typeof comparisonStoreFilter, string> = {
    all: "Cross-Store",
    woolworths: "Woolworths Only",
    coles: "Coles Only",
  };

  const handleCardClick = (cardId: AppViewMode) => {
    if (expandedCard === cardId) {
      setExpandedCard(null);
    } else {
      setViewMode(cardId);
      setExpandedCard(cardId);
      if (cardId === "compare") {
        onNavigateToCompare();
      }
    }
  };

  const cardClasses = `bg-white rounded-xl shadow-md border ${isDark ? 'bg-gray-800 border-gray-600' : 'border-gray-200'}`;
  const headerClasses = `flex flex-col lg:flex-row items-stretch lg:items-center justify-between p-4 border-b gap-4 ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`;
  const selectClasses = `p-3 border rounded-lg text-sm focus:ring-2 w-full ${isDark ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500'}`;

  if (isMobileApp) {
    return (
      <div className="mb-6 px-4">
        <div className="space-y-4">
          {mobileCards.map((card) => {
            const Icon = card.icon;
            const isExpanded = expandedCard === card.id;
            const isActive = viewMode === card.id;
            
            return (
              <div key={card.id} className="w-full">
                {/* Main Card */}
                <div
                  onClick={() => handleCardClick(card.id)}
                  className={`
                    w-full p-6 rounded-2xl shadow-lg border-2 cursor-pointer transition-all duration-300 transform
                    ${isActive ? 'scale-[1.02] shadow-xl' : 'hover:scale-[1.01]'}
                    ${isDark 
                      ? `bg-gradient-to-br ${card.darkGradient} border-gray-600` 
                      : `bg-gradient-to-br ${card.gradient} border-white/50`
                    }
                  `}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`
                        p-3 rounded-full
                        ${isDark 
                          ? `bg-${card.accentColor}/20 text-${card.darkTextColor}` 
                          : `bg-white/80 text-${card.textColor}`
                        }
                      `}>
                        <Icon size={24} />
                      </div>
                      <div>
                        <h3 className={`
                          text-xl font-bold
                          ${isDark ? `text-${card.darkTextColor}` : `text-${card.textColor}`}
                        `}>
                          {card.title}
                        </h3>
                        <p className={`
                          text-sm opacity-80
                          ${isDark ? `text-${card.darkTextColor}` : `text-${card.textColor}`}
                        `}>
                          {card.description}
                        </p>
                      </div>
                    </div>
                    <ChevronRight 
                      size={20} 
                      className={`
                        transition-transform duration-300
                        ${isExpanded ? 'rotate-90' : ''}
                        ${isDark ? `text-${card.darkTextColor}` : `text-${card.textColor}`}
                      `}
                    />
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className={`
                    mt-3 p-5 rounded-xl border transition-all duration-300
                    ${isDark 
                      ? 'bg-gray-800 border-gray-600' 
                      : 'bg-white border-gray-200 shadow-md'
                    }
                  `}>
                    {card.id === "predicted" && (
                      <div className="space-y-4">
                        {/* Vendor Filter */}
                        <div className="grid grid-cols-3 gap-2">
                          {(["all", "woolworths", "coles"] as const).map(vendor => (
                            <button
                              key={vendor}
                              onClick={() => setPredictedVendorFilter(vendor)}
                              className={`
                                flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all
                                ${predictedVendorFilter === vendor 
                                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' 
                                  : 'border-gray-200 dark:border-gray-600 hover:border-blue-300'
                                }
                              `}
                            >
                              {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />}
                              {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={20} height={20} />}
                              <span className="text-sm font-medium">
                                {vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                              </span>
                            </button>
                          ))}
                        </div>

                        {/* Category Filter */}
                        <div className="relative">
                          <select 
                            value={filteredCategory} 
                            onChange={e => setFilteredCategory(e.target.value)} 
                            className={`${selectClasses} text-center font-medium`}
                          >
                            {predictedCategories?.map(cat => (
                              <option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>
                                {cat.replace(/_/g, " ")}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Select All/None Buttons */}
                        {!isPastOrdersView && (
                          <div className="grid grid-cols-2 gap-3">
                            <button 
                              onClick={handleSelectAll} 
                              className="flex items-center justify-center gap-2 p-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors"
                            >
                              <CheckSquare size={16} /> Select All
                            </button>
                            <button 
                              onClick={handleSelectNone} 
                              className="flex items-center justify-center gap-2 p-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors"
                            >
                              <XSquare size={16} /> Select None
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {card.id === "shop" && (
                      <div className="space-y-4">
                        {/* Vendor Selection */}
                        <div className="grid grid-cols-2 gap-3">
                          {(["woolworths", "coles"] as Vendor[]).map(vendor => (
                            <button
                              key={vendor}
                              onClick={() => setShopVendor(vendor)}
                              className={`
                                flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all
                                ${shopVendor === vendor 
                                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30' 
                                  : 'border-gray-200 dark:border-gray-600 hover:border-emerald-300'
                                }
                              `}
                            >
                              {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />}
                              {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={20} height={20} />}
                              <span className="font-medium">
                                {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                              </span>
                            </button>
                          ))}
                        </div>

                        {/* Category Selectors */}
                        <div className="space-y-3">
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

                        {/* Search */}
                        <GrocerySearch 
                          mode={shopVendor} 
                          onSelect={(item) => onSearchSubmit(item.product_name)} 
                          onShowAll={onSearchSubmit} 
                          theme={theme} 
                        />
                      </div>
                    )}

                    {card.id === "compare" && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-3">
                          {(["all", "woolworths", "coles"] as const).map(vendor => (
                            <button
                              key={vendor}
                              onClick={() => setComparisonStoreFilter(vendor)}
                              className={`
                                flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all
                                ${comparisonStoreFilter === vendor 
                                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/30' 
                                  : 'border-gray-200 dark:border-gray-600 hover:border-purple-300'
                                }
                              `}
                            >
                              {vendor !== 'all' && (
                                <Image 
                                  src={vendor === 'woolworths' ? WoolLogo : ColesLogo} 
                                  alt={vendor} 
                                  width={20} 
                                  height={20} 
                                />
                              )}
                              <span className="font-medium">
                                {comparisonFilterLabels[vendor]}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Desktop version (existing code)
  return (
    <div className="mb-6">
      <div className={cardClasses}>
        <div className={headerClasses}>
          <div className={`flex flex-col sm:flex-row rounded-lg p-1 border ${isDark ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'}`}>
            <button onClick={() => setViewMode("predicted")} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${viewMode === "predicted" ? "bg-blue-500 text-white shadow-sm" : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-600 hover:bg-gray-50"}`}>
              My Predictions
            </button>
            <button onClick={() => setViewMode("shop")} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${viewMode === "shop" ? "bg-emerald-500 text-white shadow-sm" : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-600 hover:bg-gray-50"}`}>
              Browse Store
            </button>
            <button onClick={onNavigateToCompare}  className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${viewMode === "compare" ? "bg-purple-500 text-white shadow-sm" : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-600 hover:bg-gray-50"}`}>
              Price Comparison
            </button>
          </div>
          <div className={`flex items-center rounded-lg border overflow-hidden ${isDark ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'}`}>
            <div className={`px-3 py-2 text-xs font-semibold border-r ${viewMode === "predicted" ? (isDark ? "bg-blue-900 text-blue-200 border-gray-500" : "bg-blue-50 text-blue-700 border-gray-200") : viewMode === "shop" ? (isDark ? "bg-emerald-900 text-emerald-200 border-gray-500" : "bg-emerald-50 text-emerald-700 border-gray-200") : (isDark ? "bg-purple-900 text-purple-200 border-gray-500" : "bg-purple-50 text-purple-700 border-gray-200")}`}>
              {viewMode === "predicted" ? "Available At" : viewMode === "shop" ? "Shop At" : "Compare"}
            </div>
            <div className="flex flex-col sm:flex-row flex-1">
              {viewMode === "predicted" ? (
                (["all", "woolworths", "coles"] as const).map(vendor => (
                  <button key={vendor} onClick={() => setPredictedVendorFilter(vendor)}                     
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm border-b sm:border-b-0 sm:border-r last:border-r-0 last:border-b-0 transition-all ${isDark ? 'border-gray-500' : 'border-gray-200'} ${predictedVendorFilter === vendor ? "bg-blue-500 text-white" : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-700 hover:bg-gray-50"}`}>
                    {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />}
                    {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={16} height={16} />}
                    {vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                  </button>
                ))
              ) : viewMode === "shop" ? (
                (["woolworths", "coles"] as Vendor[]).map(vendor => (
                  <button key={vendor} onClick={() => setShopVendor(vendor)} className={`flex items-center gap-2 px-4 py-2 text-sm border-r last:border-r-0 transition-all ${isDark ? 'border-gray-500' : 'border-gray-200'} ${shopVendor === vendor ? "bg-emerald-500 text-white" : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-700 hover:bg-gray-50"}`}>
                    {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />}
                    {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={16} height={16} />}
                    {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                  </button>
                ))
              ) : (
                (["all", "woolworths", "coles"] as const).map(vendor => (
                  <button
                    key={vendor}
                    onClick={() => setComparisonStoreFilter(vendor)}
                    className={`flex items-center gap-2 px-3 py-2 text-sm border-r last:border-r-0 transition-all ${isDark ? 'border-gray-500' : 'border-gray-200'} ${
                      comparisonStoreFilter === vendor ? "bg-purple-500 text-white" : isDark ? "text-gray-300 hover:bg-gray-500" : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {vendor !== 'all' && <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={16} height={16} />}
                    {comparisonFilterLabels[vendor]}
                  </button>
                ))
              )}
            </div>
          </div>

          {viewMode === "predicted" && (
            <div className="hidden md:flex gap-2 justify-center">
              <button onClick={handleSelectAll} disabled={isPastOrdersView} className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${!isPastOrdersView ? "bg-blue-500 hover:bg-blue-600 text-white" : "bg-gray-300 text-gray-500 cursor-not-allowed"}`}>
                <CheckSquare size={14} /> All
              </button>
              <button onClick={handleSelectNone} className="flex items-center gap-1 px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors">
                <XSquare size={14} /> None
              </button>
            </div>
          )}
        </div>

        {(viewMode === "predicted" || viewMode === "shop") && (
          <div className="p-4">
            {viewMode === "predicted" ? (
              <div className="flex items-center justify-center">
                <div className={`flex items-center rounded-lg border min-w-[280px] ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                  <div className={`flex items-center px-3 py-2 rounded-l-lg border-r ${isDark ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                    <Filter size={16} className={`${isDark ? 'text-blue-400' : 'text-blue-600'} mr-1`} />
                    <span className="text-sm font-medium">Category</span>
                  </div>
                  <div className="relative flex-1">
                    <select value={filteredCategory} onChange={e => setFilteredCategory(e.target.value)} className={`appearance-none bg-transparent border-none px-3 py-2 text-sm font-medium w-full focus:outline-none ${isDark ? 'text-white' : 'text-gray-700'}`}>
                      {predictedCategories?.map(cat => (
                        <option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>{cat.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                  </div>
                </div>
              </div>
            ) : viewMode === "shop" ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <select value={selectedDepartmentId ?? ""} onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={selectClasses}>
                    {departments.map(dept => (<option key={dept.id} value={dept.id}>{dept.name}</option>))}
                  </select>
                  {isShowingSpecials ? (
                    <select value={specialsSubFilter} onChange={e => onSpecialsSubFilterChange(e.target.value)} className={selectClasses}>
                      <option value="all_current_specials">All Specials</option>
                      <option value="on_my_past_orders" disabled={loadingPastOrders || !userId || pastOrderProductIds.size === 0}>{loadingPastOrders ? "Loading..." : `My Past Orders (${pastOrderProductIds.size})`}</option>
                    </select>
                  ) : categories.length > 0 ? (
                    <select value={selectedCategoryId ?? ""} onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={selectClasses}>
                      <option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>
                      {categories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
                    </select>
                  ) : null}
                  {!isShowingSpecials && subCategories.length > 0 && (
                    <select value={selectedSubCategoryId ?? ""} onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={selectClasses}>
                      <option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>
                      {subCategories.map(subCat => (<option key={subCat.id} value={subCat.id}>{subCat.name}</option>))}
                    </select>
                  )}
                </div>
                <GrocerySearch mode={shopVendor} onSelect={(item) => onSearchSubmit(item.product_name)} onShowAll={onSearchSubmit} theme={theme} />
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}