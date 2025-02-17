"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";

export default function StepOne({ onNext }) {
  const [textVisible, setTextVisible] = useState(false);

  useEffect(() => {
    // Delay the text appearance for a more dramatic effect
    setTimeout(() => setTextVisible(true), 1000);
  }, []);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-black overflow-hidden">
      {/* Background ambient glow */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute w-full h-full bg-gradient-to-r from-purple-900/30 to-teal-900/30 blur-3xl"
      />

      {/* Central pulsing orb */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.4, 0.8, 0.4],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute w-32 h-32 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl"
      />

      {/* Text content with fade effect */}
      <AnimatePresence>
        {textVisible && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 text-center"
          >
            <motion.h1
              animate={{
                opacity: [0.7, 1, 0.7],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="text-5xl font-bold text-white mb-8 tracking-wider"
            >
              We are here to look out for you...
            </motion.h1>

            <motion.p
              animate={{
                opacity: [0.6, 1, 0.6],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.5
              }}
              className="text-2xl text-white/90 mb-12"
            >
              Are you ready?
            </motion.p>

            {/* Enhanced button with hover effects */}
            <motion.button
              onClick={onNext}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="relative px-8 py-3 bg-white/5 backdrop-blur-lg rounded-lg overflow-hidden group"
            >
              {/* Button background glow effect */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-teal-400/20 to-purple-600/20"
                animate={{
                  opacity: [0.3, 0.5, 0.3],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
              
              {/* Button text */}
              <span className="relative text-lg font-semibold text-white">
                Continue
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}