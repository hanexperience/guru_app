// EnhancedControls.tsx
"use client";
import React, { useState, FC, useRef, useEffect } from "react";
import Image from 'next/image';
import { Sparkles, PlayCircle, CheckSquare, XSquare, ShoppingCart, TrendingUp, BarChart3, ChevronRight, RefreshCw } from "lucide-react";
import GrocerySearch, { SearchSuggestion } from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "../smart_groceries/ShopProductsSection";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { DesktopSpecialsSection, MobileSpecialsSection } from './SpecialsFilterControls';
import { motion, AnimatePresence } from "framer-motion";

import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

export type AppViewMode = "predicted" | "shop" | "compare" | "specials";
export type SpecialsFilterType = 'for_you' | 'all' | 'half_price' | 'big_discounts' | 'past_orders' | 'trending' | 'new_deals' | 'clearance';

const comparisonFilterLabels: Record<"all" | "woolworths" | "coles", string> = { all: "Cross-Store", woolworths: "Woolworths Only", coles: "Coles Only" };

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
        className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border transition-all duration-200 hover:scale-105 focus:ring-1 focus:ring-offset-2 focus:outline-none ${
          isDark
            ? "bg-gray-700 border-gray-600 hover:bg-gray-600 text-white focus:ring-blue-500"
            : "bg-white border-gray-300 hover:bg-gray-50 text-gray-800 focus:ring-blue-500 shadow-sm"
        }`}
      >
        <RefreshCw size={16} />
        {/* --- CHANGE IS HERE --- */}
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

interface EnhancedControlsProps {
  viewMode: AppViewMode | null;
  setViewMode: (mode: AppViewMode | null) => void;
  theme: "light" | "dark";
  filteredCategory: string;
  setFilteredCategory: (category: string) => void;
  predictedCategories: string[];
  predictedVendorFilter: "all" | "woolworths" | "coles";
  setPredictedVendorFilter: (vendor: "all" | "woolworths" | "coles") => void;
  predictionView: 'next' | 'past';
  setPredictionView: (view: 'next' | 'past') => void;
  handleSelectAll: () => void;
  handleSelectNone: () => void;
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
  comparisonStoreFilter: "all" | "woolworths" | "coles";
  setComparisonStoreFilter: (vendor: "all" | "woolworths" | "coles") => void;
  onNavigateToCompare: () => void;
  specialsSubFilter: string;
  onSpecialsSubFilterChange: (filter: string) => void;
  pastOrderProductIds: Set<string>;
  loadingPastOrders: boolean;
  userId: string;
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
  onCategorySelect: (suggestion: SearchSuggestion) => void;
  activeShopCategoryId: number | null;
  onSpecialsSearchSubmit: (query: string) => void;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
  shopSearchQuery: string;
  onShopSearchQueryChange: (query: string) => void; 
  specialsSearchQuery: string; 
  onSpecialsSearchQueryChange: (query: string) => void;
  extensionInstalled: boolean;
  onShowInstallPrompt: () => void;
  onShowTutorial: (view: AppViewMode) => void;
}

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
}: {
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
  predictionView: 'next' | 'past';
  specialsStore?: Vendor;
  setSpecialsStore?: (v: Vendor) => void;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
  extensionInstalled: boolean;
  onShowInstallPrompt: () => void;
}) => {
  const headerTitle =
    currentViewMode === "predicted" ? "Available At" :
    (currentViewMode === "shop" || currentViewMode === "specials") ? "Shop At" : "Compare Stores";

  return (
    <div className={`flex flex-col lg:flex-row items-stretch lg:items-center justify-between p-6 border-b gap-6 ${isDarkTheme ? `bg-gradient-to-r from-gray-800 to-gray-750 border-gray-600` : `bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200`}`}>
      <div className="flex items-center gap-6">
        <div className={`flex items-center rounded-xl border overflow-hidden shadow-sm ${isDarkTheme ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-300'}`}>
          <div className={`px-4 py-3 text-sm font-semibold border-r ${isDarkTheme ? `bg-gray-700 text-gray-300 border-gray-600` : `bg-gray-100 text-gray-600 border-gray-300`}`}>{headerTitle}</div>
          <div className="flex flex-col sm:flex-row flex-1">
              {currentViewMode === "predicted" ? (
                (["all", "woolworths", "coles"] as const).map(vendor => (
                  <button 
                    key={vendor} 
                    onClick={() => setPredictedVendorFilter(vendor)} 
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm border-b sm:border-b-0 sm:border-r last:border-r-0 last:border-b-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${predictedVendorFilter === vendor ? `bg-blue-500 text-white focus:ring-blue-300` : isDarkTheme ? `text-gray-300 hover:bg-gray-700 focus:ring-blue-400` : `text-gray-700 hover:bg-gray-50 focus:ring-blue-400`}`}
                  >
                    {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />}
                    {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={18} height={18} />}
                    <span className="font-medium">{vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                  </button>
                ))
              ) : currentViewMode === "shop" ? (
                (["woolworths", "coles"] as Vendor[]).map(vendor => (
                  <button 
                    key={vendor} 
                    onClick={() => setShopVendor(vendor)} 
                    className={`flex items-center gap-3 px-5 py-3 text-sm border-r last:border-r-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${shopVendor === vendor ? 'bg-emerald-500 text-white focus:ring-emerald-300' : isDarkTheme ? 'text-gray-300 hover:bg-gray-700 focus:ring-emerald-400' : 'text-gray-700 hover:bg-gray-50 focus:ring-emerald-400'}`}
                  >
                    {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />}
                    {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={18} height={18} />}
                    <span className="font-medium">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                  </button>
                ))
              ) : currentViewMode === "specials" && setSpecialsStore ? (
                (["woolworths", "coles"] as Vendor[]).map(vendor => (
                  <button 
                    key={vendor} 
                    onClick={() => setSpecialsStore(vendor)} 
                    className={`flex items-center gap-3 px-5 py-3 text-sm border-r last:border-r-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${specialsStore === vendor ? 'bg-orange-500 text-white focus:ring-orange-300' : isDarkTheme ? 'text-gray-300 hover:bg-gray-700 focus:ring-orange-400' : 'text-gray-700 hover:bg-gray-50 focus:ring-orange-400'}`}
                  >
                    {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />}
                    {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={18} height={18} />}
                    <span className="font-medium">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                  </button>
                ))
              ) : (
                (["all", "woolworths", "coles"] as const).map(vendor => (
                  <button 
                    key={vendor} 
                    onClick={() => setComparisonStoreFilter(vendor)} 
                    className={`flex items-center gap-3 px-4 py-3 text-sm border-r last:border-r-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${comparisonStoreFilter === vendor ? `bg-purple-500 text-white focus:ring-purple-300` : isDarkTheme ? `text-gray-300 hover:bg-gray-700 focus:ring-purple-400` : `text-gray-700 hover:bg-gray-50 focus:ring-purple-400`}`}
                  >
                    {vendor !== 'all' && <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={18} height={18} />}
                    <span className="whitespace-nowrap font-medium">{comparisonFilterLabels[vendor]}</span>
                  </button>
                ))
              )}
            </div>
        </div>

 
      </div>

<div className="flex items-center gap-4">
        {currentViewMode === "predicted" && (
          <div className={`flex rounded-lg overflow-hidden border shadow-sm ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'}`}>
            <button
              onClick={handleSelectAll}
              disabled={predictionView === 'past'} // --- UPDATE
              className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors focus:z-10 focus:ring-1 focus:ring-offset-0 focus:outline-none border-r ${isDarkTheme ? 'border-gray-600' : 'border-gray-300'} ${
                predictionView !== 'past' // --- UPDATE
                  ? `bg-blue-500 hover:bg-blue-600 text-white focus:ring-blue-400`
                  : `bg-gray-700 text-gray-500 cursor-not-allowed`
              }`}
            >
              <CheckSquare size={16} />
              <span>All</span>
            </button>
            <button
              onClick={handleSelectNone}
              className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors focus:z-10 focus:ring-1 focus:ring-offset-0 focus:outline-none ${
                isDarkTheme
                  ? 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500'
                  : 'bg-red-500 hover:bg-red-600 text-white focus:ring-red-400'
              }`}
            >
              <XSquare size={16} />
              <span>None</span>
            </button>
          </div>
        )}
        <SyncDropdown onStartWoolworthsSync={onStartWoolworthsSync} onStartColesSync={onStartColesSync} isDark={isDarkTheme} extensionInstalled={extensionInstalled} onShowInstallPrompt={onShowInstallPrompt} />
      </div>
    </div>
  );
};

