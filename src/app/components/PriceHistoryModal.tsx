// app/components/PriceHistoryModal.tsx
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
  DollarSign,
  Filter,
  Download
} from 'lucide-react';
import CustomLoader from '../components/CustomLoader';

// ... (PriceHistoryEntry and Props interfaces remain the same)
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

type ViewMode = 'list' | 'chart';
type TimeFilter = 'all' | '7d' | '30d' | '90d';

// --- NEW HELPER FUNCTION ---
/**
 * Calculates the median of an array of numbers.
 * @param numbers The array of numbers.
 * @returns The median value.
 */
const calculateMedian = (numbers: number[]): number => {
    if (numbers.length === 0) return 0;
    
    // 1. Sort the array
    const sorted = [...numbers].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    
    // 2. Check if the length is odd or even
    if (sorted.length % 2 === 1) {
        // Odd length: return the middle element
        return sorted[middle];
    } else {
        // Even length: return the average of the two middle elements
        return (sorted[middle - 1] + sorted[middle]) / 2;
    }
};
// ----------------------------

export default function PriceHistoryModal({ 
  isOpen, 
  onClose, 
  productName, 
  history, 
  isLoading, 
  theme 
}: Props) {
  const [isClient, setIsClient] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Filter history based on time filter
const filteredHistory = useMemo(() => {
    // Start with a base filter to remove any invalid zero-price entries
    const baseHistory = history ? history.filter(item => item.price > 0) : [];

    if (timeFilter === 'all') return baseHistory;
    
    const now = new Date();
    const filterDate = new Date();
    
    switch (timeFilter) {
      case '7d':
        filterDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        filterDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        filterDate.setDate(now.getDate() - 90);
        break;
      default:
        return baseHistory;
    }
    
    return baseHistory.filter(item => new Date(item.recorded_at) >= filterDate);
}, [history, timeFilter]);

  // Calculate statistics
  const stats = useMemo(() => {
    if (!filteredHistory || filteredHistory.length === 0) {
      return {
        average: 0,
        median: 0, // ADDED MEDIAN
        lowest: 0,
        highest: 0,
        current: 0,
        totalSavings: 0,
        priceChange: 0,
        priceChangePercent: 0
      };
    }

    const prices = filteredHistory.map(item => item.price);
    const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const median = calculateMedian(prices); // CALCULATE MEDIAN
    const lowest = Math.min(...prices);
    const highest = Math.max(...prices);
    const current = filteredHistory[0]?.price || 0;
    const oldest = filteredHistory[filteredHistory.length - 1]?.price || current;
    const totalSavings = filteredHistory.reduce((sum, item) => {
      return item.was_price ? sum + (item.was_price - item.price) : sum;
    }, 0);
    const priceChange = current - oldest;
    const priceChangePercent = oldest > 0 ? ((priceChange / oldest) * 100) : 0;

    return {
      average: Number(average.toFixed(2)),
      median: Number(median.toFixed(2)), // RETURN MEDIAN
      lowest,
      highest,
      current,
      totalSavings,
      priceChange,
      priceChangePercent: Number(priceChangePercent.toFixed(1))
    };
  }, [filteredHistory]);

  const getTrendIcon = (currentPrice: number, previousPrice: number | null) => {
    if (previousPrice === null) return <Minus size={16} className="text-gray-500" />;
    if (currentPrice > previousPrice) return <TrendingUp size={16} className="text-red-500" />;
    if (currentPrice < previousPrice) return <TrendingDown size={16} className="text-green-500" />;
    return <Minus size={16} className="text-gray-500" />;
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return date.toLocaleDateString();
  };

  const exportData = () => {
    const csvContent = [
      'Date,Price,Was Price,Savings',
      ...filteredHistory.map(item => 
        `${item.recorded_at},${item.price},${item.was_price || ''},${item.was_price ? (item.was_price - item.price).toFixed(2) : '0'}`
      )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${productName.replace(/[^a-zA-Z0-9]/g, '_')}_price_history.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Simple chart component
  const PriceChart = () => {
    if (!filteredHistory || filteredHistory.length === 0) return null;

    const maxPrice = Math.max(...filteredHistory.map(item => Math.max(item.price, item.was_price || 0)));
    const minPrice = Math.min(...filteredHistory.map(item => item.price));
    const priceRange = maxPrice - minPrice;

    return (
      <div className="h-40 relative mb-4">
        <svg viewBox="0 0 400 120" className="w-full h-full">
          {/* Grid lines */}
          {[0, 1, 2, 3, 4].map(i => (
            <line
              key={i}
              x1="0"
              y1={i * 30}
              x2="400"
              y2={i * 30}
              stroke={theme === 'dark' ? '#374151' : '#e5e7eb'}
              strokeWidth="1"
            />
          ))}
          
          {/* Price line */}
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="2"
            points={filteredHistory.map((item, index) => {
              const x = (index / (filteredHistory.length - 1)) * 380 + 10;
              const y = 110 - ((item.price - minPrice) / priceRange) * 100;
              return `${x},${y}`;
            }).join(' ')}
          />
          
          {/* Price points */}
          {filteredHistory.map((item, index) => {
            const x = (index / (filteredHistory.length - 1)) * 380 + 10;
            const y = 110 - ((item.price - minPrice) / priceRange) * 100;
            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="3"
                fill="#10b981"
                className="hover:r-5 transition-all cursor-pointer"
              />
            );
          })}
        </svg>
      </div>
    );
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
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 500 }}
            className={`relative rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl ${
              theme === 'dark' ? 'bg-gray-800 text-gray-200' : 'bg-white text-gray-800'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className={`p-6 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold mb-1 truncate">{productName}</h2>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-gray-500 dark:text-gray-400">
                      {/* UPDATED: Changed Average to Median */}
                      Median: <span className="font-semibold text-emerald-500">${stats.median}</span> 
                    </span>
                    <span className="text-gray-500 dark:text-gray-400">
                      Range: <span className="font-semibold">${stats.lowest} - ${stats.highest}</span>
                    </span>
                  </div>
                </div>
                <button 
                  onClick={onClose} 
                  className="ml-4 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Price change indicator */}
              {stats.priceChange !== 0 && (
                <div className={`mt-3 p-2 rounded-lg ${
                  stats.priceChange > 0 
                    ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' 
                    : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                }`}>
                  <div className="flex items-center gap-2">
                    {stats.priceChange > 0 ? (
                      <TrendingUp size={16} className="text-red-500" />
                    ) : (
                      <TrendingDown size={16} className="text-green-500" />
                    )}
                    <span className={`text-sm font-medium ${
                      stats.priceChange > 0 ? 'text-red-700 dark:text-red-300' : 'text-green-700 dark:text-green-300'
                    }`}>
                      {stats.priceChange > 0 ? '+' : ''}${stats.priceChange.toFixed(2)} ({stats.priceChangePercent > 0 ? '+' : ''}{stats.priceChangePercent}%)
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className={`p-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between">
                {/* View mode toggle */}
                <div className="flex rounded-lg border overflow-hidden">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                      viewMode === 'list'
                        ? 'bg-emerald-500 text-white'
                        : theme === 'dark' ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <Calendar size={16} className="inline mr-1" />
                    List
                  </button>
                  <button
                    onClick={() => setViewMode('chart')}
                    className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                      viewMode === 'chart'
                        ? 'bg-emerald-500 text-white'
                        : theme === 'dark' ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <BarChart3 size={16} className="inline mr-1" />
                    Chart
                  </button>
                </div>

                {/* Time filter */}
                <div className="flex items-center gap-2">
                  <Filter size={16} className="text-gray-500" />
                  <select
                    value={timeFilter}
                    onChange={(e) => setTimeFilter(e.target.value as TimeFilter)}
                    className={`text-sm rounded border px-2 py-1 ${
                      theme === 'dark' 
                        ? 'bg-gray-700 border-gray-600 text-gray-200' 
                        : 'bg-white border-gray-300 text-gray-700'
                    }`}
                  >
                    <option value="all">All time</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="90d">Last 90 days</option>
                  </select>
                  
                  {/* Export button */}
                  <button
                    onClick={exportData}
                    disabled={!filteredHistory || filteredHistory.length === 0}
                    className={`p-1.5 rounded transition-colors ${
                      filteredHistory && filteredHistory.length > 0
                        ? 'text-gray-500 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20'
                        : 'text-gray-300 cursor-not-allowed'
                    }`}
                    title="Export to CSV"
                  >
                    <Download size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden">
              {isLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <CustomLoader className="mr-3" size={48} speed="fast" />
                    <p className="text-sm text-gray-500">Loading price history...</p>
                  </div>
                </div>
              ) : filteredHistory && filteredHistory.length > 0 ? (
                <div className="p-6">
                  {/* Statistics cards */}
                  <div className="grid grid-cols-3 gap-3 mb-6">
                    {/* UPDATED: Change Current card to Median */}
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <DollarSign size={14} className="text-emerald-500" />
                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Median</span>
                      </div>
                      <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">${stats.median.toFixed(2)}</p>
                    </div>

                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingDown size={14} className="text-green-500" />
                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Lowest</span>
                      </div>
                      <p className="text-lg font-bold text-green-600">${stats.lowest.toFixed(2)}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp size={14} className="text-red-500" />
                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Highest</span>
                      </div>
                      <p className="text-lg font-bold text-red-600">${stats.highest.toFixed(2)}</p>
                    </div>
                  </div>
                  
                  {/* Chart or List view */}
                  <div className="h-64 overflow-hidden">
                    {viewMode === 'chart' ? (
                      <PriceChart />
                    ) : (
                      <div className="h-full overflow-y-auto pr-2 space-y-2">
                        {filteredHistory.map((item, index) => (
                          <motion.li
                            key={item.recorded_at}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className={`flex items-center justify-between p-3 rounded-lg ${
                              theme === 'dark' ? 'bg-gray-700/50 hover:bg-gray-700' : 'bg-gray-50 hover:bg-gray-100'
                            } transition-colors`}
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-medium">
                                  {new Date(item.recorded_at).toLocaleDateString()}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {formatRelativeTime(item.recorded_at)}
                                </span>
                              </div>
                              {item.was_price && (
                                <p className="text-xs text-green-600 dark:text-green-400">
                                  Saved ${(item.was_price - item.price).toFixed(2)}
                                </p>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-3">
                              {item.was_price && (
                                <span className="text-sm text-gray-500 line-through">
                                  ${item.was_price.toFixed(2)}
                                </span>
                              )}
                              <span className="font-bold text-emerald-500 text-lg">
                                ${item.price.toFixed(2)}
                              </span>
                              {getTrendIcon(item.price, filteredHistory[index + 1]?.price ?? null)}
                            </div>
                          </motion.li>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 text-gray-500">
                  <div className="text-center">
                    <BarChart3 size={48} className="mx-auto mb-3 opacity-50" />
                    <p>No price history found for this item.</p>
                    <p className="text-sm mt-1">Check back later for updates!</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!isClient) {
    return null;
  }

  return createPortal(modalContent, document.getElementById('modal-root')!);
}