// src/components/CompactRecommendationCard.tsx

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import type { RecommendationFromAnalysis, OriginalItemFromAnalysis, AlternativeFromAnalysis, SelectedItem } from '../app/types'; // Adjust the import path as needed

interface CompactRecCardProps {
  recommendation: RecommendationFromAnalysis;
  index: number;
  onAcceptSwap: (original: OriginalItemFromAnalysis, alternative: AlternativeFromAnalysis) => void;
  onSwapBack: (originalDbId: number) => void;
  isSwapped: boolean;
  selectedItems: Record<number, SelectedItem>;
  isDark: boolean;
}

export const CompactRecommendationCard: React.FC<CompactRecCardProps> = ({ recommendation, index, onAcceptSwap, onSwapBack, isSwapped, selectedItems, isDark }) => {
  const [selectedAlternativeIndex, setSelectedAlternativeIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const { original_item: original, alternatives } = recommendation;

  if (!alternatives || alternatives.length === 0) {
    // This is the fallback for items with no recommendations, you can keep it or remove it.
    return null; 
  }

  const currentAlt = alternatives[Math.min(selectedAlternativeIndex, alternatives.length - 1)];
  const originalCartItemQty = selectedItems[original.db_id]?.quantity || 0;
  const unitSavings = original.price - currentAlt.price;

  const handleSelectNext = () => setSelectedAlternativeIndex(i => (i + 1) % alternatives.length);
  const handleSelectPrev = () => setSelectedAlternativeIndex(i => (i - 1 + alternatives.length) % alternatives.length);

  return (
    <motion.div 
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ delay: index * 0.05 }} 
        className={`relative rounded-xl border transition-shadow duration-200 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
    >
        <div className="p-4">
            {/* --- THIS IS THE FIXED LAYOUT --- */}
            <div className="flex flex-col md:flex-row items-stretch md:items-start gap-y-2 md:gap-x-3">
                
                {/* YOUR ITEM */}
                <div className="flex-1">
                    <div className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>YOUR ITEM</div>
                    <div className="flex items-start space-x-3 mt-1">
                        <div className="relative w-12 h-12 flex-shrink-0">
                            <Image src={original.image_url || '/api/placeholder/200/200'} alt={original.name} fill className="object-contain rounded-md bg-white" onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'} />
                        </div>
                        <div className="flex-1">
                            <h4 className={`font-semibold text-sm ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{original.name}</h4>
                            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>${original.price.toFixed(2)}</p>
                        </div>
                    </div>
                </div>

                {/* Arrow Icon */}
                <div className="flex-shrink-0 flex items-center justify-center pt-2 md:pt-6">
                    <svg className={`w-6 h-6 transition-colors duration-300 transform rotate-90 md:rotate-0 ${isSwapped ? 'text-blue-500' : 'text-gray-300'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                </div>

                {/* RECOMMENDED */}
                <div className="flex-1">
                    <div className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>RECOMMENDED</div>
                    <div className="flex items-start space-x-3 mt-1">
                        <div className="relative w-12 h-12 flex-shrink-0">
                            <Image src={currentAlt.image_url || '/api/placeholder/200/200'} alt={currentAlt.name} fill className="object-contain rounded-md bg-white" onError={(e) => e.currentTarget.src = '/api/placeholder/200/200'} />
                        </div>
                        <div className="flex-1">
                            <h4 className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{currentAlt.name}</h4>
                            <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-500'}`}>${currentAlt.price.toFixed(2)}</p>
                        </div>
                    </div>
                </div>
            </div>
            {/* --- END OF FIXED LAYOUT --- */}


            {/* Reason & Savings */}
            <div className='text-center mt-3'>
                 {unitSavings !== 0 && (
                    <div className={`inline-block px-2 py-1 rounded text-xs font-bold mb-2 ${unitSavings > 0 ? (isDark ? 'bg-green-500/20 text-green-300' : 'bg-green-100 text-green-700') : (isDark ? 'bg-red-500/20 text-red-300' : 'bg-red-100 text-red-700')}`}>
                        {unitSavings > 0 ? `SAVE $${unitSavings.toFixed(2)}` : `+ $${Math.abs(unitSavings).toFixed(2)}`}
                    </div>
                )}
                <p className={`text-xs italic ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>&ldquo;{currentAlt.reason}&rdquo;</p>
            </div>

            {/* Swap/Undo Button */}
            <div className="mt-4">
                {isSwapped ? (
                    <button onClick={() => {
                        console.log(`%c[CompactRecCard] "Undo Swap" clicked for original item DB ID: ${original.db_id}`, 'color: gray'); // <-- DEBUG
                        onSwapBack(original.db_id);
                    }} className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center space-x-2 ${isDark ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-blue-100 hover:bg-blue-200 text-blue-800'}`} >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 15l-3-3m0 0l3-3m-3 3h12a6 6 0 010 12h-3" /></svg>
                        <span>Undo Swap</span>
                    </button>
                ) : (
                    <button onClick={() => {
                        console.log(`%c[CompactRecCard] "Make This Swap" clicked.`, 'color: gray', { original, currentAlt }); // <-- DEBUG
                        onAcceptSwap(original, currentAlt);
                    }} disabled={originalCartItemQty === 0} className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all duration-200 text-white ${originalCartItemQty === 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 shadow-sm'}`}>
                        Swap Item in Cart
                    </button>
                )}
            </div>
        </div>

        {/* You can add back the expand/collapse details section if needed */}
    </motion.div>
  );
};