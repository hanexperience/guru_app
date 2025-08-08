// /components/SplashScreen.tsx
"use client";

import React from "react";
import { motion } from "framer-motion";
import AnimatedLogo from "./AnimatedLogo"; //

export default function SplashScreen() {
  return (
    // The main container uses motion.div for the exit animation
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900"
      // Animation properties for a smooth fade-out
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
    >
      <motion.div
        className="w-48 h-48"
        // Initial animation for the logo to appear gracefully
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.0, ease: "easeOut" }}
      >
        <AnimatedLogo />
      </motion.div>
    </motion.div>
  );
}