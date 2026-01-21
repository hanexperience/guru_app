"use client";
import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X,  
  TrendingUp, 
  TrendingDown, 
  Minus, 
  BarChart3,
  Calendar,
  Sparkles,
  AlertTriangle,
  ThumbsUp,
  History
} from 'lucide-react';
import CustomLoader from '../components/CustomLoader';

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

// --- HELPER FUNCTIONS ---
const calculateMedian = (numbers: number[]): number => {
    if (numbers.length === 0) return 0;
    const sorted = [...numbers].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) return sorted[middle];
    return (sorted[middle - 1] + sorted[middle]) / 2;
};

const getVerdict = (current: number, lowest: number, highest: number, median: number) => {
    if (current === 0) return { label: "Unknown", color: "gray", icon: Minus, bg: "bg-gray-100" };
    
    // If it's the lowest price ever seen (or very close to it)
    if (current <= lowest * 1.02) return { label: "🔥 All-Time Low!", color: "emerald", icon: Sparkles, bg: "bg-emerald-100", text: "text-emerald-700" };
    
    // If it's below the median
    if (current < median) return { label: "👍 Good Deal", color: "blue", icon: ThumbsUp, bg: "bg-blue-100", text: "text-blue-700" };
    
    // If it's exactly median or slightly above
    if (current <= median * 1.1) return { label: "⚖️ Fair Price", color: "yellow", icon: Minus, bg: "bg-yellow-100", text: "text-yellow-800" };
    
    // If it's near the highest
    return { label: "💸 High Price", color: "red", icon: AlertTriangle, bg: "bg-red-100", text: "text-red-700" };
};

