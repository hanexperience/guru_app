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


    <linearGradient id="vibrantMintGradient" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(0 150 150)">
      <stop offset="0%" stop-color="#00E676" />
      <stop offset="50%" stop-color="#66FF00" />
      <stop offset="100%" stop-color="#00ff9f" />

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
    

    <filter id="enhancedGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
      <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0   0 0 0 0.8 0   0 0 0 0.4 0  0 0 0 1 0" result="glow" />
      <feMerge>
        <feMergeNode in="glow" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    

    <filter id="dropShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="0" stdDeviation="8" flood-color="#000" flood-opacity="0.5" />
    </filter>
  </defs>


  <circle cx="150" cy="150" r="140" fill="url(#backgroundGradient)" />
  

  <path
    d="M225,150 A75,75 0 1,0 75,150 A75,75 0 1,0 225,150"
    fill="none"
    stroke="url(#vibrantMintGradient)"
    stroke-width="18"
    stroke-linecap="round"
    stroke-linejoin="round"
    transform="rotate(-115 150 150)"
    stroke-dashoffset="78.5"
    filter="url(#enhancedGlow)"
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


  <circle
    cx="210"
    cy="155"
    r="13"
    fill="url(#vibrantMintGradient)"
    filter="url(#enhancedGlow)"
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
