"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ClipboardList } from "lucide-react";

// Create a motion-enabled Link to avoid nested <a> tags
const MotionLink = motion(Link);

const cardVariants = {
  initial: {
    opacity: 0,
    y: 20,
    scale: 0.95
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 100, damping: 15, delay: 0.1 }
  },
  hover: {
    scale: 1.03,
    boxShadow: "0px 10px 30px -5px rgba(0, 128, 0, 0.4)"
  }
};

export default function WrapUpCard() {
  return (
    <MotionLink
      href="/grocery_unwrapped"
      className="block cursor-pointer rounded-2xl bg-gradient-to-br from-green-400 via-emerald-500 to-green-600 p-6 text-white shadow-lg hover:shadow-2xl transition-shadow duration-200"
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover="hover"
    >
      <div className="flex flex-col items-center space-y-4">
        <ClipboardList size={48} className="opacity-90" />
        <h3 className="text-3xl font-bold">Your Grocery Wrap‑Up</h3>
        <p className="text-sm opacity-90 text-center">
          See your spending habits, top items, and smart insights all in one place.
        </p>
        <motion.button
          whileHover={{ x: 4 }}
          className="mt-4 inline-block bg-white text-green-600 font-semibold py-2 px-5 rounded-lg shadow hover:bg-green-50 transition-all duration-200"
        >
          View Wrap‑Up →
        </motion.button>
      </div>
    </MotionLink>
  );
}
