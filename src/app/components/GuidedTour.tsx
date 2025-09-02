// components/GuidedTour.tsx
import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

// Define the structure for a single tour step
export interface TourStep {
  emoji: string;
  title: string;
  description: string;
  targetId?: string; // The ID of the element to highlight
}

interface GuidedTourProps {
  steps: TourStep[];
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

const GuidedTour: React.FC<GuidedTourProps> = ({ steps, isOpen, onClose, onComplete }) => {
  const [currentStep, setCurrentStep] = React.useState(0);

  // Function to go to the next step or complete the tour
  const handleNext = () => {
    console.log("Tour button clicked!"); 
    // ADD THIS LINE to see the state
    console.log(`Current Step: ${currentStep}, Total Steps: ${steps.length}`);

    if (currentStep < steps.length - 1) {
      // ADD THIS LINE
      console.log("Action: Advancing to next step.");
      setCurrentStep(currentStep + 1);
    } else {
      // ADD THIS LINE
      console.log("Action: This is the last step. Calling onComplete...");
      onComplete();
    }
  };
  
  // This effect handles scrolling the target element into view
  useEffect(() => {
    if (isOpen) {
      const step = steps[currentStep];
      const targetElement = step.targetId ? document.getElementById(step.targetId) : null;
      
      if (targetElement) {
        // Smoothly scroll the element to the center of the screen
        targetElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'center',
        });
      }
    }
  }, [currentStep, isOpen, steps]);


  // Get the current step's data
  const step = steps[currentStep];
  const targetElement = step.targetId ? document.getElementById(step.targetId) : null;
  // We use a state for the rect to ensure it updates after the scroll
  const [targetRect, setTargetRect] = React.useState<DOMRect | null>(null);

  useEffect(() => {
     if (targetElement) {
        // Give a brief moment for the scroll to finish before getting the position
        const timer = setTimeout(() => {
             setTargetRect(targetElement.getBoundingClientRect());
        }, 300); // 300ms matches the typical smooth scroll duration
        return () => clearTimeout(timer);
     }
     setTargetRect(null);
  }, [targetElement, currentStep, isOpen]);


  // Variants for animations with Framer Motion
  const backdropVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.9, y: 20 },
    visible: { opacity: 1, scale: 1, y: 0 },
  };

  if (!isOpen) {
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="tour-backdrop"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          // THE FIX: Removed `backdrop-blur-sm` to make the highlighted area clear
          className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center"
          onClick={onClose} // Allow closing by clicking the backdrop
        >
          {/* Highlighted area */}
          {targetRect && (
            <div
              className="absolute rounded-lg transition-all duration-300 ease-in-out"
              style={{
                left: targetRect.left - 8,
                top: targetRect.top - 8,
                width: targetRect.width + 16,
                height: targetRect.height + 16,
                // This creates the "hole" in the overlay
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.7)',
              }}
            />
          )}

          <motion.div
            key="tour-card"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="relative max-w-sm w-full m-4"
            onClick={(e) => e.stopPropagation()} // Prevent card click from closing the tour
          >
            <div
              className="bg-gradient-to-br from-blue-400 to-indigo-500 text-white rounded-2xl p-6 text-center shadow-2xl border border-white/20"
            >
              <button
                onClick={onClose}
                className="absolute top-3 right-3 text-white/70 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>

              <div className="text-6xl mb-4">{step.emoji}</div>

              <h2 className="text-2xl font-bold mb-2">{step.title}</h2>
              <p className="text-blue-100 mb-6">{step.description}</p>

              <div className="flex justify-between items-center">
                 {/* Progress Dots */}
                <div className="flex gap-1.5">
                    {steps.map((_, index) => (
                        <div
                        key={index}
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${
                            index === currentStep ? 'bg-white scale-125' : 'bg-white/40'
                        }`}
                        />
                    ))}
                </div>
                <button
                  onClick={handleNext}
                  className="bg-white text-blue-500 font-bold py-2 px-6 rounded-lg hover:bg-gray-100 transition-all duration-300 transform hover:scale-105"
                >
                  {currentStep < steps.length - 1 ? 'Next' : 'Finish'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GuidedTour;
