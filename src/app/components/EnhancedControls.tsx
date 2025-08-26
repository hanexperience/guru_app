"use client";
import React, { useState, FC, ReactNode } from "react";
import Image from 'next/image';
import { Filter, Star, Sparkles, CheckSquare, XSquare, ChevronDown, Percent, Zap, BadgePercent, ShoppingCart, TrendingUp, BarChart3, ChevronRight } from "lucide-react";
import GrocerySearch from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "../smart_groceries/ShopProductsSection";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { DesktopSpecialsSection, MobileSpecialsSection } from './SpecialsFilterControls';
import { motion } from "framer-motion";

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
  handleSelectAll: () => void;
  handleSelectNone: () => void;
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
  specialsDepartments: ApiCategory[];
  specialsCategories: ApiCategory[];
  specialsSubCategories: ApiCategory[];
  selectedSegmentId: number | null; 
  selectedSpecialsDepartmentId: number | null;
  selectedSpecialsCategoryId: number | null;
  selectedSpecialsSubCategoryId: number | null;
  onSpecialsCategoryChange: (level: number, id: number | null) => void;
  activeShopCategoryId: number | null;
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
  specialsDepartments,
  specialsCategories,
  specialsSubCategories,
  selectedSpecialsDepartmentId,
  selectedSpecialsCategoryId,
  selectedSpecialsSubCategoryId,
  onSpecialsCategoryChange,
  activeShopCategoryId,
}: EnhancedControlsProps) {

  const isMobileApp = useIsMobileApp();
  const [activeView, setActiveView] = useState<AppViewMode | null>(null);

  const [expandedCard, setExpandedCard] = useState<AppViewMode | null>(null);

  const isShowingSpecials = selectedDepartmentId === -1;
  const isDark = theme === 'dark';

  const mobileCards = [
    {
      id: "predicted" as AppViewMode,
      title: "My Predictions",
      description: "AI-powered suggestions",
      icon: TrendingUp,
      gradient: "from-sky-500 via-blue-500 to-cyan-400",
      accentColor: "blue-500",
      textColor: "blue-700",
      darkTextColor: "blue-300",
      glowColor: "shadow-blue-500/25"
    },
    {
      id: "shop" as AppViewMode,
      title: "Browse Store",
      description: "Browse products online",
      icon: ShoppingCart,
      gradient: "from-emerald-500 via-green-500 to-teal-400",
      accentColor: "emerald-500",
      textColor: "emerald-700",
      darkTextColor: "emerald-300",
      glowColor: "shadow-emerald-500/25"
    },
    {
      id: "specials" as AppViewMode,
      title: "Specials",
      description: "Find the best deals",
      icon: Sparkles,
      gradient: "from-orange-500 via-red-500 to-pink-500",
      accentColor: "orange-500",
      textColor: "orange-700",
      darkTextColor: "orange-300",
      glowColor: "shadow-orange-500/25"
    },
    {
      id: "compare" as AppViewMode,
      title: "Price Comparison",
      description: "Compare across stores",
      icon: BarChart3,
      gradient: "from-purple-500 via-violet-500 to-pink-500",
      accentColor: "purple-500",
      textColor: "purple-700",
      darkTextColor: "purple-300",
      glowColor: "shadow-purple-500/25"
    }
  ];

  
  const comparisonFilterLabels: Record<typeof comparisonStoreFilter, string> = {
    all: "Cross-Store",
    woolworths: "Woolworths Only",
    coles: "Coles Only",
  };

  const handleCardClick = (cardId: AppViewMode) => {
    setViewMode(cardId);
    setActiveView(cardId);
    if (cardId === "compare") {
      onNavigateToCompare();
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
    const activeCardData = mobileCards.find(c => c.id === activeView);

    return (
      <div className="relative w-full overflow-x-hidden">
        {/* This motion.div is the container that slides left and right */}
        <motion.div
          className="flex w-[200%]"
          animate={{ x: activeView ? "-50%" : "0%" }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          {/* Page 1: The Main Menu */}
          {/* FIX: Removed padding (p-4) to make the container full-width */}
          <div className="w-1/2 flex-shrink-0 flex flex-col">
            <div className="space-y-0"> {/* Removed space-y-3 for a seamless look */}
              {mobileCards.map((card, index) => {
                const Icon = card.icon;
                return (
                  <motion.button
                    key={card.id}
                    onClick={() => handleCardClick(card.id)}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1, duration: 0.4 }}
                    // FIX: Removed rounded-2xl and shadow-xl for a full-screen feel
                    className={`group relative overflow-hidden w-full p-6 transition-all duration-300 transform active:scale-95
                      bg-gradient-to-br ${card.gradient}`}
                  >
                    {/* Background Pattern */}
                    <div className="absolute inset-0 opacity-10">
                      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/20 via-transparent to-transparent"></div>
                      <div className="absolute -top-4 -right-4 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
                      <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-white/10 rounded-full blur-lg"></div>
                    </div>
                    
                    {/* Content Container */}
                    <div className="relative flex items-center justify-between text-white">
                      {/* Left side content */}
                      <div className="flex items-center flex-1">
                        {/* Icon Container */}
                        <div className="relative mr-4">
                          <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm shadow-lg group-active:scale-95 transition-transform duration-200">
                            <Icon size={24} className="text-white drop-shadow-lg" />
                          </div>
                          <div className="absolute -top-1 -right-1 w-2 h-2 bg-white rounded-full animate-pulse shadow-lg"></div>
                        </div>
                        
                        {/* Text content */}
                        <div className="flex-1 text-left"> {/* Added text-left */}
                          <h3 className="text-lg font-bold text-white drop-shadow-md mb-1">{card.title}</h3>
                          <p className="text-sm text-white/90 leading-tight">{card.description}</p>
                        </div>
                      </div>
                      
                      {/* Arrow */}
                      <div className="ml-4">
                        <div className="p-2 rounded-lg bg-white/10 backdrop-blur-sm group-active:scale-95 transition-transform duration-200">
                          <ChevronRight size={20} className="text-white/80" />
                        </div>
                      </div>
                    </div>

                    {/* Hover effect overlay */}
                    <div className={`absolute inset-0 bg-gradient-to-t from-transparent via-transparent to-white/5 opacity-0 group-hover:opacity-100 transition-all duration-300`}></div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Page 2: The Content for the Selected Card */}
          {/* FIX: Removed padding (p-4) to make the container full-width */}
          <div className="w-1/2 flex-shrink-0">
            {activeCardData && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                // FIX: Removed rounded-2xl and shadow-xl for a full-screen feel
                className={`overflow-hidden ${isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'}`}
              >
                {/* Enhanced Header */}
                <div className={`relative overflow-hidden bg-gradient-to-br ${activeCardData.gradient}`}>
                  {/* Background pattern */}
                  <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/20 via-transparent to-transparent"></div>
                    <div className="absolute -top-2 -right-2 w-16 h-16 bg-white/10 rounded-full blur-lg"></div>
                  </div>
                  
                  <button
                    onClick={() => setActiveView(null)}
                    className="relative w-full p-5 text-left flex items-center gap-4 text-white transition-all duration-200 hover:bg-white/10"
                  >
                    <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
                      <ChevronRight size={20} className="transform rotate-180 text-white drop-shadow-lg" />
                    </div>
                    <div className="flex items-center gap-3 flex-1">
                      <activeCardData.icon size={24} className="text-white drop-shadow-lg" />
                      <h3 className="font-bold text-lg text-white drop-shadow-md">{activeCardData.title}</h3>
                    </div>
                  </button>
                </div>
                
                {/* Content area */}
                <div className={`p-6 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                  {(() => {
                    // The switch statement and all its content remains exactly the same
                    switch (activeView) {
                      case "predicted":
                        return (
                            <div className="space-y-6">
                              {/* Store selector with enhanced cards */}
                              <div className="space-y-3">
                                <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'} mb-3`}>
                                  Available At
                                </h4>
                                <div className="grid grid-cols-3 gap-2">
                                  {(["all", "woolworths", "coles"] as const).map(vendor => (
                                    <button 
                                      key={vendor} 
                                      onClick={() => setPredictedVendorFilter(vendor)} 
                                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 ${
                                        predictedVendorFilter === vendor 
                                          ? `border-blue-500 bg-blue-50 dark:bg-blue-900/30 shadow-lg shadow-blue-500/25` 
                                          : `border-gray-200 dark:border-gray-600 hover:border-blue-300 hover:shadow-md ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`
                                      }`}
                                    >
                                      {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={24} height={24} />}
                                      {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={24} height={24} />}
                                      {vendor === 'all' && <div className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"></div>}
                                      <span className={`text-sm font-medium ${predictedVendorFilter === vendor ? 'text-blue-600 dark:text-blue-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        {vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                              
                              {/* Category selector */}
                              <div className="space-y-3">
                                <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                  Filter Category
                                </h4>
                                <select 
                                  value={filteredCategory} 
                                  onChange={e => setFilteredCategory(e.target.value)} 
                                  className={`w-full p-3 border-2 rounded-xl text-sm font-medium transition-all focus:ring-2 focus:ring-blue-500 ${
                                    isDark 
                                      ? 'bg-gray-700 border-gray-600 text-white focus:border-blue-500' 
                                      : 'bg-white border-gray-300 text-gray-700 focus:border-blue-500'
                                  }`}
                                >
                                  {predictedCategories?.map(cat => (
                                    <option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>
                                      {cat.replace(/_/g, " ")}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              
                              {/* Action buttons */}
                              {!isPastOrdersView && (
                                <div className="space-y-3">
                                  <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                    Quick Actions
                                  </h4>
                                  <div className="grid grid-cols-2 gap-3">
                                    <button 
                                      onClick={handleSelectAll} 
                                      className="flex items-center justify-center gap-2 p-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-95"
                                    >
                                      <CheckSquare size={18} /> Select All
                                    </button>
                                    <button 
                                      onClick={handleSelectNone} 
                                      className="flex items-center justify-center gap-2 p-4 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-95"
                                    >
                                      <XSquare size={18} /> Clear All
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                          
                    case "shop":
                      return (
                        <div className="space-y-6">
                          {/* Store selector */}
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                              Choose Store
                            </h4>
                            <div className="grid grid-cols-2 gap-3">
                              {(["woolworths", "coles"] as Vendor[]).map(vendor => (
                                <button 
                                  key={vendor} 
                                  onClick={() => setShopVendor(vendor)} 
                                  className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 ${
                                    shopVendor === vendor 
                                      ? `border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 shadow-lg shadow-emerald-500/25` 
                                      : `border-gray-200 dark:border-gray-600 hover:border-emerald-300 hover:shadow-md ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`
                                  }`}
                                >
                                  <Image 
                                    src={vendor === 'woolworths' ? WoolLogo : ColesLogo} 
                                    alt={vendor} 
                                    width={24} 
                                    height={24} 
                                  />
                                  <span className={`font-medium ${shopVendor === vendor ? 'text-emerald-600 dark:text-emerald-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                          
                          {/* Category navigation with all three levels */}
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                              Browse Categories
                            </h4>
                            <div className="space-y-3">
                              {/* Dropdown 1: Departments */}
                              <select 
                                value={selectedDepartmentId ?? ""} 
                                onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
                                className={`w-full p-3 border-2 rounded-xl text-sm font-medium transition-all focus:ring-2 focus:ring-emerald-500 ${
                                  isDark 
                                    ? 'bg-gray-700 border-gray-600 text-white focus:border-emerald-500' 
                                    : 'bg-white border-gray-300 text-gray-700 focus:border-emerald-500'
                                }`}
                              >
                                {departments.map(dept => (
                                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                                ))}
                              </select>
                              
                              {/* Dropdown 2: Categories */}
                              {categories.length > 0 && (
                                <select 
                                  value={selectedCategoryId ?? ""} 
                                  onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} 
                                  className={`w-full p-3 border-2 rounded-xl text-sm font-medium transition-all focus:ring-2 focus:ring-emerald-500 ${
                                    isDark 
                                      ? 'bg-gray-700 border-gray-600 text-white focus:border-emerald-500' 
                                      : 'bg-white border-gray-300 text-gray-700 focus:border-emerald-500'
                                  }`}
                                >
                                  <option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>
                                  {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                  ))}
                                </select>
                              )}

                              {/* Dropdown 3: Sub-Categories */}
                              {subCategories.length > 0 && (
                                <select 
                                  value={selectedSubCategoryId ?? ""} 
                                  onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} 
                                  className={`w-full p-3 border-2 rounded-xl text-sm font-medium transition-all focus:ring-2 focus:ring-emerald-500 ${
                                    isDark 
                                      ? 'bg-gray-700 border-gray-600 text-white focus:border-emerald-500' 
                                      : 'bg-white border-gray-300 text-gray-700 focus:border-emerald-500'
                                  }`}
                                >
                                  <option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>
                                  {subCategories.map(subCat => (
                                    <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </div>
                          
                          {/* Search */}
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                              Search Products
                            </h4>
                            <div className={`rounded-xl border-2 overflow-hidden ${isDark ? 'border-gray-600' : 'border-gray-300'}`}>
                              <GrocerySearch 
                                mode={shopVendor} 
                                onSelect={(item) => onSearchSubmit(item.product_name)} 
                                onShowAll={onSearchSubmit} 
                                theme={theme} 
                                categoryId={activeShopCategoryId} 
                              />
                            </div>
                          </div>
                        </div>
                      );


                    case "specials":
                      return (
                        <div className="space-y-6">
                          <MobileSpecialsSection 
                            specialsStore={specialsStore} 
                            setSpecialsStore={setSpecialsStore} 
                            specialsFilter={specialsFilter} 
                            setSpecialsFilter={setSpecialsFilter} 
                            isDark={isDark} 
                          />
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                              Browse Categories
                            </h4>
                            <div className="space-y-3">
                              <select 
                                value={selectedSpecialsDepartmentId ?? ""} 
                                onChange={e => onSpecialsCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
                                className={`w-full p-3 border-2 rounded-xl text-sm font-medium transition-all focus:ring-2 focus:ring-orange-500 ${
                                  isDark 
                                    ? 'bg-gray-700 border-gray-600 text-white focus:border-orange-500' 
                                    : 'bg-white border-gray-300 text-gray-700 focus:border-orange-500'
                                }`}
                              >
                                {specialsDepartments.map(dept => (
                                  <option key={dept.id ?? 'all'} value={dept.id ?? ""}>{dept.name}</option>
                                ))}
                              </select>
                              {specialsCategories.length > 0 && (
                                <select 
                                  value={selectedSpecialsCategoryId ?? ""} 
                                  onChange={e => onSpecialsCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} 
                                  className={`w-full p-3 border-2 rounded-xl text-sm font-medium transition-all focus:ring-2 focus:ring-orange-500 ${
                                    isDark 
                                      ? 'bg-gray-700 border-gray-600 text-white focus:border-orange-500' 
                                      : 'bg-white border-gray-300 text-gray-700 focus:border-orange-500'
                                  }`}
                                >
                                  <option value="">All in {specialsDepartments.find(d => d.id === selectedSpecialsDepartmentId)?.name}</option>
                                  {specialsCategories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                  ))}
                                </select>
                              )}
                              {specialsSubCategories.length > 0 && (
                                <select 
                                  value={selectedSpecialsSubCategoryId ?? ""} 
                                  onChange={e => onSpecialsCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} 
                                  className={`w-full p-3 border-2 rounded-xl text-sm font-medium transition-all focus:ring-2 focus:ring-orange-500 ${
                                    isDark 
                                      ? 'bg-gray-700 border-gray-600 text-white focus:border-orange-500' 
                                      : 'bg-white border-gray-300 text-gray-700 focus:border-orange-500'
                                  }`}
                                >
                                  <option value="">All in {specialsCategories.find(c => c.id === selectedSpecialsCategoryId)?.name}</option>
                                  {specialsSubCategories.map(subCat => (
                                    <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    case "compare":
                      return (
                        <div className="space-y-6">
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                              Compare Stores
                            </h4>
                            <div className="space-y-3">
                              {(["all", "woolworths", "coles"] as const).map(vendor => (
                                <button 
                                  key={vendor} 
                                  onClick={() => setComparisonStoreFilter(vendor)} 
                                  className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 w-full ${
                                    comparisonStoreFilter === vendor 
                                      ? `border-purple-500 bg-purple-50 dark:bg-purple-900/30 shadow-lg shadow-purple-500/25` 
                                      : `border-gray-200 dark:border-gray-600 hover:border-purple-300 hover:shadow-md ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`
                                  }`}
                                >
                                  {vendor !== 'all' && (
                                    <Image 
                                      src={vendor === 'woolworths' ? WoolLogo : ColesLogo} 
                                      alt={vendor} 
                                      width={24} 
                                      height={24} 
                                    />
                                  )}
                                  {vendor === 'all' && <div className="w-6 h-6 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"></div>}
                                  <span className={`font-medium ${comparisonStoreFilter === vendor ? 'text-purple-600 dark:text-purple-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    {comparisonFilterLabels[vendor]}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    default:
                      return null;
                  }
                })()}
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
} 
  const activeDesktopCard = mobileCards.find(card => card.id === viewMode);

  return (
    <div className="mb-6">
    <div className={`rounded-2xl shadow-xl border ${isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'}`}>
        
        {/* Enhanced Desktop Tab Cards */}
        <div className="p-6 border-b">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {mobileCards.map((card) => {
              const Icon = card.icon;
              const isActive = viewMode === card.id;
              return (
                <button
                  id={`tour-tab-${card.id}`}
                  key={card.id}
                  onClick={() => {
                    setViewMode(card.id);
                    if (card.id === "compare") {
                      onNavigateToCompare();
                    }
                  }}
                  className={`group relative overflow-hidden rounded-2xl transition-all duration-500 transform ${
                    isActive 
                      ? `scale-105 shadow-2xl ${card.glowColor} bg-gradient-to-br ${card.gradient}` 
                      : `hover:scale-102 shadow-lg hover:shadow-xl ${isDark ? 'bg-gradient-to-br from-gray-700 to-gray-600 hover:from-gray-600 hover:to-gray-500' : 'bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200'}`
                  }`}
                >
                  {/* Background Pattern for Active Card */}
                  {isActive && (
                    <div className="absolute inset-0 opacity-10">
                      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/20 via-transparent to-transparent"></div>
                      <div className="absolute -top-4 -right-4 w-32 h-32 bg-white/10 rounded-full blur-xl"></div>
                      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/10 rounded-full blur-lg"></div>
                    </div>
                  )}
                  
                  {/* Card Content */}
                  {/* FIX: Changed layout to flex-row and adjusted alignment/padding */}
                  <div className="relative p-6 flex flex-row items-center text-left">
                    {/* Icon Container */}
                    {/* FIX: Changed margin from bottom (mb-4) to right (mr-4) */}
                    <div className="relative mr-4">
                      <div className={`p-3 rounded-xl transition-all duration-300 ${
                        isActive 
                          ? 'bg-white/20 backdrop-blur-sm shadow-lg' 
                          : `${isDark ? 'bg-gray-600/50 group-hover:bg-gray-500/70' : 'bg-gray-200/70 group-hover:bg-gray-300/80'}`
                      }`}>
                        <Icon 
                          size={28} 
                          className={`transition-all duration-300 ${
                            isActive 
                              ? 'text-white drop-shadow-lg' 
                              : isDark ? 'text-gray-300 group-hover:text-white' : 'text-gray-700 group-hover:text-gray-900'
                          }`} 
                        />
                      </div>
                    </div>

                    {/* Text Content */}
                    <div className="flex-1"> {/* Added flex-1 to take available space */}
                      <h3 className={`font-bold text-base transition-all duration-300 ${
                        isActive 
                          ? 'text-white drop-shadow-md' 
                          : isDark ? 'text-gray-200 group-hover:text-white' : 'text-gray-800 group-hover:text-gray-900'
                      }`}>
                        {card.title}
                      </h3>
                      <p className={`text-xs transition-all duration-300 leading-snug ${ // used leading-snug for tighter line-height
                        isActive 
                          ? 'text-white/80' 
                          : isDark ? 'text-gray-400 group-hover:text-gray-300' : 'text-gray-600 group-hover:text-gray-700'
                      }`}>
                        {card.description}
                      </p>
                    </div>

                    {/* Active Indicator */}
                    {isActive && (
                      <div className="absolute top-3 right-3 w-2 h-2 bg-white rounded-full animate-pulse shadow-lg"></div>
                    )}                    
                    {/* Hover Effect Overlay */}
                    <div className={`absolute inset-0 rounded-2xl transition-all duration-300 ${
                      isActive 
                        ? 'bg-transparent' 
                        : 'bg-gradient-to-t from-transparent via-transparent to-white/5 opacity-0 group-hover:opacity-100'
                    }`}></div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Sections */}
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
<div className={`p-3 border-t flex flex-col md:flex-row flex-wrap items-center gap-3 min-h-[58px] ${isDark ? 'border-gray-600' : 'bg-gray-50'}`}>
            {/* Dropdown 1: Departments (Level 0) */}
            <select value={selectedDepartmentId ?? ""} onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                {departments.map(dept => (<option key={dept.id} value={dept.id}>{dept.name}</option>))}
            </select>

            {/* Conditionally show either Specials filter or Category dropdown */}
            {isShowingSpecials ? (
                <select value={specialsSubFilter} onChange={e => onSpecialsSubFilterChange(e.target.value)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                    <option value="all_current_specials">All Specials</option>
                    <option value="on_my_past_orders" disabled={loadingPastOrders || !userId || pastOrderProductIds.size === 0}>
                    {loadingPastOrders ? "Loading..." : `My Past Orders (${pastOrderProductIds.size})`}
                    </option>
                </select>
            ) : categories.length > 0 ? (
                // Dropdown 2: Categories (Level 1)
                <select value={selectedCategoryId ?? ""} onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                    <option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>
                    {categories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
                </select>
            ) : null}

            {/* Dropdown 3: Sub-Categories (Level 2) */}
            {!isShowingSpecials && subCategories.length > 0 && (
                <select value={selectedSubCategoryId ?? ""} onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                    <option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>
                    {subCategories.map(subCat => (
                      <option key={subCat.id} value={subCat.id}>
                        &nbsp;&nbsp;— {subCat.name} 
                      </option>
                    ))}
                </select>
            )}

            {/* The search bar remains at the end */}
            <div className="flex-grow w-full md:w-auto min-w-[250px]">
                <GrocerySearch mode={shopVendor} onSelect={(item) => onSearchSubmit(item.product_name)} onShowAll={onSearchSubmit} theme={theme} categoryId={activeShopCategoryId} />
            </div>
          </div>
             </>
          )}

            {viewMode === 'specials' && (
              <>
                <DesktopSpecialsSection
                    specialsStore={specialsStore}
                    setSpecialsStore={setSpecialsStore}
                    specialsFilter={specialsFilter}
                    setSpecialsFilter={setSpecialsFilter}
                    isDark={isDark}
                />
                <div className={`p-3 border-t flex flex-col md:flex-row flex-wrap items-center gap-3 min-h-[58px] ${isDark ? 'border-gray-600 bg-gray-700/50' : 'bg-gray-50 border-gray-200'}`}>
                    <select value={selectedSpecialsDepartmentId ?? ""} onChange={e => onSpecialsCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                        {specialsDepartments.map(dept => (<option key={dept.id ?? 'all'} value={dept.id ?? ""}>{dept.name}</option>))}
                    </select>
                    {specialsCategories.length > 0 && (
                        <select value={selectedSpecialsCategoryId ?? ""} onChange={e => onSpecialsCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                            <option value="">All in {specialsDepartments.find(d => d.id === selectedSpecialsDepartmentId)?.name}</option>
                            {specialsCategories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
                        </select>
                    )}
                    {specialsSubCategories.length > 0 && (
                        <select value={selectedSpecialsSubCategoryId ?? ""} onChange={e => onSpecialsCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                            <option value="">All in {specialsCategories.find(c => c.id === selectedSpecialsCategoryId)?.name}</option>
                            {specialsSubCategories.map(subCat => (<option key={subCat.id} value={subCat.id}>{subCat.name}</option>))}
                        </select>
                    )}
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

        </div>
      </div>
    </div>
  );
}