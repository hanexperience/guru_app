'use client';

import React from 'react';
import { useCart } from '@/contexts/CartContext'; // Adjust path if needed
import { Browser } from '@capacitor/browser';
import { motion, AnimatePresence } from 'framer-motion';

export const GuidedSearchModal = () => {
  const {
    isGuidedSearchActive,
    guidedItems,
    currentGuidedItemIndex,
    nextGuidedItem,
    endGuidedSearch
  } = useCart();

  if (!isGuidedSearchActive) {
    return null;
  }

  const currentItem = guidedItems[currentGuidedItemIndex];
  const isLastItem = currentGuidedItemIndex >= guidedItems.length - 1;

  const handleSearchForItem = async () => {
    if (!currentItem) return;
    
    // This logic is similar to our previous function, but for a single item
    let navigationUrl = '';
    const searchTerm = encodeURIComponent(currentItem.item_name!);

    // This assumes you have the 'store' available, which we'll need to add to the context
    // For now, let's just default to Woolworths for the example
    navigationUrl = `https://www.woolworths.com.au/shop/search/products?searchTerm=${searchTerm}`;
    
    await Browser.open({ url: navigationUrl });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl p-6 shadow-xl w-full max-w-sm text-center"
        >
          <h2 className="text-xl font-bold text-gray-800">Guided Search</h2>
          <p className="text-gray-500 mt-1">Item {currentGuidedItemIndex + 1} of {guidedItems.length}</p>

          <div className="my-6 p-4 bg-gray-100 rounded-lg">
            <p className="text-lg font-semibold text-gray-900">{currentItem?.item_name || "All items processed!"}</p>
          </div>
          
          {currentItem && (
            <button
              onClick={handleSearchForItem}
              className="w-full px-4 py-3 bg-green-600 text-white rounded-lg font-semibold text-lg hover:bg-green-700 transition-colors"
            >
              Search for this item
            </button>
          )}

          <div className="mt-4">
            {isLastItem ? (
              <button onClick={endGuidedSearch} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                Finish
              </button>
            ) : (
              <button onClick={nextGuidedItem} disabled={!currentItem} className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 disabled:bg-gray-300 transition-colors">
                Next Item
              </button>
            )}
          </div>

           <button onClick={endGuidedSearch} className="mt-4 text-sm text-gray-500 hover:underline">
              Cancel
           </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};