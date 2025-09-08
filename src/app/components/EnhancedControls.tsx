"use client";
import React, { useState, FC, useRef, useEffect } from "react";
import Image from 'next/image';
import { Sparkles, CheckSquare, XSquare, ShoppingCart, TrendingUp, BarChart3, ChevronRight, RefreshCw } from "lucide-react";
import GrocerySearch from "../components/groceries/GrocerySearch";
import { ApiCategory, Vendor } from "../smart_groceries/ShopProductsSection";
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import { DesktopSpecialsSection, MobileSpecialsSection } from './SpecialsFilterControls';
import { motion, AnimatePresence } from "framer-motion";

import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

export type AppViewMode = "predicted" | "shop" | "compare" | "specials";
export type SpecialsFilterType = 'for_you' | 'all' | 'half_price' | 'big_discounts' | 'past_orders' | 'trending' | 'new_deals' | 'clearance';

const comparisonFilterLabels: Record<"all" | "woolworths" | "coles", string> = { all: "Cross-Store", woolworths: "Woolworths Only", coles: "Coles Only" };

const SyncDropdown = ({ onStartWoolworthsSync, onStartColesSync, isDark }: { onStartWoolworthsSync: () => void; onStartColesSync: () => void; isDark: boolean; }) => {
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

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors transform hover:scale-105 ${
          isDark
            ? "bg-gray-600 hover:bg-gray-500 text-white"
            : "bg-gray-200 hover:bg-gray-300 text-gray-800"
        }`}
      >
        <RefreshCw size={16} />
        <span>Update Purchase History</span>
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`absolute top-full right-0 mt-2 w-56 rounded-lg shadow-xl border z-10 ${
              isDark ? "bg-gray-700 border-gray-600" : "bg-white border-gray-200"
            }`}
          >
            <div className="p-2">
              <button
                onClick={() => { onStartWoolworthsSync(); setIsOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${isDark ? "text-gray-200 hover:bg-gray-600" : "text-gray-700 hover:bg-gray-100"}`}
              >
                <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />
                <span>Sync Woolworths</span>
              </button>
              <button
                onClick={() => { onStartColesSync(); setIsOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${isDark ? "text-gray-200 hover:bg-gray-600" : "text-gray-700 hover:bg-gray-100"}`}
              >
                <Image src={ColesLogo} alt="Coles" width={16} height={16} />
                <span>Sync Coles</span>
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
  isPastOrdersView: boolean;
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
  setSpecialsStore: (vendor: Vendor) => void;
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  specialsDepartments: ApiCategory[];
  specialsCategories: ApiCategory[];
  specialsSubCategories: ApiCategory[];
  selectedSpecialsDepartmentId: number | null;
  selectedSpecialsCategoryId: number | null;
  selectedSpecialsSubCategoryId: number | null;
  onSpecialsCategoryChange: (level: number, id: number | null) => void;
  activeShopCategoryId: number | null;
  onSpecialsSearchSubmit: (query: string) => void;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
}

const DesktopContextHeader = ({
  currentViewMode,
  isDarkTheme,
  predictedVendorFilter, setPredictedVendorFilter,
  shopVendor, setShopVendor,
  comparisonStoreFilter, setComparisonStoreFilter,
  handleSelectAll, handleSelectNone, isPastOrdersView,
  specialsStore, setSpecialsStore,
  onStartWoolworthsSync, onStartColesSync,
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
  isPastOrdersView: boolean;
  specialsStore?: Vendor;
  setSpecialsStore?: (v: Vendor) => void;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
}) => {
  const headerTitle =
    currentViewMode === "predicted" ? "Available At" :
    (currentViewMode === "shop" || currentViewMode === "specials") ? "Shop At" : "Compare Stores";

  return (
    <div className={`flex flex-col lg:flex-row items-stretch lg:items-center justify-between p-4 border-b gap-4 ${isDarkTheme ? `bg-gradient-to-r from-gray-800 to-gray-700 border-gray-600` : `bg-gradient-to-r from-gray-100 to-gray-200 border-gray-200`}`}>
      <div className="flex items-center gap-4">
        <div className={`flex items-center rounded-lg border overflow-hidden ${isDarkTheme ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}>
          <div className={`px-3 py-2 text-xs font-semibold border-r ${isDarkTheme ? `bg-gray-600 text-gray-300 border-gray-500` : `bg-gray-200 text-gray-600 border-gray-300`}`}>{headerTitle}</div>
          <div className="flex flex-col sm:flex-row flex-1">
              {currentViewMode === "predicted" ? (
                (["all", "woolworths", "coles"] as const).map(vendor => (<button key={vendor} onClick={() => setPredictedVendorFilter(vendor)} className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm border-b sm:border-b-0 sm:border-r last:border-r-0 last:border-b-0 transition-all ${isDarkTheme ? 'border-gray-500' : 'border-gray-200'} ${predictedVendorFilter === vendor ? `bg-blue-500 text-white` : isDarkTheme ? `text-gray-300 hover:bg-gray-600` : `text-gray-700 hover:bg-gray-100`}`}>{vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />}{vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={16} height={16} />}{vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}</button>))
              ) : currentViewMode === "shop" ? (
                (["woolworths", "coles"] as Vendor[]).map(vendor => (
                    <button 
                      key={vendor} 
                      onClick={() => setShopVendor(vendor)} 
                      className={`flex items-center gap-2 px-4 py-2 text-sm border-r last:border-r-0 transition-all ${isDarkTheme ? 'border-gray-500' : 'border-gray-200'} ${shopVendor === vendor ? 'bg-emerald-500 text-white' : isDarkTheme ? 'text-gray-300 hover:bg-gray-600' : 'text-gray-700 hover:bg-gray-100'}`}
                    >
                      {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />}
                      {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={16} height={16} />}
                      {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                    </button>
                  ))
              ) : currentViewMode === "specials" && setSpecialsStore ? (
                (["woolworths", "coles"] as Vendor[]).map(vendor => (
                    <button 
                      key={vendor} 
                      onClick={() => setSpecialsStore(vendor)} 
                      className={`flex items-center gap-2 px-4 py-2 text-sm border-r last:border-r-0 transition-all ${isDarkTheme ? 'border-gray-500' : 'border-gray-200'} ${specialsStore === vendor ? 'bg-orange-500 text-white' : isDarkTheme ? 'text-gray-300 hover:bg-gray-600' : 'text-gray-700 hover:bg-gray-100'}`}
                    >
                      {vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />}
                      {vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={16} height={16} />}
                      {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                    </button>
                  ))
              ) : (
                (["all", "woolworths", "coles"] as const).map(vendor => (<button key={vendor} onClick={() => setComparisonStoreFilter(vendor)} className={`flex items-center gap-2 px-3 py-2 text-sm border-r last:border-r-0 transition-all ${isDarkTheme ? 'border-gray-500' : 'border-gray-200'} ${comparisonStoreFilter === vendor ? `bg-purple-500 text-white` : isDarkTheme ? `text-gray-300 hover:bg-gray-600` : `text-gray-700 hover:bg-gray-100`}`}>{vendor !== 'all' && <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={16} height={16} />}<span className="whitespace-nowrap">{comparisonFilterLabels[vendor]}</span></button>))
              )}
            </div>
        </div>
        {currentViewMode === "predicted" && (<div className="flex gap-2 justify-center"><button onClick={handleSelectAll} disabled={isPastOrdersView} className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${!isPastOrdersView ? `bg-blue-500 hover:bg-blue-600 text-white` : "bg-gray-300 text-gray-500 cursor-not-allowed"}`}><CheckSquare size={14} /> All</button><button onClick={handleSelectNone} className={`flex items-center gap-1 px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors`}><XSquare size={14} /> None</button></div>)}
      </div>

      <SyncDropdown onStartWoolworthsSync={onStartWoolworthsSync} onStartColesSync={onStartColesSync} isDark={isDarkTheme} />
    </div>
  );
};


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
  onSpecialsSearchSubmit,
  onStartWoolworthsSync,
  onStartColesSync,
}: EnhancedControlsProps) {

  const isMobileApp = useIsMobileApp();
  const [activeView, setActiveView] = useState<AppViewMode | null>(null);
  const isShowingSpecials = selectedDepartmentId === -1;
  const isDark = theme === 'dark';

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
  
  if (isMobileApp) {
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
        <div className="relative w-full overflow-hidden">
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
                        <div className="grid grid-cols-1 gap-4">
                            {mobileCards.map((card, index) => {
                                const Icon = card.icon;
                                return (
                                <motion.button
                                    key={card.id}
                                    onClick={() => handleCardClick(card.id)}
                                    className={`group relative overflow-hidden w-full p-6 transition-all duration-300 transform active:scale-95 bg-gradient-to-br ${card.gradient} rounded-2xl shadow-lg hover:shadow-xl border border-white/20`}
                                >
                                    <div className="absolute inset-0 opacity-10">
                                        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/20 via-transparent to-transparent"></div>
                                        <div className="absolute -top-4 -right-4 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
                                        <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-white/10 rounded-full blur-lg"></div>
                                    </div>
                                    <div className="relative flex items-center justify-between text-white">
                                    <div className="flex items-center flex-1 min-w-0">
                                        <div className="relative mr-4 flex-shrink-0">
                                        <div className="p-4 rounded-xl bg-white/20 backdrop-blur-sm shadow-lg group-active:scale-95 transition-transform duration-200">
                                            <Icon size={28} className="text-white drop-shadow-lg" />
                                        </div>
                                        <div className="absolute -top-1 -right-1 w-2 h-2 bg-white rounded-full animate-pulse shadow-lg"></div>
                                        </div>
                                        <div className="flex-1 text-left min-w-0">
                                        <h3 className="text-xl font-bold text-white drop-shadow-md mb-1 truncate">{card.title}</h3>
                                        <p className="text-sm text-white/90 leading-tight line-clamp-2">{card.description}</p>
                                        </div>
                                    </div>
                                    <div className="ml-4 flex-shrink-0">
                                        <div className="p-3 rounded-lg bg-white/10 backdrop-blur-sm group-active:scale-95 transition-transform duration-200">
                                        <ChevronRight size={20} className="text-white/80" />
                                        </div>
                                    </div>
                                    </div>
                                </motion.button>
                                );
                            })}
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
                                className="relative w-full p-5 text-left flex items-center gap-4 text-white transition-all duration-200 hover:bg-white/10"
                            >
                                <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm"><ChevronRight size={20} className="transform rotate-180 text-white drop-shadow-lg" /></div>
                                <div className="flex items-center gap-3 flex-1"><activeCardData.icon size={24} className="text-white drop-shadow-lg" /><h3 className="font-bold text-lg text-white drop-shadow-md">{activeCardData.title}</h3></div>
                            </button>
                        </div>
                        <div className={`px-4 pt-4 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                            {(() => {
                                switch (activeView) {
                                    case "predicted": return (<div className="space-y-4 pb-4"><div className="space-y-3"><h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Available At</h4><div className="grid grid-cols-3 gap-2">{ (["all", "woolworths", "coles"] as const).map(vendor => (<button key={vendor} onClick={() => setPredictedVendorFilter(vendor)} className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${predictedVendorFilter === vendor ? `border-blue-500 bg-blue-50 dark:bg-blue-900/30` : `border-gray-200 dark:border-gray-600 hover:border-blue-300 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`}`}>{vendor === 'woolworths' && <Image src={WoolLogo} alt="Woolworths" width={24} height={24} />}{vendor === 'coles' && <Image src={ColesLogo} alt="Coles" width={24} height={24} />}{vendor === 'all' && <div className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"></div>}<span className={`text-sm font-medium ${predictedVendorFilter === vendor ? 'text-blue-600 dark:text-blue-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>{vendor === 'all' ? 'All' : vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span></button>))}</div></div><div className="space-y-3"><h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Filter Category</h4><select value={filteredCategory} onChange={e => setFilteredCategory(e.target.value)} className={`w-full p-3 border-2 rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-700'}`}>{predictedCategories?.map(cat => (<option key={cat} value={cat} className={isDark ? 'bg-gray-700' : 'bg-white'}>{cat.replace(/_/g, " ")}</option>))}</select></div>{!isPastOrdersView && (<div className="space-y-3"><h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Quick Actions</h4><div className="grid grid-cols-2 gap-3"><button onClick={handleSelectAll} className="flex items-center justify-center gap-2 p-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium"><CheckSquare size={16} /> Select All</button><button onClick={handleSelectNone} className="flex items-center justify-center gap-2 p-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium"><XSquare size={16} /> Clear All</button></div></div>)}</div>);
                                    case "shop": return (<div className="space-y-4 pb-4"><div className="space-y-3"><h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Choose Store</h4><div className="grid grid-cols-2 gap-3">{ (["woolworths", "coles"] as Vendor[]).map(vendor => (<button key={vendor} onClick={() => setShopVendor(vendor)} className={`flex items-center justify-center gap-3 p-3 rounded-xl border-2 transition-all ${shopVendor === vendor ? `border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30` : `border-gray-200 dark:border-gray-600 hover:border-emerald-300 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`}`}><Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={24} height={24} /><span className={`font-medium ${shopVendor === vendor ? 'text-emerald-600 dark:text-emerald-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span></button>))}</div></div><div className="space-y-3"><h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Browse Categories</h4><div className="space-y-2"><select value={selectedDepartmentId ?? ""} onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={`w-full p-3 border-2 rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}>{departments.map(dept => (<option key={dept.id} value={dept.id}>{dept.name}</option>))}</select>{categories.length > 0 && (<select value={selectedCategoryId ?? ""} onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={`w-full p-3 border-2 rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}><option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>{categories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}</select>)}{subCategories.length > 0 && (<select value={selectedSubCategoryId ?? ""} onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={`w-full p-3 border-2 rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}><option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>{subCategories.map(subCat => (<option key={subCat.id} value={subCat.id}>{subCat.name}</option>))}</select>)}</div></div><div className="space-y-3"><h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Search Products</h4><div className={`rounded-xl border-2 overflow-hidden ${isDark ? 'border-gray-600' : 'border-gray-300'}`}><GrocerySearch mode={shopVendor} onSelect={(item) => onSearchSubmit(item.product_name)} onShowAll={onSearchSubmit} theme={theme} categoryId={activeShopCategoryId} /></div></div></div>);
                                    case "specials": return (<div className="space-y-4 pb-4"><MobileSpecialsSection specialsStore={specialsStore} setSpecialsStore={setSpecialsStore} specialsFilter={specialsFilter} setSpecialsFilter={setSpecialsFilter} isDark={isDark} /><div className="space-y-3"><h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Browse Categories</h4><div className="space-y-2"><select value={selectedSpecialsDepartmentId ?? ""} onChange={e => onSpecialsCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={`w-full p-3 border-2 rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-700'}`}>{specialsDepartments.map(dept => (<option key={dept.id ?? 'all'} value={dept.id ?? ""}>{dept.name}</option>))}</select>{specialsCategories.length > 0 && (<select value={selectedSpecialsCategoryId ?? ""} onChange={e => onSpecialsCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={`w-full p-3 border-2 rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}><option value="">All in {specialsDepartments.find(d => d.id === selectedSpecialsDepartmentId)?.name}</option>{specialsCategories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}</select>)}{specialsSubCategories.length > 0 && (<select value={selectedSpecialsSubCategoryId ?? ""} onChange={e => onSpecialsCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={`w-full p-3 border-2 rounded-xl text-sm ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300'}`}><option value="">All in {specialsCategories.find(c => c.id === selectedSpecialsCategoryId)?.name}</option>{specialsSubCategories.map(subCat => (<option key={subCat.id} value={subCat.id}>{subCat.name}</option>))}</select>)}</div></div></div>);
                                    case "compare": return (<div className="space-y-4 pb-4"><div className="space-y-3"><h4 className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Compare Stores</h4><div className="space-y-2">{ (["all", "woolworths", "coles"] as const).map(vendor => (<button key={vendor} onClick={() => setComparisonStoreFilter(vendor)} className={`flex items-center justify-center gap-3 p-3 rounded-xl border-2 w-full ${comparisonStoreFilter === vendor ? `border-purple-500 bg-purple-50 dark:bg-purple-900/30` : `border-gray-200 dark:border-gray-600 hover:border-purple-300 ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`}`}>{vendor !== 'all' && (<Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={24} height={24} />)}{vendor === 'all' && <div className="w-6 h-6 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"></div>}<span className={`font-medium ${comparisonStoreFilter === vendor ? 'text-purple-600 dark:text-purple-400' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>{comparisonFilterLabels[vendor]}</span></button>))}</div></div></div>);
                                    default: return null;
                                }
                            })()}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
  }

  // Desktop View
  const activeDesktopCard = mobileCards.find(card => card.id === viewMode);

  return (
    <div className="mb-6">
      <div className={`rounded-2xl shadow-xl border ${isDark ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'}`}>
        <div className="p-4 border-b">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {mobileCards.map((card) => {
              const Icon = card.icon;
              const isActive = viewMode === card.id;
              return (
                <button
                  id={`tour-tab-${card.id}`}
                  key={card.id}
                  onClick={() => { setViewMode(card.id); if (card.id === "compare") { onNavigateToCompare(); } }}
                  className={`group relative overflow-hidden rounded-2xl transition-all duration-500 transform ${ isActive ? `scale-105 shadow-2xl ${card.glowColor} bg-gradient-to-br ${card.gradient}` : `hover:scale-102 shadow-lg hover:shadow-xl ${isDark ? 'bg-gradient-to-br from-gray-700 to-gray-600 hover:from-gray-600 hover:to-gray-500' : 'bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200'}` }`}
                >
                  {isActive && (<div className="absolute inset-0 opacity-10"><div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/20 via-transparent to-transparent"></div><div className="absolute -top-4 -right-4 w-32 h-32 bg-white/10 rounded-full blur-xl"></div><div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/10 rounded-full blur-lg"></div></div>)}
                  <div className="relative p-4 flex flex-row items-center text-left">
                    <div className="relative mr-3">
                      <div className={`p-3 rounded-xl transition-all duration-300 ${ isActive ? 'bg-white/20 backdrop-blur-sm shadow-lg' : `${isDark ? 'bg-gray-600/50 group-hover:bg-gray-500/70' : 'bg-gray-200/70 group-hover:bg-gray-300/80'}` }`}>
                        <Icon size={24} className={`transition-all duration-300 ${ isActive ? 'text-white drop-shadow-lg' : isDark ? 'text-gray-300 group-hover:text-white' : 'text-gray-700 group-hover:text-gray-900' }`} />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className={`font-bold text-base transition-all duration-300 ${ isActive ? 'text-white drop-shadow-md' : isDark ? 'text-gray-200 group-hover:text-white' : 'text-gray-800 group-hover:text-gray-900' }`}>{card.title}</h3>
                      <p className={`text-xs transition-all duration-300 leading-snug ${ isActive ? 'text-white/80' : isDark ? 'text-gray-400 group-hover:text-gray-300' : 'text-gray-600 group-hover:text-gray-700' }`}>{card.description}</p>
                    </div>
                    {isActive && (<div className="absolute top-3 right-3 w-2 h-2 bg-white rounded-full animate-pulse shadow-lg"></div>)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {viewMode && (
          <div>
            {viewMode === 'predicted' && activeDesktopCard && (
              <>
                <DesktopContextHeader currentViewMode={viewMode} isDarkTheme={isDark} predictedVendorFilter={predictedVendorFilter} setPredictedVendorFilter={setPredictedVendorFilter} shopVendor={shopVendor} setShopVendor={setShopVendor} comparisonStoreFilter={comparisonStoreFilter} setComparisonStoreFilter={setComparisonStoreFilter} handleSelectAll={handleSelectAll} handleSelectNone={handleSelectNone} isPastOrdersView={isPastOrdersView} onStartColesSync={onStartColesSync} onStartWoolworthsSync={onStartWoolworthsSync}/>
                <div className={`p-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                    <div className="flex items-center gap-3 max-w-md">
                        <label htmlFor="predicted-category-filter" className={`text-sm font-medium whitespace-nowrap ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>Filter category:</label>
                        <select id="predicted-category-filter" value={filteredCategory} onChange={e => setFilteredCategory(e.target.value)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full ${isDark ? 'bg-gray-700 border-gray-600 text-white focus:ring-emerald-500' : 'bg-white border-gray-300 text-gray-700 focus:ring-emerald-500'}`}>{predictedCategories?.map(cat => (<option key={cat} value={cat}>{cat.replace(/_/g, " ")}</option>))}</select>
                    </div>
                </div>
              </>
            )}

            {viewMode === 'shop' && activeDesktopCard && (
               <>
                  <DesktopContextHeader currentViewMode={viewMode} isDarkTheme={isDark} predictedVendorFilter={predictedVendorFilter} setPredictedVendorFilter={setPredictedVendorFilter} shopVendor={shopVendor} setShopVendor={setShopVendor} comparisonStoreFilter={comparisonStoreFilter} setComparisonStoreFilter={setComparisonStoreFilter} handleSelectAll={handleSelectAll} handleSelectNone={handleSelectNone} isPastOrdersView={isPastOrdersView} onStartColesSync={onStartColesSync} onStartWoolworthsSync={onStartWoolworthsSync}/>
                  <div className={`p-3 border-t flex flex-col md:flex-row flex-wrap items-center gap-3 min-h-[58px] ${isDark ? 'border-gray-600' : 'bg-gray-50'}`}>
                      <select value={selectedDepartmentId ?? ""} onChange={e => onShopCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>{departments.map(dept => (<option key={dept.id} value={dept.id}>{dept.name}</option>))} </select>
                      {isShowingSpecials ? (<select value={specialsSubFilter} onChange={e => onSpecialsSubFilterChange(e.target.value)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}><option value="all_current_specials">All Specials</option><option value="on_my_past_orders" disabled={loadingPastOrders || !userId || pastOrderProductIds.size === 0}>{loadingPastOrders ? "Loading..." : `My Past Orders (${pastOrderProductIds.size})`}</option></select>) : categories.length > 0 ? (<select value={selectedCategoryId ?? ""} onChange={e => onShopCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}><option value="">All in {departments.find(d => d.id === selectedDepartmentId)?.name}</option>{categories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}</select>) : null}
                      {!isShowingSpecials && subCategories.length > 0 && (<select value={selectedSubCategoryId ?? ""} onChange={e => onShopCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}><option value="">All in {categories.find(c => c.id === selectedCategoryId)?.name}</option>{subCategories.map(subCat => (<option key={subCat.id} value={subCat.id}>&nbsp;&nbsp;— {subCat.name} </option>))}</select>)}
                      <div className="flex-grow w-full md:w-auto min-w-[250px]"><GrocerySearch mode={shopVendor} onSelect={(item) => onSearchSubmit(item.product_name)} onShowAll={onSearchSubmit} theme={theme} categoryId={activeShopCategoryId} /></div>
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
                />  
               <div className={`p-3 border-t flex flex-col md:flex-row flex-wrap items-center gap-3 min-h-[58px] ${isDark ? 'border-gray-600 bg-gray-700/50' : 'bg-gray-50 border-gray-200'}`}>
                      <select value={selectedSpecialsDepartmentId ?? ""} onChange={e => onSpecialsCategoryChange(0, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}>
                          {specialsDepartments.map(dept => (<option key={dept.id ?? 'all'} value={dept.id ?? ""}>{dept.name}</option>))}
                      </select>
                      {specialsCategories.length > 0 && (<select value={selectedSpecialsCategoryId ?? ""} onChange={e => onSpecialsCategoryChange(1, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}><option value="">All in {specialsDepartments.find(d => d.id === selectedSpecialsDepartmentId)?.name}</option>{specialsCategories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))} </select>)}
                      {specialsSubCategories.length > 0 && (<select value={selectedSpecialsSubCategoryId ?? ""} onChange={e => onSpecialsCategoryChange(2, e.target.value ? parseInt(e.target.value) : null)} className={`p-2 border rounded-lg text-sm focus:ring-2 w-full md:w-auto ${isDark ? 'bg-gray-700 border-gray-500' : 'bg-white border-gray-200'}`}><option value="">All in {specialsCategories.find(c => c.id === selectedSpecialsCategoryId)?.name}</option>{specialsSubCategories.map(subCat => (<option key={subCat.id} value={subCat.id}>{subCat.name}</option>))} </select>)}
                      <div className="flex-grow w-full md:w-auto min-w-[250px]"><GrocerySearch mode={specialsStore} onSelect={(item) => onSpecialsSearchSubmit(item.product_name)} onShowAll={onSpecialsSearchSubmit} theme={theme} categoryId={null} /></div>
                  </div>
                </>
              )}
              
             {viewMode === 'compare' && activeDesktopCard && (
               <DesktopContextHeader currentViewMode={viewMode} isDarkTheme={isDark} predictedVendorFilter={predictedVendorFilter} setPredictedVendorFilter={setPredictedVendorFilter} shopVendor={shopVendor} setShopVendor={setShopVendor} comparisonStoreFilter={comparisonStoreFilter} setComparisonStoreFilter={setComparisonStoreFilter} handleSelectAll={handleSelectAll} handleSelectNone={handleSelectNone} isPastOrdersView={isPastOrdersView} onStartColesSync={onStartColesSync} onStartWoolworthsSync={onStartWoolworthsSync}/>
            )}
          </div>
        )}
      </div>
    </div>
  );
}