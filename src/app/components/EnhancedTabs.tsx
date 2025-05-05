// EnhancedTabsLight.tsx
"use client";
import { motion, AnimatePresence } from "framer-motion";

type TabKey = "groceries" | "shop" | "comparison";

interface EnhancedTabsLightProps {
  viewMode: TabKey;
  setViewMode: (mode: TabKey) => void;
}

export default function EnhancedTabsLight({
  viewMode,
  setViewMode,
}: EnhancedTabsLightProps) {
  return (
    <div className="bg-gray-100 p-0 rounded-lg">
      {/* ─── Tab Row ─── */}
      <div className="relative mb-8">
        <div
          className="absolute inset-0 rounded-xl backdrop-blur-lg bg-white/30 border border-gray-200/50"
          style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.05)" }}
        />

        <motion.div
          className="absolute h-full top-0 rounded-xl bg-gradient-to-br from-emerald-500/10 to-blue-500/10 border-b-2 border-emerald-400"
          initial={false}
          animate={{
            left:
              viewMode === "groceries"
                ? "0%"
                : viewMode === "shop"
                ? "33.333%"
                : "66.666%",
            width: "33.333%",
          }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />

        <div className="relative flex">
          {(["groceries", "shop", "comparison"] as TabKey[]).map((tab) => {
            const labels = {
              groceries: "Next Shop",
              shop: "Shop Online",
              comparison: "Price Comparison",
            } as const;
            const icons = {
              groceries: "🛒",
              shop: "🏪",
              comparison: "💰",
            } as const;
            const isActive = viewMode === tab;

            return (
              <motion.button
                key={tab}
                onClick={() => setViewMode(tab)}
                className={`relative flex-1 py-3 px-4 z-10 transition-all duration-300 text-gray-800`}
                whileHover={{ y: -2 }}
                whileTap={{ y: 1 }}
              >
                <div className="flex items-center justify-center space-x-2">
                  <span className="text-lg">{icons[tab]}</span>
                  <span className={`font-medium ${isActive ? "opacity-100" : "opacity-70"}`}>
                    {labels[tab]}
                  </span>
                </div>
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      className="absolute bottom-1 left-1/2 w-1 h-1 rounded-full bg-emerald-500"
                      initial={{ scale: 0, x: "-50%" }}
                      animate={{ scale: 1, x: "-50%" }}
                      exit={{ scale: 0, x: "-50%" }}
                      transition={{ duration: 0.2 }}
                    />
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
