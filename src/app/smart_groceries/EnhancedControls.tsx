// EnhancedControls.tsx
"use client";
// --- (Imports remain the same) ---
import React, { useState, useRef, useEffect, useTransition } from "react";
import Image from 'next/image';
import { Settings, BarChart3 as BarChartIcon, Sparkles, PlayCircle, CheckSquare, XSquare, ShoppingCart, TrendingUp, ChevronRight, RefreshCw, ShoppingBag, Search, ChevronLeft, Clock } from "lucide-react";
import GrocerySearch, { SearchSuggestion } from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "../smart_groceries/ShopProductsSection";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { 
  AnalyzeResponse, Axis 
} from '../app/types';
import { 
  DesktopSpecialsSection, 
  MobileSpecialsSection, 
  SpecialsFilterCards 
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

const SyncDropdown = ({ 
    onStartWoolworthsSync, 
    onStartColesSync, 
    isDark, 
    extensionInstalled, 
    onShowInstallPrompt, 
    isGuest,       // <--- New Prop
    onTriggerAuth  // <--- New Prop
}: { 
    onStartWoolworthsSync: () => void; 
    onStartColesSync: () => void; 
    isDark: boolean; 
    extensionInstalled: boolean; 
    onShowInstallPrompt: () => void; 
    isGuest?: boolean;
    onTriggerAuth?: () => void;
}) => {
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
    // If guest, we allow opening the dropdown to show locked options
    if (extensionInstalled || isGuest) {
      setIsOpen(!isOpen);
    } else {
      onShowInstallPrompt();
    }
  };

  // This is the function you were missing
const handleSyncClick = (action: () => void) => {
      // If Guest, trigger auth
      if (isGuest && onTriggerAuth) {
          onTriggerAuth(); 
          setIsOpen(false);
          return;
      }
      
      // If extension not installed, show prompt (existing logic)
      if (!extensionInstalled && !isGuest) { 
         onShowInstallPrompt(); 
         return; 
      }

      action();
      setIsOpen(false);
  }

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
                onClick={() => handleSyncClick(onStartWoolworthsSync)}
                className={`w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors duration-150 ${isDark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-50"}`}
              >
                <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />
                <span className="font-medium">Sync Woolworths</span>
                {/* Optional Lock Icon for Guests */}
                {isGuest && <span className="ml-auto text-xs">🔒</span>}
              </button>
              <button
                onClick={() => handleSyncClick(onStartColesSync)}
                className={`w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors duration-150 ${isDark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-50"}`}
              >
                <Image src={ColesLogo} alt="Coles" width={18} height={18} />
                <span className="font-medium">Sync Coles</span>
                {isGuest && <span className="ml-auto text-xs">🔒</span>}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
  filteredCategory: string;
  setFilteredCategory: (category: string) => void;
  predictedCategories: string[];
  predictedVendorFilter: "all" | "woolworths" | "coles" | null; 
  setPredictedVendorFilter: (vendor: "all" | "woolworths" | "coles" | null) => void; 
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
  activeShopCategoryId: number | null;
  shopSearchQuery: string;
  onShopSearchQueryChange: (query: string) => void; 
  onCategorySelect: (suggestion: SearchSuggestion) => void;
  comparisonStoreFilter: "all" | "woolworths" | "coles";
  setComparisonStoreFilter: (vendor: "all" | "woolworths" | "coles") => void;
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
  onSpecialsCategorySelect: (suggestion: any) => void;
  isGuest?: boolean;
  onTriggerAuth?: () => void;
}

