"use client";

import React from 'react';

// This component applies a CSS gradient to the text using background-clip: text.
export default function GradientText({ children, className = "" }) {
  
  // Define the gradient colors based on your SVG definitions.
  const gradientStyle = {
    // 1. Define the gradient background using the specified colors
    backgroundImage: "linear-gradient(to bottom, #2bff88 0%, #2bff88 100%)",
    
    // 2. Clip the background to the text boundary (browser prefixes needed for compatibility)
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    
    // 3. Make the text transparent so the background shows through
    color: "transparent",
    
    // Fallback for Safari/iOS compatibility (needed with backgroundClip)
    WebkitTextFillColor: "transparent",
  };

  // The span will now apply the gradient via the style object.
  return (
    <span
      // Ensure the text flows correctly by keeping it inline.
      // Removed the color class as it conflicts with the 'color: transparent' style.
      className={`inline ${className}`} 
      style={gradientStyle}
    >
      {children}
    </span>
  );
}
