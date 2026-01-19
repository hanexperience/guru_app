"use client";
import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import {
  Check, ChevronRight, Undo2, TrendingDown, Star, Zap, RefreshCw, ShoppingCart, Filter, Eye, Settings, AlertTriangleIcon, Sparkles, BarChart3, Lock
} from "lucide-react";
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import { useCart } from '@/contexts/CartContext';


import type { RecommendationFromAnalysis, AnalyzeResponse, OriginalItemFromAnalysis, AlternativeFromAnalysis, Axis, SelectedItem } from './types';
import { CompactRecommendationCard } from '../components/CompactRecommendationCard';

import CustomLoader from '../components/CustomLoader';

export type ComparisonGroceryItem = {
  id: number;
  item_name: string;
  price: number;
  vendor?: "woolworths" | "coles";
  image_url?: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
  unitSize?: number;
  unitType?: string;
  was_price?: number;
  size?: string;
};

export type CatalogEntry = {
  store: "woolworths" | "coles";
  id: number;
  name: string;
  product_id: string;
  price: number;
  brand?: string;
  image_url?: string;
  unitSize?: number;
  unitType?: string;
  matchScore?: number;
  was_price?: number;
  size?: string;
};

type ComparisonVariant = ComparisonGroceryItem | CatalogEntry;

// --- Locked Comparison Card (Price View) ---
const LockedComparisonCard = ({ item, onUnlock, isDarkMode }: { item: ComparisonGroceryItem, onUnlock?: () => void, isDarkMode: boolean }) => (
    <motion.div 
        layout 
        className={`relative rounded-2xl overflow-hidden shadow-lg border p-6 flex items-center justify-between ${isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'}`}
    >
        {/* Blur Overlay */}
        <div className="absolute inset-0 bg-white/10 backdrop-blur-[4px] z-10 flex items-center justify-center">
            <button 
                onClick={onUnlock}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full font-bold shadow-lg flex items-center gap-2 transform transition-transform hover:scale-105"
            >
                <Lock size={16} />
                Unlock Price Comparison
            </button>
        </div>

        {/* Blurred Content */}
        <div className="flex items-center gap-4 opacity-40 filter blur-sm select-none pointer-events-none">
             <div className="relative w-16 h-16 flex-shrink-0 bg-gray-200 rounded-lg overflow-hidden">
                <div className="w-full h-full bg-gray-300"></div>
             </div>
             <div className="flex-1">
                 <h3 className={`font-semibold text-lg ${isDarkMode ? 'text-gray-300' : 'text-gray-800'}`}>{item.item_name}</h3>
                 <p className="text-sm text-gray-400">Loading alternatives...</p>
             </div>
             <div className="text-right">
                 <p className="text-lg font-bold text-gray-400">$??.??</p>
             </div>
        </div>
    </motion.div>
);

// --- Locked Recommendation Card (Analysis View) ---
const LockedRecommendationCard = ({ onUnlock, isDarkMode }: { onUnlock?: () => void, isDarkMode: boolean }) => (
    <div className={`relative p-6 rounded-2xl border overflow-hidden ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} min-h-[200px]`}>
        <div className="absolute inset-0 bg-white/10 backdrop-blur-[4px] z-10 flex items-center justify-center">
            <button 
                onClick={onUnlock}
                className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg flex items-center gap-2"
            >
                <Lock size={16} />
                Unlock Recommendation
            </button>
        </div>
        {/* Fake content behind blur */}
        <div className="flex flex-col gap-4 opacity-30 filter blur-sm">
             <div className="flex justify-between">
                <div className="w-1/3 h-6 bg-gray-300 rounded-md"></div>
                <div className="w-16 h-6 bg-green-200 rounded-full"></div>
             </div>
             <div className="flex gap-4 mt-2">
                 <div className="w-20 h-20 bg-gray-200 rounded-lg"></div>
                 <div className="flex-1 space-y-2">
                     <div className="h-4 bg-gray-300 rounded w-full"></div>
                     <div className="h-4 bg-gray-300 rounded w-2/3"></div>
                 </div>
             </div>
        </div>
    </div>
);

