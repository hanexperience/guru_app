// src/components/ui/card.tsx
import React, { FC, ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  variant?: "default" | "subtle" | "accent";
}

export const Card: FC<CardProps> = ({ 
  children, 
  className = "",
  variant = "default" 
}) => {
  const variantStyles = {
    default: "bg-black/40 border-white/20 from-white/5 to-white/10",
    subtle: "bg-black/30 border-white/10 from-white/5 to-transparent",
    accent: "bg-black/40 border-purple-500/30 from-purple-500/10 to-blue-500/10"
  };

  return (
    <div
      className={`
        ${variantStyles[variant]}
        relative
        border 
        backdrop-blur-lg 
        rounded-xl 
        p-5
        text-white
        shadow-lg
        overflow-hidden
        transition-all
        duration-300
        hover:shadow-xl
        hover:border-white/30
        bg-gradient-to-br
        ${className}
      `}
    >
      {/* Glassmorphic highlight effect */}
      <div className="absolute -inset-1 bg-gradient-to-t from-transparent to-white/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      
      {/* Subtle inner glow */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/5 to-transparent pointer-events-none"></div>
      
      <div className="relative z-10">{children}</div>
    </div>
  );
};

interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

export const CardHeader: FC<CardHeaderProps> = ({ children, className = "" }) => {
  return (
    <div className={`border-b border-white/15 pb-3 mb-4 ${className}`}>
      {children}
    </div>
  );
};

interface CardTitleProps {
  children: ReactNode;
  className?: string;
}

export const CardTitle: FC<CardTitleProps> = ({ children, className = "" }) => {
  return (
    <h3 className={`text-xl font-semibold text-white/90 tracking-wide mb-1 ${className}`}>
      {children}
    </h3>
  );
};

interface CardContentProps {
  children: ReactNode;
  className?: string;
}

export const CardContent: FC<CardContentProps> = ({ children, className = "" }) => {
  return (
    <div className={`text-white/80 ${className}`}>
      {children}
    </div>
  );
};

// Export additional components for more flexibility
interface CardFooterProps {
  children: ReactNode;
  className?: string;
}

export const CardFooter: FC<CardFooterProps> = ({ children, className = "" }) => {
  return (
    <div className={`mt-4 pt-3 border-t border-white/15 text-sm text-white/70 ${className}`}>
      {children}
    </div>
  );
};