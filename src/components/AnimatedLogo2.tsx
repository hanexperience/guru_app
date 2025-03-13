"use client";
import React, { useState, useEffect } from "react";

export default function AnimatedLogo() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  return (
    <svg
      viewBox="0 0 300 300"
      xmlns="http://www.w3.org/2000/svg"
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
          <stop offset="100%" stopColor="#B2FF59" />
          <animateTransform
            attributeName="gradientTransform"
            type="rotate"
            from="0 150 150"
            to="360 150 150"
            dur="5s"
            repeatCount="1"
            fill="freeze"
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
          values="0 448; 340 108; 340 108"
          keyTimes="0; 0.4; 1"
          dur="5s"
          repeatCount="1"
          fill="freeze"
          calcMode="spline"
          keySplines="0.42 0 0.58 1; 0.42 0 0.58 1"
        />
      </path>

      <circle
        cx="150"
        cy="150"
        r="13"
        fill="url(#vibrantMintGradient)"
        filter="url(#smallCircleGlowMint)"
      >
        <animate
          attributeName="cx"
          values="150;150;210;210"
          keyTimes="0;0.4;0.6;1"
          dur="5s"
          repeatCount="1"
          fill="freeze"
          calcMode="spline"
          keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1"
        />
        <animate
          attributeName="cy"
          values="150;150;155;155"
          keyTimes="0;0.4;0.6;1"
          dur="5s"
          repeatCount="1"
          fill="freeze"
          calcMode="spline"
          keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1"
        />
        <animate
          attributeName="opacity"
          values="0;0;1;1"
          keyTimes="0;0.4;0.6;1"
          dur="5s"
          repeatCount="1"
          fill="freeze"
          calcMode="spline"
          keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1"
        />
      </circle>
    </svg>
  );
}