export type GlobalPriceComparisonViewProps = {
  items: ComparisonGroceryItem[];
  comparisonVariants: Record<number, ComparisonVariant[]>;
  selectedItems: Record<number, { quantity: number; price: number }>;
  onBack: () => void;
  theme: "light" | "dark";
  storeFilter: "all" | "woolworths" | "coles";
  onUpdateCart: (originalItemId: number, currentlySelectedId: number, newItem: ComparisonVariant, originalPriceOfItemInCart: number, newItemPrice: number) => void;
  isLoading: boolean;
  
  // --- NEW LIFTED PROPS ---
  compareView: "price" | "recommendations";
  setCompareView: (view: "price" | "recommendations") => void;
  analysis: AnalyzeResponse | null;
  analysisLoading: boolean;
  analysisError: string | null;
  appliedSwaps: Record<number, { replacement_db_id: number; name?: string; image_url?: string; price?: number }>;
  selectedAxes: Axis[];
  isTrialUser: boolean;
  recommendationCredits: number;
  handleAnalyze: () => void;
  onAcceptSwap: (original: OriginalItemFromAnalysis, alternative: AlternativeFromAnalysis, index: number) => void;
  handleSwapBack: (originalDbId: number, index: number) => void;
  onApplyAll: () => void;
  toggleAxis: (axis: Axis) => void;
  onShowUpgradePopup: () => void;
  isMobile: boolean;
  
  // --- GUEST PROPS ---
  isGuest?: boolean;
  onTriggerAuth?: () => void;
};

