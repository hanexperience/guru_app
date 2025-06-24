import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { CompactRecommendationCard } from './CompactRecommendationCard';
import type { RecommendationFromAnalysis, AnalyzeResponse, SelectedItem } from '../app/types'; // Adjust as needed

// Update the props interface to include a `show` property
interface RecommendationsOverlayProps {
  show: boolean; // This will control visibility
  analysis: AnalyzeResponse | null;
  recommendations: RecommendationFromAnalysis[];
  onClose: () => void;
  onAcceptSwap: (original: any, alternative: any) => void;
  onSwapBack: (originalDbId: number) => void;
  onApplyAll: () => void;
  appliedSwaps: Record<number, any>;
  selectedItems: Record<number, SelectedItem>;
  isDark: boolean;
}

export const RecommendationsOverlay: React.FC<RecommendationsOverlayProps> = ({
  show,
  analysis,
  recommendations,
  onClose,
  onAcceptSwap,
  onSwapBack,
  onApplyAll,
  appliedSwaps,
  selectedItems,
  isDark
}) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // This ensures the document object is available before we try to create a portal.
    setIsMounted(true);
  }, []);

  // Return null on the server or on the initial client render.
  if (!isMounted) {
    return null;
  }

  // Use createPortal to render the overlay at the end of the document body.
  return createPortal(
    <AnimatePresence>
      {show && analysis && ( // Animate presence based on the `show` prop
        <motion.div
          key="mobile-recs-overlay"
          className={`fixed inset-0 z-[60] flex flex-col ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-black'}`}
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          {/* Header */}
          <header className="flex-shrink-0 bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 flex items-center justify-between shadow-md">
            <button onClick={onClose} className="p-2 -m-2">
              <ArrowLeft size={24} />
            </button>
            <div className="text-center">
                <h3 className="text-lg font-bold">Smart Recommendations</h3>
                <p className="text-indigo-100 text-sm">
                    {analysis.overall_alignment}% alignment • {recommendations.length} suggestions
                </p>
            </div>
            <div className="w-8"></div> {/* Spacer */}
          </header>

          {/* Scrollable Content */}
          <main className="flex-1 overflow-y-auto p-4 space-y-4">
            {recommendations.map((rec, index) => (
              <CompactRecommendationCard
                key={`rec-mobile-${rec.original_item.db_id}`}
                recommendation={rec}
                index={index}
                onAcceptSwap={onAcceptSwap}
                onSwapBack={onSwapBack}
                isSwapped={!!appliedSwaps[rec.original_item.db_id]}
                selectedItems={selectedItems}
                isDark={isDark}
              />
            ))}
          </main>

          {/* Footer */}
          <footer className={`flex-shrink-0 p-4 border-t ${isDark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-white'}`}>
            <button 
              onClick={onClose} 
              className="w-full py-3 px-4 rounded-xl text-lg font-semibold transition-all duration-200 bg-blue-600 hover:bg-blue-700 text-white"
            >
              Back to Cart
            </button>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};