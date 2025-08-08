"use client";

import React from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import type { LucideIcon } from "lucide-react"; // Import the icon type

// The component now expects an 'icon' property for each feature
export function FeaturesGrid({ features, router }) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8"
    >
      {features.map((feature, index) => {
        const Icon = feature.icon as LucideIcon; // Define the icon component

        return (
          <motion.div
            key={index}
            variants={itemVariants}
            onClick={() => feature.action ? feature.action(router) : router.push(feature.link)}
            className="group relative cursor-pointer"
            whileHover={{ scale: 1.03, transition: { type: 'spring', stiffness: 300 } }}
          >
            {/* FIX: The main card now uses the feature's color for a vibrant gradient */}
            <div className={`relative overflow-hidden rounded-2xl p-6 h-full flex flex-col justify-between
                           bg-gradient-to-br ${feature.color} text-white shadow-lg transition-all duration-300
                           group-hover:shadow-xl`}>
              
              {/* Background decorative patterns */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-white/10 rounded-full opacity-50 blur-xl"></div>
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full opacity-50 blur-2xl"></div>

              <div className="relative z-10">
                {/* Icon in the top-left */}
                {Icon && (
                  <div className="w-12 h-12 flex items-center justify-center bg-white/20 rounded-xl mb-4 shadow-md backdrop-blur-sm">
                    <Icon size={24} className="text-white opacity-90" />
                  </div>
                )}
              </div>
              
              <div className="relative z-10 mt-auto">
                 {/* Title and Description at the bottom */}
                <h3 className="text-xl font-bold mb-1 drop-shadow-md">{feature.title}</h3>
                <p className="text-sm opacity-80 leading-snug drop-shadow-sm">{feature.description}</p>
              </div>

            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}