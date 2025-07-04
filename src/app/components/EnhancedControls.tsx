"use client";
import React, { useState, FC, ReactNode } from "react";
import Image from 'next/image';
import { Filter, Star, Sparkles, CheckSquare, XSquare, ChevronDown, Percent, Zap, BadgePercent, ShoppingCart, TrendingUp, BarChart3, ChevronRight } from "lucide-react";
import GrocerySearch from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "./ShopProductsSection";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";

import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

export type AppViewMode = "predicted" | "shop" | "compare" | "specials";
export type SpecialsFilterType = 'for_you' | 'all' | 'half_price' | 'big_discounts' | 'past_orders' | 'trending' | 'new_deals' | 'clearance';

interface EnhancedControlsProps {
  viewMode: AppViewMode;
  setViewMode: (mode: AppViewMode) => void;
  theme: "light" | "dark";
  // Props for "My Lists" tab
  filteredCategory: string;
  setFilteredCategory: (category: string) => void;
  predictedCategories: string[];
  predictedVendorFilter: "all" | "woolworths" | "coles";
  setPredictedVendorFilter: (vendor: "all" | "woolworths" | "coles") => void;
  isPastOrdersView: boolean;
  handleSelectAll: () => void; // ✅ FIXED: Added missing prop
  handleSelectNone: () => void; // ✅ FIXED: Added missing prop
  // Props for "Browse Store" tab
  shopVendor: Vendor;
  setShopVendor: (vendor: Vendor) => void;
  departments: any[];
  categories: any[];
  subCategories: any[];
  selectedDepartmentId: number | null;
  selectedCategoryId: number | null;
  selectedSubCategoryId: number | null;
  onShopCategoryChange: (level: number, id: number | null) => void;
  onSearchSubmit: (query: string) => void;
  // Props for "Price Comparison" tab
  comparisonStoreFilter: "all" | "woolworths" | "coles";
  setComparisonStoreFilter: (vendor: "all" | "woolworths" | "coles") => void;
  onNavigateToCompare: () => void;
  // Props for "Specials" tab (ShopProductsSection specials)
  specialsSubFilter: string;
  onSpecialsSubFilterChange: (filter: string) => void;
  pastOrderProductIds: Set<string>;
  loadingPastOrders: boolean;
  userId: string;
  // Props for the dedicated Specials Tab
  specialsStore: Vendor;
  setSpecialsStore: (vendor: Vendor) => void;
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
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
  comparisonStoreFilter, setComparisonStoreFilter, onNavigateToCompare, specialsStore,
  setSpecialsStore, 
  specialsFilter,
  setSpecialsFilter,
}: EnhancedControlsProps) {

  
  const isMobileApp = useIsMobileApp();
  const [expandedCard, setExpandedCard] = useState<AppViewMode | null>(null);

  const isShowingSpecials = selectedDepartmentId === -1;
  const isDark = theme === 'dark';

  const mobileCards = [
    {
      id: "predicted" as AppViewMode,
      title: "My Predictions",
      description: "AI-powered suggestions",
      icon: TrendingUp,
      gradient: "from-sky-500 to-cyan-400",
      accentColor: "blue-500",
      textColor: "blue-700",
      darkTextColor: "blue-300"
    },
    {
      id: "shop" as AppViewMode,
      title: "Browse Store",
      description: "Browse products online",
      icon: ShoppingCart,
      gradient: "from-emerald-500 to-green-400",
      accentColor: "emerald-500",
      textColor: "emerald-700",
      darkTextColor: "emerald-300"
    },
    {
      id: "compare" as AppViewMode,
      title: "Price Comparison",
      description: "Compare across stores",
      icon: BarChart3,
      gradient: "from-purple-500 to-pink-500",
      accentColor: "purple-500",
      textColor: "purple-700",
      darkTextColor: "purple-300"
    },
    {
      id: "specials" as AppViewMode,
      title: "Specials",
      description: "Find the best deals",
      icon: Sparkles,
      gradient: "from-orange-500 to-red-500",
    },
  ];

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
          ? `bg-gradient-to-r from-gray-800 to-gray-700 border-gray-600` 
          : `bg-gradient-to-r from-gray-100 to-gray-200 border-gray-200`
        }
      `}>
        <div className={`flex items-center rounded-lg border overflow-hidden
          ${isDarkTheme ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}>
          <div className={`px-3 py-2 text-xs font-semibold border-r
            ${isDarkTheme ? `bg-gray-600 text-gray-300 border-gray-500` : `bg-gray-200 text-gray-600 border-gray-300`}`}>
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
                      ? `bg-blue-500 text-white`
                      : isDarkTheme ? `text-gray-300 hover:bg-gray-600` : `text-gray-700 hover:bg-gray-100`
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
                      ? `bg-emerald-500 text-white`
                      : isDarkTheme ? `text-gray-300 hover:bg-gray-600` : `text-gray-700 hover:bg-gray-100`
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
                      ? `bg-purple-500 text-white`
                      : isDarkTheme ? `text-gray-300 hover:bg-gray-600` : `text-gray-700 hover:bg-gray-100`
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
              ${!isPastOrdersView ? `bg-blue-500 hover:bg-blue-600 text-white` : "bg-gray-300 text-gray-500 cursor-not-allowed"}`}>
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
    const activeCard = mobileCards.find(c => c.id === expandedCard);

    if (!activeCard) {
      return (
        <div className="flex flex-col flex-1">
          <div className="flex-1"></div>
          <div className="px-4 pb-4">
            {mobileCards.map((card, index) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  onClick={() => handleCardClick(card.id)}
                  className={`w-full p-5 text-white flex items-center justify-between bg-gradient-to-br ${card.gradient} transition-transform duration-300 transform active:scale-95
                    ${index === 0 ? 'rounded-t-xl' : ''}
                    ${index === mobileCards.length - 1 ? 'rounded-b-xl' : ''}
                    ${index !== mobileCards.length - 1 ? 'border-b border-white/10' : ''}
                  `}
                >
                  <div className="flex items-center">
                    <Icon size={28} className="opacity-90 mr-5" />
                    <div>
                      <h3 className="text-lg text-left font-bold">{card.title}</h3>
                      <p className="text-sm text-left opacity-80">{card.description}</p>
                    </div>
                  </div>
                  <ChevronRight size={24} />
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    const inactiveCards = mobileCards.filter(c => c.id !== expandedCard);
    return (
      <div className="w-full">
        {(() => {
          const Icon = activeCard.icon;
          return (
            <div>
              <div className="flex flex-col">
                {inactiveCards.map(card => {
                  const InactiveIcon = card.icon;
                  return (
                    <button
                      key={card.id}
                      onClick={() => handleCardClick(card.id)}
                      className={`w-full p-4 text-white flex items-center justify-between bg-gradient-to-br ${card.gradient} transition-transform duration-300 transform active:scale-95 opacity-80 hover:opacity-100`}
                    >
                      <div className="flex items-center">
                        <InactiveIcon size={24} className="opacity-90 mr-4" />
                        <h3 className="text-lg text-left font-bold">{card.title}</h3>
                      </div>
                      <ChevronRight size={20} />
                    </button>
                  )
                })}
              </div>
              
              <div>
                <button
                  onClick={() => handleCardClick(activeCard.id)}
                  className={`w-full p-6 text-white flex items-center justify-between bg-gradient-to-br ${activeCard.gradient}`}
                >
                  <div className="flex items-center">
                    <Icon size={32} className="opacity-90 mr-5" />
                    <div>
                      <h3 className="text-xl text-left font-bold">{activeCard.title}</h3>
                      <p className="text-sm text-left opacity-80">{activeCard.description}</p>
                    </div>
                  </div>
                  <ChevronRight size={24} className="rotate-90" />
                </button>

                <div className={`p-5 transition-all duration-300 ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                  {activeCard.id === "predicted" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-2">
                        {(["all", "woolworths", "coles"] as const).map(vendor => (
                          <button
                            key={vendor}
                            onClick={() => setPredictedVendorFilter(vendor)}
                            className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${predictedVendorFilter === vendor ? `border-blue-500 bg-blue-50 dark:bg-blue-900/30` : 'border-gray-200 dark:border-gray-600 hover:border-blue-300'}`}
                          >
                            {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />}
                            {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={20} height={20} />}
                            <span className="text-sm font-medium">{vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                          </button>
                        ))}
                      </div>
                      <div className="relative">
                        <select value={filteredCategory} onChange={e => setFilteredCategory(e.target.value)} className={`${selectClasses} text-center font-medium`}>
                          {predictedCategories?.map(cat => (<option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>{cat.replace(/_/g, " ")}</option>))}
                        </select>
                      </div>
                      {!isPastOrdersView && (
                        <div className="grid grid-cols-2 gap-3">
                          <button onClick={handleSelectAll} className={`flex items-center justify-center gap-2 p-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors`}>
                            <CheckSquare size={16} /> Select All
                          </button>
                          <button onClick={handleSelectNone} className="flex items-center justify-center gap-2 p-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors">
                            <XSquare size={16} /> Select None
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  {activeCard.id === "shop" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        {(["woolworths", "coles"] as Vendor[]).map(vendor => (
                          <button
                            key={vendor}
                            onClick={() => setShopVendor(vendor)}
                            className={`flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all ${shopVendor === vendor ? `border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30` : 'border-gray-200 dark:border-gray-600 hover:border-emerald-300'}`}
                          >
                            {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />}
                            {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={20} height={20} />}
                            <span className="font-medium">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                          </button>
                        ))}
                      </div>
                      <div className="space-y-3">
                        <select value={selectedDepartmentId ?? ""} onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={selectClasses}>
                          {departments.map(dept => (<option key={dept.id} value={dept.id}>{dept.name}</option>))}
                        </select>
                        {isShowingSpecials ? (
                          <select value={specialsSubFilter} onChange={e => onSpecialsSubFilterChange(e.target.value)} className={selectClasses}>
                            <option value="all_current_specials">All Specials</option>
                            <option value="on_my_past_orders" disabled={loadingPastOrders || !userId || pastOrderProductIds.size === 0}>
                              {loadingPastOrders ? "Loading..." : `My Past Orders (${pastOrderProductIds.size})`}
                            </option>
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
                  )}
                  {activeCard.id === "compare" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-3">
                        {(["all", "woolworths", "coles"] as const).map(vendor => (
                          <button
                            key={vendor}
                            onClick={() => setComparisonStoreFilter(vendor)}
                            className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${comparisonStoreFilter === vendor ? `border-purple-500 bg-purple-50 dark:bg-purple-900/30` : 'border-gray-200 dark:border-gray-600 hover:border-purple-300'}`}
                          >
                            {vendor !== 'all' && (<Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={20} height={20} />)}
                            <span className="font-medium">{comparisonFilterLabels[vendor]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {activeCard.id === "specials" && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          {(["woolworths", "coles"] as Vendor[]).map(vendor => (
                            <button
                              key={vendor}
                              onClick={() => setSpecialsStore(vendor)}
                              className={`flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all ${specialsStore === vendor ? `border-orange-500 bg-orange-50 dark:bg-orange-900/30` : 'border-gray-200 dark:border-gray-600 hover:border-orange-300'}`}
                            >
                              <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={20} height={20} />
                              <span className="font-medium">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                          <button
                            onClick={() => setSpecialsFilter('past_orders')}
                            className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${specialsFilter === 'past_orders' ? `border-orange-500 bg-orange-50 dark:bg-orange-900/30` : 'border-gray-200 dark:border-gray-600 hover:border-orange-300'}`}
                          >
                            <Star size={20} />
                            <span className="font-medium">On My Past Orders</span>
                          </button>
                          <button
                            onClick={() => setSpecialsFilter('all')}
                            className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${specialsFilter === 'all' ? `border-orange-500 bg-orange-50 dark:bg-orange-900/30` : 'border-gray-200 dark:border-gray-600 hover:border-orange-300'}`}
                          >
                            <BadgePercent size={20} />
                            <span className="font-medium">All Specials</span>
                          </button>
                        </div>
                      </div>
                    )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }
    
  const activeDesktopCard = mobileCards.find(card => card.id === viewMode);

  return (
    <div className="mb-6">
      <div className={`rounded-xl shadow-md border ${isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'}`}>
        
        <div className="grid grid-cols-4 gap-0 p-4 border-b">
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
                className={`group flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-300 transform text-center ${
                  isActive ? `scale-[1.02] shadow-lg bg-gradient-to-br ${card.gradient}` : `hover:scale-[1.01] ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-50 hover:bg-gray-100'}`
                }`}
              >
                <div className={`p-2 rounded-lg transition-all mb-1 ${
                  isActive ? 'bg-white/20' : `${isDark ? 'bg-gray-600 group-hover:bg-gray-500' : 'bg-gray-100 group-hover:bg-gray-200'}`
                }`}>
                  <Icon size={20} className={isActive ? 'text-white' : (isDark ? 'text-gray-300' : 'text-gray-700')} />
                </div>
                <div>
                  <h3 className={`font-semibold text-sm ${isActive ? `text-white` : (isDark ? 'text-gray-300' : 'text-gray-700')}`}>
                    {card.title}
                  </h3>
                   <p className={`text-xs opacity-80 mt-1 ${isActive ? 'text-white/80' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {card.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
        
        {/* ✅ FIXED: Restored category filters for desktop view */}
        <div>
          {viewMode === 'predicted' && activeDesktopCard && (
            <>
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
              <div className={`p-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                  <div className="flex items-center gap-3 max-w-md">
                      <label htmlFor="predicted-category-filter" className={`text-sm font-medium whitespace-nowrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        Filter category:
                      </label>
                      <select 
                        id="predicted-category-filter"
                        value={filteredCategory} 
                        onChange={e => setFilteredCategory(e.target.value)} 
                        className={`p-2 border rounded-lg text-sm focus:ring-2 w-full ${isDark ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500'}`}
                      >
                        {predictedCategories?.map(cat => (<option key={cat} value={cat}>{cat.replace(/_/g, " ")}</option>))}
                      </select>
                  </div>
              </div>
            </>
          )}

          {viewMode === 'shop' && activeDesktopCard && (
             <>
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
                <div className={`p-3 border-t flex flex-col md:flex-row flex-wrap items-center gap-3 ${isDark ? 'border-gray-600' : 'bg-gray-50'}`}>
                    <select value={selectedDepartmentId ?? ""} onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                        {departments.map(dept => (<option key={dept.id} value={dept.id}>{dept.name}</option>))}
                    </select>
                    {isShowingSpecials ? (
                        <select value={specialsSubFilter} onChange={e => onSpecialsSubFilterChange(e.target.value)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                            <option value="all_current_specials">All Specials</option>
                            <option value="on_my_past_orders" disabled={loadingPastOrders || !userId || pastOrderProductIds.size === 0}>
                            {loadingPastOrders ? "Loading..." : `My Past Orders (${pastOrderProductIds.size})`}
                            </option>
                        </select>
                    ) : categories.length > 0 ? (
                        <select value={selectedCategoryId ?? ""} onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                            <option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>
                            {categories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
                        </select>
                    ) : null}
                    {!isShowingSpecials && subCategories.length > 0 && (
                        <select value={selectedSubCategoryId ?? ""} onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                            <option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>
                            {subCategories.map(subCat => (<option key={subCat.id} value={subCat.id}>{subCat.name}</option>))}
                        </select>
                    )}
                    <div className="flex-grow w-full md:w-auto min-w-[250px]">
                        <GrocerySearch mode={shopVendor} onSelect={(item) => onSearchSubmit(item.product_name)} onShowAll={onSearchSubmit} theme={theme} />
                    </div>
                </div>
             </>
          )}

           {viewMode === 'compare' && activeDesktopCard && (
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

          {viewMode === 'specials' && (
            <div className={`p-4 flex flex-col md:flex-row justify-between items-center gap-4 border-t ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
              <div className="flex items-center gap-3">
                <span className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Store:</span>
                <div className={`p-1 rounded-lg flex ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                  {(['woolworths', 'coles'] as Vendor[]).map(vendor => (
                    <button
                      key={vendor}
                      onClick={() => setSpecialsStore(vendor)}
                      className={`px-3 py-1 text-sm rounded-md flex items-center gap-2 ${specialsStore === vendor ? (isDark ? 'bg-gray-600 shadow-md' : 'bg-white shadow-md') : (isDark ? 'text-gray-400' : 'text-gray-600')}`}
                    >
                      <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={16} height={16} />
                      {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                  <span className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Show:</span>
                  <div className={`p-1 rounded-lg flex flex-wrap gap-1 ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>
                    <button
                      onClick={() => setSpecialsFilter('for_you')}
                      className={`px-3 py-1 text-sm rounded-md flex items-center gap-1.5 ${specialsFilter === 'for_you' ? (isDark ? 'bg-gray-600 shadow' : 'bg-white shadow') : (isDark ? 'text-gray-400' : 'text-gray-600')}`}
                    >
                      <Sparkles size={14} className="text-orange-400" /> For You
                    </button>
                    <button
                      onClick={() => setSpecialsFilter('half_price')}
                      className={`px-3 py-1 text-sm rounded-md flex items-center gap-1.5 ${specialsFilter === 'half_price' ? (isDark ? 'bg-gray-600 shadow' : 'bg-white shadow') : (isDark ? 'text-gray-400' : 'text-gray-600')}`}
                    >
                      <Zap size={14} className="text-yellow-400" /> Half Price
                    </button>
                    <button
                      onClick={() => setSpecialsFilter('big_discounts')}
                      className={`px-3 py-1 text-sm rounded-md flex items-center gap-1.5 ${specialsFilter === 'big_discounts' ? (isDark ? 'bg-gray-600 shadow' : 'bg-white shadow') : (isDark ? 'text-gray-400' : 'text-gray-600')}`}
                    >
                      <Percent size={14} className="text-red-400" /> Big Discounts
                    </button>
                     <button
                      onClick={() => setSpecialsFilter('all')}
                      className={`px-3 py-1 text-sm rounded-md ${specialsFilter === 'all' ? (isDark ? 'bg-gray-600 shadow' : 'bg-white shadow') : (isDark ? 'text-gray-400' : 'text-gray-600')}`}
                    >
                      All
                    </button>
                  </div>
                </div>              
            </div>
          )}
        </div>
      </div>
    </div>
  );
}