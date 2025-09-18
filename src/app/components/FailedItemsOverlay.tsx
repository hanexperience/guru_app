import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

// --- (Keep your existing type definitions here) ---
interface OriginalItem {
  db_id: number;
  name: string;
  price: number;
  image_url?: string | null;
  quantity: number;
}
interface Alternative {
  db_id: number;
  name: string;
  price: number;
  image_url?: string | null;
  reason: string;
}
interface Recommendation {
  original_item: OriginalItem;
  alternatives: Alternative[];
}

// --- UPDATED: Redesigned card to match the Smart Recommendations style ---
const UnavailableItemCard = ({ recommendation, onSwap }: {
    recommendation: Recommendation;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;
}) => {
    const { original_item: original, alternatives } = recommendation;
    const bestAlternative = alternatives[0];

    if (!bestAlternative) {
        return (
            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                <p className="font-semibold text-gray-800 dark:text-gray-200">{original.name}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">This item is unavailable and no alternatives were found.</p>
            </div>
        );
    }
    
    const unitSavings = original.price - bestAlternative.price;
    const originalQuantity = original.quantity;

    const handleSwap = () => {
        onSwap(original.db_id, bestAlternative.db_id, bestAlternative.price, originalQuantity);
        toast.success(`${original.name} swapped!`);
    };
    
    return (
        <motion.div 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="relative rounded-xl border bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
        >
            <div className="p-4">
                <div className="grid grid-cols-[1fr,auto,1fr] items-start gap-x-3">
                    {/* YOUR ITEM (UNAVAILABLE) */}
                    <div>
                        <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">YOUR ITEM</div>
                        <div className="flex items-start space-x-3 mt-1 opacity-70">
                            <div className="relative w-12 h-12 flex-shrink-0">
                                <Image src={original.image_url || '/api/placeholder/200/200'} alt={original.name} fill className="object-contain rounded-md bg-white" />
                            </div>
                            <div className="flex-1">
                                <h4 className="font-semibold text-sm text-gray-800 dark:text-gray-200">{original.name}</h4>
                                <p className="text-sm text-gray-500 dark:text-gray-400">${original.price.toFixed(2)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Arrow Icon */}
                    <div className="flex items-center h-full pt-6">
                        <svg className="w-6 h-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                    </div>

                    {/* RECOMMENDED REPLACEMENT */}
                    <div>
                        <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">RECOMMENDED</div>
                        <div className="flex items-start space-x-3 mt-1">
                            <div className="relative w-12 h-12 flex-shrink-0">
                                <Image src={bestAlternative.image_url || '/api/placeholder/200/200'} alt={bestAlternative.name} fill className="object-contain rounded-md bg-white" />
                            </div>
                            <div className="flex-1">
                                <h4 className="font-semibold text-sm text-gray-900 dark:text-white">{bestAlternative.name}</h4>
                                <p className="text-sm text-gray-500 dark:text-gray-300">${bestAlternative.price.toFixed(2)}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Savings & Reason */}
                <div className='text-center mt-3'>
                    {unitSavings !== 0 && (
                        <div className={`inline-block px-2 py-1 rounded text-xs font-bold mb-2 ${unitSavings > 0 ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'}`}>
                            {unitSavings > 0 ? `SAVE $${unitSavings.toFixed(2)}` : `+ $${Math.abs(unitSavings).toFixed(2)}`}
                        </div>
                    )}
                    <p className="text-xs italic text-gray-600 dark:text-gray-400">&ldquo;{bestAlternative.reason}&rdquo;</p>
                </div>

                {/* Swap Button */}
                <div className="mt-4">
                    <button onClick={handleSwap} className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all duration-200 text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm">
                        Make This Swap
                    </button>
                </div>
            </div>
        </motion.div>
    );
};


// --- The main overlay component, with updated styling ---
export const FailedItemsOverlay = ({ show, recommendations, onClose, onSwap, isDark = false, isPanel = false }: {
    show: boolean;
    recommendations: Recommendation[];
    onClose: () => void;
    onSwap: (originalId: number, replacementId: number, replacementPrice: number, quantity: number) => void;
    isDark?: boolean;
    isPanel?: boolean;
}) => {
    const [isMounted, setIsMounted] = useState(false);
    useEffect(() => { setIsMounted(true); }, []);

    if (!isMounted) return null;

    const content = (
        <>
            {/* STYLE: Changed header gradient to match Smart Recommendations */}
            <header className="flex-shrink-0 bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 flex items-center justify-between shadow-md">
                <button onClick={onClose} className="p-2 -m-2">
                    <ArrowLeft size={24} />
                </button>
                <div className="text-center">
                    <h3 className="text-lg font-bold flex items-center gap-2"><AlertTriangle size={20} /> Unavailable Items</h3>
                    <p className="text-indigo-100 text-sm">{recommendations.length} items require review</p>
                </div>
                <div className="w-8"></div>
            </header>
            <main className="flex-1 overflow-y-auto p-4 space-y-4">
                {recommendations.map((rec) => (
                    <UnavailableItemCard
                        key={`failed-rec-${rec.original_item.db_id}`}
                        recommendation={rec}
                        onSwap={onSwap}
                    />
                ))}
            </main>
            <footer className={`flex-shrink-0 p-4 border-t ${isDark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-white'}`}>
                <button onClick={onClose} className="w-full py-3 px-4 rounded-xl text-lg font-semibold transition-all duration-200 bg-blue-600 hover:bg-blue-700 text-white">
                    Done
                </button>
            </footer>
        </>
    );

    if (isPanel) {
        return (
            <AnimatePresence>
                {show && (
                    <motion.div
                        className={`w-[34rem] flex flex-col border-l overflow-hidden ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'}`}
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 30 }}
                    >
                        {content}
                    </motion.div>
                )}
            </AnimatePresence>
        );
    }

    return createPortal(
        <AnimatePresence>
            {show && (
                <motion.div
                    className={`fixed inset-0 z-[60] flex flex-col ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-black'}`}
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                >
                    {content}
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
};