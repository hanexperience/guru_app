// GlobalPriceComparisonView.tsx
"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Undo2,
  RefreshCw,
  Star,
  TrendingDown,
  TrendingUp,
  Zap,
  ShoppingCart,
  Filter,
  Eye,
  X
} from "lucide-react";
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import { useCart } from '@/contexts/CartContext'; // Import useCart

// --- TYPE DEFINITIONS ---

export type GroceryItem = {
  id: number;
  item_name: string;
  price: number;
  vendor?: "woolworths" | "coles";
  image_url?: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
  unitSize?: number;
  unitType?: string;
  // Added was_price for potential comparison display, if needed later for better savings display in card itself
  was_price?: number; // ADDED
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
  // Added was_price, as comparison results might have sale prices
  was_price?: number; // ADDED
};

type ComparisonVariant = GroceryItem | CatalogEntry;

export type GlobalPriceComparisonViewProps = {
  items: GroceryItem[];
  comparisonVariants: Record<number, ComparisonVariant[]>;
  selectedItems: Record<number, { quantity: number; price: number }>;
  onBack: () => void;
  theme: "light" | "dark";
  storeFilter: "all" | "woolworths" | "coles";
  onUpdateCart: (originalItemId: number, currentlySelectedId: number, newItem: ComparisonVariant, originalPriceOfItemInCart: number, newItemPrice: number) => void; // MODIFIED
};

// --- HELPER FUNCTIONS ---
const getImageUrl = (item: ComparisonVariant) => {
    const defaultImage = "https://placehold.co/200x200/f3f4f6/9ca3af?text=No+Image";
    if (!item || !item.image_url) return defaultImage;
    return item.image_url;
};

const getUnitPriceText = (item: ComparisonVariant) => {
    if (item && 'unitSize' in item && 'unitType' in item && item.unitSize && item.unitType) {
        const unitPrice = (item.price / item.unitSize).toFixed(2);
        return `$${unitPrice}/${item.unitType}`;
    }
    return null;
}

const calculateSavings = (originalPrice: number, newPrice: number) => {
    const savings = originalPrice - newPrice;
    const percentage = originalPrice > 0 ? ((savings / originalPrice) * 100).toFixed(0) : "0";
    return { amount: savings, percentage: parseInt(percentage) };
};

const StoreLogo = ({ store, isDarkMode, size = 24 }: {
  store: 'woolworths' | 'coles',
  isDarkMode: boolean,
  size?: number
}) => (
    <div className={`flex items-center justify-center w-8 h-8 rounded-full shadow-sm ${
      isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'
    }`}>
        <Image src={store === 'woolworths' ? WoolLogo : ColesLogo} alt={store} width={size} height={size} />
    </div>
);

