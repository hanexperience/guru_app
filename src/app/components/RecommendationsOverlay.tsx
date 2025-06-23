'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, RefreshCw } from 'lucide-react';

// Define the shape of the recommendation data we expect
type Recommendation = {
  original_item: {
    name: string;
  };
  alternatives: {
    name: string;
    reason: string;
  }[];
};

interface RecommendationsOverlayProps {
  recommendations: Recommendation[];
  onClose: () => void;
}

export const RecommendationsOverlay = ({ recommendations, onClose }: RecommendationsOverlayProps) => {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
        className="fixed inset-0 z-[60] bg-gray-50 flex flex-col"
      >
        {/* Header */}
        <header className="flex-shrink-0 bg-white shadow-sm sticky top-0 z-10">
          <div className="max-w-4xl mx-auto p-4 flex items-center">
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100">
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </button>
            <div className="flex-grow text-center">
              <h2 className="text-xl font-bold text-gray-800">Analysis Report</h2>
              <p className="text-sm text-gray-500">{recommendations.length} recommendations found</p>
            </div>
            <div className="w-10"></div> {/* Spacer */}
          </div>
        </header>

        {/* Recommendations List */}
        <main className="flex-grow overflow-y-auto p-4">
          <div className="max-w-4xl mx-auto space-y-4">
            {recommendations.map((rec, index) => (
              <div key={index} className="bg-white rounded-lg shadow border border-gray-200 p-4">
                <p className="text-gray-500 text-sm">Suggestion for:</p>
                <p className="font-semibold text-gray-800 mb-3">{rec.original_item.name}</p>
                
                {rec.alternatives.map((alt, altIndex) => (
                  <div key={altIndex} className="border-t border-gray-200 pt-3">
                    <div className="flex items-start gap-3">
                       <div className="flex-shrink-0 mt-1 p-2 bg-emerald-100 rounded-full">
                         <RefreshCw className="w-5 h-5 text-emerald-600" />
                       </div>
                       <div>
                          <p className="font-semibold text-emerald-700">{alt.name}</p>
                          <p className="text-gray-600 text-sm mt-1">{alt.reason}</p>
                       </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </main>

        {/* Footer Button */}
        <footer className="flex-shrink-0 bg-white/80 backdrop-blur-lg border-t border-gray-200 p-4 sticky bottom-0">
           <div className="max-w-4xl mx-auto">
             <button
                onClick={onClose}
                className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 transition-colors"
              >
                Back to Cart
              </button>
           </div>
        </footer>
      </motion.div>
    </AnimatePresence>
  );
};