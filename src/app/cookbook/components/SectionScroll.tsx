"use client";

import React, { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface SectionScrollProps {
  title: string;
  linkHref?: string;
  linkText?: string;
  children: React.ReactNode;
}

export default function SectionScroll({ title, linkHref, linkText = "See All", children }: SectionScrollProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { current } = scrollRef;
      const scrollAmount = direction === 'left' ? -320 : 320;
      current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div className="py-6 space-y-4 group relative">
      <div className="flex justify-between items-end px-1">
        <h3 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-white">{title}</h3>
        {linkHref && (
          <Link href={linkHref} className="text-sm font-medium text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
            {linkText} <ArrowRight size={14} />
          </Link>
        )}
      </div>
      
      <div className="relative">
        {/* --- LEFT ARROW (Desktop Only) --- */}
        <button 
            onClick={() => scroll('left')}
            className="hidden md:flex absolute -left-5 top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-white dark:bg-gray-800 rounded-full shadow-lg border border-gray-100 dark:border-gray-700 items-center justify-center text-gray-700 dark:text-gray-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            aria-label="Scroll Left"
        >
            <ChevronLeft size={24} />
        </button>

        {/* --- SCROLL CONTAINER (Updated to hide scrollbar) --- */}
        <div 
            ref={scrollRef}
            className="flex overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0 gap-4 sm:gap-6 snap-x snap-mandatory scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        >
            {React.Children.map(children, (child) => (
                <div className="snap-start flex-shrink-0 w-[85vw] sm:w-[350px] md:w-[300px]">
                    {child}
                </div>
            ))}
        </div>

        {/* --- RIGHT ARROW (Desktop Only) --- */}
        <button 
            onClick={() => scroll('right')}
            className="hidden md:flex absolute -right-5 top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-white dark:bg-gray-800 rounded-full shadow-lg border border-gray-100 dark:border-gray-700 items-center justify-center text-gray-700 dark:text-gray-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            aria-label="Scroll Right"
        >
            <ChevronRight size={24} />
        </button>
      </div>
    </div>
  );
}