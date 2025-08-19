// app/components/PriceHistoryModal.tsx
"use client";
import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom'; // --- 1. Import createPortal ---
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader, TrendingUp, TrendingDown, Minus } from 'lucide-react';

export type PriceHistoryEntry = {
  price: number;
  was_price: number | null;
  recorded_at: string;
};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  history: PriceHistoryEntry[];
  isLoading: boolean;
  theme: 'light' | 'dark';
}

export default function PriceHistoryModal({ isOpen, onClose, productName, history, isLoading, theme }: Props) {
  // --- 2. Add state to ensure portal only runs on the client ---
  const [isClient, setIsClient] = useState(false);
  useEffect(() => {
    setIsClient(true);
  }, []);

  const averagePrice = useMemo(() => {
    if (!history || history.length === 0) return 0;
    const total = history.reduce((sum, item) => sum + item.price, 0);
    return (total / history.length).toFixed(2);
  }, [history]);
  
  const getTrendIcon = (currentPrice: number, previousPrice: number | null) => {
    if (previousPrice === null) return <Minus size={16} className="text-gray-500" />;
    if (currentPrice > previousPrice) return <TrendingUp size={16} className="text-red-500" />;
    if (currentPrice < previousPrice) return <TrendingDown size={16} className="text-green-500" />;
    return <Minus size={16} className="text-gray-500" />;
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className={`relative rounded-xl w-full max-w-md p-6 shadow-2xl ${theme === 'dark' ? 'bg-gray-800 text-gray-200' : 'bg-white text-gray-800'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">
              <X size={24} />
            </button>
            <h2 className="text-xl font-bold mb-1">{productName}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Average Price: <span className="font-semibold text-emerald-500">${averagePrice}</span>
            </p>
            <div className="h-64 overflow-y-auto pr-2">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader className="animate-spin text-emerald-500" />
                </div>
              ) : history.length > 0 ? (
                <ul className="space-y-2">
                  {history.map((item, index) => (
                    <li key={item.recorded_at} className={`flex items-center justify-between p-2 rounded ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-100'}`}>
                      <span className="text-sm font-medium">{new Date(item.recorded_at).toLocaleDateString()}</span>
                      <div className="flex items-center gap-3">
                        {item.was_price && (
                          <span className="text-xs text-gray-500 line-through">${item.was_price.toFixed(2)}</span>
                        )}
                        <span className="font-bold text-emerald-500">${item.price.toFixed(2)}</span>
                        {getTrendIcon(item.price, history[index + 1]?.price ?? null)}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  No price history found for this item.
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // --- 3. Return the portal ---
  if (!isClient) {
    return null; // Don't render server-side
  }

  return createPortal(
    modalContent,
    document.getElementById('modal-root')!
  );
}