"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AvailableRewards from "./AvailableRewards";
import { PointsProgress } from "./PointsProgress";
import { RedemptionHistory } from "./RedemptionHistory";
import BetaMessage from "./BetaMessage";

export interface RewardExperience {
  id: number;
  title: string;
  description: string;
  points: number;
  savings: string;
  expires: string;
  image: string;
  // --- FIX 1: Change this field name back to 'postcode' to match your database table ---
  postcode: string; 
}

interface RewardsTabsProps {
  availableExperiences: RewardExperience[];
  userPoints: number;
  userLocation: string | null; 
}

const betaPostcodes = ['3195', '3196', '3197'];

export default function RewardsTabs({ availableExperiences, userPoints, userLocation }: RewardsTabsProps) {
  const [activeTab, setActiveTab] = useState<"available" | "progress" | "history">("available");

  const isUserInBetaArea = userLocation ? betaPostcodes.includes(userLocation.trim()) : false;
  
  const tabContent = () => {
    switch (activeTab) {
      case "available":
        // To debug, you can log the list before and after filtering
        // console.log("Experiences BEFORE filter:", availableExperiences);
        const filteredExperiences = availableExperiences.filter(exp => betaPostcodes.includes(exp.postcode));
        // console.log("Experiences AFTER filter:", filteredExperiences);

        return isUserInBetaArea ? (
          <AvailableRewards 
            // --- FIX 2: Filter by 'exp.postcode' to match the database field ---
            availableExperiences={filteredExperiences} 
            userPoints={userPoints} 
          />
        ) : (
          <BetaMessage />
        );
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
      {/* Your tab buttons and other JSX remain the same */}
      <div className="flex border-b border-gray-300 dark:border-gray-700 mb-4">
        {[
          { label: "Available Experiences", value: "available" },
          { label: "Leaderboard", value: "progress" },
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
      <div className="min-h-[200px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {tabContent()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}