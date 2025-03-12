"use client";
import React from "react";

export default function AnimatedLogo() {
  return (
    <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="vibrantMintGradient" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(0 150 150)">
          <stop offset="0%" stopColor="#00E676" />
          <stop offset="50%" stopColor="#66FF00" />
          <stop offset="100%" stopColor="#B2FF59" />
          {/* Animate the gradient with fill="freeze" so it starts from 0 */}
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
        /* Set initial value matching the first keyframe */
        strokeDasharray="0 448"
      >
        <animate 
          attributeName="stroke-dasharray"
          values="0 448; 0 448; 340 108; 340 108; 0 448"
          keyTimes="0;0.2;0.4;0.6;1"
          dur="5s"
          repeatCount="1"
          fill="freeze"
          calcMode="spline"
          keySplines="0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1"
        />
      </path>
      
      <circle 
        cx="210" 
        cy="155" 
        r="13"
        fill="url(#vibrantMintGradient)"
        filter="url(#smallCircleGlowMint)"
        /* Start with opacity 0 as per the first keyframe */
        opacity="0"
      >
        <animate 
          attributeName="cx"
          values="210;210;210;150;150"
          keyTimes="0;0.2;0.4;0.6;1"
          dur="5s"
          repeatCount="1"
          fill="freeze"
          calcMode="spline"
          keySplines="0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1"
        />
        <animate 
          attributeName="cy"
          values="155;155;155;150;150"
          keyTimes="0;0.2;0.4;0.6;1"
          dur="5s"
          repeatCount="1"
          fill="freeze"
          calcMode="spline"
          keySplines="0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1"
        />
        <animate 
          attributeName="opacity"
          values="0;1;1;0;0"
          keyTimes="0;0.2;0.4;0.6;1"
          dur="5s"
          repeatCount="1"
          fill="freeze"
          calcMode="spline"
          keySplines="0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1"
        />
      </circle>
    </svg>
  );
}
