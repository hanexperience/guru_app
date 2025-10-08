"use client";

import React from 'react';

// --- Configuration Constants ---
const newMoonRadius = 200; 
const oldMoonRadius = 60; // The original size for reference
const scaleFactor = newMoonRadius / oldMoonRadius; // How much bigger the logo is

const CONFIG = {
  // Base Geometry
  moonRadius: newMoonRadius,
  moonCenterX: 200, // Center of the 400x400 viewBox
  moonCenterY: 200, // Changed from 150 to perfectly center the larger circle

  // Line counts can stay the same
  thinLineCount: 27,
  thickLineCount: 13,

  // Scaled Visuals (to keep proportions the same)
  backgroundStrokeWeight: 6 * scaleFactor,   // ~20
  moonStrokeWeight: 1.5 * scaleFactor, // 5
  lagFactor: 30 * scaleFactor,           // 100
  buffer: 10 * scaleFactor,              // ~33.3

  // Automatically Calculated Animation
  animationDistance: newMoonRadius * 4,    // 800px (2 diameters)

  // Static Animation Properties
  animationDuration: 40,
  rotation: -15,
};
/**
 * Generates an array of <line> JSX elements for a single thick or thin pattern segment.
 * Includes the inverted (pincushion) lag calculation and per-line translation.
 */
const generateLineSet = (lineCount, weight, config, keyPrefix) => {
    const { moonRadius, moonCenterX, moonCenterY, lagFactor, buffer } = config;
    const diameter = moonRadius * 2;
    const radius = moonRadius;

    const lines = [];

    for (let i = 0; i < lineCount; i++) {
        const y = (moonCenterY - radius) + (diameter / (lineCount - 1)) * i;
        
        // Barrel Distortion (Lag) Calculation: Max offset at edges, zero at center
        const distanceToCenter = y - moonCenterY;
        const normalizedDistance = Math.pow(distanceToCenter / radius, 2); 
        
        // By using a POSITIVE lagFactor, we create the correct "C" curve
        const lineLagOffset = normalizedDistance * lagFactor; 

        // Extend line boundaries to cover the clip path reliably
        const x1 = (moonCenterX - radius - buffer).toFixed(2);
        const x2 = (moonCenterX + radius + buffer).toFixed(2);

        lines.push(
            <line
                key={`${keyPrefix}-${i}`}
                x1={x1}
                y1={y.toFixed(2)}
                x2={x2}
                y2={y.toFixed(2)}
                strokeWidth={weight}
                strokeLinecap="round"
                transform={`translate(${lineLagOffset}, 0)`}
            />
        );
    }
    return lines;
};

/**
 * Generates the full scrolling content track (4 segments) ready for the scroller group.
 */
const ScrollerContent = (config) => {
    const { thinLineCount, thickLineCount, backgroundStrokeWeight, moonStrokeWeight, moonRadius } = config;
    const diameter = moonRadius * 2; 

    // 1. Generate the base pattern lines
    const thickLines = generateLineSet(thickLineCount, backgroundStrokeWeight, config, 'thick');
    const thinLines = generateLineSet(thinLineCount, moonStrokeWeight, config, 'thin');

    // 2. Helper to clone lines (required when using the same array in multiple groups)
    const cloneLines = (lines, keyPrefix) => 
        lines.map((line, index) => React.cloneElement(line, { key: `${keyPrefix}-${index}` }));

    // --- MODIFIED: Swapped the order of thick and thin line groups ---
    
    // Group 1: Thin Lines (t) at 0px
    const Group_t = (
        <g key="t0" stroke="url(#moonGradientLogo)">
            {thinLines}
        </g>
    );

    // Group 2: Thick Lines (T) at 120px
    const GroupT = (
        <g key="T1" stroke="url(#moonGradientLogo)" transform={`translate(${diameter}, 0)`}>
            {thickLines}
        </g>
    );

    // Group 3: Thin Lines Clone (t clone) at 240px
    const Group_t_Clone = (
        <g key="t2" stroke="url(#moonGradientLogo)" transform={`translate(${diameter * 2}, 0)`}>
            {cloneLines(thinLines, 't2')}
        </g>
    );
    
    // Group 4: Thick Lines Clone (T clone) at 360px
    const GroupT_Clone = (
        <g key="T3" stroke="url(#moonGradientLogo)" transform={`translate(${diameter * 3}, 0)`}>
            {cloneLines(thickLines, 't3')}
        </g>
    );

    return [Group_t, GroupT, Group_t_Clone, GroupT_Clone];
};


