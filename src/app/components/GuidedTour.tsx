// components/GuidedTour.tsx
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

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
  // NEW: Callback to trigger view changes
  onStepChange?: (stepIndex: number) => void; 
}

const GuidedTour: React.FC<GuidedTourProps> = ({ steps, isOpen, onClose, onComplete, onStepChange }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      // Notify parent to change the view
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
  
  // Effect to find the target element safely
useEffect(() => {
    if (!isOpen || !step) return;

    // Helper to find and highlight
    const tryFindElement = () => {
      const el = step.targetId ? document.getElementById(step.targetId) : null;
      
      if (el && el.offsetParent !== null) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        // Update the highlight box
        const rect = el.getBoundingClientRect();
        setTargetRect(rect);
        return true; // Found it!
      }
      setTargetRect(null);
      return false; // Not found yet
    };

    // 1. Try immediately
    const found = tryFindElement();

    // 2. If not found, poll for it (fixes async data loading issues)
    let intervalId: NodeJS.Timeout;
    if (!found && step.targetId) {
      intervalId = setInterval(() => {
         const success = tryFindElement();
         if (success) clearInterval(intervalId); // Stop looking once found
      }, 500); // Check every 500ms
    }

    // Cleanup
    const resizeListener = () => tryFindElement();
    window.addEventListener('resize', resizeListener);
    
    return () => {
      window.removeEventListener('resize', resizeListener);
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
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70"
        onClick={onClose}
      >
        {/* Spotlight (Only shows if we found the target) */}
        {targetRect && (
          <div
            className="absolute rounded-xl transition-all duration-300 ease-in-out pointer-events-none"
            style={{
              left: targetRect.left - 8,
              top: targetRect.top - 8,
              width: targetRect.width + 16,
              height: targetRect.height + 16,
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.7)',
              zIndex: 101
            }}
          />
        )}

        <motion.div
          key="tour-card"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="relative max-w-sm w-full m-4 z-[102]" 
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-gradient-to-br from-[#ff332b] to-[#f1b341] text-white rounded-2xl p-6 text-center shadow-2xl border border-white/20">
            <button onClick={onClose} className="absolute top-3 right-3 text-white/70 hover:text-white">
              <X size={20} />
            </button>

            <div className="text-6xl mb-4">{step.emoji}</div>
            <h2 className="text-2xl font-bold mb-2">{step.title}</h2>
            <p className="text-yellow-100/90 mb-6">{step.description}</p>

            <div className="flex justify-between items-center mt-4">
              <div className="flex gap-1.5">
                {steps.map((_, index) => (
                  <div key={index} className={`w-2 h-2 rounded-full transition-all ${index === currentStep ? 'bg-white scale-125' : 'bg-white/40'}`} />
                ))}
              </div>
              <button onClick={handleNext} className="bg-white text-red-600 font-bold py-2 px-6 rounded-lg hover:bg-gray-100 transform hover:scale-105 shadow-lg">
                {currentStep < steps.length - 1 ? 'Next' : 'Finish'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default GuidedTour;