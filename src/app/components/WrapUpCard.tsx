"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ClipboardList } from "lucide-react"; // pick any icon you like

const cardVariants = {
  initial:  { opacity: 0, y: 20, scale: 0.95 },
  animate:  { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 100, damping: 15, delay: 0.1 } },
  hover:    { scale: 1.03, boxShadow: "0px 10px 30px -5px rgba(0,0,0,0.2)" },
};

export default function WrapUpCard() {
  return (
    <Link href="/grocery_unwrapped" passHref>
      <motion.a
        variants={cardVariants}
        initial="initial"
        animate="animate"
        whileHover="hover"
        className="block cursor-pointer rounded-2xl bg-white p-6 shadow-md hover:shadow-xl transition-shadow duration-200"
      >
        <div className="flex flex-col items-center space-y-4">
          <ClipboardList size={48} className="text-emerald-500" />
          <h3 className="text-2xl font-semibold text-gray-900">Your Grocery Wrap-Up</h3>
          <p className="text-sm text-gray-600 text-center">
            See your spending habits, top items, and smart insights all in one place.
          </p>
          <motion.span
            whileHover={{ x: 4 }}
            className="mt-2 inline-block text-sm font-medium text-emerald-600"
          >
            View Wrap-Up →
          </motion.span>
        </div>
      </motion.a>
    </Link>
  );
}
