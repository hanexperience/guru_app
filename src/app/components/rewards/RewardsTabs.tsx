"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AvailableRewards from "./AvailableRewards";
import { PointsProgress } from "./PointsProgress";
import { RedemptionHistory } from "./RedemptionHistory";

export interface RewardExperience {
  id: number;
  title: string;
  description: string;
  points: number;
  savings: string;
  expires: string;
  image: string;
}

interface RewardsTabsProps {
  availableExperiences: RewardExperience[];
  userPoints: number;
}

export default function RewardsTabs({ availableExperiences, userPoints }: RewardsTabsProps) {
  const [activeTab, setActiveTab] = useState<"available" | "progress" | "history">("available");

  const tabContent = () => {
    switch (activeTab) {
      case "available":
        return <AvailableRewards availableExperiences={availableExperiences} userPoints={userPoints} />;
      case "progress":
        return <PointsProgress />;
      case "history":
        return <RedemptionHistory />;
      default:
        return null;
    }
  };

  return (
    <div className="mt-8">
      {/* Tabs */}
      <div className="flex border-b border-gray-300 mb-6">
        {[
          { label: "Available Experiences", value: "available" },
          { label: "Points Progress", value: "progress" },
          { label: "Redemption History", value: "history" },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value as typeof activeTab)}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === tab.value
                ? "border-b-2 border-emerald-500 text-emerald-600"
                : "text-gray-500 hover:text-emerald-400"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Animated Tab Content */}
      <div className="relative min-h-[200px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
          >
            {tabContent()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