// ... (Helper functions: getImageUrl, parseSize, getUnitPrice, calculateSavings, StoreLogo, EnhancedComparisonCard, LoadingCardPlaceholder) ...
const getImageUrl = (item: ComparisonVariant) => {
    const defaultImage = "https://placehold.co/200x200/f3f4f6/9ca3af?text=No+Image";
    if (!item || !item.image_url) return defaultImage;
    return item.image_url;
};
const parseSize = (sizeStr: string | null | undefined): { value: number; unit: string } | null => {
    if (!sizeStr) return null;
    const s = sizeStr.toLowerCase().replace(/[\s,]/g, '');
    const match = s.match(/^(\d*\.?\d+)(g|kg|ml|l|each|pk|pack|dozen)$/);
    if (!match) return null;
    let value = parseFloat(match[1]);
    let unit = match[2];
    if (unit === 'kg') { value *= 1000; unit = 'g'; }
    else if (unit === 'l') { value *= 1000; unit = 'ml'; }
    else if (unit === 'pk' || unit === 'pack') { unit = 'each'; }
    else if (unit === 'dozen') { value *= 12; unit = 'each'; }
    return { value, unit };
};
const getUnitPrice = (item: ComparisonVariant): { price: number; unit: string; text: string } | null => {
    if (!item || typeof item.price !== 'number' || item.price <= 0) return null;
    const parsed = parseSize(item.size);
    if (!parsed || parsed.value === 0) return null;
    const unitPrice = item.price / parsed.value;
    let unitText = parsed.unit;
    if (parsed.unit === 'g' && parsed.value >= 100) unitText = '100g';
    if (parsed.unit === 'ml' && parsed.value >= 100) unitText = '100ml';
    const displayPrice = unitText.startsWith('100') ? unitPrice * 100 : unitPrice;
    return { price: unitPrice, unit: parsed.unit, text: `$${displayPrice.toFixed(2)} / ${unitText}` };
};
const calculateSavings = (originalItem: ComparisonVariant, newItem: ComparisonVariant) => {
    const originalUnitPrice = getUnitPrice(originalItem);
    const newUnitPrice = getUnitPrice(newItem);
    if (originalUnitPrice && newUnitPrice && originalUnitPrice.unit === newUnitPrice.unit) {
        if (newUnitPrice.price < originalUnitPrice.price) {
            const savings = originalUnitPrice.price - newUnitPrice.price;
            const percentage = originalUnitPrice.price > 0 ? ((savings / originalUnitPrice.price) * 100).toFixed(0) : "0";
            return { amount: savings, percentage: parseInt(percentage) };
        }
    }
    return null;
};
const StoreLogo = ({ store, isDarkMode, size = 24 }: { store: 'woolworths' | 'coles', isDarkMode: boolean, size?: number }) => (
    <div className={`flex items-center justify-center w-8 h-8 rounded-full shadow-sm ${ isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200' }`}>
        <Image src={store === 'woolworths' ? WoolLogo : ColesLogo} alt={store} width={size} height={size} />
    </div>
);
const EnhancedComparisonCard = ({ originalItem, variants, onUpdateCart, theme, selectedItems, isLoading }: {
    originalItem: ComparisonGroceryItem;
    variants: ComparisonVariant[];
    onUpdateCart: (originalItemId: number, currentlySelectedId: number, newItem: ComparisonVariant, originalPriceOfItemInCart: number, newItemPrice: number) => void;
    theme: "light" | "dark";
    selectedItems: Record<number, any>;
    isLoading: boolean;
}) => {
    const [showAllAlternatives, setShowAllAlternatives] = useState(false);
    const isDarkMode = theme === 'dark';
    const allPossibleItems = useMemo(() => [originalItem, ...variants], [originalItem, variants]);
    const currentItemInCart = allPossibleItems.find(v => selectedItems[v.id]);
    const isSwapped = currentItemInCart && currentItemInCart.id !== originalItem.id;
    const sortedVariants = useMemo(() => {
        return [...variants].sort((a, b) => {
            const unitPriceA = getUnitPrice(a);
            const unitPriceB = getUnitPrice(b);
            if (unitPriceA && unitPriceB && unitPriceA.unit === unitPriceB.unit) {
                if (unitPriceA.price !== unitPriceB.price) return unitPriceA.price - unitPriceB.price;
            }
            const scoreA = 'matchScore' in a ? a.matchScore ?? 0 : 0;
            const scoreB = 'matchScore' in b ? b.matchScore ?? 0 : 0;
            return scoreB - scoreA;
        });
    }, [variants]);
    const bestMatches = useMemo(() => sortedVariants.slice(0, 3), [sortedVariants]);

    if (isLoading) {
        return (
            <motion.div layout className={`rounded-2xl overflow-hidden shadow-lg border ${ isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200' }`}>
                <div className={`px-6 py-4 border-b ${ isDarkMode ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50/50' }`}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}> {originalItem.item_name} </h3>
                        </div>
                    </div>
                </div>
                <div className="p-6 min-h-[250px] flex items-center justify-center">
                    <div className="text-center">
                        <CustomLoader size={48} speed="fast" />
                        <p className={`mt-2 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Searching for the best prices...</p>
                    </div>
                </div>
            </motion.div>
        );
    }

    const handleSwap = (variant: ComparisonVariant) => {
        const currentIdInCart = currentItemInCart ? currentItemInCart.id : originalItem.id;
        const currentPriceInCart = currentItemInCart ? currentItemInCart.price : originalItem.price;
        const newItemPrice = variant.price;
        onUpdateCart(originalItem.id, currentIdInCart, variant, currentPriceInCart, newItemPrice);
    };
    const handleUndoSwap = () => {
        if (currentItemInCart) {
            const currentIdInCart = currentItemInCart.id;
            const currentPriceInCart = currentItemInCart.price;
            const originalPriceOfItem = originalItem.price;
            onUpdateCart(originalItem.id, currentIdInCart, originalItem, currentPriceInCart, originalPriceOfItem);
        }
    };
    const CompactItemCard = ({ item, isOriginal, savings, rank }: { item: ComparisonVariant, isOriginal?: boolean, savings?: { amount: number; percentage: number } | null, rank?: number }) => {
        const name = 'name' in item ? item.name : item.item_name;
        const unitPrice = getUnitPrice(item)?.text;
        const size = 'size' in item ? item.size : null;
        return (
            <motion.div
                className={`relative group cursor-pointer rounded-xl border-2 transition-all duration-200 flex flex-col ${
                    isOriginal
                        ? (isDarkMode ? 'bg-gradient-to-br from-blue-900/20 to-blue-800/10 border-blue-500/30' : 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200')
                        : (isDarkMode ? 'bg-gray-800/50 border-gray-700 hover:border-purple-500/50' : 'bg-white border-gray-200 hover:border-purple-300')
                } ${currentItemInCart?.id === item.id ? 'ring-2 ring-purple-500 shadow-lg' : 'shadow-sm hover:shadow-md'}`}
                whileHover={{ scale: 1.02 }}
                onClick={() => !isOriginal && handleSwap(item)}
            >
                 {rank && rank <= 3 && ( <div className={`absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${ rank === 1 ? 'bg-yellow-400 text-yellow-900' : rank === 2 ? 'bg-gray-300 text-gray-800' : 'bg-orange-300 text-orange-900' }`}> {rank} </div> )}
                {'store' in item && item.store && ( <div className="absolute top-3 left-3 z-10"> <StoreLogo store={item.store} isDarkMode={isDarkMode} size={20} /> </div> )}
                {savings && savings.amount > 0 && ( <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-bold shadow-lg"> <TrendingDown size={10} /> Save {savings.percentage}% </div> )}
                {'matchScore' in item && typeof item.matchScore === 'number' && !isOriginal && ( <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-blue-500/90 text-white px-2 py-1 rounded-full text-xs font-medium shadow-lg"> <Star size={10} fill="currentColor" /> {item.matchScore.toFixed(0)}% Match </div> )}
                <div className="p-4 flex flex-col flex-grow">
                    <div className="relative w-full h-24 mb-3 flex-shrink-0"> <Image src={getImageUrl(item)} alt={name} fill className="object-contain p-2" /> </div>
                    <div className="flex flex-col flex-grow">
                        <div className="flex-grow">
                            <p className={`text-xs font-medium uppercase tracking-wide ${isOriginal ? (isDarkMode ? 'text-blue-400' : 'text-blue-600') : 'text-gray-500 dark:text-gray-400'}`}> {isOriginal ? (isSwapped ? "Original" : "Current") : 'Alternative'} </p>
                            <h4 className="font-semibold text-sm leading-tight line-clamp-2 min-h-[2.5rem]"> {name} </h4>
                            {size && ( <p className="text-xs text-gray-500 dark:text-gray-400 mt-1"> {size} </p> )}
                        </div>
                        <div className="flex items-end justify-between pt-2">
                            <div>
                                <p className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}> ${Number(item.price).toFixed(2)} </p>
                                {unitPrice && ( <p className="text-xs text-gray-500 dark:text-gray-400 font-medium"> {unitPrice} </p> )}
                            </div>
                            {!isOriginal && ( <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} className={`p-2 rounded-full transition-colors ${isDarkMode ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-purple-100 hover:bg-purple-200 text-purple-700'}`} onClick={(e) => { e.stopPropagation(); handleSwap(item); }} > <ShoppingCart size={14} /> </motion.button> )}
                        </div>
                    </div>
                </div>
                {currentItemInCart?.id === item.id && ( <div className="absolute inset-0 bg-purple-500/10 rounded-xl flex items-center justify-center pointer-events-none"> <div className="bg-purple-500 text-white p-2 rounded-full shadow-lg"> <Check size={16} /> </div> </div> )}
            </motion.div>
        );
    };
    if (variants.length === 0) {
        return (
            <motion.div layout className={`rounded-2xl overflow-hidden shadow-lg border p-4 ${ theme === 'dark' ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200' }`} >
                <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 flex-shrink-0"> <Image src={getImageUrl(originalItem)} alt={originalItem.item_name} fill className="object-contain" /> </div>
                    <div className="flex-1">
                        <h3 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}> {originalItem.item_name} </h3>
                        <p className={`text-sm mt-1 rounded-full inline-block px-3 py-1 ${theme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}> No alternatives found </p>
                    </div>
                     <div className="text-right">
                        <p className="text-lg font-bold">${originalItem.price.toFixed(2)}</p>
                        <p className="text-xs text-gray-500">In Your Cart</p>
                    </div>
                </div>
            </motion.div>
        );
    }
    return (
        <motion.div layout className={`rounded-2xl overflow-hidden shadow-lg border ${ isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200' } ${isSwapped ? 'ring-2 ring-purple-500/50' : ''}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} >
            <div className={`px-6 py-4 border-b ${ isDarkMode ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50/50' }`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}> {originalItem.item_name} </h3>
                        {isSwapped && ( <div className="flex items-center gap-2 px-3 py-1 bg-purple-500 text-white text-sm font-medium rounded-full"> <Check size={14} /> Swapped </div> )}
                    </div>
                    <div className="flex items-center gap-2">
                        {sortedVariants.length > 0 && ( <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}> {sortedVariants.length} alternative{sortedVariants.length !== 1 ? 's' : ''} </span> )}
                        {isSwapped && ( <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleUndoSwap} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-500/20 hover:bg-gray-500/30 transition-colors text-sm font-medium" > <Undo2 size={14} /> Undo </motion.button> )}
                    </div>
                </div>
            </div>
            <div className="p-6 min-h-[250px]">
                {bestMatches.length > 0 && (
                    <div className="mb-6">
                        <div className="flex items-center gap-2 mb-4">
                            <Star className="text-blue-500" size={20} />
                            <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}> Best Matches </h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <CompactItemCard item={originalItem} isOriginal />
                            {bestMatches.map((variant, index) => {
                                const savings = calculateSavings(originalItem, variant);
                                return ( <CompactItemCard key={variant.id} item={variant} savings={savings} rank={index + 1} /> );
                            })}
                        </div>
                    </div>
                )}
                {sortedVariants.length > 3 && (
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                        <button onClick={() => setShowAllAlternatives(!showAllAlternatives)} className={`flex items-center gap-2 text-sm font-medium transition-colors ${ isDarkMode ? 'text-gray-300 hover:text-blue-400' : 'text-gray-700 hover:text-blue-600' }`} >
                            <Eye size={16} />
                            {showAllAlternatives ? 'Show Less' : `View All ${sortedVariants.length} Alternatives`}
                            <ChevronRight className={showAllAlternatives ? "rotate-90" : ""} size={16} />
                        </button>
                        <AnimatePresence>
                            {showAllAlternatives && (
                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} className="mt-4" >
                                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                        {sortedVariants.slice(3).map((variant) => {
                                            const savings = calculateSavings(originalItem, variant);
                                            return ( <CompactItemCard key={variant.id} item={variant} savings={savings} /> );
                                        })}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </motion.div>
    );
};
const LoadingCardPlaceholder = ({ theme }: { theme: "light" | "dark" }) => (
    <div className={`rounded-2xl p-6 border animate-pulse ${theme === 'dark' ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="flex items-center gap-6">
            <div className={`w-24 h-24 rounded-lg flex-shrink-0 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
            <div className="flex-1 space-y-4">
                <div className={`h-5 rounded w-3/4 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
                <div className={`h-4 rounded w-1/2 ${theme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <div className={`h-48 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`}></div>
            <div className={`h-48 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`}></div>
            <div className={`h-48 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`}></div>
            <div className={`h-48 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'}`}></div>
        </div>
    </div>
);


const GlobalPriceComparisonView: React.FC<GlobalPriceComparisonViewProps> = (props) => {
    
    const {
    items, comparisonVariants, selectedItems, onBack, theme, storeFilter, onUpdateCart, isLoading,
    compareView, setCompareView, analysis, analysisLoading, analysisError, appliedSwaps, selectedAxes,
    isTrialUser, recommendationCredits, handleAnalyze, onAcceptSwap, handleSwapBack, onApplyAll,
    toggleAxis, onShowUpgradePopup, isMobile,
    isGuest, onTriggerAuth
  } = props;
  
  const originalItems = items;
  const isDarkMode = theme === 'dark';
  const totalCount = originalItems.length;
  const loadedCount = Object.keys(comparisonVariants).length;
  const isStillProcessing = isLoading || (loadedCount < totalCount);

  const totalSavings = useMemo(() => {
    let totalAmount = 0;
    let itemsWithSavings = 0;
    originalItems.forEach(item => {
        const variants = comparisonVariants[item.id];
        if (variants && variants.length > 0) {
            const bestDeal = variants.reduce((best, current) => (current.price / (current.unitSize || 1)) < (best.price / (best.unitSize || 1)) ? current : best );
            const savings = item.price - bestDeal.price;
            if (savings > 0) { totalAmount += savings; itemsWithSavings++; }
        }
    });
    return { amount: totalAmount, itemsCount: itemsWithSavings };
  }, [originalItems, comparisonVariants]);
  
  
// --- Render function for Recommendations View ---
  const renderRecommendationsView = () => {
    const hasRecommendations = analysis && analysis.recommendations.length > 0;
    
    return (
      <div className="space-y-6">

        {/* --- Loading State --- */}
        {analysisLoading && (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <CustomLoader size={48} speed="fast" />
            <p className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Analyzing your cart...</p>
          </div>
        )}
        
        {/* --- Error State --- */}
        {analysisError && (
          <div className="flex flex-col items-center justify-center py-16 space-y-3 px-4 text-center">
            <AlertTriangleIcon className="text-red-500" size={40} />
            <h4 className="font-semibold text-lg">Analysis Failed</h4>
            <p className={isDarkMode ? 'text-red-400' : 'text-red-600'}>{analysisError}</p>
          </div>
        )}

        {/* --- Empty State --- */}
        {analysis && !hasRecommendations && !analysisLoading && (
          <div className="flex flex-col items-center justify-center py-16 space-y-3 px-4 text-center">
            <Check className="text-green-500" size={40} />
            <h4 className="font-semibold text-lg">You're All Set!</h4>
            <p className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>We didn't find any recommendations for your cart based on your settings. Looks like you've already made some smart choices!</p>
          </div>
        )}
        
        {/* --- Recommendations Grid --- */}
        {hasRecommendations && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {analysis.recommendations.length} Smart Suggestion{analysis.recommendations.length !== 1 ? 's' : ''}
              </h3>
              <button
                onClick={onApplyAll}
                className={`py-2 px-4 rounded-lg text-sm font-semibold transition-all duration-200 ${isDarkMode ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-blue-100 hover:bg-blue-200 text-blue-800'}`}
              >
                Apply All
              </button>
            </div>
            
            <div className={`grid grid-cols-1 ${isMobile ? '' : 'md:grid-cols-2'} gap-4`}>
            {analysis.recommendations.map((rec, index) => {
                
                // 🟢 GUEST LOGIC: Lock items after first index
               if (isGuest && index > 0) {
                   return (
                       <LockedRecommendationCard 
                           key={rec.original_item.db_id} 
                           onUnlock={onTriggerAuth} 
                           isDarkMode={isDarkMode} 
                       />
                   );
               }

                const robustRec = {
                    ...rec,
                    original_item: {
                        ...rec.original_item,
                        item_name: rec.original_item.name, 
                        image_url: rec.original_item.image_url || "https://placehold.co/200x200?text=No+Image"
                    }
                };

                return (
                    <CompactRecommendationCard
                      key={`rec-main-${rec.original_item.db_id}-${index}`} 
                      recommendation={robustRec as any} // Cast to allow the extra property
                      index={index}
      
                      onAcceptSwap={(original, alternative) => {
                        onAcceptSwap(original, alternative, index);
                      }}
                      onSwapBack={(originalDbId) => {
                        handleSwapBack(originalDbId, index);
                      }}
                 
                      // Check against appliedSwaps OR if the original item ID itself is in swaps (rare edge case)
                      isSwapped={!!appliedSwaps[rec.original_item.db_id]}
                      selectedItems={selectedItems as Record<number, SelectedItem>}
                      isDark={isDarkMode}
                    />
                );
              })}
            </div>
          </div>
        )}

        {/* --- "Analyze the following" List --- */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">
            Analyze the following: {items.length} Item{items.length !== 1 ? 's' : ''}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {items.map((item, index) => {
                // Check for swaps and render the REPLACEMENT item
                const swap = appliedSwaps[item.id];
                const displayItem = swap ? {
                    ...item,
                    id: swap.replacement_db_id,
                    item_name: swap.name || "Swapped Item",
                    price: swap.price || item.price,
                    image_url: swap.image_url || item.image_url
                } : item;

                return <AnalyzedItemCard key={`${item.id}-${index}`} item={displayItem} theme={theme} />;
            })}
          </div>
        </div>

      </div>
    );
  };
  
  // --- Render function for Price Comparison View ---
  const renderPriceView = () => {
    return (
      <div className="space-y-8">
        {isLoading && originalItems.length === 0 && (
          <LoadingCardPlaceholder theme={theme} />
        )}

        {originalItems.map((cartItem, index) => {
          
          // 🟢 GUEST LOGIC: Lock items after first index
          if (isGuest && index > 0) {
              return (
                  <LockedComparisonCard 
                      key={cartItem.id} 
                      item={cartItem} 
                      onUnlock={onTriggerAuth} 
                      isDarkMode={isDarkMode} 
                  />
              );
          }

          const variants = comparisonVariants[cartItem.id] || [];
          const isItemLoading = isLoading && !comparisonVariants.hasOwnProperty(cartItem.id);
          
          return (
            <motion.div
              key={cartItem.id}
              id={index === 0 ? "tour-first-compare-card" : undefined}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0 }}
            >
              <EnhancedComparisonCard
                originalItem={cartItem}
                variants={variants}
                onUpdateCart={onUpdateCart}
                theme={theme}
                selectedItems={selectedItems}
                isLoading={isItemLoading}
              />
            </motion.div>
          );
        })}
      </div>
    );
  };

  // --- AnalyzedItemCard (helper for recommendations view) ---
  const AnalyzedItemCard = ({ item, theme }: { item: ComparisonGroceryItem; theme: "light" | "dark" }) => {
    const isDarkMode = theme === 'dark';
    return (
      <div className={`flex items-center p-3 rounded-lg border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="relative w-12 h-12 flex-shrink-0 mr-3">
          <Image
            src={getImageUrl(item)}
            alt={item.item_name}
            fill
            className="object-contain rounded"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium truncate ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
            {item.item_name}
          </p>
          <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {item.size || 'Standard size'}
          </p>
        </div>
        <p className={`text-sm font-semibold ml-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
          ${item.price.toFixed(2)}
        </p>
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      
      {/* This is the main content area */}
      <div className="px-4 md:px-6 py-8">
        {compareView === 'price' ? renderPriceView() : renderRecommendationsView()}
      </div>
    </div>
  );
};
    
export default GlobalPriceComparisonView;