export default function PriceHistoryModal({ 
  isOpen, 
  onClose, 
  productName, 
  history, 
  isLoading, 
  theme 
}: Props) {
  const [isClient, setIsClient] = useState(false);
  const [showDetails, setShowDetails] = useState(false); // Toggle for the boring chart

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Calculate statistics
  const stats = useMemo(() => {
    const validHistory = history ? history.filter(item => item.price > 0) : [];
    
    if (validHistory.length === 0) {
      return { average: 0, median: 0, lowest: 0, highest: 0, current: 0, verdict: { label: "No Data", color: "gray", icon: Minus, bg: "bg-gray-100", text: "text-gray-500" } };
    }

    const prices = validHistory.map(item => item.price);
    const median = calculateMedian(prices);
    const lowest = Math.min(...prices);
    const highest = Math.max(...prices);
    // Sort by date desc to get current
    const sortedByDate = [...validHistory].sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());
    const current = sortedByDate[0]?.price || 0;
    
    const verdict = getVerdict(current, lowest, highest, median);

    return { median, lowest, highest, current, verdict, validHistory };
  }, [history]);

  // Calculate Gauge Position (0 to 100%)
  const gaugePercentage = useMemo(() => {
    if (stats.highest === stats.lowest) return 50;
    const percent = ((stats.current - stats.lowest) / (stats.highest - stats.lowest)) * 100;
    return Math.min(Math.max(percent, 0), 100);
  }, [stats]);

  if (!isClient) return null;

  const VerdictIcon = stats.verdict.icon;

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 50, opacity: 0 }}
            transition={{ type: "spring", bounce: 0.4 }}
            className={`relative rounded-3xl w-full max-w-md overflow-hidden shadow-2xl ${
              theme === 'dark' ? 'bg-gray-800 text-gray-100' : 'bg-white text-gray-800'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
             {/* --- 1. FUN HEADER --- */}
             <div className={`p-6 pb-8 ${stats.verdict.bg} transition-colors duration-300`}>
                <div className="flex justify-between items-start">
                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/30 backdrop-blur-md shadow-sm border border-white/20 ${stats.verdict.text} font-bold text-sm uppercase tracking-wide`}>
                        <VerdictIcon size={14} />
                        {stats.verdict.label}
                    </div>
                    <button onClick={onClose} className="p-2 bg-black/5 hover:bg-black/10 rounded-full transition-colors">
                        <X size={20} className={theme === 'dark' ? 'text-gray-800' : 'text-gray-600'} />
                    </button>
                </div>
                
                <div className="mt-4 text-center">
                    <h2 className={`text-lg font-medium opacity-80 mb-1 ${theme === 'dark' ? 'text-gray-800' : 'text-gray-600'}`}>{productName}</h2>
                    <div className="flex items-baseline justify-center gap-1">
                        <span className={`text-5xl font-black ${theme === 'dark' ? 'text-gray-900' : 'text-gray-900'}`}>${stats.current.toFixed(2)}</span>
                    </div>
                    <p className={`text-sm mt-1 font-medium ${theme === 'dark' ? 'text-gray-700' : 'text-gray-500'}`}>Current Price</p>
                </div>
             </div>

             {/* --- 2. THE GAUGE --- */}
             <div className="px-6 -mt-6 relative z-10">
                <div className={`p-6 rounded-2xl shadow-lg border ${theme === 'dark' ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-100'}`}>
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 text-center">Price Thermometer</h3>
                    
                    {/* The Bar */}
                    <div className="relative h-6 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-2">
                         {/* Gradient Background: Green (Left) -> Yellow -> Red (Right) */}
                        <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-yellow-400 to-red-500 opacity-80" />
                    </div>

                    {/* The Indicator */}
                    <div className="relative h-4 w-full">
                         <motion.div 
                            initial={{ left: '0%' }}
                            animate={{ left: `${gaugePercentage}%` }}
                            transition={{ delay: 0.3, type: "spring", stiffness: 60 }}
                            className="absolute top-[-32px] -ml-3 flex flex-col items-center"
                         >
                            <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-gray-800 dark:border-t-white transform translate-y-1" />
                            <div className="px-2 py-1 bg-gray-800 dark:bg-white text-white dark:text-black text-xs font-bold rounded shadow-lg whitespace-nowrap">
                                You
                            </div>
                         </motion.div>
                    </div>

                    {/* Labels */}
                    <div className="flex justify-between text-xs font-medium text-gray-500 mt-2">
                        <div className="text-left">
                            <span className="block text-emerald-500 font-bold">Best Ever</span>
                            ${stats.lowest.toFixed(2)}
                        </div>
                        <div className="text-right">
                            <span className="block text-red-500 font-bold">Worst Ever</span>
                            ${stats.highest.toFixed(2)}
                        </div>
                    </div>
                </div>
             </div>

             {/* --- 3. KEY STATS --- */}
            <div className="p-6">
                <div className="grid grid-cols-2 gap-4">
                    <div className={`p-4 rounded-2xl border ${theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-100'}`}>
                        <div className="flex items-center gap-2 mb-2 text-gray-500">
                             <TrendingUp size={16} />
                             <span className="text-xs font-bold uppercase">Typical Price</span>
                        </div>
                        <span className="text-xl font-bold">${stats.median.toFixed(2)}</span>
                    </div>

                    <div className={`p-4 rounded-2xl border ${theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-100'}`}>
                        <div className="flex items-center gap-2 mb-2 text-gray-500">
                             <TrendingDown size={16} />
                             <span className="text-xs font-bold uppercase">Difference</span>
                        </div>
                        <span className={`text-xl font-bold ${stats.current > stats.median ? 'text-red-500' : 'text-emerald-500'}`}>
                            {stats.current > stats.median ? '+' : ''}${(stats.current - stats.median).toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* --- 4. DETAILS TOGGLE --- */}
                <button 
                    onClick={() => setShowDetails(!showDetails)}
                    className="w-full mt-6 py-3 flex items-center justify-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-800 dark:hover:text-gray-300 transition-colors"
                >
                    {showDetails ? (
                         <>Hide Boring Details <X size={14}/></>
                    ) : (
                         <>See Full History Log <History size={14}/></>
                    )}
                </button>

                <AnimatePresence>
                    {showDetails && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="mt-4 max-h-48 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-700">
                                <table className="w-full text-sm text-left">
                                    <thead className={`text-xs uppercase ${theme === 'dark' ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
                                        <tr>
                                            <th className="px-4 py-2">Date</th>
                                            <th className="px-4 py-2 text-right">Price</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {stats.validHistory.map((item, idx) => (
                                            <tr key={idx} className={`border-b border-gray-100 dark:border-gray-700 last:border-0 ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}>
                                                <td className="px-4 py-2 text-gray-600 dark:text-gray-300">
                                                    {new Date(item.recorded_at).toLocaleDateString()}
                                                </td>
                                                <td className="px-4 py-2 text-right font-medium">
                                                    ${item.price.toFixed(2)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!isClient) return null;

  return createPortal(modalContent, document.getElementById('modal-root')!);
}