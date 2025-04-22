import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface ProgressBarProps {
  /** If provided, uses this order count; otherwise, simulates a dummy fetch */
  orderCount?: number;
  /** Reward threshold; defaults to 5 */
  target?: number;
}

export default function ProgressBar({ orderCount, target = 5 }: ProgressBarProps) {
  const [count, setCount] = useState<number>(orderCount ?? 2);

  // Simulate fetching dummy count if none is passed
  useEffect(() => {
    if (orderCount === undefined) {
      // fake API response
      const fetchDummy = () => {
        setTimeout(() => {
          const dummy = Math.floor(Math.random() * (target + 1));
          setCount(dummy);
        }, 300);
      };
      fetchDummy();
    }
  }, [orderCount, target]);

  // If props.orderCount changes, update
  useEffect(() => {
    if (orderCount !== undefined) {
      setCount(orderCount);
    }
  }, [orderCount]);

  const progress = Math.min((count / target) * 100, 100);

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium text-gray-700">
          Orders: {count} / {target}
        </span>
        {count >= target && (
          <span className="text-sm font-medium text-emerald-600">
            🌟 Premium Unlocked
          </span>
        )}
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden shadow-inner">
        <motion.div
          className="h-2.5 bg-gradient-to-r from-emerald-500 to-green-500"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
      {count < target && (
        <div className="mt-2 bg-emerald-100 text-emerald-800 px-4 py-2 rounded-lg">
          📈 Only {target - count} more orders until Premium perks!
        </div>
      )}
    </div>
  );
}

