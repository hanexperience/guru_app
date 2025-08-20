import { RewardExperience } from "./RewardsTabs";
import { motion } from "framer-motion";
import { Star } from "lucide-react";

interface Props {
  availableExperiences: RewardExperience[];
  userPoints: number;
}

export default function AvailableRewards({ availableExperiences, userPoints }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {availableExperiences.map((exp, index) => {
        // This logic is now only relevant for available experiences
        const canAfford = exp.available ? userPoints >= exp.points : false;
        
        // A business that isn't an available reward should have the standard 'enabled' style
        const isEnabled = !exp.available || canAfford;

        return (
          <motion.div
            key={exp.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`rounded-lg border overflow-hidden transition-all duration-300 ${
              isEnabled
                ? 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md'
                : 'bg-gray-100 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700/50 opacity-70'
            }`}
          >
            <div className="w-full h-32 bg-gray-200 dark:bg-gray-700">
              <img src={exp.image} alt={exp.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-4">
              <div className="flex justify-between items-start">
                  <h3 className="font-bold text-md text-gray-800 dark:text-white">{exp.title}</h3>
                  <div className="flex items-center gap-1 text-sm text-yellow-500">
                      <Star size={14} fill="currentColor" />
                      <span>{exp.rating || 'N/A'}</span>
                  </div>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{exp.business}</p>
              <p className="text-sm text-gray-600 dark:text-gray-300 my-3">{exp.description}</p>
              
              {/* Conditionally render the footer based on experience availability */}
              <div className="flex justify-between items-center mt-4">
                {exp.available ? (
                  <>
                    <div className="text-lg font-bold text-emerald-500">
                      {exp.points} pts
                    </div>
                    <button
                      disabled={!canAfford}
                      className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                        canAfford
                          ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                          : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      Redeem
                    </button>
                  </>
                ) : (
                  // Only render the link if a website URL is provided
                  exp.website && (
                    <a
                      href={exp.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full text-center px-4 py-2 text-sm font-semibold rounded-lg transition-colors bg-emerald-500 text-white hover:bg-emerald-600"
                    >
                      Visit Website
                    </a>
                  )
                )}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}