import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight } from "lucide-react";

const GuidedTour = ({ steps, onFinish, onSkip }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const tooltipRef = useRef(null);
  
  useEffect(() => {
    // Find the target element for the current step
    const targetElement = document.querySelector(steps[currentStep].targetSelector);
    if (targetElement) {
      // Get the element's position
      const rect = targetElement.getBoundingClientRect();
      
      // Calculate tooltip position based on the position preference
      let position = {};
      switch (steps[currentStep].position) {
        case 'top':
          position = { 
            top: rect.top - (tooltipRef.current?.offsetHeight || 0) - 12, 
            left: rect.left + rect.width / 2 
          };
          break;
        case 'bottom':
          position = { 
            top: rect.bottom + 12, 
            left: rect.left + rect.width / 2 
          };
          break;
        case 'left':
          position = { 
            top: rect.top + rect.height / 2, 
            left: rect.left - (tooltipRef.current?.offsetWidth || 0) - 12 
          };
          break;
        case 'right':
        default:
          position = { 
            top: rect.top + rect.height / 2, 
            left: rect.right + 12 
          };
          break;
      }
      
      // Apply the position
      setTooltipPosition(position);
      
      // Highlight the element
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      targetElement.classList.add('guided-tour-highlight');
    }
    
    return () => {
      // Remove highlight from the previous element
      document.querySelectorAll('.guided-tour-highlight').forEach(el => {
        el.classList.remove('guided-tour-highlight');
      });
    };
  }, [currentStep, steps]);
  
  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onFinish();
    }
  };
  
  // Add a pulsating overlay to highlight the current element
  const Overlay = () => {
    const currentTarget = steps[currentStep].targetSelector;
    if (!currentTarget) return null;
    
    return (
      <div className="fixed inset-0 bg-black/50 z-40 pointer-events-none">
        <div className="absolute inset-0 backdrop-filter">
          {document.querySelector(currentTarget) && (
            <div 
              className="absolute bg-transparent border-0"
              style={{
                top: document.querySelector(currentTarget).getBoundingClientRect().top - 5,
                left: document.querySelector(currentTarget).getBoundingClientRect().left - 5,
                width: document.querySelector(currentTarget).getBoundingClientRect().width + 10,
                height: document.querySelector(currentTarget).getBoundingClientRect().height + 10,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
                borderRadius: '8px'
              }}
            >
              <div className="absolute inset-0 animate-pulse border-2 border-emerald-400 rounded-lg"></div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Calculate connector position for the tooltip
  const getConnectorStyles = () => {
    const position = steps[currentStep].position || 'right';
    
    switch (position) {
      case 'top':
        return {
          bottom: '-10px',
          left: '50%',
          transform: 'translateX(-50%) rotate(45deg)',
          borderColor: 'transparent transparent var(--connector-color) transparent'
        };
      case 'bottom':
        return {
          top: '-10px',
          left: '50%',
          transform: 'translateX(-50%) rotate(45deg)',
          borderColor: 'var(--connector-color) transparent transparent transparent'
        };
      case 'left':
        return {
          right: '-10px',
          top: '50%',
          transform: 'translateY(-50%) rotate(45deg)',
          borderColor: 'transparent var(--connector-color) transparent transparent'
        };
      case 'right':
      default:
        return {
          left: '-10px',
          top: '50%',
          transform: 'translateY(-50%) rotate(45deg)',
          borderColor: 'transparent transparent transparent var(--connector-color)'
        };
    }
  };
  
  return (
    <>
      <Overlay />
      <AnimatePresence>
        <motion.div
          ref={tooltipRef}
          className="fixed z-50 pointer-events-auto"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          style={{
            top: tooltipPosition.top,
            left: tooltipPosition.left,
            transform: `translate(${steps[currentStep].position === 'left' ? '-100%' : steps[currentStep].position === 'right' ? '0' : '-50%'}, ${steps[currentStep].position === 'top' ? '-100%' : steps[currentStep].position === 'bottom' ? '0' : '-50%'})`
          }}
        >
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-4 min-w-[280px] max-w-[320px] border border-emerald-200 dark:border-emerald-800">
            {/* Connector */}
            <div
              className="absolute w-4 h-4 bg-white dark:bg-gray-800 border border-emerald-200 dark:border-emerald-800"
              style={{
                ...getConnectorStyles(),
                '--connector-color': 'rgb(167 243 208)'
              }}
            ></div>
            
            {/* Step indicator */}
            <div className="flex items-center justify-between mb-2">
              <span className="bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-xs px-2 py-1 rounded-full">
                Step {currentStep + 1} of {steps.length}
              </span>
              <button 
                onClick={onSkip}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xs"
              >
                Skip tour
              </button>
            </div>
            
            {/* Content */}
            <h3 className="text-lg font-bold text-emerald-700 dark:text-emerald-300 mb-1">
              {steps[currentStep].title}
            </h3>
            <p className="text-gray-600 dark:text-gray-300 text-sm mb-3">
              {steps[currentStep].description}
            </p>
            
            {/* Navigation */}
            <div className="flex justify-end space-x-2">
              <button
                onClick={handleNext}
                className="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-sm flex items-center space-x-1 transition-colors"
              >
                <span>{currentStep === steps.length - 1 ? 'Setup Profile' : 'Next'}</span>
                <ChevronRight size={16} />
              </button>
            </div>
            
            {/* Progress dots */}
            <div className="flex justify-center space-x-1 mt-3">
              {steps.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    idx === currentStep ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
};

export default GuidedTour;