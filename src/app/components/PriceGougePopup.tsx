// app/components/PriceGougePopup.tsx
"use client";
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
// NEW: Import RefreshCw icon
import { X, TrendingUp, AlertTriangle, RefreshCw } from 'lucide-react';
import Image from 'next/image';
import { PriceHistoryEntry } from './PriceHistoryModal'; 
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

// ... (GougeData interface remains the same) ...

interface Props {
  isOpen: boolean;
  onClose: () => void;
  data: GougeData | null;
  // NEW PROPS
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function PriceGougePopup({ 
  isOpen, 
  onClose, 
  data, 
  onRefresh, 
  isRefreshing = false 
}: Props) {
  if (!data) return null;

  const percentageIncrease = ((data.currentPrice - data.previousLow) / data.previousLow) * 100;
  const fmt = (val: number) => `$${val.toFixed(2)}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="gouge-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[10000] p-4"
          onClick={(e) => {
             if (e.target === e.currentTarget && !isRefreshing) onClose();
          }}
        >
          <motion.div
            key="gouge-modal"
            // Add a little shake animation if refreshing
            animate={isRefreshing ? { scale: 0.98, opacity: 0.8 } : { scale: 1, opacity: 1 }}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border-4 border-yellow-400"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-yellow-400 p-4 flex items-center justify-center gap-2 border-b-4 border-black relative">
              <AlertTriangle className="text-black fill-yellow-400" size={32} strokeWidth={2.5} />
              <h2 className="text-2xl font-black text-black uppercase tracking-tighter italic transform -skew-x-6">
                DAILY GOUGE WATCH
              </h2>
              <AlertTriangle className="text-black fill-yellow-400" size={32} strokeWidth={2.5} />
            </div>

            <div className="p-6 relative">
              {/* Close Button */}
              <button 
                onClick={onClose}
                disabled={isRefreshing}
                className="absolute top-2 right-2 p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors z-10"
              >
                <X size={20} className="text-gray-800" />
              </button>

              {/* ... (Vendor Logo Section - Same as before) ... */}
              <div className="flex flex-col items-center mb-6">
                 <span className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">
                  Proudly Presented By
                </span>
                <div className="bg-gray-100 px-6 py-2 rounded-full border border-gray-200 shadow-inner">
                  <Image 
                    src={data.vendor === 'woolworths' ? WoolLogo : ColesLogo} 
                    alt={data.vendor} 
                    height={30} 
                    width={100} 
                    className="object-contain"
                  />
                </div>
              </div>

              {/* ... (Product Image Section - Same as before) ... */}
              <div className="flex flex-col items-center mb-6 text-center">
                <div className="relative w-32 h-32 mb-4">
                  <Image 
                    src={data.image_url} 
                    alt={data.name} 
                    layout="fill" 
                    objectFit="contain" 
                    className="drop-shadow-lg"
                  />
                </div>
                <h3 className="text-lg font-bold text-gray-800 leading-tight">
                  {data.name}
                </h3>
              </div>

              {/* ... (Stats Section - Same as before) ... */}
              <div className="bg-red-50 rounded-2xl p-4 border-2 border-red-100 mb-6">
                 <div className="flex justify-between items-end mb-2">
                  <div className="text-left">
                    <p className="text-xs font-bold text-gray-500 uppercase">Then</p>
                    <p className="text-xl font-bold text-gray-400 line-through decoration-red-500">
                      {fmt(data.previousLow)}
                    </p>
                  </div>
                  <div className="text-center pb-1">
                    <TrendingUp size={24} className="text-red-600" />
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-red-600 uppercase">Now</p>
                    <p className="text-3xl font-black text-red-600">
                      {fmt(data.currentPrice)}
                    </p>
                  </div>
                </div>
                <div className="bg-red-600 text-white text-center py-2 rounded-xl shadow-lg transform rotate-1 hover:rotate-0 transition-transform">
                  <span className="text-lg font-bold">INCREASED BY </span>
                  <span className="text-2xl font-black">{percentageIncrease.toFixed(0)}%</span>
                </div>
              </div>

              {/* NEW: Buttons Row */}
              <div className="flex flex-col gap-3">
                {/* Refresh Button */}
                {onRefresh && (
                  <button 
                    onClick={onRefresh}
                    disabled={isRefreshing}
                    className="w-full bg-white border-2 border-black text-black font-bold py-3 rounded-xl hover:bg-gray-50 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:cursor-wait"
                  >
                    <RefreshCw size={20} className={isRefreshing ? "animate-spin" : ""} />
                    {isRefreshing ? "Scanning Prices..." : "Show Another"}
                  </button>
                )}
                
                {/* Close Button */}
                <button 
                  onClick={onClose}
                  disabled={isRefreshing}
                  className="w-full bg-black text-white font-bold py-3 rounded-xl hover:bg-gray-800 transition-all shadow-lg active:scale-95 disabled:opacity-50"
                >
                  Got it, thanks!
                </button>
              </div>

            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}