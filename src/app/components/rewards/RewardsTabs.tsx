"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AvailableRewards from "./AvailableRewards";
import { RedemptionHistory } from "./RedemptionHistory";
import BetaMessage from "./BetaMessage";
import Leaderboard from '../Leaderboard';
import NoExperiencesMessage from "./NoExperiencesMessage";

// Updated interface to include all necessary properties
export interface RewardExperience {
  id: number;
  title: string;
  description: string;
  points: number;
  savings: string;
  expires: string;
  category: string;
  postcode: string;
  image: string;
  business: string;
  rating?: number | string;
  available: boolean; // Added for availability status
  website: string | null; // Added for the business website link
}

interface RewardsTabsProps {
  availableExperiences: RewardExperience[];
  userPoints: number;
  userLocation: string | null;
}

const betaPostcodes = ['3195', '3196', '3197', '3173', '3201', '3198'];

export default function RewardsTabs({ availableExperiences, userPoints, userLocation }: RewardsTabsProps) {
  // Add "businesses" to the possible tab states
  const [activeTab, setActiveTab] = useState<"available" | "businesses" | "progress" | "history">("available");
  
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isExpanded, setIsExpanded] = useState(false);

  const isUserInBetaArea = userLocation ? betaPostcodes.includes(userLocation.trim()) : false;
  
  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(availableExperiences.map(exp => exp.category))];
    return ["All", ...uniqueCategories];
  }, [availableExperiences]);

  const tabContent = () => {
    if (activeTab === "available" || activeTab === "businesses") {
        if (!isUserInBetaArea) {
          return <BetaMessage />;
        }
        
        const betaExperiences = availableExperiences.filter(exp => betaPostcodes.includes(exp.postcode));
        let experiencesToFilter = betaExperiences;

        if (activeTab === "available") {
            experiencesToFilter = experiencesToFilter.filter(exp => exp.available);
        }

        const filteredByCategory = selectedCategory === "All"
          ? experiencesToFilter
          : experiencesToFilter.filter(exp => exp.category === selectedCategory);

        // --- NEW LOGIC IS HERE ---
        // If the "Available" tab has no items after filtering, show the message.
        if (activeTab === 'available' && filteredByCategory.length === 0) {
            return (
                <div>
                    {/* We still show category filters so the user can change their selection */}
                    <div className="flex flex-wrap gap-2 mb-6">
                        {categories.map(category => (
                            <button
                                key={category}
                                onClick={() => setSelectedCategory(category)}
                                className={`px-4 py-2 text-sm font-medium rounded-full transition ${
                                selectedCategory === category
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                }`}
                            >
                                {category}
                            </button>
                        ))}
                    </div>
                    <NoExperiencesMessage />
                </div>
            );
        }
        // --- END OF NEW LOGIC ---

        const experiencesToShow = isExpanded ? filteredByCategory : filteredByCategory.slice(0, 6);

        return (
          <div>
            <div className="flex flex-wrap gap-2 mb-6">
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 text-sm font-medium rounded-full transition ${
                    selectedCategory === category
                      ? 'bg-emerald-500 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <AvailableRewards 
              availableExperiences={experiencesToShow} 
              userPoints={userPoints} 
            />

            {filteredByCategory.length > 6 && (
              <div className="text-center mt-6">
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="px-6 py-2 font-semibold text-emerald-600 bg-white border-2 border-emerald-500 rounded-full hover:bg-emerald-50 transition"
                >
                  {isExpanded ? 'Show Less' : 'Show More'}
                </button>
              </div>
            )}
          </div>
        );
    }

    
    switch (activeTab) {
      case "progress":
        return (
            <div className="bg-white p-6 rounded-lg">
                <Leaderboard limit={8} />
                <p className="text-gray-500">Points Progress Coming Soon...</p>
            </div>
        );
      case "history":
        return <RedemptionHistory />;
      default:
        return null;
    }
  };

  return (
    <div className="mt-8">
      <div className="flex border-b border-gray-300 dark:border-gray-700 mb-4">
        {[
          { label: "Available Experiences", value: "available" },
          { label: "Local Businesses", value: "businesses" }, // Added new tab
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
            key={activeTab + selectedCategory} // Add selectedCategory to key to re-trigger animation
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