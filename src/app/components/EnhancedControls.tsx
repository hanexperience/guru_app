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

  // Mobile card data with soft pastel colors (reused for desktop navigation)
  const mobileCards = [
    {
      id: "predicted" as AppViewMode,
      title: "My Predictions",
      description: "AI-powered suggestions",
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
      description: "Browse products online",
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
      description: "Compare across stores",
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

  const selectClasses = `p-3 border rounded-lg text-sm focus:ring-2 w-full ${isDark ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500'}`;

  // Desktop Context Header Component
  const DesktopContextHeader = ({
    activeCard,
    currentViewMode,
    isDarkTheme,
    predictedVendorFilter, setPredictedVendorFilter,
    shopVendor, setShopVendor,
    comparisonStoreFilter, setComparisonStoreFilter,
    handleSelectAll, handleSelectNone, isPastOrdersView
  }: {
    activeCard: typeof mobileCards[0];
    currentViewMode: AppViewMode;
    isDarkTheme: boolean;
    predictedVendorFilter: "all" | "woolworths" | "coles";
    setPredictedVendorFilter: (val: "all" | "woolworths" | "coles") => void;
    shopVendor: Vendor;
    setShopVendor: (v: Vendor) => void;
    comparisonStoreFilter: "all" | "woolworths" | "coles";
    setComparisonStoreFilter: (val: "all" | "woolworths" | "coles") => void;
    handleSelectAll: () => void;
    handleSelectNone: () => void;
    isPastOrdersView: boolean;
  }) => {
    const headerTitle =
      currentViewMode === "predicted" ? "Available At" :
      currentViewMode === "shop" ? "Shop At" :
      "Compare Stores";

    return (
      <div className={`
        flex flex-col lg:flex-row items-stretch lg:items-center justify-between p-4 border-b gap-4
        ${isDarkTheme 
          ? `bg-gradient-to-r ${activeCard.darkGradient} border-gray-600` 
          : `bg-gradient-to-r ${activeCard.gradient} border-gray-200`
        }
      `}>
        <div className={`flex items-center rounded-lg border overflow-hidden
          ${isDarkTheme ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}>
          <div className={`px-3 py-2 text-xs font-semibold border-r
            ${isDarkTheme ? `bg-${activeCard.accentColor}/20 text-${activeCard.darkTextColor} border-gray-600` : `bg-${activeCard.gradient.split(' ')[0].replace('from-', '')}/50 text-${activeCard.textColor} border-gray-200`}`}>
            {headerTitle}
          </div>
          <div className="flex flex-col sm:flex-row flex-1">
            {currentViewMode === "predicted" ? (
              (["all", "woolworths", "coles"] as const).map(vendor => (
                <button
                  key={vendor}
                  onClick={() => setPredictedVendorFilter(vendor)}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm border-b sm:border-b-0 sm:border-r last:border-r-0 last:border-b-0 transition-all
                    ${isDarkTheme ? 'border-gray-500' : 'border-gray-200'}
                    ${predictedVendorFilter === vendor
                      ? `bg-${activeCard.accentColor} text-white`
                      : isDarkTheme ? `text-${activeCard.darkTextColor} hover:bg-gray-500` : `text-${activeCard.textColor} hover:bg-gray-50`
                    }`}
                >
                  {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />}
                  {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={16} height={16} />}
                  {vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                </button>
              ))
            ) : currentViewMode === "shop" ? (
              (["woolworths", "coles"] as Vendor[]).map(vendor => (
                <button
                  key={vendor}
                  onClick={() => setShopVendor(vendor)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm border-r last:border-r-0 transition-all
                    ${isDarkTheme ? 'border-gray-500' : 'border-gray-200'}
                    ${shopVendor === vendor
                      ? `bg-${activeCard.accentColor} text-white`
                      : isDarkTheme ? `text-${activeCard.darkTextColor} hover:bg-gray-500` : `text-${activeCard.textColor} hover:bg-gray-50`
                    }`}
                >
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
                  className={`flex items-center gap-2 px-3 py-2 text-sm border-r last:border-r-0 transition-all
                    ${isDarkTheme ? 'border-gray-500' : 'border-gray-200'}
                    ${comparisonStoreFilter === vendor
                      ? `bg-${activeCard.accentColor} text-white`
                      : isDarkTheme ? `text-${activeCard.darkTextColor} hover:bg-gray-500` : `text-${activeCard.textColor} hover:bg-gray-50`
                    }`}
                >
                  {vendor !== 'all' && <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={16} height={16} />}
                  <span className="whitespace-nowrap">{comparisonFilterLabels[vendor]}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {currentViewMode === "predicted" && (
          <div className="flex gap-2 justify-center">
            <button onClick={handleSelectAll} disabled={isPastOrdersView} className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors
              ${!isPastOrdersView ? `bg-${activeCard.accentColor} hover:bg-${activeCard.accentColor.replace('500', '600')} text-white` : "bg-gray-300 text-gray-500 cursor-not-allowed"}`}>
              <CheckSquare size={14} /> All
            </button>
            <button onClick={handleSelectNone} className={`flex items-center gap-1 px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors`}>
              <XSquare size={14} /> None
            </button>
          </div>
        )}
      </div>
    );
  };

  if (isMobileApp) {
    // Sort cards so the active one appears at the bottom
    const sortedCards = [...mobileCards].sort((a, b) => {
      if (a.id === viewMode) return 1; // Active card goes to end (bottom)
      if (b.id === viewMode) return -1;
      return 0; // Keep original order for non-active cards
    });

    return (
      <div className="mb-6 px-4">
        <div className="space-y-4">
          {sortedCards.map((card) => {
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
                                  ? `border-${card.accentColor} bg-${card.accentColor.replace('500', '50')} dark:bg-${card.accentColor.replace('500', '900')}/30`
                                  : 'border-gray-200 dark:border-gray-600 hover:border-blue-300' // Keep blue-300 for hover for consistency with predictions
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
                              className={`flex items-center justify-center gap-2 p-3 bg-${card.accentColor} hover:bg-${card.accentColor.replace('500', '600')} text-white rounded-xl font-medium transition-colors`}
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
                                  ? `border-${card.accentColor} bg-${card.accentColor.replace('500', '50')} dark:bg-${card.accentColor.replace('500', '900')}/30`
                                  : 'border-gray-200 dark:border-gray-600 hover:border-emerald-300' // Keep emerald-300 for hover for consistency with shop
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
                                  ? `border-${card.accentColor} bg-${card.accentColor.replace('500', '50')} dark:bg-${card.accentColor.replace('500', '900')}/30`
                                  : 'border-gray-200 dark:border-gray-600 hover:border-purple-300' // Keep purple-300 for hover for consistency with compare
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

  // Desktop version
  const activeDesktopCard = mobileCards.find(card => card.id === viewMode);

  return (
    <div className="mb-6">
      <div className={`rounded-xl shadow-md border ${isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'}`}>
        {/* Main Navigation Tabs */}
        <div className="grid grid-cols-3 gap-0 p-4 border-b">
          {mobileCards.map((card) => {
            const Icon = card.icon;
            const isActive = viewMode === card.id;
            return (
              <button
                key={card.id}
                onClick={() => {
                  setViewMode(card.id);
                  if (card.id === "compare") {
                    onNavigateToCompare();
                  }
                }}
                className={`
                  group flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-300 transform text-center
                  ${isActive
                    ? `scale-[1.02] shadow-lg ${isDark ? `bg-gradient-to-br ${card.darkGradient}` : `bg-gradient-to-br ${card.gradient}`}`
                    : `hover:scale-[1.01] ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-50 hover:bg-gray-100'}`
                  }
                  ${isDark ? 'border-gray-600' : 'border-gray-200'}
                `}
                style={{
                  zIndex: isActive ? 10 : 1,
                  position: 'relative'
                }}
              >
                <div className={`
                  p-2 rounded-lg transition-all mb-1
                  ${isActive
                    ? 'bg-white/20'
                    : `${isDark ? 'bg-gray-600 group-hover:bg-gray-500' : 'bg-gray-100 group-hover:bg-gray-200'}`
                  }
                `}>
                  <Icon size={20} />
                </div>
                <div>
                  <h3 className={`
                    font-semibold text-sm
                    ${isActive
                      ? (isDark ? `text-${card.darkTextColor}` : `text-${card.textColor}`)
                      : (isDark ? 'text-gray-300' : 'text-gray-700')
                    }
                  `}>
                    {card.title}
                  </h3>
                  <p className={`text-xs opacity-80 mt-1
                    ${isActive ? 'text-white' : isDark ? 'text-gray-400' : 'text-gray-500'}
                  `}>
                    {card.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Contextual Header with Store Filters and Quick Actions */}
        {activeDesktopCard && (
          <DesktopContextHeader
            activeCard={activeDesktopCard}
            currentViewMode={viewMode}
            isDarkTheme={isDark}
            predictedVendorFilter={predictedVendorFilter}
            setPredictedVendorFilter={setPredictedVendorFilter}
            shopVendor={shopVendor}
            setShopVendor={setShopVendor}
            comparisonStoreFilter={comparisonStoreFilter}
            setComparisonStoreFilter={setComparisonStoreFilter}
            handleSelectAll={handleSelectAll}
            handleSelectNone={handleSelectNone}
            isPastOrdersView={isPastOrdersView}
          />
        )}


        {/* Content Area for Category Filters and Search */}
        {(viewMode === "predicted" || viewMode === "shop") && (
          <div className={`p-6 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
            {viewMode === "predicted" ? (
              <div className="flex items-center justify-center">
                <div className={`flex items-center rounded-lg border min-w-[320px] ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                  <div className={`flex items-center px-4 py-3 rounded-l-lg border-r ${isDark ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                    <Filter size={18} className={`${isDark ? 'text-blue-400' : 'text-blue-600'} mr-2`} />
                    <span className="text-base font-medium">Category Filter</span>
                  </div>
                  <div className="relative flex-1">
                    <select value={filteredCategory} onChange={e => setFilteredCategory(e.target.value)} className={`appearance-none bg-transparent border-none px-4 py-3 text-base font-medium w-full focus:outline-none ${isDark ? 'text-white' : 'text-gray-700'}`}>
                      {predictedCategories?.map(cat => (
                        <option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>{cat.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                    <ChevronDown size={18} className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                  </div>
                </div>
              </div>
            ) : viewMode === "shop" ? (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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