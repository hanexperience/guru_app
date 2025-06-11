"use client";

import React from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";


export function FeaturesGrid({ features, router, theme }) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  const featureCardClasses = theme === "dark"
    ? "relative overflow-hidden rounded-2xl bg-gray-900 border border-gray-700 shadow-sm backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-emerald-400 hover:shadow-md"
    : "relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500/20 to-green-400/10 rounded-2xl shadow-md p-6 h-full backdrop-blur-xl p-6 h-full transition-all duration-300 hover:border-emerald-200 hover:shadow-md";

  const featureTitleClass = theme === "dark" ? "text-xl font-semibold mt-2 mb-2 text-emerald-200" : "text-xl font-semibold mt-2 mb-2 text-emerald-700";
  const featureDescClass = theme === "dark" ? "text-gray-300" : "text-slate-600";

  
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8"
    >
      {features.map((feature, index) => (
        <motion.div
          key={index}
          variants={itemVariants}
          onHoverStart={() => {}}
          onHoverEnd={() => {}}
          onClick={() => feature.action ? feature.action(router) : router.push(feature.link)}
          className="relative group cursor-pointer"
        >
          <div className={featureCardClasses}>
            <motion.div
              className={`absolute inset-0 bg-gradient-to-r ${feature.color} opacity-0 group-hover:opacity-30 transition-opacity duration-300`}
            />
            <div className="flex items-start justify-between">
              <div>
                <span className="text-2xl mb-2">{feature.icon}</span>
                <h3 className={featureTitleClass}>{feature.title}</h3>
                <p className={featureDescClass}>{feature.description}</p>
              </div>
              <ChevronRight
                className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-emerald-500"
                size={20}
              />
            </div>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
