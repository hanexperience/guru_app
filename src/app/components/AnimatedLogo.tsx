"use client";

import React from 'react';

// --- Configuration Constants ---
const CONFIG = {
    moonRadius: 60,
    moonCenterX: 200,
    moonCenterY: 150,
    thinLineCount: 27,
    thickLineCount: 13,
    backgroundStrokeWeight: 6,
    moonStrokeWeight: 1.5,
    lagFactor: 30, // Controls the strength of the inverted (pincushion) curve
    buffer: 10,    // Extra line length to prevent clipping flicker
    animationDuration: 8, // seconds
    animationDistance: 240, // pixels (width of two segments)
    rotation: -15, // Initial rotation for the moon group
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
        
        // Pincushion Distortion (Inverted Lag) Calculation: Max offset at center, zero at ends
        const distanceToCenter = y - moonCenterY;
        const normalizedDistance = Math.pow(distanceToCenter / radius, 2); 
        const invertedLagFactor = 1 - normalizedDistance; 
        const lineLagOffset = invertedLagFactor * lagFactor; 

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

    // 3. Define the four groups with their respective translations
    
    // Group 1: Thick Lines (T) at 0px
    const GroupT = (
        <g key="T0" stroke="url(#moonGradientLogo)">
            {thickLines}
        </g>
    );

    // Group 2: Thin Lines (t) at 120px
    const Group_t = (
        <g key="t1" stroke="url(#moonGradientLogo)" transform={`translate(${diameter}, 0)`}>
            {thinLines}
        </g>
    );

    // Group 3: Thick Lines Clone (T clone) at 240px
    const GroupT_Clone = (
        <g key="T2" stroke="url(#moonGradientLogo)" transform={`translate(${diameter * 2}, 0)`}>
            {cloneLines(thickLines, 'T2')}
        </g>
    );
    
    // Group 4: Thin Lines Clone (t clone) at 360px
    const Group_t_Clone = (
        <g key="t3" stroke="url(#moonGradientLogo)" transform={`translate(${diameter * 3}, 0)`}>
            {cloneLines(thinLines, 't3')}
        </g>
    );

    return [GroupT, Group_t, GroupT_Clone, Group_t_Clone];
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
        .scroller-animation {
            animation: scrollAnimation ${animationDuration}s linear infinite;
        }
    `;

    // Tailwind classes for the container structure
    const containerClasses = "flex items-center justify-center min-h-screen bg-[#111] p-5";
    const logoContainerClasses = "w-full max-w-sm bg-[#1a1a1a] p-10 rounded-xl shadow-2xl border border-[#333]";

    return (
        <div className={containerClasses}>
            {/* Inject CSS keyframes and styles */}
            <style dangerouslySetInnerHTML={{ __html: styleCss }} />

            <div id="logo-container" className={logoContainerClasses}>
                <svg 
                    id="logo-svg" 
                    viewBox="0 0 400 400" 
                    xmlns="http://www.w3.org/2000/svg" 
                    width="100%" 
                    height="100%"
                >
                    <defs>
                        <clipPath id="moonCircleClip">
                            <circle cx={moonCenterX} cy={moonCenterY} r={moonRadius} />
                        </clipPath>
                        
                        {/* Gradient for the logo lines */}
                        <linearGradient id="moonGradientLogo" gradientUnits="userSpaceOnUse" x1={moonCenterX} y1={moonCenterY - moonRadius} x2={moonCenterX} y2={moonCenterY + moonRadius}>
                            <stop offset="0%" stopColor="#b91048" /> 
                            <stop offset="100%" stopColor="#10b981" /> 
                        </linearGradient>

                        {/* Gradient for the text */}
                        <linearGradient id="moonGradientText" gradientUnits="objectBoundingBox" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#e4cf13" /> 
                            <stop offset="50%" stopColor="#10b981" /> 
                        </linearGradient>

                        {/* Retro Glow Filter */}
                        <filter id="retroGlow" x="-100%" y="-100%" width="300%" height="300%">
                            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/>
                            <feComponentTransfer in="blur" result="brighterBlur">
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

                    <text 
                        x={moonCenterX} 
                        y={moonCenterY + 130} 
                        fontFamily="'Inter', sans-serif" 
                        fontSize="48" 
                        fontWeight="bold" 
                        fill="url(#moonGradientText)" 
                        textAnchor="middle" 
                        letterSpacing="4"
                    >
                        COVERED
                    </text>
                </svg>
            </div>
        </div>
    );
}