export default function EnhancedControls({
  viewMode, setViewMode, theme,
  filteredCategory, setFilteredCategory, predictedCategories = [],
  handleSelectAll, handleSelectNone,
  predictedVendorFilter, setPredictedVendorFilter, predictionView, setPredictionView,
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
  onSpecialsSearchSubmit,
  onStartWoolworthsSync,
  onStartColesSync,
  shopSearchQuery,
  onShopSearchQueryChange,
  specialsSearchQuery,
  onSpecialsSearchQueryChange,
  onCategorySelect,
  extensionInstalled,
  onShowInstallPrompt,
  onShowTutorial,
}: EnhancedControlsProps) {

  const isMobileApp = useIsMobileApp();
  const [isMobileSize, setIsMobileSize] = useState(false);
  const [activeView, setActiveView] = useState<AppViewMode | null>(null);
  const isShowingSpecials = selectedDepartmentId === -1 && viewMode !== 'shop';
  const isDark = theme === 'dark';

  // --- FIX: Logic to determine if we should show mobile UI ---
  useEffect(() => {
    const checkSize = () => setIsMobileSize(window.innerWidth < 1024);
    checkSize(); // Initial check
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);

  const isMobile = isMobileApp || isMobileSize;
  // --- END FIX ---

  const mobileCards = [
    { id: "shop" as AppViewMode, title: "Browse Store", description: "Browse products online", icon: ShoppingCart, gradient: "from-emerald-500 via-green-500 to-teal-400", glowColor: "shadow-emerald-500/25" },
    { id: "predicted" as AppViewMode, title: "My Predictions", description: "AI-powered suggestions", icon: TrendingUp, gradient: "from-sky-500 via-blue-500 to-cyan-400", glowColor: "shadow-blue-500/25" },
    { id: "specials" as AppViewMode, title: "Specials", description: "Find the best deals", icon: Sparkles, gradient: "from-orange-500 via-red-500 to-pink-500", glowColor: "shadow-orange-500/25" },
    { id: "compare" as AppViewMode, title: "Price Comparison", description: "Compare across stores", icon: BarChart3, gradient: "from-purple-500 via-violet-500 to-pink-500", glowColor: "shadow-purple-500/25" }
  ];
  
  const handleCardClick = (cardId: AppViewMode) => {
    setViewMode(cardId);
    setActiveView(cardId);
    if (cardId === "compare") onNavigateToCompare();
  };
  
const TutorialButton = ({ onClick, isDark }: { onClick: () => void, isDark: boolean }) => (
    <button
      onClick={onClick}
      className={`flex items-center justify-center gap-2 w-full lg:w-auto px-4 py-2 text-sm font-medium rounded-xl border transition-all duration-200 hover:scale-103 focus:ring-1 focus:ring-offset-1 ${
        isDark
          ? "bg-gray-700 border-gray-600 hover:bg-gray-600 text-white focus:ring-blue-500"
          : "bg-gray-100 border-gray-200 hover:bg-gray-200 text-gray-700 focus:ring-blue-500"
      }`}
    >
      <PlayCircle size={16} />
      <span>Check out the tutorial</span>
    </button>
  );

  // --- FIX: Swapped `isMobileApp` for `isMobile` ---
  if (isMobile) {
    const activeCardData = mobileCards.find(c => c.id === activeView);
    const animationVariants = {
      enter: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: 300 },
    };
    const backAnimationVariants = {
      enter: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -300 },
    };

    return (
       // --- FIX: Removed `overflow-hidden` to allow search dropdown to appear ---
      <div className="relative w-full">
        <AnimatePresence initial={false} mode="wait">
          {!activeView ? (
            <motion.div
              key="main-menu"
              initial="exit"
              animate="enter"
              exit="exit"
              variants={backAnimationVariants}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="p-4 flex flex-col justify-center min-h-[calc(100vh-12rem)]"
            >
              <div className="space-y-4">
                <div className="text-center mb-4">
                  <h2 className={`text-xl font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-800'}`}>Choose Your Experience</h2>
                  <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Select how you'd like to shop today</p>
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                  {mobileCards.map((card, index) => {
                    const Icon = card.icon;
                    return (
                      <motion.button
                        key={card.id}
                        onClick={() => handleCardClick(card.id)}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        // --- FIX 2: Added h-full ---
                        className={`group relative overflow-hidden w-full p-4 h-full transition-all duration-300 transform active:scale-95 bg-gradient-to-br ${card.gradient} rounded-2xl shadow-lg hover:shadow-2xl border border-white/20`}
                      >
                        <div className="absolute inset-0 opacity-10">
                          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/30 via-transparent to-transparent"></div>
                          <div className="absolute -top-6 -right-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                          <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
                        </div>
                        
                        <div className="relative flex items-center justify-between text-white">
                          <div className="flex items-center flex-1 min-w-0">
                            <div className="relative mr-4 flex-shrink-0">
                              <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm shadow-lg group-active:scale-95 transition-transform duration-200">
                                <Icon size={24} className="text-white drop-shadow-lg" />
                              </div>
                              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-white rounded-full animate-pulse shadow-lg"></div>
                            </div>
                            <div className="flex-1 text-left min-w-0">
                              <h3 className="text-lg font-bold text-white drop-shadow-md mb-1 truncate">{card.title}</h3>
                              <p className="text-xs text-white/90 leading-tight line-clamp-2">{card.description}</p>
                            </div>
                          </div>
                          <div className="ml-4 flex-shrink-0">
                            <div className="p-2.5 rounded-lg bg-white/15 backdrop-blur-sm group-active:scale-95 transition-transform duration-200">
                              <ChevronRight size={20} className="text-white/90" />
                            </div>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ) : (
            activeCardData &&
            <motion.div
              key="detail-view"
              initial="exit"
              animate="enter"
              exit="exit"
              variants={animationVariants}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <div className={`relative overflow-hidden bg-gradient-to-br ${activeCardData.gradient}`}>
                <button
                  onClick={() => { setActiveView(null); setViewMode(null); }}
                      className="relative w-full px-4 pb-4 pt-6 text-left flex items-center gap-4 text-white transition-all duration-200 hover:bg-white/10 active:bg-white/20"
                >
                  <div className="p-2 rounded-xl bg-white/20 backdrop-blur-sm">
                    <ChevronRight size={20} className="transform rotate-180 text-white drop-shadow-lg" />
                  </div>
                  <div className="flex items-center gap-3 flex-1">
                    <activeCardData.icon size={24} className="text-white drop-shadow-lg" />
                    <h3 className="font-bold text-lg text-white drop-shadow-md">{activeCardData.title}</h3>
                  </div>
                </button>
              </div>
              
              <div className={`px-4 pt-4 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                {(() => {
                  switch (activeView) {
                    case "predicted": 
                      return (
                        <div className="space-y-4 pb-4">
                          <div className="space-y-3">
                              <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>View</h4>
                              <div className="grid grid-cols-2 gap-3">
                                  <button
                                      id="prediction-view-next-button"
                                      onClick={() => setPredictionView('next')}
                                      className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                                          predictionView === 'next'
                                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 shadow-md'
                                              : `border-gray-200 dark:border-gray-600 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`
                                      }`}
                                  >
                                      <span className={`font-medium ${predictionView === 'next' ? 'text-blue-600 dark:text-blue-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                          Next Shop
                                      </span>
                                  </button>
                                  <button
                                      id="prediction-view-past-button"
                                      onClick={() => setPredictionView('past')}
                                      className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                                          predictionView === 'past'
                                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 shadow-md'
                                              : `border-gray-200 dark:border-gray-600 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`
                                      }`}
                                  >
                                      <span className={`font-medium ${predictionView === 'past' ? 'text-blue-600 dark:text-blue-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                          Past Orders
                                      </span>
                                  </button>
                              </div>
                          </div>
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Store Filter</h4>
                            <div className="grid grid-cols-3 gap-3">
                              {(["all", "woolworths", "coles"] as const).map(vendor => (
                                <button
                                  key={vendor}
                                  onClick={() => setPredictedVendorFilter(vendor)}
                                  className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${
                                    predictedVendorFilter === vendor
                                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 shadow-md'
                                      : `border-gray-200 dark:border-gray-600 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`
                                  }`}
                                >
                                  <span className={`font-medium capitalize ${predictedVendorFilter === vendor ? 'text-blue-600 dark:text-blue-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>{vendor}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Filter Category</h4>
                            <select 
                              value={filteredCategory} 
                              onChange={e => setFilteredCategory(e.target.value)} 
                              className={`w-full p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-blue-500 focus:border-transparent ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-700'}`}
                            >
                              {predictedCategories?.map(cat => (
                                <option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>
                                  {cat.replace(/_/g, " ")}
                                </option>
                              ))}
                            </select>
                          </div>
                          
                          {predictionView === 'next' && (
                            <div className="space-y-3">
                              <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Quick Actions</h4>
                              <div className="grid grid-cols-2 gap-3">
                                <button 
                                  onClick={handleSelectAll} 
                                  className="flex items-center justify-center gap-2 p-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors shadow-sm"
                                >
                                  <CheckSquare size={16} /> 
                                  <span>Select All</span>
                                </button>
                                <button 
                                  onClick={handleSelectNone} 
                                  className="flex items-center justify-center gap-2 p-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors shadow-sm"
                                >
                                  <XSquare size={16} /> 
                                  <span>Clear All</span>
                                </button>
                              </div>
                            </div>
                          )}
                          <TutorialButton onClick={() => onShowTutorial('predicted')} isDark={isDark} />
                        </div>
                      );
                    case "shop": 
                      return (
                        <div className="space-y-4 pb-4">
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Choose Store</h4>
                            <div className="grid grid-cols-2 gap-3">
                              {(["woolworths", "coles"] as Vendor[]).map(vendor => (
                                <button 
                                  key={vendor} 
                                  onClick={() => setShopVendor(vendor)} 
                                  className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 ${shopVendor === vendor ? `border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 shadow-md` : `border-gray-200 dark:border-gray-600 hover:border-emerald-300 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`}`}
                                >
                                  <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={22} height={22} />
                                  <span className={`font-medium ${shopVendor === vendor ? 'text-emerald-600 dark:text-emerald-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Browse Categories</h4>
                            <div className="space-y-2">
                              <select 
                                // --- FIX 1B: Set value to "" if null ---
                                value={selectedDepartmentId ?? ""} 
                                onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
                                className={`w-full p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-emerald-500 focus:border-transparent ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-700'}`}
                              >
                                {/* --- FIX 1B: Changed text --- */}
                                <option value="">All Categories</option>
                                {departments.map(dept => (
                                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                                ))}
                              </select>
                              
                              {categories.length > 0 && (
                                <select 
                                  value={selectedCategoryId ?? ""} 
                                  onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} 
                                  className={`w-full p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-emerald-500 focus:border-transparent ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}
                                >
                                  <option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>
                                  {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                  ))}
                                </select>
                              )}
                              
                              {subCategories.length > 0 && (
                                <select 
                                  value={selectedSubCategoryId ?? ""} 
                                  onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} 
                                  className={`w-full p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-emerald-500 focus:border-transparent ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}
                                >
                                  <option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>
                                  {subCategories.map(subCat => (
                                    <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Search Products</h4>
                              <div className={`rounded-xl border-2 focus-within:ring-1 focus-within:ring-emerald-500 ${isDark ? 'border-gray-600' : 'border-gray-300'}`}>
                              <GrocerySearch
                                query={shopSearchQuery}
                                onQueryChange={onShopSearchQueryChange}
                                onCategorySelect={onCategorySelect} // <-- Pass prop
                                mode={shopVendor}
                                onSelect={(item) => onSearchSubmit(item.product_name)}
                                onShowAll={onSearchSubmit}
                                theme={theme}
                                categoryId={activeShopCategoryId}
                              />                          
                              </div>
                          </div>
                          <TutorialButton onClick={() => onShowTutorial('shop')} isDark={isDark} />
                        </div>
                      );
                    case "specials": 
                      return (
                        <div className="space-y-4 pb-4">
                          <MobileSpecialsSection 
                            specialsStore={specialsStore} 
                            setSpecialsStore={setSpecialsStore} 
                            specialsFilter={specialsFilter} 
                            setSpecialsFilter={setSpecialsFilter} 
                            isDark={isDark} 
                          />
                          
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Browse Categories</h4>
                            <div className="space-y-2">
                              <select 
                                value={selectedSpecialsDepartmentId ?? ""} 
                                onChange={e => onSpecialsCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
                                className={`w-full p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-orange-500 focus:border-transparent ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-700'}`}
                              >
                                {specialsDepartments.map(dept => (
                                  <option key={dept.id ?? 'all'} value={dept.id ?? ""}>{dept.name}</option>
                                ))}
                              </select>
                              
                              {specialsCategories.length > 0 && (
                                <select 
                                  value={selectedSpecialsCategoryId ?? ""} 
                                  onChange={e => onSpecialsCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} 
                                  className={`w-full p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-orange-500 focus:border-transparent ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}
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
                                  className={`w-full p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-orange-500 focus:border-transparent ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}
                                >
                                  <option value="">All in {specialsCategories.find(c => c.id === selectedSpecialsCategoryId)?.name}</option>
                                  {specialsSubCategories.map(subCat => (
                                    <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Search Specials</h4>
                            <div className={`rounded-xl border-2 focus-within:ring-1 focus-within:ring-orange-500 ${isDark ? 'border-gray-600' : 'border-gray-300'}`}>
                              <GrocerySearch
                                query={specialsSearchQuery}
                                onQueryChange={onSpecialsSearchQueryChange}
                                mode={specialsStore}
                                onSelect={(item) => onSpecialsSearchSubmit(item.product_name)}
                                onShowAll={onSpecialsSearchSubmit}
                                onCategorySelect={onCategorySelect} // <-- Pass prop
                                theme={theme}
                                categoryId={null}
                              /> 
                            </div>
                          </div>
                          <TutorialButton onClick={() => onShowTutorial('specials')} isDark={isDark} />
                        </div>
                      );
                    case "compare": 
                      return (
                        <div className="space-y-4 pb-4">
                          <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Compare Stores</h4>
                            <div className="space-y-2">
                              {(["all", "woolworths", "coles"] as const).map(vendor => (
                                <button 
                                  key={vendor} 
                                  onClick={() => setComparisonStoreFilter(vendor)} 
                                  className={`flex items-center justify-center gap-3 p-3 rounded-xl border-2 w-full transition-all duration-200 ${comparisonStoreFilter === vendor ? `border-purple-500 bg-purple-50 dark:bg-purple-900/30 shadow-md` : `border-gray-200 dark:border-gray-600 hover:border-purple-300 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`}`}
                                >
                                  {vendor !== 'all' && (
                                    <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={22} height={22} />
                                  )}
                                  {vendor === 'all' && <div className="w-5 h-5 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"></div>}
                                  <span className={`font-medium ${comparisonStoreFilter === vendor ? 'text-purple-600 dark:text-purple-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                    {comparisonFilterLabels[vendor]}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                          <TutorialButton onClick={() => onShowTutorial('compare')} isDark={isDark} />
                        </div>
                      );
                    default: 
                      return null;
                  }
                })()}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  const activeDesktopCard = mobileCards.find(card => card.id === viewMode);
return (
    <div className="relative"> {/* Removed mb-8, it's now on the content div in page.tsx */}
      
      {/* Part 1: The Sticky Navigation Bar */}
      <div className={`sticky top-0 z-30`}>
        {/* This div contains the main buttons */}
        <div className={`p-6 backdrop-blur-sm rounded-t-2xl shadow-xl border ${isDark ? 'bg-gray-800/95 border-gray-700' : 'bg-white/95 border-gray-200'} ${viewMode ? 'border-b rounded-b-none' : 'rounded-b-2xl'}`}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {mobileCards.map((card, index) => {
              const Icon = card.icon;
              const isActive = viewMode === card.id;
              return (
                <motion.button
                  id={`tour-tab-${card.id}`}
                  key={card.id}
                  onClick={() => { setViewMode(card.id); if (card.id === "compare") { onNavigateToCompare(); } }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  // --- FIX 2: Added h-full ---
                  className={`group relative overflow-hidden rounded-xl h-full transition-all duration-300 transform focus:outline-none focus:ring-1 focus:ring-offset-1 ${
                    isActive
                      ? `scale-105 shadow-lg ${card.glowColor} bg-gradient-to-br ${card.gradient} focus:ring-white/50`
                      : `hover:scale-102 shadow-md hover:shadow-lg ${isDark ? 'bg-gradient-to-br from-gray-750 to-gray-700 hover:from-gray-700 hover:to-gray-650 focus:ring-gray-500/50' : 'bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-150 focus:ring-gray-300/50'}`
                  }`}
                >
                  {isActive && (
                    <div className="absolute inset-0 opacity-10">
                      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/30 via-transparent to-transparent"></div>
                      <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
                      <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-white/10 rounded-full blur-lg"></div>
                    </div>
                  )}
                  
                  <div className="relative p-4 flex flex-row items-center text-left">
                    <div className="relative mr-3 flex-shrink-0">
                      <div className={`p-2 rounded-lg transition-all duration-300 ${
                        isActive
                          ? 'bg-white/20 backdrop-blur-sm shadow-md'
                          : `${isDark ? 'bg-gray-600/50 group-hover:bg-gray-500/70' : 'bg-gray-200/70 group-hover:bg-gray-300/80'}`
                      }`}>
                        <Icon size={20} className={`transition-all duration-300 ${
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
                      <h3 className={`font-semibold text-sm mb-1 transition-all duration-300 ${
                        isActive
                          ? 'text-white drop-shadow-md'
                          : isDark ? 'text-gray-200 group-hover:text-white' : 'text-gray-800 group-hover:text-gray-900'
                      }`}>{card.title}</h3>
                      <p className={`text-xs transition-all duration-300 leading-tight ${
                        isActive
                          ? 'text-white/85'
                          : isDark ? 'text-gray-400 group-hover:text-gray-300' : 'text-gray-600 group-hover:text-gray-700'
                      }`}>{card.description}</p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Part 2: Context-specific Controls (The Filters - NOT sticky) */}
      {viewMode && (
        <div className={`rounded-b-2xl shadow-xl border border-t-0 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          {viewMode === 'predicted' && activeDesktopCard && (
            <>
              <DesktopContextHeader 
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
                predictionView={predictionView}
                onStartColesSync={onStartColesSync} 
                onStartWoolworthsSync={onStartWoolworthsSync}
                extensionInstalled={extensionInstalled}
                onShowInstallPrompt={onShowInstallPrompt}
              />
              <div className={`p-6 border-t ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50/50'}`}>
                  <div className="flex items-center justify-between gap-4">
                    {/* Left side: View Toggle */}
                    <div className="flex items-center gap-3">
                        <label className={`text-sm font-semibold whitespace-nowrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                            View:
                        </label>
                        <div className={`flex p-1 rounded-lg border ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-100 border-gray-300'}`}>
                            <button
                                id="prediction-view-next-button"
                                onClick={() => setPredictionView('next')}
                                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${predictionView === 'next' ? (isDark ? 'bg-blue-600 text-white shadow' : 'bg-blue-500 text-white shadow') : (isDark ? 'text-gray-300 hover:bg-gray-600' : 'text-gray-600 hover:bg-gray-200')}`}
                            >
                                Next Shop
                            </button>
                            <button
                                id="prediction-view-past-button"
                                onClick={() => setPredictionView('past')}
                                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${predictionView === 'past' ? (isDark ? 'bg-blue-600 text-white shadow' : 'bg-blue-500 text-white shadow') : (isDark ? 'text-gray-300 hover:bg-gray-600' : 'text-gray-600 hover:bg-gray-200')}`}
                            >
                                Past Orders
                            </button>
                        </div>
                    </div>

                    {/* Right side: Category Filter */}
                    <div className="flex items-center gap-4 flex-grow max-w-md">
                      <label htmlFor="predicted-category-filter" className={`text-sm font-semibold whitespace-nowrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                        Filter category:
                      </label>
                      <select 
                        id="predicted-category-filter" 
                        value={filteredCategory} 
                        onChange={e => setFilteredCategory(e.target.value)} 
                        className={`p-3 border-2 rounded-xl text-sm focus:ring-1 w-full transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 text-white focus:ring-blue-500 focus:border-transparent' : 'bg-white border-gray-300 text-gray-700 focus:ring-blue-500 focus:border-transparent shadow-sm'}`}
                      >
                        {predictedCategories?.map(cat => (
                          <option key={cat} value={cat}>{cat.replace(/_/g, " ")}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <TutorialButton onClick={() => onShowTutorial('predicted')} isDark={isDark} />
                  </div>
              </div>
            </>
          )}

          {viewMode === 'shop' && activeDesktopCard && (
            <>
              <DesktopContextHeader 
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
                onStartColesSync={onStartColesSync} 
                onStartWoolworthsSync={onStartWoolworthsSync}
                extensionInstalled={extensionInstalled}
                onShowInstallPrompt={onShowInstallPrompt}
              />
              <div className={`p-6 border-t flex flex-col lg:flex-row flex-wrap items-start lg:items-center gap-4 ${isDark ? 'border-gray-700 bg-gray-800/50' : 'bg-gray-50/50 border-gray-200'}`}>
                    <select 
                      // --- FIX 1B: Set value to "" if null ---
                      value={selectedDepartmentId ?? ""} 
                      onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
                      className={`p-3 border-2 rounded-xl text-sm focus:ring-1 focus:ring-emerald-500 focus:border-transparent w-full lg:w-auto transition-all duration-200 ${isDark ? 'bg-gray-700 border-gray-600 shadow-sm' : 'bg-white border-gray-300 shadow-sm'}`}
                    >
                      {/* --- FIX 1B: Changed text --- */}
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
                    {/* If we're in the Shop tab, show Pantry options */}
                    {viewMode === 'shop' ? (
                      <>
                        <option value="all_pantry">All in Pantry</option>
                        {/* You can add other pantry sub-categories here in the future */}
                      </>
                    ) : (

                      <>
                        <option value="all_current_specials">All Specials</option>
                        <option value="on_my_past_orders" disabled={loadingPastOrders || !userId || pastOrderProductIds.size === 0}>
                          {loadingPastOrders ? "Loading..." : `My Past Orders (${pastOrderProductIds.size})`}
                        </option>
                      </>
                    )}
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
                        onCategorySelect={onCategorySelect} // <-- Pass prop
                        mode={shopVendor}
                        onSelect={(item) => onSearchSubmit(item.product_name)}
                        onShowAll={onSearchSubmit}
                        theme={theme}
                        categoryId={activeShopCategoryId}
                      /> 
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <TutorialButton onClick={() => onShowTutorial('predicted')} isDark={isDark} />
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
                onStartWoolworthsSync={onStartWoolworthsSync}
                onStartColesSync={onStartColesSync}
                extensionInstalled={extensionInstalled}
                onShowInstallPrompt={onShowInstallPrompt}
              /> 
              <div className={`p-6 border-t flex flex-col lg:flex-row flex-wrap items-start lg:items-center gap-4 ${isDark ? 'border-gray-700 bg-gray-800/50' : 'bg-gray-50/50 border-gray-200'}`}>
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
                      {subCategories.map(subCat => (
                        <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                      ))}
                    </select>
                  )}
                  
                  <div className="flex-grow w-full lg:w-auto min-w-[300px]">
                    <div className={`rounded-xl border-2 focus-within:ring-1 focus-within:ring-orange-500 ${isDark ? 'border-gray-600' : 'border-gray-300'}`}>
                        <GrocerySearch
                        query={specialsSearchQuery}
                        onQueryChange={onSpecialsSearchQueryChange}
                        mode={specialsStore}
                        onSelect={(item) => onSpecialsSearchSubmit(item.product_name)}
                        onShowAll={onSpecialsSearchSubmit}
                        onCategorySelect={onCategorySelect} // <-- Pass prop
                        theme={theme}
                        categoryId={null}
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <TutorialButton onClick={() => onShowTutorial('predicted')} isDark={isDark} />
                  </div>
              </div>
            </>
          )}
          
          {viewMode === 'compare' && activeDesktopCard && (
            <>
              <DesktopContextHeader 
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
                onStartColesSync={onStartColesSync} 
                onStartWoolworthsSync={onStartWoolworthsSync}
                extensionInstalled={extensionInstalled}
                onShowInstallPrompt={onShowInstallPrompt}
              />
              <div className={`p-6 border-t ${isDark ? 'border-gray-700 bg-gray-800/50' : 'bg-gray-50/50 border-gray-200'} flex justify-end`}>
                <TutorialButton onClick={() => onShowTutorial('compare')} isDark={isDark} />
              </div>
            </>
          )}
          
        </div>
      )}
    </div>
  );
}