export default function AnimatedLogo() {
    const scrollerContent = ScrollerContent(CONFIG);
    const { moonCenterX, moonCenterY, moonRadius, animationDistance, animationDuration, rotation } = CONFIG;
    
    // Inject CSS keyframes and styles using a template literal
    const styleCss = `
        /* Injecting keyframes here */
        @keyframes scrollAnimation {
            from {
                /* Start at the end of the pattern */
                transform: translateX(-${animationDistance}px); 
            }
            to {
                /* End at the start of the pattern. Scrolls RIGHTWARDS visually. */
                transform: translateX(0); 
            }
        }
        /* Ensure the animation speed is correct */
        .scroller-animation {
            animation: scrollAnimation ${animationDuration}s linear infinite;
        }
    `;

    return (
        <>
            {/* Inject CSS keyframes and styles */}
            <style dangerouslySetInnerHTML={{ __html: styleCss }} />

            <svg 
                id="logo-svg" 
                viewBox="-20 -20 440 440" 
                xmlns="http://www.w3.org/2000/svg" 
                className="w-full h-full" 
                // Rely entirely on CSS/Tailwind from the parent for sizing
            >
                <defs>
                    <clipPath id="moonCircleClip">
                        <circle cx={moonCenterX} cy={moonCenterY} r={moonRadius} />
                    </clipPath>
                    
                    {/* Gradient for the logo lines */}
                    <linearGradient id="moonGradientLogo" gradientUnits="userSpaceOnUse" x1={moonCenterX} y1={moonCenterY - moonRadius} x2={moonCenterX} y2={moonCenterY + moonRadius}>
                        <stop offset="0%" stopColor="#e4cf13" /> 
                        <stop offset="50%" stopColor="#2bff88" /> 
                    </linearGradient>

                    {/* Gradient for the text (kept in defs but not used in the final SVG output) */}
                    <linearGradient id="moonGradientText" gradientUnits="objectBoundingBox" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e4cf13" /> 
                        <stop offset="100%" stopColor="#10b981" /> 
                    </linearGradient>

                    {/* Retro Glow Filter */}
{/* Retro Glow Filter */}
<filter id="retroGlow" x="-100%" y="-100%" width="300%" height="300%">
    {/* CHANGE THIS VALUE: `stdDeviation` controls the SIZE of the glow. 
      Increase it from "6" for a wider, softer glow.
    */}
    <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/>

    <feComponentTransfer in="blur" result="brighterBlur">
        {/* CHANGE THIS VALUE: `slope` controls the INTENSITY of the glow. 
          Increase it from "0.5" for a brighter, more solid glow (max is "1").
        */}
        <feFuncA type="linear" slope="0.5"/>
    </feComponentTransfer>
    
    <feMerge>
        <feMergeNode in="brighterBlur"/>
        <feMergeNode in="SourceGraphic"/>
    </feMerge>
</filter>
                </defs>

                <g id="moonGroup" transform={`rotate(${rotation}, ${moonCenterX}, ${moonCenterY})`} filter="url(#retroGlow)">
                    <g clipPath="url(#moonCircleClip)">
                        <g id="scroller" className="scroller-animation">
                            {scrollerContent}
                        </g>
                    </g>
                </g>
                {/* Text removed */}
            </svg>
        </>
    );
}