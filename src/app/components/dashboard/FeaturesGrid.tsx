"use client";

import React from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import Image from "next/image"; // Import Image component


export function FeaturesGrid({ features, router, theme }) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  // Adjusted featureCardClasses for a more pronounced gradient and hover effects
  const featureCardClasses = theme === "dark"
    ? `relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 to-gray-800 border border-gray-700 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-emerald-400 hover:shadow-lg`
    : `relative overflow-hidden rounded-2xl bg-gradient-to-br from-white to-gray-50 border border-gray-200 shadow-md p-6 h-full backdrop-blur-xl transition-all duration-300 hover:border-emerald-300 hover:shadow-lg`;

  // Updated featureTitleClass to be larger and white
  const featureTitleClass = "text-3xl font-bold mt-2 mb-2 text-white";
  // Updated featureDescClass to be larger and white with some opacity
  const featureDescClass = "text-lg text-white opacity-90";

  // Define the text shadow style
  const textShadowStyle = {
    textShadow: "0px 0px 8px rgba(0, 0, 0, 0.9)", // Black shadow with 60% opacity
  };
  
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8"
    >
      {features.map((feature, index) => {
        const featureHoverOverlayClass = `absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-20 transition-opacity duration-300`;

        return (
          <motion.div
            key={index}
            variants={itemVariants}
            onHoverStart={() => {}}
            onHoverEnd={() => {}}
            onClick={() => feature.action ? feature.action(router) : router.push(feature.lizznk)}
            className="relative group cursor-pointer"
          >
            <div className={featureCardClasses}>
              {/* Background image container */}
              {feature.backgroundImage && (
                <motion.div
                  className="absolute inset-0 z-0" // Placed behind other content
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <Image
                    src={feature.backgroundImage}
                    alt={`${feature.title} background`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover blur-[3px] opacity-100 group-hover:opacity-40 transition-opacity duration-300" // Blurred and subtle opacity
                    onError={(e) => {
                      e.currentTarget.src = 'https://placehold.co/600x400/FFF/000?text=Placeholder'; // Fallback image
                    }}
                  />
                </motion.div>
              )}

              {/* Background gradient overlay */}
              <motion.div
                className={featureHoverOverlayClass}
              />
              <div className="relative z-10 flex items-start justify-between">
                <div>
                  {/* Title with text shadow */}
                  <h3 className={featureTitleClass} style={textShadowStyle}>{feature.title}</h3>
                  {/* Description with text shadow */}
                  <p className={featureDescClass} style={textShadowStyle}>{feature.description}</p>
                </div>
                <ChevronRight
                  className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-emerald-500"
                  size={20}
                />
              </div>
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
