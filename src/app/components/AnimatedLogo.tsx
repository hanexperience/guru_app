"use client";
import React from "react";

export default function AnimatedLogo() {
  return (
    <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" style={{ cursor: 'pointer' }}>
      <defs>
        {/* Gradient updated with a new color palette featuring your brand color */}
        <linearGradient id="modernGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00ff9f">
            <animate attributeName="stop-color"
              values="#00ff9f;#4facfe;#a777e3;#f093fb;#764ba2;#4facfe;#00ff9f"
              dur="8s" repeatCount="indefinite" />
          </stop>
          <stop offset="50%" stopColor="#4facfe">
            <animate attributeName="stop-color"
              values="#4facfe;#a777e3;#f093fb;#764ba2;#4facfe;#00ff9f;#4facfe"
              dur="8s" repeatCount="indefinite" />
          </stop>
          <stop offset="100%" stopColor="#a777e3">
            <animate attributeName="stop-color"
              values="#a777e3;#f093fb;#764ba2;#4facfe;#00ff9f;#4facfe;#a777e3"
              dur="8s" repeatCount="indefinite" />
          </stop>
          <animateTransform attributeName="gradientTransform" type="rotate"
            values="0 150 150;360 150 150;0 150 150"
            dur="12s" repeatCount="indefinite" />
        </linearGradient>

        {/* Glassmorphism background */}
        <radialGradient id="glassGradient" cx="50%" cy="50%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.1)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.05)" />
        </radialGradient>

        {/* Enhanced glow with multiple layers */}
        <filter id="modernGlow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur2" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur3" />
          <feMerge>
            <feMergeNode in="blur3" />
            <feMergeNode in="blur2" />
            <feMergeNode in="blur1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Particle glow */}
        <filter id="particleGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Noise texture for extra visual depth */}
        <filter id="noiseFilter">
          <feTurbulence baseFrequency="0.9" numOctaves="3" result="noise" />
          <feColorMatrix in="noise" type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="discrete" tableValues="0.1 0.2" />
          </feComponentTransfer>
          <feComposite operator="multiply" in2="SourceGraphic" />
        </filter>
      </defs>

      {/* Background glassmorphism circle */}
      <circle cx="150" cy="150" r="90" fill="url(#glassGradient)" opacity="0.3" />

      {/* Floating particles updated with the new color palette */}
      <g id="particles">
        <circle cx="80" cy="100" r="2" fill="#00ff9f" opacity="0.6" filter="url(#particleGlow)">
          <animate attributeName="cy" values="100;80;120;100" dur="6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.6;1;0.3;0.6" dur="4s" repeatCount="indefinite" />
        </circle>
        <circle cx="220" cy="200" r="1.5" fill="#f093fb" opacity="0.4" filter="url(#particleGlow)">
          <animate attributeName="cx" values="220;240;200;220" dur="7s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.4;0.8;0.2;0.4" dur="5s" repeatCount="indefinite" />
        </circle>
        <circle cx="60" cy="250" r="1" fill="#764ba2" opacity="0.5" filter="url(#particleGlow)">
          <animate attributeName="cy" values="250;230;270;250" dur="8s" repeatCount="indefinite" />
          <animate attributeName="r" values="1;2;0.5;1" dur="3s" repeatCount="indefinite" />
        </circle>
        <circle cx="240" cy="60" r="1.8" fill="#4facfe" opacity="0.7" filter="url(#particleGlow)">
          <animate attributeName="cx" values="240;260;220;240" dur="9s" repeatCount="indefinite" />
          <animate attributeName="cy" values="60;80;40;60" dur="6s" repeatCount="indefinite" />
        </circle>
      </g>

      {/* Main log path with enhanced styling */}
      <path d="M225,150 A75,75 0 1,0 75,150 A75,75 0 1,0 225,150"
        fill="none"
        stroke="url(#modernGradient)"
        strokeWidth="20"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="rotate(-115 150 150)"
        strokeDashoffset="78.5"
        filter="url(#modernGlow)"
        opacity="0.9">

        {/* Main animation sequence */}
        <animate attributeName="stroke-dasharray"
          values="0 448; 0 448; 340 108; 340 108; 0 448"
          keyTimes="0;0.15;0.35;0.65;1"
          dur="6s"
          repeatCount="indefinite"
          calcMode="spline"
          keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94" />

        {/* Dynamic stroke width animation */}
        <animate attributeName="stroke-width"
          values="20;20;24;20;20"
          keyTimes="0;0.15;0.35;0.65;1"
          dur="6s"
          repeatCount="indefinite" />

        {/* Hover interactions */}
        <animate attributeName="opacity" values="0.9;1;0.9" dur="2s" repeatCount="indefinite" />
      </path>

      {/* Enhanced dot with multiple visual layers */}
      <g id="modernDot">
        {/* Outer glow ring */}
        <circle cx="210" cy="155" r="20" fill="none" stroke="url(#modernGradient)" strokeWidth="1" opacity="0.3">
          <animate attributeName="cx"
            values="210;210;210;150;150"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94" />
          <animate attributeName="cy"
            values="155;155;155;150;150"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94" />
          <animate attributeName="opacity"
            values="0;0.3;0.3;0;0"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite" />
          <animate attributeName="r" values="20;25;20" dur="2s" repeatCount="indefinite" />
        </circle>

        {/* Main dot with glassmorphism effect */}
        <circle cx="210" cy="155" r="15" fill="url(#modernGradient)" filter="url(#modernGlow)" opacity="0.8">
          <animate attributeName="cx"
            values="210;210;210;150;150"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94" />
          <animate attributeName="cy"
            values="155;155;155;150;150"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94" />
          <animate attributeName="opacity"
            values="0;0.8;0.8;0;0"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite" />
          <animate attributeName="r" values="15;18;15" dur="3s" repeatCount="indefinite" />
        </circle>

        {/* Inner highlight for depth */}
        <circle cx="210" cy="155" r="8" fill="rgba(255,255,255,0.6)" opacity="0.4">
          <animate attributeName="cx"
            values="210;210;210;150;150"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94" />
          <animate attributeName="cy"
            values="155;155;155;150;150"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94; 0.25 0.46 0.45 0.94" />
          <animate attributeName="opacity"
            values="0;0.4;0.4;0;0"
            keyTimes="0;0.15;0.35;0.65;1"
            dur="6s"
            repeatCount="indefinite" />
        </circle>
      </g>

      {/* Pulse effect on completion */}
      <circle cx="150" cy="150" r="0" fill="none" stroke="url(#modernGradient)" strokeWidth="2" opacity="0">
        <animate attributeName="r"
          values="0;0;0;80;0"
          keyTimes="0;0.6;0.65;0.8;1"
          dur="6s"
          repeatCount="indefinite" />
        <animate attributeName="opacity"
          values="0;0;0.8;0;0"
          keyTimes="0;0.6;0.65;0.8;1"
          dur="6s"
          repeatCount="indefinite" />
        <animate attributeName="stroke-width"
          values="2;2;2;0.5;2"
          keyTimes="0;0.6;0.65;0.8;1"
          dur="6s"
          repeatCount="indefinite" />
      </circle>
    </svg>
  );
}