// --- ENHANCED COMPARISON CARD COMPONENT ---
const EnhancedComparisonCard = ({ originalItem, variants, onUpdateCart, theme, selectedItems }: {
    originalItem: GroceryItem;
    variants: ComparisonVariant[];
    onUpdateCart: (originalItemId: number, currentlySelectedId: number, newItem: ComparisonVariant, originalPriceOfItemInCart: number, newItemPrice: number) => void; // MODIFIED
    theme: "light" | "dark";
    selectedItems: Record<number, any>;
}) => {
    const [activeIndex, setActiveIndex] = useState(0);
    const [showAllAlternatives, setShowAllAlternatives] = useState(false);
    const isDarkMode = theme === 'dark';
    const { selectedItems: cartSelectedItems } = useCart(); // Keep cartSelectedItems for quantity

    const allPossibleItems = useMemo(() => [originalItem, ...variants], [originalItem, variants]);
    const currentItemInCart = allPossibleItems.find(v => selectedItems[v.id]);
    const isSwapped = currentItemInCart && currentItemInCart.id !== originalItem.id;
    const activeVariant = variants[activeIndex];

    const bestDeals = useMemo(() => {
        return variants
            .map(v => ({
                ...v,
                unitPrice: v.unitSize ? v.price / v.unitSize : v.price
            }))
            .sort((a, b) => a.unitPrice - b.unitPrice)
            .slice(0, 3);
    }, [variants]);

    const handleSwap = (variant?: ComparisonVariant) => {
        const itemToSwap = variant || activeVariant;
        if (itemToSwap) {
            const currentIdInCart = currentItemInCart ? currentItemInCart.id : originalItem.id;
            const currentPriceInCart = currentItemInCart ? currentItemInCart.price : originalItem.price; // Price of the item *currently* in the cart
            const newItemPrice = itemToSwap.price; // Price of the new item to swap to

            // DELETED: logSavingEvent here
            onUpdateCart(originalItem.id, currentIdInCart, itemToSwap, currentPriceInCart, newItemPrice); // Pass prices to onUpdateCart
        }
    };

    const handleUndoSwap = () => {
        if (currentItemInCart) {
            const currentIdInCart = currentItemInCart.id;
            const currentPriceInCart = currentItemInCart.price; // Price of the item *currently* in the cart
            const originalPriceOfItem = originalItem.price; // Price of the original item to swap back to

            // DELETED: logSavingEvent here
            onUpdateCart(originalItem.id, currentIdInCart, originalItem, currentPriceInCart, originalPriceOfItem); // Pass prices to onUpdateCart
        }
    };

    const CompactItemCard = ({ item, isOriginal, savings, rank }: {
        item: ComparisonVariant,
        isOriginal?: boolean,
        savings?: { amount: number; percentage: number },
        rank?: number
    }) => {
        const name = 'name' in item ? item.name : item.item_name;
        const unitPrice = getUnitPriceText(item);

        return (
            <motion.div
                className={`relative group cursor-pointer rounded-xl border-2 transition-all duration-200 ${
                    isOriginal
                        ? (isDarkMode ? 'bg-gradient-to-br from-blue-900/20 to-blue-800/10 border-blue-500/30' : 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200')
                        : (isDarkMode ? 'bg-gray-800/50 border-gray-700 hover:border-purple-500/50' : 'bg-white border-gray-200 hover:border-purple-300')
                } ${currentItemInCart?.id === item.id ? 'ring-2 ring-purple-500 shadow-lg' : 'shadow-sm hover:shadow-md'}`}
                whileHover={{ scale: 1.02 }}
                onClick={() => !isOriginal && handleSwap(item)}
            >
                {rank && rank <= 3 && (
                    <div className={`absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        rank === 1 ? 'bg-yellow-400 text-yellow-900' :
                        rank === 2 ? 'bg-gray-300 text-gray-800' :
                        'bg-orange-300 text-orange-900'
                    }`}>
                        {rank}
                    </div>
                )}

                {'store' in item && (
                    <div className="absolute top-3 left-3 z-10">
                        <StoreLogo store={item.store} isDarkMode={isDarkMode} size={20} />
                    </div>
                )}

                {savings && savings.amount > 0 && (
                    <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-bold shadow-lg">
                        <TrendingDown size={10} />
                        Save {savings.percentage}%
                    </div>
                )}
                
                {'matchScore' in item && typeof item.matchScore === 'number' && !isOriginal && (
                    <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-blue-500/90 text-white px-2 py-1 rounded-full text-xs font-medium shadow-lg">
                        <Star size={10} fill="currentColor" />
                        {item.matchScore.toFixed(0)}% Match
                    </div>
                )}

                <div className="p-4">
                    <div className="relative w-full h-24 mb-3 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                        <Image
                            src={getImageUrl(item)}
                            alt={name}
                            fill
                            className="object-contain p-2"
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                                <p className={`text-xs font-medium uppercase tracking-wide ${
                                    isOriginal
                                        ? (isDarkMode ? 'text-blue-400' : 'text-blue-600')
                                        : 'text-gray-500 dark:text-gray-400'
                                }`}>
                                    {isOriginal ? (isSwapped ? "Original" : "Current") : 'Alternative'}
                                </p>
                                <h4 className="font-semibold text-sm leading-tight line-clamp-2 min-h-[2.5rem]">
                                    {name}
                                </h4>
                            </div>
                        </div>

                        <div className="flex items-end justify-between">
                            <div>
                                <p className={`text-lg font-bold ${
                                    isDarkMode ? 'text-white' : 'text-gray-900'
                                }`}>
                                    ${Number(item.price).toFixed(2)}
                                </p>
                                {unitPrice && (
                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                                        {unitPrice}
                                    </p>
                                )}
                            </div>
                            
                            {!isOriginal && (
                                <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.95 }}
                                    className={`p-2 rounded-full transition-colors ${
                                        isDarkMode
                                            ? 'bg-purple-600 hover:bg-purple-500 text-white'
                                            : 'bg-purple-100 hover:bg-purple-200 text-purple-700'
                                    }`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleSwap(item);
                                    }}
                                >
                                    <ShoppingCart size={14} />
                                </motion.button>
                            )}
                        </div>
                    </div>
                </div>

                {currentItemInCart?.id === item.id && (
                    <div className="absolute inset-0 bg-purple-500/10 rounded-xl flex items-center justify-center">
                        <div className="bg-purple-500 text-white p-2 rounded-full shadow-lg">
                            <Check size={16} />
                        </div>
                    </div>
                )}
            </motion.div>
        );
    };

    return (
        <motion.div
            layout
            className={`rounded-2xl overflow-hidden shadow-lg border ${
                isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'
            } ${isSwapped ? 'ring-2 ring-purple-500/50' : ''}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
        >
            <div className={`px-6 py-4 border-b ${
                isDarkMode ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50/50'
            }`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            {originalItem.item_name}
                        </h3>
                        {isSwapped && (
                            <div className="flex items-center gap-2 px-3 py-1 bg-purple-500 text-white text-sm font-medium rounded-full">
                                <Check size={14} />
                                Swapped
                            </div>
                        )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                        {variants.length > 0 && (
                            <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                {variants.length} alternative{variants.length !== 1 ? 's' : ''}
                            </span>
                        )}
                        {isSwapped && (
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={handleUndoSwap}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-500/20 hover:bg-gray-500/30 transition-colors text-sm font-medium"
                            >
                                <Undo2 size={14} />
                                Undo
                            </motion.button>
                        )}
                    </div>
                </div>
            </div>

            <div className="p-6">
                {bestDeals.length > 0 && (
                    <div className="mb-6">
                        <div className="flex items-center gap-2 mb-4">
                            <Zap className="text-yellow-500" size={20} />
                            <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                Best Deals
                            </h4>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <CompactItemCard item={originalItem} isOriginal />
                            
                            {bestDeals.slice(0, 3).map((variant, index) => {
                                const savings = calculateSavings(originalItem.price, variant.price);
                                return (
                                    <CompactItemCard
                                        key={variant.id}
                                        item={variant}
                                        savings={savings}
                                        rank={index + 1}
                                    />
                                );
                            })}
                        </div>
                    </div>
                )}

                {variants.length > 3 && (
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                        <button
                            onClick={() => setShowAllAlternatives(!showAllAlternatives)}
                            className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                                isDarkMode ? 'text-gray-300 hover:text-blue-400' : 'text-gray-700 hover:text-blue-600'
                            }`}
                        >
                            <Eye size={16} />
                            {showAllAlternatives ? 'Show Less' : `View All ${variants.length} Alternatives`}
                            <ChevronRight className={showAllAlternatives ? "rotate-90" : ""} size={16} />
                        </button>

                        <AnimatePresence>
                            {showAllAlternatives && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="mt-4"
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                        {variants.map((variant) => {
                                            const savings = calculateSavings(originalItem.price, variant.price);
                                            return (
                                                <CompactItemCard
                                                    key={variant.id}
                                                    item={variant}
                                                    savings={savings}
                                                />
                                            );
                                        })}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}

                {variants.length === 0 && (
                    <div className={`text-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        <Filter size={48} className="mx-auto mb-3 opacity-50" />
                        <p className="font-medium">No alternatives found</p>
                        <p className="text-sm mt-1">Try adjusting your store filter or search criteria</p>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

// --- MAIN VIEW COMPONENT ---
    const GlobalPriceComparisonView: React.FC<GlobalPriceComparisonViewProps> = ({
      items, comparisonVariants, selectedItems, onBack, theme, storeFilter, onUpdateCart,
    }) => {
        const originalItems = items;

        const totalSavings = useMemo(() => {
            let totalAmount = 0;
            let itemsWithSavings = 0;

            originalItems.forEach(item => {
                const variants = comparisonVariants[item.id];
                if (variants && variants.length > 0) {
                    const bestDeal = variants.reduce((best, current) =>
                        (current.price / (current.unitSize || 1)) < (best.price / (best.unitSize || 1)) ? current : best
                    );
                    const savings = item.price - bestDeal.price;
                    if (savings > 0) {
                        totalAmount += savings;
                        itemsWithSavings++;
                    }
                }
            });

            return { amount: totalAmount, itemsCount: itemsWithSavings };
        }, [originalItems, comparisonVariants]);

        return (
            <div className="min-h-screen">
                <div className={`sticky top-0 z-50 border-b backdrop-blur-sm ${
                    theme === 'dark'
                        ? 'bg-gray-900/80 border-gray-700'
                        : 'bg-white/80 border-gray-200'
                }`}>
                    <div className="px-6 py-4">
                        <div className="flex items-center justify-between">


                            {totalSavings.amount > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="flex items-center gap-3 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-lg"
                                >
                                    <TrendingDown className="text-green-500" size={20} />
                                    <div className="text-center">
                                        <p className="text-sm font-medium text-green-600 dark:text-green-400">
                                            Potential Savings
                                        </p>
                                        <p className="text-lg font-bold text-green-700 dark:text-green-300">
                                            ${totalSavings.amount.toFixed(2)}
                                        </p>
                                        <p className="text-xs text-green-600 dark:text-green-400">
                                            on {totalSavings.itemsCount} item{totalSavings.itemsCount !== 1 ? 's' : ''}
                                        </p>
                                    </div>
                                </motion.div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="px-6 py-8 space-y-8">
                    {originalItems.map((cartItem, index) => {
                        const variants = comparisonVariants[cartItem.id] || [];

                        return (
                            <motion.div
                                key={cartItem.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <EnhancedComparisonCard
                                    originalItem={cartItem}
                                    variants={variants}
                                    onUpdateCart={onUpdateCart}
                                    theme={theme}
                                    selectedItems={selectedItems}
                                />
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        );
    };
    
export default GlobalPriceComparisonView;