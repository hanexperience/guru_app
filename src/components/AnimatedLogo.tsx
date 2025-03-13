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
    <svg
      viewBox="0 0 300 300"
      xmlns="http://www.w3.org/2000/svg"
      // Initially hidden until loaded
      style={{ opacity: isLoaded ? 1 : 0, transition: "opacity 0.3s ease-in-out" }}
      onLoad={() => setIsLoaded(true)}
    >
      {/* Definitions: Rotating gradient and glow filter */}
      <defs>
        <linearGradient
          id="vibrantMintGradient"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
          gradientTransform="rotate(0 150 150)"
        >
          <stop offset="0%" stopColor="#00E676" />
          <stop offset="50%" stopColor="#66FF00" />
          <stop offset="100%" stopColor="#00ff9f" />
          {/* Rotate the gradient over the 5s cycle */}
          <animateTransform
            attributeName="gradientTransform"
            type="rotate"
            from="0 150 150"
            to="360 150 150"
            dur="5s"
            repeatCount="indefinite"
            begin="0s"
          />
        </linearGradient>
        <filter id="smallCircleGlowMint" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Large circle/C-shape */}
      <path
        d="M225,150 A75,75 0 1,0 75,150 A75,75 0 1,0 225,150"
        fill="none"
        stroke="url(#vibrantMintGradient)"
        strokeWidth="18"
        strokeLinecap="butt"
        strokeLinejoin="miter"
        transform="rotate(-115 150 150)"
        strokeDashoffset="78.5"
      >
        <animate
          attributeName="stroke-dasharray"
          values="0 448; 0 448; 340 108; 340 108; 0 448"
          keyTimes="0;0.2;0.4;0.6;1"
          dur="5s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1"
          begin="0s"
        />
      </path>

      {/* Small filled circle with glow */}
      <circle
        cx="210"
        cy="155"
        r="13"
        fill="url(#vibrantMintGradient)"
        filter="url(#smallCircleGlowMint)"
      >
        <animate
          attributeName="cx"
          values="210;210;210;150;150"
          keyTimes="0;0.2;0.4;0.6;1"
          dur="5s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1"
          begin="0s"
        />
        <animate
          attributeName="cy"
          values="155;155;155;150;150"
          keyTimes="0;0.2;0.4;0.6;1"
          dur="5s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1"
          begin="0s"
        />
        <animate
          attributeName="opacity"
          values="0;1;1;0;0"
          keyTimes="0;0.2;0.4;0.6;1"
          dur="5s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1"
          begin="0s"
        />
      </circle>
    </svg>
  );
}
