// src/components/CustomLoader.tsx

import React from 'react';
import AnimatedLogo from '@/components/AnimatedLogo';// Make sure this path is correct

interface CustomLoaderProps {
  size?: number;
  className?: string;
  // 👇 Add a speed prop with predefined options
  speed?: 'fast' | 'normal' | 'slow';
}

const CustomLoader: React.FC<CustomLoaderProps> = ({ size = 24, className = '', speed = 'normal' }) => {
  const style = {
    width: `${size}px`,
    height: `${size}px`,
  };

  // Map our user-friendly speed options to animation durations in seconds
  // A lower number means a faster animation.
  const durationMap = {
    fast: 2,    // A quick 8-second loop for loading
    normal: 40,   // The default 40-second decorative loop
    slow: 80,
  };

  const animationDuration = durationMap[speed];

  return (
    <div style={style} className={className}>
      {/* 👇 Pass the calculated duration down to the AnimatedLogo */}
      <AnimatedLogo duration={animationDuration} />
    </div>
  );
};

export default CustomLoader;