// --- AxisSelector component ---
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
  onSpecialsCategorySelect,
  // Other/Shared Props
  specialsSubFilter, onSpecialsSubFilterChange,
  pastOrderProductIds, loadingPastOrders, userId,
  onStartWoolworthsSync, onStartColesSync,
  extensionInstalled, onShowInstallPrompt, onShowTutorial,
  // Analysis Props
  compareView, setCompareView,
  analysis, analysisLoading, analysisError, selectedAxes,
  isTrialUser, recommendationCredits, handleAnalyze,
  toggleAxis, onShowUpgradePopup, isGuest, onTriggerAuth
}: EnhancedControlsProps) {

  const isMobileApp = useIsMobileApp();
  const [isMobileSize, setIsMobileSize] = useState(false);
  const isDark = theme === 'dark';
  const [isAnalysisOptionsVisible, setIsAnalysisOptionsVisible] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isShowingSpecials = selectedDepartmentId === -1 && shopView === 'browse';

useEffect(() => {
    const checkSize = () => setIsMobileSize(window.innerWidth < 1024);
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, [isMobileApp]); 

  const isMobile = isMobileApp || isMobileSize;

  // 3. Wrap State Updates in startTransition
  const handleTabChange = (targetMain: MainView, targetShop?: ShopView) => {
      startTransition(() => {
          onMainViewChange(targetMain);
          if (targetShop) {
              onShopViewChange(targetShop);
          }
      });
  };

  const navigationTabs = [
    { 
      id: "predicted", 
      label: "For You", 
      icon: TrendingUp, 
      activeColor: "blue",
      // Use the wrapper
      onClick: () => handleTabChange('shop', 'predicted')
    },
    { 
      id: "browse", 
      label: "Browse", 
      icon: Search, 
      activeColor: "emerald",
      onClick: () => handleTabChange('shop', 'browse')
    },
     { 
      id: "specials", 
      label: "Specials", 
      icon: Sparkles, 
      activeColor: "orange",
      onClick: () => handleTabChange('shop', 'specials')
    },
    { 
      id: "compare", 
      label: "Compare", 
      icon: BarChartIcon, 
      activeColor: "purple",
      onClick: () => handleTabChange('compare')
    }
  ];
  
  const getActiveTabId = () => {
    if (mainView === 'compare') return 'compare';
    return shopView; 
  };
  
  const activeTabId = getActiveTabId();

  return (
    <div className="relative">
      
      <div className="sticky top-0 z-30 mt-4">
        {!isMobile ? (
            <div className={`p-2 backdrop-blur-sm rounded-2xl shadow-lg border ${isDark ? 'bg-gray-800/95 border-gray-700' : 'bg-white/95 border-gray-200'}`}>         
              <div className="flex items-center justify-center gap-2">
                {navigationTabs.map((tab) => {
                  const isActive = activeTabId === tab.id;
                  const Icon = tab.icon;
                  
                  const colors: Record<string, string> = {
                      blue: isActive ? 'bg-blue-500 text-white' : 'hover:bg-blue-50 text-gray-600 dark:text-gray-300 dark:hover:bg-gray-700',
                      emerald: isActive ? 'bg-emerald-500 text-white' : 'hover:bg-emerald-50 text-gray-600 dark:text-gray-300 dark:hover:bg-gray-700',
                      purple: isActive ? 'bg-purple-500 text-white' : 'hover:bg-purple-50 text-gray-600 dark:text-gray-300 dark:hover:bg-gray-700',
                      orange: isActive ? 'bg-orange-500 text-white' : 'hover:bg-orange-50 text-gray-600 dark:text-gray-300 dark:hover:bg-gray-700',
                  };
                  
                  return (
                    <button
                      key={tab.id}
                      id={`tour-tab-${tab.id}`}
                      onClick={tab.onClick}
                      // 4. Disable while pending to prevent double-clicks/spam
                      disabled={isPending}
                      className={`
                         flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-sm 
                         ${colors[tab.activeColor]}
                         ${isPending ? 'opacity-70 cursor-wait' : ''}
                      `}
                    >
                      <Icon size={18} />
                      <span>{tab.label}</span>
                      {/* Optional: Loading Spinner on the Tab itself */}
                      {isPending && isActive && <RefreshCw size={14} className="animate-spin ml-2" />}
                      {tab.id === 'compare' && cartItemCount > 0 && !isPending && (
                         <span className="ml-1 bg-white/20 px-1.5 py-0.5 rounded-full text-xs">{cartItemCount}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
        ) : null} 
      </div>


      {/* Part 2: Context-specific Filters/Controls */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={activeTabId} // Key triggers animation when tab changes
          className={`rounded-2xl shadow-xl border mt-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} relative`} // FIX: Removed overflow-hidden to fix search dropdown clipping
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.2 }}
            >
      {/* --- FOR YOU (Predicted) CONTROLS --- */}
    {activeTabId === 'predicted' && (
      <div className={`p-4 flex flex-col gap-4 ${isDark ? 'bg-gray-800/50' : 'bg-gray-50/50'}`}>
        
        {/* Controls Wrapper: Flex Column on Mobile (Stack), Row on Desktop */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          
          {/* 1. Left: Store Filter (Top on Mobile) */}
          <div className={`flex p-1 rounded-xl w-full lg:w-auto ${isDark ? 'bg-gray-700' : 'bg-gray-200/60'}`}>
            {(["all", "woolworths", "coles"] as const).map(vendor => {
              const isActive = predictedVendorFilter === vendor;
              return (
                <button 
                  key={vendor} 
                  onClick={() => setPredictedVendorFilter(vendor)} 
                  className={`
                    flex-1 lg:flex-none px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 text-center
                    ${isActive 
                      ? (isDark ? 'bg-gray-600 text-white shadow-sm' : 'bg-white text-blue-600 shadow-sm') 
                      : (isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700')
                    }
                  `}
                >
                  {vendor === 'all' ? 'All Stores' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                </button>
              )
            })}
          </div>
          
          {/* 2. Center: Next/Past Toggle (Middle on Mobile - Own Line) */}
          {/* We use 'w-full lg:w-auto' to fill width on mobile, and 'justify-center' to align the buttons internally */}
          <div className="w-full lg:w-auto flex justify-center order-last lg:order-none"> 
            <div id="prediction-view-controls" className={`flex p-1 rounded-xl w-full lg:w-auto ${isDark ? 'bg-gray-700' : 'bg-gray-200/60'}`}>
              <button
                id="prediction-view-next-button" 
                onClick={() => setPredictionView('next')}
                className={`
                  flex-1 lg:flex-none px-6 py-2 text-sm font-medium rounded-lg transition-all duration-200 text-center whitespace-nowrap
                  ${predictionView === 'next' 
                    ? (isDark ? 'bg-gray-600 text-white shadow-sm' : 'bg-white text-blue-600 shadow-sm') 
                    : (isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700')
                  }
                `}
              >
                Next Shop
              </button>

              <button
                onClick={() => setPredictionView('past')}
                className={`
                  flex-1 lg:flex-none px-6 py-2 text-sm font-medium rounded-lg transition-all duration-200 text-center whitespace-nowrap
                  ${predictionView === 'past' 
                    ? (isDark ? 'bg-gray-600 text-white shadow-sm' : 'bg-white text-blue-600 shadow-sm') 
                    : (isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700')
                  }
                `}
              >
                Past Orders
              </button>
            </div>
          </div>

          {/* 3. Right: Category Filter (Bottom on Mobile) */}
          <div className="relative w-full lg:w-auto lg:min-w-[160px]">
            <select 
              value={filteredCategory} 
              onChange={e => setFilteredCategory(e.target.value)} 
              className={`
                appearance-none w-full px-4 py-3 lg:py-2.5 pr-10 border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/50
                ${isDark 
                  ? 'bg-gray-700 border-gray-600 text-white' 
                  : 'bg-white border-gray-200 text-gray-700 shadow-sm'
                }
              `}
            >
              {predictedCategories?.map(cat => (
                <option key={cat} value={cat}>{cat.replace(/_/g, " ")}</option>
              ))}
            </select>
            
            {/* Custom Arrow */}
            <div className={`pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

        </div>
        
        {/* Desktop Sync Button */}
        {!isMobile && (
          <div className="flex justify-end border-t pt-3 border-gray-200 dark:border-gray-700">
            <SyncDropdown 
              onStartWoolworthsSync={onStartWoolworthsSync} 
              onStartColesSync={onStartColesSync} 
              isDark={isDark} 
              extensionInstalled={extensionInstalled} 
              onShowInstallPrompt={onShowInstallPrompt} 
              isGuest={isGuest}
              onTriggerAuth={onTriggerAuth}
            />
          </div>
        )}
      </div>
    )}

            {/* --- BROWSE CONTROLS --- */}
            {activeTabId === 'browse' && (
                <div className={`p-4 flex flex-col gap-4 ${isDark ? 'bg-gray-800/50' : 'bg-gray-50/50'}`}>
                    <div className="flex flex-col lg:flex-row gap-3 items-center">
                         {/* Store Toggle */}
                        <div className={`flex rounded-xl border overflow-hidden flex-shrink-0 w-full lg:w-auto ${isDark ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-300'}`}>
                              {(["woolworths", "coles"] as Vendor[]).map(vendor => {
                                const isActive = shopVendor === vendor;
                                return (
                                  <button 
                                    key={vendor} 
                                    onClick={() => setShopVendor(vendor)} 
                                    className={`flex-1 px-4 py-2 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                                      isActive 
                                      ? 'bg-emerald-500 text-white' 
                                      : isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-50'
                                    }`}
                                  >
                                    {vendor === 'woolworths' ? <Image src={WoolLogo} alt="W" width={16} height={16} /> : <Image src={ColesLogo} alt="C" width={16} height={16} />}
                                    {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                                  </button>
                                )
                              })}
                        </div>

                        {/* Search Bar */}
                        <div className="flex-grow w-full">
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
                    
                    {/* Categories Row */}
                    <div className="flex flex-col sm:flex-row gap-3">
                         <select 
                          value={selectedDepartmentId ?? ""} 
                          onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
                          className={`flex-1 p-2 border rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                        >
                            <option value="">All Departments</option>
                            {departments.map(dept => (
                              <option key={dept.id} value={dept.id}>{dept.name}</option>
                            ))}
                        </select>
                        
                        {categories.length > 0 && (
                          <select 
                            value={selectedCategoryId ?? ""} 
                            onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} 
                            className={`flex-1 p-2 border rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                          >
                            <option value="">All Categories</option>
                            {categories.map(cat => (
                              <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                          </select>
                        )}
                        
                        {subCategories.length > 0 && (
                          <select 
                            value={selectedSubCategoryId ?? ""} 
                            onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} 
                            className={`flex-1 p-2 border rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                          >
                            <option value="">All Sub-Categories</option>
                            {subCategories.map(subCat => (
                              <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                            ))}
                          </select>
                        )}
                    </div>
                </div>
            )}

            {/* --- COMPARE CONTROLS --- */}
            {activeTabId === 'compare' && (
                 <div className={`p-4 flex flex-col gap-4 ${isDark ? 'bg-gray-800/50' : 'bg-gray-50/50'}`}>
                     {/* Compare View Toggle */}
                    <div className="flex justify-center">
                        <div id="tour-compare-filters" className={`flex rounded-xl border overflow-hidden ${isDark ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-300'}`}>
                          <button
                            onClick={() => setCompareView('price')}
                            className={`px-6 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${compareView === 'price' ? (isDark ? 'bg-purple-600 text-white shadow' : 'bg-purple-500 text-white shadow') : 'text-gray-500'}`}
                          >
                            <BarChartIcon size={16} />
                            Compare
                          </button>
                          <button
                            onClick={() => setCompareView('recommendations')}
                            className={`px-6 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${compareView === 'recommendations' ? (isDark ? 'bg-indigo-600 text-white shadow' : 'bg-indigo-500 text-white shadow') : 'text-gray-500'}`}
                          >
                            <Sparkles size={16} />
                            Recommendations
                          </button>
                        </div>
                    </div>
                    
                    {compareView === 'price' ? (
                        // Price Controls
                        <div className="flex justify-center">
                             <div className={`flex rounded-xl border overflow-hidden ${isDark ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-300'}`}>
                              {(["all", "woolworths", "coles"] as const).map(vendor => (
                                <button 
                                  key={vendor} 
                                  onClick={() => setComparisonStoreFilter(vendor)} 
                                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                                    comparisonStoreFilter === vendor 
                                    ? 'bg-purple-500 text-white' 
                                    : isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-50'
                                  }`}
                                >
                                  {comparisonFilterLabels[vendor]}
                                </button>
                              ))}
                             </div>
                        </div>
                    ) : (
                        // Recommendation Controls
                        <div>
                            <div className="flex items-center gap-2">
                              <button 
                                id="tour-smart-recs-button"
                                onClick={() => { if(isGuest && onTriggerAuth) onTriggerAuth(); else handleAnalyze(); }}
                                disabled={cartItemCount === 0 || analysisLoading} 
                                className="w-full py-3 px-4 rounded-xl text-white font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md"
                              >
                                {analysisLoading ? <><RefreshCw size={18} className="animate-spin" />Analyzing...</> : (analysis ? <><Sparkles size={18} />Re-analyze Cart</> : <><Sparkles size={18} />Get Smart Recommendations</>)}
                              </button>
                              <button
                                onClick={() => setIsAnalysisOptionsVisible(p => !p)}
                                className={`flex-shrink-0 p-3 rounded-xl border transition-colors ${isAnalysisOptionsVisible ? 'bg-indigo-100 border-indigo-300 text-indigo-700' : 'bg-white border-gray-300 text-gray-600'}`}
                                title="Options"
                              >
                                <Settings size={20} />
                              </button>
                            </div>
                            <AnimatePresence>
                              {isAnalysisOptionsVisible && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="overflow-hidden mt-2"
                                >
                                  <AxisSelector isDark={isDark} selectedAxes={selectedAxes} toggleAxis={toggleAxis} />
                                </motion.div>
                              )}
                            </AnimatePresence>
                        </div>
                    )}
                 </div>
            )}

             {/* --- SPECIALS CONTROLS --- */}
{/* --- SPECIALS CONTROLS --- */}
            {activeTabId === 'specials' && (
                <div className={`p-4 flex flex-col gap-4 ${isDark ? 'bg-gray-800/50' : 'bg-gray-50/50'}`}>
                    
                    {/* Desktop Row 1 / Mobile Rows 1 & 2 */}
                    <div className="flex flex-col lg:flex-row gap-4">
                        
                        {/* Mobile Row 1 / Desktop Column 1 (Left) - Store Toggles */}
                        <div className="w-full lg:w-1/2"> 
                            <div className={`flex rounded-xl border overflow-hidden flex-shrink-0 w-full ${isDark ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-300'}`}>
                                {([ "woolworths", "coles"] as Vendor[]).map(vendor => {
                                    const isActive = specialsStore === vendor;
                                    return (
                                        <button 
                                            key={vendor} 
                                            onClick={() => setSpecialsStore(vendor)} 
                                            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                                                isActive 
                                                ? 'bg-orange-500 text-white' 
                                                : isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-50'
                                            }`}
                                        >
                                            {vendor === 'woolworths' ? <Image src={WoolLogo} alt="W" width={16} height={16} /> : <Image src={ColesLogo} alt="C" width={16} height={16} />}
                                            {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Mobile Row 2 / Desktop Column 2 (Right) - Filter Cards (For You | All Specials) */}
                        <div className="w-full lg:w-1/2">
                            {/* NOTE: SpecialsFilterCards is designed to be compact and horizontally scrollable on mobile */}
                            <SpecialsFilterCards 
                                specialsFilter={specialsFilter as SpecialsFilterType}
                                setSpecialsFilter={setSpecialsFilter as (filter: SpecialsFilterType) => void}
                                isDark={isDark}
                            />
                        </div>
                    </div>
                     
                    {/* Desktop Row 2 / Mobile Rows 3 & 4 */}
                    <div className="flex flex-col lg:flex-row gap-4">
                        
                        {/* Mobile Row 3 / Desktop Column 1 (Left) - Search Bar */}
                        <div className="w-full lg:w-1/2">
                            <GrocerySearch
                              query={specialsSearchQuery}
                              onQueryChange={onSpecialsSearchQueryChange}
                              onCategorySelect={onSpecialsCategorySelect}
                              mode={specialsStore}
                              onSelect={(item) => onSpecialsSearchSubmit(item.product_name)}
                              onShowAll={onSpecialsSearchSubmit}
                              theme={isDark ? 'dark' : 'light'}
                              categoryId={null}
                            />
                        </div>
                        
                        {/* Mobile Row 4 / Desktop Column 2 (Right) - Category Filters */}
                        <div className="w-full lg:w-1/2">
                            <div className="flex flex-col sm:flex-row gap-3">
                                 <select 
                                  value={selectedSpecialsDepartmentId ?? ""} 
                                  onChange={e => onSpecialsCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} 
                                  className={`flex-1 p-2 border rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                >
                                    <option value="">All Departments</option>
                                    {specialsDepartments.map(dept => (
                                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                                    ))}
                                </select>
                                
                                {specialsCategories.length > 0 && (
                                  <select 
                                    value={selectedSpecialsCategoryId ?? ""} 
                                    onChange={e => onSpecialsCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} 
                                    className={`flex-1 p-2 border rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                  >
                                    <option value="">All Categories</option>
                                    {specialsCategories.map(cat => (
                                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                  </select>
                                )}
                                
                                {specialsSubCategories.length > 0 && (
                                  <select 
                                    value={selectedSpecialsSubCategoryId ?? ""} 
                                    onChange={e => onSpecialsCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} 
                                    className={`flex-1 p-2 border rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                                  >
                                    <option value="">All Sub-Categories</option>
                                    {specialsSubCategories.map(subCat => (
                                      <option key={subCat.id} value={subCat.id}>{subCat.name}</option>
                                    ))}
                                  </select>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            )}

        </motion.div>
      </AnimatePresence>
    </div>
  );
}