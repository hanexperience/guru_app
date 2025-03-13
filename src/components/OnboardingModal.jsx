// Inside OnboardingModal.jsx
import React, { useState } from "react";
import { motion } from "framer-motion";
import Confetti from "react-confetti";

const OnboardingModal = ({ steps, onFinish, onSkip }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);

  const handleNext = () => {
    // Trigger confetti for a brief moment when completing a step
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 1000);

    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onFinish();
    }
  };

  return (
    <motion.div
      className="fixed inset-0 flex items-center justify-center z-50 bg-black/50"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {showConfetti && <Confetti numberOfPieces={200} recycle={false} />}
      <motion.div
        className="bg-white p-6 rounded-xl shadow-lg max-w-md w-full"
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
      >
        <h2 className="text-2xl font-bold mb-2">{steps[currentStep].title}</h2>
        <p className="mb-4">{steps[currentStep].description}</p>
        <div className="flex justify-between items-center">
          <button className="text-sm text-blue-500" onClick={onSkip}>
            Skip Tour
          </button>
          <button
            onClick={handleNext}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg"
          >
            {currentStep === steps.length - 1 ? "Finish" : "Next"}
          </button>
        </div>
        <div className="mt-4 flex justify-center space-x-1">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={`w-2 h-2 rounded-full ${idx === currentStep ? "bg-blue-500" : "bg-gray-300"}`}
            />
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default OnboardingModal;
