"use client";
import { motion } from "framer-motion";

export default function StepOne({ onNext }: { onNext: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <motion.div
        animate={{ opacity: [0.2, 1, 0.2] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="w-24 h-24 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl"
      />
    <h1 className="text-3xl font-bold mt-6 text-white">We are here to look out for you...</h1>
    <p className="text-white mt-2">Are you ready?</p>
    <button
      onClick={onNext}
      className="mt-6 px-6 py-2 bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg saturate-150 border border-white border-opacity-20 rounded-lg shadow-lg text-white font-bold transition-all duration-300 ease-in-out hover:bg-opacity-20"
    >
      Continue
    </button>
    </div>
  );
}
