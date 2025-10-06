"use client";
import React, { useState, useEffect } from "react";

export default function AnimatedLogo() {
  const [isLoaded, setIsLoaded] = useState(false);

  // When the SVG is loaded, update the state so it becomes visible
  useEffect(() => {
    // We can use a slight delay if needed (here 0ms is used)
    setIsLoaded(true);
  }, []);

  return (
    <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="subtleGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* Large green background circle */}
      <circle 
        cx="150" 
        cy="150" 
        r="120" 
        fill="#10b981"
      />

      {/* Elegant C-shaped arc - thin and white */}
      <path 
        d="M225,150 A75,75 0 1,0 75,150 A75,75 0 1,0 225,150" 
        fill="none"
        stroke="white"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="rotate(-115 150 150)"
        strokeDashoffset="78.5"
        filter="url(#subtleGlow)"
        opacity="0.9"
      >
        <animate 
          attributeName="stroke-dasharray"
          values="0 448; 0 448; 340 108; 340 108; 0 448"
          keyTimes="0;0.15;0.35;0.65;1"
          dur="6s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94"
        />
        
        <animate 
          attributeName="opacity" 
          values="0.9;1;0.9" 
          dur="2s" 
          repeatCount="indefinite"
        />
      </path>

      {/* Small dot positioned to the right of the C */}
      <g id="elegantDot">
        <circle 
          cx="210" 
          cy="155" 
          r="6" 
          fill="white" 
          filter="url(#subtleGlow)" 
          opacity="0.8"
        >
          <animate 
            attributeName="cx"
            values="210;210;210;150;150"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94"
          />
          <animate 
            attributeName="cy"
            values="155;155;155;150;150"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94"
          />
          <animate 
            attributeName="opacity"
            values="0;0.8;0.8;0;0"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
          />
          <animate 
            attributeName="r" 
            values="6;8;6" 
            dur="3s" 
            repeatCount="indefinite"
          />
        </circle>
      </g>
    </svg>  );
}
