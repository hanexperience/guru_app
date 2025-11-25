// app/cookbook/components/FilterBar.tsx
"use client";

import React from 'react';
import { Filter } from 'lucide-react';

interface FilterBarProps {
  filters: string[];
  activeFilter: string;
  onFilterChange: (filter: string) => void;
}

export default function FilterBar({ filters, activeFilter, onFilterChange }: FilterBarProps) {
  return (
    <div className="mb-6">
      <div className="relative">
        {/* Icon inside the select box for visual flair */}
        <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
             <Filter className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        </div>

        <select
          id="category-select"
          value={activeFilter}
          onChange={(e) => onFilterChange(e.target.value)}
          className="block w-full pl-12 pr-10 py-4 text-base bg-white dark:bg-gray-800 border-none rounded-2xl shadow-sm focus:ring-2 focus:ring-emerald-500 text-gray-900 dark:text-white appearance-none cursor-pointer transition-shadow hover:shadow-md"
        >
          <option value="All">All Categories</option>
          {filters.map((filter) => (
            <option key={filter} value={filter}>
              {filter}
            </option>
          ))}
        </select>

        {/* Custom Chevron Arrow */}
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    </div>
  );
}