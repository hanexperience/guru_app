// EnhancedControls.tsx
"use client";
// --- (Imports remain the same) ---
import React, { useState, FC, useRef, useEffect } from "react";
import Image from 'next/image';
// --- ⭐️ ADDED 'Clock' ICON ---
import { Settings, BarChart3 as BarChartIcon, Sparkles, PlayCircle, CheckSquare, XSquare, ShoppingCart, TrendingUp, ChevronRight, RefreshCw, ShoppingBag, Search, ChevronLeft, Clock } from "lucide-react";
import GrocerySearch, { SearchSuggestion } from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "../smart_groceries/ShopProductsSection";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { 
  AnalyzeResponse, Axis 
} from '../app/types';
// --- ⭐️ IMPORTED THE FILTER CARDS ---
import { 
  DesktopSpecialsSection, 
  MobileSpecialsSection, 
  SpecialsFilterCards // ⭐️
} from '../components/SpecialsFilterControls';
import UpgradePopup from '../components/UpgradePopup';
import { motion, AnimatePresence } from "framer-motion";
import CreditsDisplay from '../components/CreditsDisplay';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

import { MainView, ShopView } from '../smart_groceries/page';

export type SpecialsFilterType = 'for_you' | 'all' | 'half_price' | 'big_discounts' | 'past_orders' | 'trending' | 'new_deals' | 'clearance';

const allAxes: Axis[] = ['diet', 'budget', 'allergies', 'sustainability', 'protein', 'sugar'];

const comparisonFilterLabels: Record<"all" | "woolworths" | "coles", string> = { all: "Cross-Store", woolworths: "Woolworths Only", coles: "Coles Only" };

