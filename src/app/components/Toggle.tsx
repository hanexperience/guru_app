"use client";

import React from "react";
import { motion } from "framer-motion";

export interface ToggleOption {
  value: string;
  label: string;
}

export interface ToggleProps {
  /** List of toggle options */
  options: ToggleOption[];
  /** Currently selected value */
  value: string;
  /** Callback when selection changes */
  onChange: (value: string) => void;
  /** Theme for styling: 'dark' or 'light' */
  theme: 'dark' | 'light';
}

const Toggle: React.FC<ToggleProps> = ({ options, value, onChange, theme }) => {
  // Width percentage for each toggle segment
  const segmentWidth = 100 / options.length;
  // Index of the active option
  const activeIndex = options.findIndex((opt) => opt.value === value);

  return (
    <div
      className={`relative h-10 rounded-full cursor-pointer transition-colors
        ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}
      style={{ width: `${options.length * 80}px` }}
    >
      {/* Sliding indicator */}
      <motion.div
        className={`absolute top-0.5 bottom-0.5 rounded-full transition-all duration-300
          ${theme === 'dark' ? 'bg-blue-500' : 'bg-blue-400'}`}
        layout
        style={{
          width: `${segmentWidth}%`,
          left: `${activeIndex * segmentWidth}%`,
        }}
      />

      {/* Option labels */}
      <div className="flex justify-between items-center h-full relative z-10">
        {options.map((opt) => (
          <div
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`flex-1 text-center text-xs font-semibold select-none
              ${value === opt.value
                ? 'text-white'
                : theme === 'dark'
                ? 'text-gray-300'
                : 'text-gray-600'}`}
          >
            {opt.label}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Toggle;
