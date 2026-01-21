// components/GuidedTour.tsx
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, Check } from 'lucide-react';

export interface TourStep {
  emoji: string;
  title: string;
  description: string;
  targetId?: string;
}

interface GuidedTourProps {
  steps: TourStep[];
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  onStepChange?: (stepIndex: number) => void;
}

const GuidedTour: React.FC<GuidedTourProps> = ({ 
  steps, 
  isOpen, 
  onClose, 
  onComplete, 
  onStepChange 
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      if (onStepChange) onStepChange(nextStep);
    } else {
      onComplete();
    }
  };

  // Reset when tour opens
  useEffect(() => {
    if (isOpen) {
        setCurrentStep(0);
        if (onStepChange) onStepChange(0);
    }
  }, [isOpen]);

  const step = steps[currentStep];
  
  // Logic to find and highlight target elements
  useEffect(() => {
    if (!isOpen || !step) return;

    const tryFindElement = () => {
      const el = step.targetId ? document.getElementById(step.targetId) : null;
      
      if (el) {
        // Scroll into view nicely
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        
        // Get dimensions for the spotlight
        const rect = el.getBoundingClientRect();
        
        // Check if the element is actually visible/has size
        if (rect.width > 0 && rect.height > 0) {
            setTargetRect(rect);
            return true;
        }
      }
      
      // If no target ID or element hidden, center the modal without a spotlight
      setTargetRect(null);
      return false;
    };

    // 1. Try immediately
    const found = tryFindElement();

    // 2. Poll for it (fixes async data loading or route transition delays)
    let intervalId: NodeJS.Timeout;
    if (!found && step.targetId) {
      intervalId = setInterval(() => {
         const success = tryFindElement();
         if (success) clearInterval(intervalId);
      }, 200); // Poll slightly faster for snappier feel
    }

    const resizeListener = () => tryFindElement();
    window.addEventListener('resize', resizeListener);
    window.addEventListener('scroll', resizeListener); // Re-calc on scroll
    
    return () => {
      window.removeEventListener('resize', resizeListener);
      window.removeEventListener('scroll', resizeListener);
      if (intervalId) clearInterval(intervalId);
    };
  }, [currentStep, isOpen, step]);

  
  if (!isOpen || !step) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="tour-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] overflow-hidden"
      >
        {/* The Spotlight Layer */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
             <div 
                className="w-full h-full transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
                style={{
                    // Use a massive box shadow to dim everything EXCEPT the target
                    boxShadow: targetRect 
                        ? `0 0 0 9999px rgba(0, 0, 0, 0.75)` 
                        : `0 0 0 0 rgba(0,0,0,0.75)`, 
                    // Position the "hole"
                    position: 'absolute',
                    left: targetRect ? targetRect.left - 8 : '50%',
                    top: targetRect ? targetRect.top - 8 : '50%',
                    width: targetRect ? targetRect.width + 16 : 0,
                    height: targetRect ? targetRect.height + 16 : 0,
                    borderRadius: '16px',
                    // Only apply the "spotlight" background if we have a target
                    backgroundColor: targetRect ? 'transparent' : 'rgba(0,0,0,0.75)',
                }}
             />
             {/* Pulse ring for attention */}
             {targetRect && (
                <motion.div 
                    initial={{ opacity: 0, scale: 1 }}
                    animate={{ opacity: [0, 1, 0], scale: [1, 1.1, 1.2] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute border-2 border-white/50 rounded-2xl"
                    style={{
                        left: targetRect.left - 8,
                        top: targetRect.top - 8,
                        width: targetRect.width + 16,
                        height: targetRect.height + 16,
                    }}
                />
             )}
        </div>

        {/* The Modal Container */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-auto" onClick={onClose}>
            <motion.div
              key="tour-card"
              layout // Allows the box to resize smoothly if content changes text length
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 50 }}
              transition={{ type: "spring", bounce: 0.4 }}
              className="relative max-w-sm w-full m-4 z-[102]" 
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] overflow-hidden border-4 border-white/20 dark:border-gray-700/50">
                {/* Fun Header Background */}
                <div className="bg-gradient-to-br from-[#ff332b] via-[#ff6b3d] to-[#f1b341] p-1 h-2 w-full" />
                
                <div className="p-8 text-center">
                    <button 
                        onClick={onClose} 
                        className="absolute top-4 right-4 text-gray-400 hover:text-gray-800 dark:text-gray-500 dark:hover:text-gray-200 transition-colors p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                    >
                        <X size={20} />
                    </button>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, y: 10, scale: 0.8 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.8 }}
                            transition={{ type: "spring", bounce: 0.5 }}
                            className="flex flex-col items-center"
                        >
                            <span className="text-7xl mb-6 drop-shadow-md filter select-none">
                                {step.emoji}
                            </span>
                            <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-3 tracking-tight leading-tight">
                                {step.title}
                            </h2>
                            <p className="text-gray-600 dark:text-gray-300 text-lg leading-relaxed">
                                {step.description}
                            </p>
                        </motion.div>
                    </AnimatePresence>

                    {/* Footer Controls */}
                    <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                        {/* Progress Dots */}
                        <div className="flex gap-2">
                            {steps.map((_, index) => (
                                <motion.div 
                                    key={index} 
                                    animate={{ 
                                        scale: index === currentStep ? 1.2 : 1,
                                        backgroundColor: index === currentStep ? '#ff332b' : '#e5e7eb'
                                    }}
                                    className="w-2.5 h-2.5 rounded-full"
                                />
                            ))}
                        </div>

                        {/* Action Button */}
                        <motion.button 
                            onClick={handleNext}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="flex items-center gap-2 bg-gradient-to-r from-[#ff332b] to-[#ff6b3d] text-white font-bold py-3 px-8 rounded-full shadow-lg hover:shadow-xl hover:shadow-orange-500/30 transition-shadow"
                        >
                            {currentStep < steps.length - 1 ? (
                                <>Next <ChevronRight size={18} strokeWidth={3} /></>
                            ) : (
                                <>Finish <Check size={18} strokeWidth={3} /></>
                            )}
                        </motion.button>
                    </div>
                </div>
              </div>
            </motion.div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default GuidedTour;