// ... (SyncDropdown component remains unchanged) ...
const SyncDropdown = ({ onStartWoolworthsSync, onStartColesSync, isDark, extensionInstalled, onShowInstallPrompt }: { onStartWoolworthsSync: () => void; onStartColesSync: () => void; isDark: boolean; extensionInstalled: boolean; onShowInstallPrompt: () => void; }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleButtonClick = () => {
    if (extensionInstalled) {
      setIsOpen(!isOpen);
    } else {
      onShowInstallPrompt();
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleButtonClick}
        className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-xl border transition-colors duration-200 focus:ring-1 focus:ring-offset-2 focus:outline-none ${
          isDark
            ? "bg-gray-700 border-gray-600 hover:bg-gray-600 text-white focus:ring-blue-500"
            : "bg-white border-gray-300 hover:bg-gray-50 text-gray-800 focus:ring-blue-500 shadow-sm"
        }`}
      >
        <RefreshCw size={16} />
        <span>Update Purchase History</span>
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className={`absolute top-full right-0 mt-2 w-56 rounded-xl shadow-2xl border z-50 ${
              isDark ? "bg-gray-800 border-gray-600" : "bg-white border-gray-200"
            }`}
          >
            <div className="p-3 space-y-1">
              <button
                onClick={() => { onStartWoolworthsSync(); setIsOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors duration-150 ${isDark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-50"}`}
              >
                <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />
                <span className="font-medium">Sync Woolworths</span>
              </button>
              <button
                onClick={() => { onStartColesSync(); setIsOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors duration-150 ${isDark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-50"}`}
              >
                <Image src={ColesLogo} alt="Coles" width={18} height={18} />
                <span className="font-medium">Sync Coles</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};


// ... (DesktopContextHeader component remains unchanged) ...
// This component is now used conditionally inside the filter panels
const DesktopContextHeader = ({
  currentViewMode,
  isDarkTheme,
  predictedVendorFilter, setPredictedVendorFilter,
  shopVendor, setShopVendor,
  comparisonStoreFilter, setComparisonStoreFilter,
  handleSelectAll, handleSelectNone, predictionView, 
  specialsStore, setSpecialsStore,
  onStartWoolworthsSync, onStartColesSync,
  extensionInstalled, onShowInstallPrompt,
  onStoreSelect,
  isMobile,
  // --- ADDED PROPS ---
  isForcingChoice,
  setIsForcingChoice,
}: {
  currentViewMode: 'predicted' | 'browse' | 'specials' | 'compare' | string;
  isDarkTheme: boolean;
  predictedVendorFilter: "all" | "woolworths" | "coles" | null; // <-- Updated type
  setPredictedVendorFilter: (val: "all" | "woolworths" | "coles" | null) => void; // <-- Updated type
  shopVendor: string;
  setShopVendor: (v: string) => void;
  comparisonStoreFilter: "all" | "woolworths" | "coles";
  setComparisonStoreFilter: (val: "all" | "woolworths" | "coles") => void;
  handleSelectAll: () => void;
  handleSelectNone: () => void;
  predictionView: 'next' | 'past';
  specialsStore?: string;
  setSpecialsStore?: (v: string) => void;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
  extensionInstalled: boolean;
  onShowInstallPrompt: () => void;
  onStoreSelect?: () => void;
  isMobile: boolean;
  // --- ADDED PROP TYPES ---
  isForcingChoice: boolean;
  setIsForcingChoice: (val: boolean) => void;
}) => {
  const headerTitle =
    (currentViewMode === "predicted" || currentViewMode === "browse" || currentViewMode === "specials") ? "Shop At" : "Compare Stores";

return (
    <div className={`flex flex-col lg:flex-row items-stretch lg:items-center lg:justify-center p-4 border-b gap-4 lg:gap-6 lg:relative ${isDarkTheme ? `bg-gradient-to-r from-gray-800 to-gray-750 border-gray-600` : `bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200`}`}>      
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6"> 
        <div className={`flex flex-col sm:flex-row items-stretch sm:items-center rounded-xl border overflow-hidden shadow-sm w-full sm:w-auto ${isDarkTheme ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-300'}`}>
          <div className={`px-4 py-3 text-sm font-semibold border-b sm:border-b-0 sm:border-r text-center sm:text-left ${isDarkTheme ? `bg-gray-700 text-gray-300 border-gray-600` : `bg-gray-100 text-gray-600 border-gray-300`}`}>{headerTitle}</div>
          <div className="flex flex-row flex-1" id={currentViewMode === 'compare' ? 'tour-compare-filters' : undefined}>
              
              {currentViewMode === "predicted" ? (
                (["all", "woolworths", "coles"] as const).map(vendor => {
                  // --- FIX: Use this 'isActive' variable ---
                  const isActive = !isForcingChoice && predictedVendorFilter === vendor;
                  return (
                    <button 
                      key={vendor} 
                      onClick={() => { 
                        setPredictedVendorFilter(vendor); 
                        setIsForcingChoice(false); // <-- Reset illusion
                        onStoreSelect?.(); // <-- Call for 'all' as well
                      }}
                      // --- FIX: Use 'isActive' here ---
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm border-r last:border-r-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${
                        isActive ? `bg-blue-500 text-white focus:ring-blue-300` : isDarkTheme ? `text-gray-300 hover:bg-gray-700 focus:ring-blue-400` : `text-gray-700 hover:bg-gray-50 focus:ring-blue-400`
                      }`}
                    >
                      {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />}
                      {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={18} height={18} />}
                      <span className="font-medium">{vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                    </button>
                  )
                })
              ) : currentViewMode === "browse" ? ( 
                (["woolworths", "coles"] as string[]).map(vendor => {
                  // --- FIX: Use this 'isActive' variable ---
                  const isActive = !isForcingChoice && shopVendor === vendor;
                  return (
                    <button 
                      key={vendor} 
                      onClick={() => { 
                        setShopVendor(vendor);
                        setIsForcingChoice(false); // <-- Reset illusion
                        onStoreSelect?.(); 
                      }}
                      // --- FIX: Use 'isActive' here ---
                      className={`flex items-center gap-3 px-5 py-3 text-sm border-r last:border-r-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${
                        isActive ? 'bg-emerald-500 text-white focus:ring-emerald-300' : isDarkTheme ? 'text-gray-300 hover:bg-gray-700 focus:ring-emerald-400' : 'text-gray-700 hover:bg-gray-50 focus:ring-emerald-400'
                      }`}
                    >
                      {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />}
                      {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={18} height={18} />}
                      <span className="font-medium">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                    </button>
                  )
                })
              ) : currentViewMode === "specials" && setSpecialsStore ? (
                (["woolworths", "coles"] as string[]).map(vendor => {
                  // --- FIX: Add 'isActive' and update 'onClick' ---
                  const isActive = !isForcingChoice && specialsStore === vendor;
                  return (
                    <button 
                      key={vendor} 
                      onClick={() => { 
                        setSpecialsStore(vendor); 
                        setIsForcingChoice(false); // <-- Reset illusion
                        onStoreSelect?.(); 
                      }}
                      // --- FIX: Use 'isActive' here ---
                      className={`flex items-center gap-3 px-5 py-3 text-sm border-r last:border-r-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${
                        isActive ? 'bg-orange-500 text-white focus:ring-orange-300' : isDarkTheme ? 'text-gray-300 hover:bg-gray-700 focus:ring-orange-400' : 'text-gray-700 hover:bg-gray-50 focus:ring-orange-400'
                      }`}
                    >
                      {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />}
                      {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={18} height={18} />}
                      <span className="font-medium">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                    </button>
                  )
                })
              ) : currentViewMode === "compare" ? ( 
                (["all", "woolworths", "coles"] as const).map(vendor => (
                  <button 
                    key={vendor} 
                    onClick={() => setComparisonStoreFilter(vendor)} 
                    className={`flex items-center gap-3 px-4 py-3 text-sm border-r last:border-r-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${comparisonStoreFilter === vendor ? `bg-purple-500 text-white focus:ring-purple-300` : isDarkTheme ? `text-gray-300 hover:bg-gray-700 focus:ring-purple-400` : `text-gray-700 hover:bg-gray-50 focus:ring-purple-400`}`}
                  >
                    {vendor !== 'all' && <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={18} height={18} />}
                    <span className="whitespace-nowrap font-medium">
                      {isMobile ? 
                        (vendor === 'all' ? 'Cross-Store' : vendor === 'woolworths' ? 'Woolworths' : 'Coles') : 
                        comparisonFilterLabels[vendor]
                      }
                    </span>
                  </button>
                ))
              ) : null}
            </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-4 lg:absolute lg:right-6 lg:top-1/2 lg:-translate-y-1/2">
        {currentViewMode === "predicted" && (
          <div className={`flex rounded-lg overflow-hidden`}>
          </div>
        )}
        {currentViewMode === 'predicted' && (
          <SyncDropdown onStartWoolworthsSync={onStartWoolworthsSync} onStartColesSync={onStartColesSync} isDark={isDarkTheme} extensionInstalled={extensionInstalled} onShowInstallPrompt={onShowInstallPrompt} />
        )}
      </div>
    </div>
  );
};

// ... (Panel2Content component remains unchanged from your file) ...
const Panel2Content = ({
  shopView, isDark, onBack,
  shopVendor, specialsStore, predictedVendorFilter,
  // "Predicted" (For You) Props
  filteredCategory, setFilteredCategory, predictedCategories = [],
  predictionView, setPredictionView,
  handleSelectAll, handleSelectNone,
  // "Browse" Props
  departments, categories, subCategories,
  selectedDepartmentId, selectedCategoryId, selectedSubCategoryId,
  onShopCategoryChange, onSearchSubmit, activeShopCategoryId,
  shopSearchQuery, onShopSearchQueryChange, onCategorySelect,
  isShowingSpecials, specialsSubFilter, onSpecialsSubFilterChange,
  // "Specials" Props
  specialsStore: specialsStoreForFilter, 
  setSpecialsStore, specialsFilter, setSpecialsFilter,
  specialsDepartments, specialsCategories, specialsSubCategories,
  selectedSpecialsDepartmentId, selectedSpecialsCategoryId, selectedSpecialsSubCategoryId,
  onSpecialsCategoryChange, onSpecialsSearchSubmit,
  specialsSearchQuery, onSpecialsSearchQueryChange,
  // Sync props for DesktopSpecialsSection
  onStartWoolworthsSync, onStartColesSync,
  extensionInstalled, onShowInstallPrompt,
  theme,
  // ⭐️ ADDED isMobile PROP
  isMobile,
}: {
  shopView: 'predicted' | 'browse' | 'specials' | string;
  isDark: boolean;
  onBack: () => void;
  shopVendor: string;
  specialsStore: string;
  predictedVendorFilter: "all" | "woolworths" | "coles" | null; // <-- Updated type
  // All filter props
  filteredCategory: string;
  setFilteredCategory: (category: string) => void;
  predictedCategories: string[];
  predictionView: 'next' | 'past';
  setPredictionView: (view: 'next' | 'past') => void;
  handleSelectAll: () => void;
  handleSelectNone: () => void;
  departments: any[];
  categories: any[];
  subCategories: any[];
  selectedDepartmentId: number | null;
  selectedCategoryId: number | null;
  selectedSubCategoryId: number | null;
  onShopCategoryChange: (level: number, id: number | null) => void;
  onSearchSubmit: (query: string) => void;
  activeShopCategoryId: number | null;
  shopSearchQuery: string;
  onShopSearchQueryChange: (query: string) => void;
  onCategorySelect: (suggestion: any) => void;
  isShowingSpecials: boolean;
  specialsSubFilter: string;
  onSpecialsSubFilterChange: (filter: string) => void;
  setSpecialsStore: (v: string) => void;
  specialsFilter: 'for_you' | 'all' | 'half_price' | 'big_discounts' | 'past_orders' | 'trending' | 'new_deals' | 'clearance' | string;
  setSpecialsFilter: (filter: string) => void;
  specialsDepartments: any[];
  specialsCategories: any[];
  specialsSubCategories: any[];
  selectedSpecialsDepartmentId: number | null;
  selectedSpecialsCategoryId: number | null;
  selectedSpecialsSubCategoryId: number | null;
  onSpecialsCategoryChange: (level: number, id: number | null) => void;
  onSpecialsSearchSubmit: (query: string) => void;
  specialsSearchQuery: string;
  onSpecialsSearchQueryChange: (query: string) => void;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
  extensionInstalled: boolean;
  onShowInstallPrompt: () => void;
  theme: "light" | "dark";
  // ⭐️ ADDED isMobile PROP
  isMobile: boolean;
}) => {
  
  const getBackIcon = () => {
    let vendor: string | null = "all";
    if (shopView === 'browse') vendor = shopVendor;
    if (shopView === 'specials') vendor = specialsStore;
    if (shopView === 'predicted') vendor = predictedVendorFilter;

    if (vendor === 'woolworths') return <Image src={WoolLogo} alt="Woolworths" width={20} height={20} className="rounded-sm" />;
    if (vendor === 'coles') return <Image src={ColesLogo} alt="Coles" width={20} height={20} className="rounded-sm" />;
    return <ShoppingBag size={18} className={`${isDark ? 'text-gray-400' : 'text-gray-500'}`} />; 
  };

  const BackButton = () => (
    <button
      onClick={onBack}
      className={`flex-shrink-0 flex items-center gap-2 text-sm font-medium rounded-lg px-3 py-2 transition-colors ${isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}
    >
      <ChevronLeft size={18} />
      {getBackIcon()}
      <span className="font-semibold whitespace-nowrap">Change Store</span>
    </button>
  );

  return (
    <div className="w-full"> 
      {shopView === 'predicted' && (
        // --- ⭐️ REBUILT "FOR YOU" PANEL ---
        <div className={`p-4 flex flex-col gap-4 ${isDark ? 'bg-gray-800/50' : 'bg-gray-50/50'}`}>
            <BackButton />
            
            {/* --- NEW MOBILE LAYOUT --- */}
            {isMobile ? (
                <>
                    {/* Task 3: New Buttons */}
                    <div className="grid grid-cols-2 gap-2">
                        {/* Next Shop Button */}
                        <button
                            onClick={() => setPredictionView('next')}
                            className={`group relative p-1.5 rounded-xl border-2 transition-all duration-300 transform ${
                                predictionView === 'next'
                                ? 'border-transparent bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg scale-105'
                                : isDark
                                ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 hover:border-gray-500'
                                : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300'
                            }`}
                            style={{ height: '4.5rem' }}
                            id="prediction-view-next-button"
                        >
                            <div className="flex flex-col items-center text-center">
                                <div className={`p-1 rounded-lg mb-0.5 transition-all ${
                                    predictionView === 'next' ? 'bg-white/20' : isDark ? 'bg-gray-600 group-hover:bg-gray-500' : 'bg-gray-100 group-hover:bg-gray-200'
                                }`}>
                                    <TrendingUp size={16} className={predictionView === 'next' ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-600'} />
                                </div>
                                <span className={`font-semibold text-xs leading-tight ${predictionView === 'next' ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Next Shop
                                </span>
                                <span className={`text-[10px] mt-0.5 opacity-80 leading-tight ${predictionView === 'next' ? 'text-white/80' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    AI-powered list
                                </span>
                            </div>
                        </button>
                        
                        {/* Past Orders Button */}
                        <button
                            onClick={() => setPredictionView('past')}
                            className={`group relative p-1.5 rounded-xl border-2 transition-all duration-300 transform ${
                                predictionView === 'past'
                                ? 'border-transparent bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg scale-105'
                                : isDark
                                ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 hover:border-gray-500'
                                : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300'
                            }`}
                            style={{ height: '4.5rem' }}
                            id="prediction-view-past-button"
                        >
                            <div className="flex flex-col items-center text-center">
                                <div className={`p-1 rounded-lg mb-0.5 transition-all ${
                                    predictionView === 'past' ? 'bg-white/20' : isDark ? 'bg-gray-600 group-hover:bg-gray-500' : 'bg-gray-100 group-hover:bg-gray-200'
                                }`}>
                                    <Clock size={16} className={predictionView === 'past' ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-600'} />
                                </div>
                                <span className={`font-semibold text-xs leading-tight ${predictionView === 'past' ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    Past Orders
                                </span>
                                <span className={`text-[10px] mt-0.5 opacity-80 leading-tight ${predictionView === 'past' ? 'text-white/80' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Your full history
                                </span>
                            </div>
                        </button>
                    </div>

                    {/* Task 4: All/None Buttons */}
                    <div className={`flex rounded-lg overflow-hidden border shadow-sm ${isDark ? 'border-gray-600' : 'border-gray-300'} w-full`}>
                        <button
                            onClick={handleSelectAll}
                            disabled={predictionView === 'past'}
                            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors focus:z-10 focus:ring-1 focus:ring-offset-0 focus:outline-none border-r ${isDark ? 'border-gray-600' : 'border-gray-300'} ${
                                predictionView !== 'past'
                                    ? (isDark ? 'bg-gray-750 hover:bg-gray-700 text-blue-400 focus:ring-blue-500' : 'bg-white hover:bg-gray-50 text-blue-500 focus:ring-blue-400')
                                    : (isDark ? `bg-gray-700 text-gray-500 cursor-not-allowed` : `bg-gray-100 text-gray-400 cursor-not-allowed`)
                            }`}
                        >
                            <CheckSquare size={14} />
                            <span>All</span>
                        </button>
                        <button
                            onClick={handleSelectNone}
                            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors focus:z-10 focus:ring-1 focus:ring-offset-0 focus:outline-none ${
                                isDark
                                    ? 'bg-gray-750 hover:bg-gray-700 text-red-400 focus:ring-red-500'
                                    : 'bg-white hover:bg-gray-50 text-red-500 focus:ring-red-400'
                            }`}
                        >
                            <XSquare size={14} />
                            <span>None</span>
                        </button>
                    </div>

                    {/* Category Filter */}
                    <div className="flex items-center gap-2 w-full">
                        <label htmlFor="predicted-category-filter" className={`text-sm font-semibold whitespace-nowrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            Filter:
                        </label>
                        <select 
                            id="predicted-category-filter" 
                            value={filteredCategory} 
                            onChange={e => setFilteredCategory(e.target.value)} 
                            className={`px-3 py-2 border rounded-xl text-sm focus:ring-1 w-full max-w-xs transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 text-white focus:ring-blue-500 focus:border-transparent' : 'bg-white border-gray-300 text-gray-700 focus:ring-blue-500 focus:border-transparent shadow-sm'}`}
                        >
                            {predictedCategories?.map(cat => (
                                <option key={cat} value={cat}>{cat.replace(/_/g, " ")}</option>
                            ))}
                        </select>
                    </div>
                </>
            ) : (
                <>
                    {/* --- ORIGINAL DESKTOP LAYOUT --- */}
                    <div className="flex-1 flex flex-col sm:flex-row justify-center items-center gap-4 order-3 sm:order-2 w-full sm:w-auto">
                        <div className="flex items-center justify-center gap-3 w-full sm:w-auto max-w-sm">
                          <div className="flex gap-2 sm:w-auto">
                              <button
                                  id="prediction-view-next-button"
                                  onClick={() => setPredictionView('next')}
                                  className={`whitespace-nowrap px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 ${
                                    predictionView === 'next' 
                                      ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-md scale-105' 
                                      : isDark 
                                      ? 'bg-gradient-to-br from-gray-700 to-gray-600 text-gray-300 shadow-sm hover:scale-102' 
                                      : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 shadow-sm hover:scale-102'
                                  }`}
                              >
                                  Next Shop
                              </button>
                              <button
                                  id="prediction-view-past-button"
                                  onClick={() => setPredictionView('past')}
                                  className={`whitespace-nowrap px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 ${
                                    predictionView === 'past' 
                                      ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-md scale-105' 
                                      : isDark 
                                      ? 'bg-gradient-to-br from-gray-700 to-gray-600 text-gray-300 shadow-sm hover:scale-102' 
                                      : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 shadow-sm hover:scale-102'
                                  }`}
                              >
                                  Past Orders
                              </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 w-full sm:w-auto max-w-sm">
                            <label htmlFor="predicted-category-filter" className={`text-sm font-semibold whitespace-nowrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                Filter:
                            </label>
                            <select 
                                id="predicted-category-filter" 
                                value={filteredCategory} 
                                onChange={e => setFilteredCategory(e.target.value)} 
                                className={`px-3 py-2 border rounded-xl text-sm focus:ring-1 w-full max-w-xs transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 text-white focus:ring-blue-500 focus:border-transparent' : 'bg-white border-gray-300 text-gray-700 focus:ring-blue-500 focus:border-transparent shadow-sm'}`}
                            >
                                {predictedCategories?.map(cat => (
                                    <option key={cat} value={cat}>{cat.replace(/_/g, " ")}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className={`flex rounded-lg overflow-hidden border shadow-sm order-2 sm:order-3 ${isDark ? 'border-gray-600' : 'border-gray-300'} w-auto`}>
                        <button
                            onClick={handleSelectAll}
                            disabled={predictionView === 'past'}
                            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors focus:z-10 focus:ring-1 focus:ring-offset-0 focus:outline-none border-r ${isDark ? 'border-gray-600' : 'border-gray-300'} ${
                                predictionView !== 'past'
                                    ? (isDark ? 'bg-gray-750 hover:bg-gray-700 text-blue-400 focus:ring-blue-500' : 'bg-white hover:bg-gray-50 text-blue-500 focus:ring-blue-400')
                                    : (isDark ? `bg-gray-700 text-gray-500 cursor-not-allowed` : `bg-gray-100 text-gray-400 cursor-not-allowed`)
                            }`}
                        >
                            <CheckSquare size={14} />
                            <span>All</span>
                        </button>
                        <button
                            onClick={handleSelectNone}
                            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors focus:z-10 focus:ring-1 focus:ring-offset-0 focus:outline-none ${
                                isDark
                                    ? 'bg-gray-750 hover:bg-gray-700 text-red-400 focus:ring-red-500'
                                    : 'bg-white hover:bg-gray-50 text-red-500 focus:ring-red-400'
                            }`}
                        >
                            <XSquare size={14} />
                            <span>None</span>
                        </button>
                    </div>
                </>
            )}
        </div>
      )}
      
      {shopView === 'browse' && (
        <div className={`p-4 flex flex-col lg:flex-row flex-wrap items-center gap-4 ${isDark ? 'border-gray-700 bg-gray-800/50' : 'bg-gray-50/50'}`}>            
            <BackButton />              
            <select 
              value={selectedDepartmentId ?? ""} 
              onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
              className={`p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-emerald-500 focus:border-transparent w-full lg:w-auto transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 shadow-sm' : 'bg-white border-gray-300 shadow-sm'}`}
            >
                <option value="">All Categories</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
            </select>
            
            {isShowingSpecials ? (
              <select
                value={specialsSubFilter}
                onChange={(e) => onSpecialsSubFilterChange(e.target.value)}
                className={`p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-emerald-500 focus:border-transparent w-full lg:w-auto transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 shadow-sm' : 'bg-white border-gray-300 shadow-sm'}`}
              >
                <option value="all_pantry">All in Pantry</option>
              </select>
            ) : categories.length > 0 ? (
              <select 
                value={selectedCategoryId ?? ""} 
                onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} 
                className={`p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-emerald-500 focus:border-transparent w-full lg:w-auto transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 shadow-sm' : 'bg-white border-gray-300 shadow-sm'}`}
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
                className={`p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-emerald-500 focus:border-transparent w-full lg:w-auto transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 shadow-sm' : 'bg-white border-gray-300 shadow-sm'}`}
              >
                <option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>
                {subCategories.map(subCat => (
                  <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                ))}
              </select>
            )}
            
            <div className="flex-grow w-full lg:w-auto min-w-[300px]">
              <div className={`rounded-xl border-2 focus-within:ring-1 focus-within:ring-emerald-500 ${isDark ? 'border-gray-600' : 'border-gray-300'}`}>
                <GrocerySearch
                  query={shopSearchQuery}
                  onQueryChange={onShopSearchQueryChange}
                  onCategorySelect={onCategorySelect}
                  mode={shopVendor}
                  onSelect={(item) => onSearchSubmit(item.product_name)}
                  onShowAll={onSearchSubmit}
                  theme={isDark ? 'dark' : 'light'}
                  categoryId={activeShopCategoryId}
                /> 
              </div>
            </div>
        </div>
      )}

      {shopView === 'specials' && (
        // --- ⭐️ REBUILT "SPECIALS" PANEL ---
        <>
            {/* --- NEW: Mobile Filter Cards --- */}
            {isMobile && (
                <SpecialsFilterCards 
                    specialsFilter={specialsFilter as SpecialsFilterType}
                    setSpecialsFilter={setSpecialsFilter as (filter: SpecialsFilterType) => void}
                    isDark={isDark}
                />
            )}
            
            <div className={`p-4 flex flex-col lg:flex-row flex-wrap items-center gap-4 ${isDark ? 'bg-gray-800/50' : 'bg-gray-50/50'}`}>              
                <BackButton />
                <select 
                  value={selectedSpecialsDepartmentId ?? ""} 
                  onChange={e => onSpecialsCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
                  className={`p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-orange-500 focus:border-transparent w-full lg:w-auto transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 shadow-sm' : 'bg-white border-gray-300 shadow-sm'}`}
                >
                  {specialsDepartments.map(dept => (
                    <option key={dept.id ?? 'all'} value={dept.id ?? ""}>{dept.name}</option>
                  ))}
                </select>
                
                {specialsCategories.length > 0 && (
                  <select 
                    value={selectedSpecialsCategoryId ?? ""} 
                    onChange={e => onSpecialsCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} 
                    className={`p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-orange-500 focus:border-transparent w-full lg:w-auto transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 shadow-sm' : 'bg-white border-gray-300 shadow-sm'}`}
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
                    className={`p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-orange-500 focus:border-transparent w-full lg:w-auto transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 shadow-sm' : 'bg-white border-gray-300 shadow-sm'}`}
                  >
                    <option value="">All in {specialsCategories.find(c => c.id === selectedSpecialsCategoryId)?.name}</option>
                    {specialsSubCategories.map(subCat => (
                      <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                    ))}
                  </select>
                )}
                
                <div className="flex-grow w-full lg:w-auto min-w-[300px]">
                  <div className={`rounded-xl border-2 focus-within:ring-1 focus-within:ring-orange-500 ${isDark ? 'border-gray-600' : 'border-gray-300'}`}>
                      <GrocerySearch
                      query={specialsSearchQuery}
                      onQueryChange={onSpecialsSearchQueryChange}
                      mode={specialsStoreForFilter}
                      onSelect={(item) => onSpecialsSearchSubmit(item.product_name)}
                      onShowAll={onSpecialsSearchSubmit}
                      onCategorySelect={onCategorySelect}
                      theme={isDark ? 'dark' : 'light'}
                      categoryId={null}
                    />
                  </div>
                </div>
            </div>
            
            {/* --- MODIFIED: Desktop Filter Cards --- */}
            {!isMobile && (
                <SpecialsFilterCards 
                    specialsFilter={specialsFilter as SpecialsFilterType}
                    setSpecialsFilter={setSpecialsFilter as (filter: SpecialsFilterType) => void}
                    isDark={isDark}
                />
            )}
        </>
      )}
    </div>
  );
};

// --- Props Interface ---
interface EnhancedControlsProps {
  mainView: MainView;
  onMainViewChange: (view: MainView) => void;
  shopView: ShopView;
  onShopViewChange: (view: ShopView) => void;
  cartItemCount: number;

  theme: "light" | "dark";
  
  // "Predicted" (For You) Props
  filteredCategory: string;
  setFilteredCategory: (category: string) => void;
  predictedCategories: string[];
  predictedVendorFilter: "all" | "woolworths" | "coles" | null; // <-- Updated type
  setPredictedVendorFilter: (vendor: "all" | "woolworths" | "coles" | null) => void; // <-- Updated type
  predictionView: 'next' | 'past';
  setPredictionView: (view: 'next' | 'past') => void;
  handleSelectAll: () => void;
  handleSelectNone: () => void;

  // "Browse" Props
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
  activeShopCategoryId: number | null;
  shopSearchQuery: string;
  onShopSearchQueryChange: (query: string) => void; 
  onCategorySelect: (suggestion: SearchSuggestion) => void;

  // "Compare" Props
  comparisonStoreFilter: "all" | "woolworths" | "coles";
  setComparisonStoreFilter: (vendor: "all" | "woolworths" | "coles") => void;

  // "Specials" Props
  specialsStore: Vendor;
  setSpecialsStore: (v: Vendor) => void;
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  specialsDepartments: ApiCategory[];
  specialsCategories: ApiCategory[];
  specialsSubCategories: ApiCategory[];
  selectedSpecialsDepartmentId: number | null;
  selectedSpecialsCategoryId: number | null;
  selectedSpecialsSubCategoryId: number | null;
  onSpecialsCategoryChange: (level: number, id: number | null) => void;
  onSpecialsSearchSubmit: (query: string) => void;
  specialsSearchQuery: string; 
  onSpecialsSearchQueryChange: (query: string) => void;

  // Other/Shared Props
  specialsSubFilter: string;
  onSpecialsSubFilterChange: (filter: string) => void;
  pastOrderProductIds: Set<string>;
  loadingPastOrders: boolean;
  userId: string;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
  extensionInstalled: boolean;
  onShowInstallPrompt: () => void;
  onShowTutorial: (view: MainView | ShopView) => void;

  // Analysis Props
  compareView: "price" | "recommendations";
  setCompareView: (view: "price" | "recommendations") => void;
  analysis: AnalyzeResponse | null;
  analysisLoading: boolean;
  analysisError: string | null;
  selectedAxes: Axis[];
  isTrialUser: boolean;
  recommendationCredits: number;
  handleAnalyze: () => void;
  toggleAxis: (axis: Axis) => void;
  onShowUpgradePopup: () => void;
}

// ... (AxisSelector component remains unchanged) ...
const AxisSelector = ({ isDark, selectedAxes, toggleAxis }: {
  isDark: boolean;
  selectedAxes: Axis[];
  toggleAxis: (axis: Axis) => void;
}) => (
  <div className={`p-4 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`}>
    <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Analysis Focus</h4>
    <div className="flex flex-wrap gap-2">
      {allAxes.map((axis) => {
        const active = selectedAxes.includes(axis);
        const axisLabels: Record<Axis, string> = { diet: '🥗 Diet', budget: '💰 Budget', allergies: '⚠️ Allergies', sustainability: '🌱 Sustainability', protein: '💪 Protein', 'sugar': '🍯 Sugar' };
        return (
          <button key={axis} onClick={() => toggleAxis(axis)} className={`px-3 py-2 rounded-full text-xs font-medium transition-all duration-200 ${ active ? `${isDark ? 'bg-indigo-500 text-white shadow-sm' : 'bg-indigo-600 text-white shadow-sm'}` : `${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'}` }`}>
            {axisLabels[axis] || axis.charAt(0).toUpperCase() + axis.slice(1)}
          </button>
        );
      })}
    </div>
  </div>
);

// --- Main EnhancedControls Component ---
export default function EnhancedControls({
  mainView, onMainViewChange,
  shopView, onShopViewChange,
  cartItemCount,
  theme,
  // "Predicted" (For You) Props
  filteredCategory, setFilteredCategory, predictedCategories = [],
  handleSelectAll, handleSelectNone,
  predictedVendorFilter, setPredictedVendorFilter, predictionView, setPredictionView,
  // "Browse"Props
  shopVendor, setShopVendor, departments, categories, subCategories,
  selectedDepartmentId, selectedCategoryId, selectedSubCategoryId,
  onShopCategoryChange, onSearchSubmit, activeShopCategoryId,
  shopSearchQuery, onShopSearchQueryChange, onCategorySelect,
  // "Compare" Props
  comparisonStoreFilter, setComparisonStoreFilter,
  // "Specials" Props
  specialsStore, setSpecialsStore, specialsFilter, setSpecialsFilter,
  specialsDepartments, specialsCategories, specialsSubCategories,
  selectedSpecialsDepartmentId, selectedSpecialsCategoryId, selectedSpecialsSubCategoryId,
  onSpecialsCategoryChange, onSpecialsSearchSubmit,
  specialsSearchQuery, onSpecialsSearchQueryChange,
  // Other/Shared Props
  specialsSubFilter, onSpecialsSubFilterChange,
  pastOrderProductIds, loadingPastOrders, userId,
  onStartWoolworthsSync, onStartColesSync,
  extensionInstalled, onShowInstallPrompt, onShowTutorial,
  // Analysis Props
  compareView, setCompareView,
  analysis, analysisLoading, analysisError, selectedAxes,
  isTrialUser, recommendationCredits, handleAnalyze,
  toggleAxis, onShowUpgradePopup,
}: EnhancedControlsProps) {

  const isMobileApp = useIsMobileApp();
  const [isMobileSize, setIsMobileSize] = useState(false);
  const isDark = theme === 'dark';
  const [isAnalysisOptionsVisible, setIsAnalysisOptionsVisible] = useState(false);
  
  // --- FIX 1: Add the "illusion" state ---
  const [isForcingChoice, setIsForcingChoice] = useState(false);

  const shouldShowFilterPanel = () => {
    if (mainView === 'shop') {
      if (shopView === 'predicted') {
        return predictedVendorFilter !== null; // <-- Use null check
      }
      if (shopView === 'browse' || shopView === 'specials') {
        return true;
      }
    }
    return false;
  };

  const [showFilterPanel, setShowFilterPanel] = useState(shouldShowFilterPanel);
  
  const isShowingSpecials = selectedDepartmentId === -1 && shopView === 'browse';

  useEffect(() => {
    const checkSize = () => setIsMobileSize(window.innerWidth < 1024);
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, [isMobileApp]); // <-- Corrected dependency

  useEffect(() => {
    // When view changes, if we're not landing on Panel 2, reset the "illusion"
    const shouldShow = shouldShowFilterPanel();
    setShowFilterPanel(shouldShow);
    if (!shouldShow) {
      setIsForcingChoice(false);
    }
  }, [mainView, shopView, predictedVendorFilter]);


  const isMobile = isMobileApp || isMobileSize;

  const mainNavCards = [
    { 
      id: "shop" as MainView, 
      title: "Shop", 
      description: "Browse, Predictions & Specials", 
      icon: ShoppingBag, 
      gradient: "from-emerald-500 via-green-500 to-teal-400", 
      glowColor: "shadow-emerald-500/25" 
    },
    { 
      id: "compare" as MainView, 
      title: "Compare", 
      description: "Price Comparison & Insights", 
      icon: BarChartIcon, 
      gradient: "from-purple-500 via-violet-500 to-pink-500", 
      glowColor: "shadow-purple-500/25" 
    }
  ];
  
  const shopSubNavCards = [
     { 
      id: "predicted" as ShopView, 
      title: "For You", 
      description: "AI-powered suggestions", 
      icon: TrendingUp, 
      color: "blue"
    },
    { 
      id: "browse" as ShopView, 
      title: "Browse Stores", 
      description: "Search all products", 
      icon: Search, 
      color: "emerald"
    },
    { 
      id: "specials" as ShopView, 
      title: "All Specials", 
      description: "Find the best deals", 
      icon: Sparkles, 
      color: "orange"
    }
  ];

  return (
    <div className="relative">
      
      {/* Part 1: The Main Navigation (Shop / Compare) */}
      <div className={`sticky top-0 z-30 mt-4`}>
        <div className={`p-3 sm:p-4 backdrop-blur-sm rounded-t-2xl shadow-xl border ${isDark ? 'bg-gray-800/95 border-gray-700' : 'bg-white/95 border-gray-200'} rounded-b-2xl`}>         
          <div className="grid grid-cols-2 gap-4">
            {mainNavCards.map((card, index) => {
              const Icon = card.icon;
              const isActive = mainView === card.id;
              const isDisabled = card.id === 'compare' && cartItemCount === 0;
              return (
                <motion.button
                  id={`tour-tab-${card.id}`}
                  key={card.id}
                  onClick={() => onMainViewChange(card.id)}
                  disabled={isDisabled}
                  title={isDisabled ? "Add items to your cart to use Compare" : ""}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`group relative overflow-hidden rounded-xl h-full transition-all duration-300 transform focus:outline-none focus:ring-1 focus:ring-offset-1 ${
                    isActive
                      ? `scale-105 shadow-lg ${card.glowColor} bg-gradient-to-br ${card.gradient} focus:ring-white/50`
                      : `hover:scale-102 shadow-md hover:shadow-lg ${isDark ? 'bg-gradient-to-br from-gray-750 to-gray-700 hover:from-gray-700 hover:to-gray-650 focus:ring-gray-500/50' : 'bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-150 focus:ring-gray-300/50'}`
                  } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isActive && (
                    <div className="absolute inset-0 opacity-10">
                      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/30 via-transparent to-transparent"></div>
                      <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
                      <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-white/10 rounded-full blur-lg"></div>
                    </div>
                  )}
                  
                  {/* --- ⭐️ TASK 1: REDUCED PADDING --- */}
                  <div className={`relative p-2 sm:p-4 flex flex-row items-center text-left`}>
                    {/* --- ⭐️ TASK 1: REDUCED MARGIN, PADDING, & ICON SIZE --- */}
                    <div className="relative mr-2 sm:mr-3 flex-shrink-0">
                      <div className={`p-1.5 sm:p-2 rounded-lg transition-all duration-300 ${
                        isActive
                          ? 'bg-white/20 backdrop-blur-sm shadow-md'
                          : `${isDark ? 'bg-gray-600/50 group-hover:bg-gray-500/70' : 'bg-gray-200/70 group-hover:bg-gray-300/80'}`
                      }`}>
                        <Icon size={18} className={`transition-all duration-300 ${
                          isActive
                            ? 'text-white drop-shadow-lg'
                            : isDark ? 'text-gray-300 group-hover:text-white' : 'text-gray-700 group-hover:text-gray-900'
                        }`} />
                      </div>
                      {isActive && (
                        <div className="absolute -top-1 -right-1 w-2 h-2 bg-white rounded-full animate-pulse shadow-lg"></div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      {/* --- ⭐️ TASK 1: REDUCED TEXT SIZE ON MOBILE --- */}
                      <h3 className={`font-semibold mb-1 transition-all duration-300 ${
                        isMobile ? 'text-base' : 'text-sm lg:text-base'
                      } ${
                        isActive
                          ? 'text-white drop-shadow-md'
                          : isDark ? 'text-gray-200 group-hover:text-white' : 'text-gray-800 group-hover:text-gray-900'
                      }`}>{card.title} {card.id === 'compare' ? `(${cartItemCount})` : ''}</h3>
                      
                      {isDisabled && card.id === 'compare' ? (
                        <p className={`text-xs font-medium transition-all duration-300 leading-tight ${isDark ? 'text-amber-400' : 'text-amber-500'}`}>
                          Add items to cart to compare
                        </p>
                      ) : !isMobile && (
                        <p className={`text-xs transition-all duration-300 leading-tight ${
                          isActive
                            ? 'text-white/85'
                            : isDark ? 'text-gray-400 group-hover:text-gray-300' : 'text-gray-600 group-hover:text-gray-700'
                        }`}>{card.description}</p>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Part 2: Context-specific Controls (The Filters) */}
      <AnimatePresence>
        {(mainView === 'shop' || mainView === 'compare') && (
          <motion.div 
            className={`rounded-b-2xl shadow-xl border border-t-0 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} relative`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {/* --- Shop Sub-Navigation (For You, Browse, Specials) --- */}
            {mainView === 'shop' && (
              <div className={`p-3 lg:p-4 border-b ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50/50'}`}>        
                <div className="flex flex-row justify-center gap-2">       
                    {shopSubNavCards.map(card => {
                      const isActive = shopView === card.id;
                      const activeClasses = 
                        card.color === 'blue' ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-md scale-105' :
                        card.color === 'emerald' ? 'bg-gradient-to-br from-emerald-500 to-green-500 text-white shadow-md scale-105' :
                        'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-md scale-105';                   
                        const inactiveClasses = isDark 
                        ? 'bg-gradient-to-br from-gray-700 to-gray-600 text-gray-300 shadow-sm hover:scale-102' 
                        : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 shadow-sm hover:scale-102';                   
                      return (
                        <motion.button
                          key={card.id}
                          id={`tour-tab-${card.id}`}
                          onClick={() => onShopViewChange(card.id)}
                          className={`flex-1 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 flex items-center justify-center gap-2 ${isActive ? activeClasses : inactiveClasses}`}
                          whileTap={{ scale: isActive ? 1.05 : 0.98 }}
                        >
                          <card.icon size={16} />
                          <span>{card.title}</span>
                        </motion.button>
                      )
                    })}
                  </div>
                </div>
            )}

            {/* --- This div wraps the sliding panels --- */}
            <div className="relative overflow-x-hidden flex w-full">
              <AnimatePresence initial={false}>
                
                {/* --- PANEL 1: The "Shop At" Headers / Compare Controls --- */}
                {!showFilterPanel && (
                  <motion.div
                    key="panel1"
                    initial={{ x: "-100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "-100%" }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="w-full flex-shrink-0"
                  >
                    {/* --- "Predicted" (For You) Panel 1 --- */}
                    {mainView === 'shop' && shopView === 'predicted' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <DesktopContextHeader
                          currentViewMode="predicted"
                          isDarkTheme={isDark} 
                          predictedVendorFilter={predictedVendorFilter} 
                          setPredictedVendorFilter={setPredictedVendorFilter} 
                          handleSelectAll={handleSelectAll}
                          handleSelectNone={handleSelectNone} 
                          predictionView={predictionView}
                          onStartColesSync={onStartColesSync} 
                          onStartWoolworthsSync={onStartWoolworthsSync}
                          extensionInstalled={extensionInstalled}
                          onShowInstallPrompt={onShowInstallPrompt}
                          onStoreSelect={() => setShowFilterPanel(true)}
                          isMobile={isMobile}
                          // --- FIX: Pass illusion props ---
                          isForcingChoice={isForcingChoice}
                          setIsForcingChoice={setIsForcingChoice}
                          // Dummy props
                          shopVendor={shopVendor} setShopVendor={setShopVendor} 
                          comparisonStoreFilter={comparisonStoreFilter} setComparisonStoreFilter={setComparisonStoreFilter} 
                        />
                      </motion.div>
                    )}

                    {/* --- "Browse" Panel 1 --- */}
                    {mainView === 'shop' && shopView === 'browse' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <DesktopContextHeader 
                          currentViewMode="browse"
                          isDarkTheme={isDark} 
                          shopVendor={shopVendor} 
                          setShopVendor={setShopVendor}
                          onStartColesSync={onStartColesSync} 
                          onStartWoolworthsSync={onStartWoolworthsSync}
                          extensionInstalled={extensionInstalled}
                          onShowInstallPrompt={onShowInstallPrompt}
                          onStoreSelect={() => setShowFilterPanel(true)}
                          isMobile={isMobile}
                          // --- FIX: Pass illusion props ---
                          isForcingChoice={isForcingChoice}
                          setIsForcingChoice={setIsForcingChoice}
                          // Dummy props
                          predictedVendorFilter={predictedVendorFilter} setPredictedVendorFilter={setPredictedVendorFilter} 
                          handleSelectAll={handleSelectAll} handleSelectNone={handleSelectNone} predictionView={predictionView}
                          comparisonStoreFilter={comparisonStoreFilter} setComparisonStoreFilter={setComparisonStoreFilter} 
                        />
                      </motion.div>
                    )}

                    {/* --- "Specials" Panel 1 --- */}
                    {mainView === 'shop' && shopView === 'specials' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <DesktopSpecialsSection 
                          specialsStore={specialsStore} 
                          setSpecialsStore={(v) => {
                            setSpecialsStore(v);
                            setShowFilterPanel(true);
                          }} 
                          specialsFilter={specialsFilter} 
                          setSpecialsFilter={setSpecialsFilter} 
                          isDark={isDark}
                          onStartWoolworthsSync={onStartWoolworthsSync}
                          onStartColesSync={onStartColesSync}
                          extensionInstalled={extensionInstalled}
                          onShowInstallPrompt={onShowInstallPrompt}
                          // --- FIX: Pass illusion props ---
                          isForcingChoice={isForcingChoice}
                          setIsForcingChoice={setIsForcingChoice}
                        /> 
                      </motion.div>
                    )}
                    
                    {/* --- "Compare" Panel 1 --- */}
                    {mainView === 'compare' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        
                        <div className={`p-3 lg:p-4 border-b ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50/50'}`}>
                          <div className={`flex p-1 rounded-lg border w-full md:w-auto max-w-md mx-auto ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
                            <button
                              onClick={() => setCompareView('price')}
                              className={`flex-1 px-4 py-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ${compareView === 'price' ? (isDark ? 'bg-purple-600 text-white shadow' : 'bg-purple-500 text-white shadow') : (isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-50')}`}
                            >
                              <BarChartIcon size={16} />
                              Price Comparison
                            </button>
                            <button
                              id="tour-smart-recs-button"
                              onClick={() => setCompareView('recommendations')}
                              className={`flex-1 px-4 py-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ${compareView === 'recommendations' ? (isDark ? 'bg-indigo-600 text-white shadow' : 'bg-indigo-500 text-white shadow') : (isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-50')}`}
                            >
                              <Sparkles size={16} />
                              Smart Recommendations
                            </button>
                          </div>
                        </div>

                        {compareView === 'price' && (
                          <DesktopContextHeader 
                            currentViewMode="compare"
                            isDarkTheme={isDark} 
                            comparisonStoreFilter={comparisonStoreFilter} 
                            setComparisonStoreFilter={setComparisonStoreFilter}
                            onStartColesSync={onStartColesSync} 
                            onStartWoolworthsSync={onStartWoolworthsSync}
                            extensionInstalled={extensionInstalled}
                            onShowInstallPrompt={onShowInstallPrompt}
                            isMobile={isMobile}
                            // --- FIX: Pass illusion props (even if unused, good for consistency) ---
                            isForcingChoice={isForcingChoice}
                            setIsForcingChoice={setIsForcingChoice}
                            // Dummy props
                            predictedVendorFilter={predictedVendorFilter} setPredictedVendorFilter={setPredictedVendorFilter} 
                            handleSelectAll={handleSelectAll} handleSelectNone={handleSelectNone} predictionView={predictionView}
                            shopVendor={shopVendor} setShopVendor={setShopVendor} 
                          />
                        )}

                        {compareView === 'recommendations' && (
                <div className={`p-4 border-b ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50/50'}`}>
                            {isTrialUser && (
                              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-3">
                                  <p>
                                      You have <span className={`font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>{recommendationCredits} Smart credit{recommendationCredits !== 1 ? 's' : ''}</span> left (resets daily).
                                  </p>
                                  <button onClick={onShowUpgradePopup} className={`font-semibold ${isDark ? 'text-indigo-400' : 'text-indigo-600'} hover:underline ml-4 flex-shrink-0`}>
                                      Go Premium
                                  </button>
                              </div>
                            )}
                            <AnimatePresence>
                              {isAnalysisOptionsVisible && (
                                <motion.div
                                  key="axis-selector"
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="overflow-hidden mb-4"
                                >
                                  <AxisSelector 
                                    isDark={isDark}
                                    selectedAxes={selectedAxes}
                                    toggleAxis={toggleAxis}
                                  />
                                </motion.div>
                              )}
                            </AnimatePresence>
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={handleAnalyze} 
                                disabled={cartItemCount === 0 || analysisLoading} 
                                className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                              >
                                {analysisLoading ? <><RefreshCw size={18} className="animate-spin" />Analyzing...</> : (analysis ? <><Sparkles size={18} />Re-analyze</> : <><Sparkles size={18} />Get Smart Recommendations</>)}
                              </button>
                              <button
                                onClick={() => setIsAnalysisOptionsVisible(p => !p)}
                                className={`flex-shrink-0 p-3 rounded-xl transition-colors ${isAnalysisOptionsVisible ? (isDark ? 'bg-indigo-900/50 text-indigo-300' : 'bg-indigo-100 text-indigo-600') : (isDark ? 'bg-gray-700 text-gray-400 hover:bg-gray-600' : 'bg-gray-100 text-gray-500 hover:bg-gray-200')}`}
                                title="Analysis Options"
                              >
                                <Settings size={20} />
                              </button>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}      
                  </motion.div> 
                )} 

                {/* --- PANEL 2: The Filters & Search --- */}
                {showFilterPanel && mainView === 'shop' && (
                  <motion.div
                    key="panel2"
                    initial={{ x: "100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "100%" }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="w-full flex-shrink-0"
                  >
                    <Panel2Content
                      shopView={shopView}
                      isDark={isDark}
                      // --- FIX: Update onBack to trigger the illusion ---
                      onBack={() => {
                        setIsForcingChoice(true);
                        setShowFilterPanel(false);
                      }}
                      shopVendor={shopVendor}
                      specialsStore={specialsStore}
                      predictedVendorFilter={predictedVendorFilter}
                      
                      // ... (all other props for Panel2Content)
                      
                      filteredCategory={filteredCategory}
                      setFilteredCategory={setFilteredCategory}
                      predictedCategories={predictedCategories}
                      predictionView={predictionView}
                      setPredictionView={setPredictionView}
                      handleSelectAll={handleSelectAll}
                      handleSelectNone={handleSelectNone}
                      departments={departments}
                      categories={categories}
                      subCategories={subCategories}
                      selectedDepartmentId={selectedDepartmentId}
                      selectedCategoryId={selectedCategoryId}
                      selectedSubCategoryId={selectedSubCategoryId}
                      onShopCategoryChange={onShopCategoryChange}
                      onSearchSubmit={onSearchSubmit}
                      activeShopCategoryId={activeShopCategoryId}
                      shopSearchQuery={shopSearchQuery}
                      onShopSearchQueryChange={onShopSearchQueryChange}
      
                      onCategorySelect={onCategorySelect}
                      isShowingSpecials={isShowingSpecials}
                      specialsSubFilter={specialsSubFilter}
                      onSpecialsSubFilterChange={onSpecialsSubFilterChange}
                      setSpecialsStore={setSpecialsStore}
                      specialsFilter={specialsFilter}
                      setSpecialsFilter={setSpecialsFilter}
                      specialsDepartments={specialsDepartments}
                      specialsCategories={specialsCategories}
                      specialsSubCategories={specialsSubCategories}
                      selectedSpecialsDepartmentId={selectedSpecialsDepartmentId}
                      selectedSpecialsCategoryId={selectedSpecialsCategoryId}
                      selectedSpecialsSubCategoryId={selectedSpecialsSubCategoryId}
                      onSpecialsCategoryChange={onSpecialsCategoryChange}
                      onSpecialsSearchSubmit={onSpecialsSearchSubmit}
                      specialsSearchQuery={specialsSearchQuery}
                      onSpecialsSearchQueryChange={onSpecialsSearchQueryChange}
                      onStartWoolworthsSync={onStartWoolworthsSync}
                      onStartColesSync={onStartColesSync}
                      extensionInstalled={extensionInstalled}
                      onShowInstallPrompt={onShowInstallPrompt}
                      theme={theme}
                      // ⭐️ PASSING THE isMobile PROP
                      isMobile={isMobile}
                    />
                  </motion.div>
                )}
                {/* --- END OF PANEL 2 --- */}

              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}