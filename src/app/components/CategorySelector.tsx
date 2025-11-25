"use client";

import React from 'react';
import { Tag } from 'lucide-react';

interface CategorySelectorProps {
  selectedTags: string[];
  onChange: (tags: string[]) => void;
}

// You can customize these categories based on what you want in your Discovery Carousel
const PREDEFINED_CATEGORIES = [
  "Breakfast", "Lunch", "Dinner", "Dessert", 
  "High Protein", "Vegan", "Vegetarian", "Gluten Free", 
  "Under 30 Mins", "Meal Prep", "Budget Friendly", "Family Friendly"
];

export default function CategorySelector({ selectedTags, onChange }: CategorySelectorProps) {
  
  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onChange(selectedTags.filter(t => t !== tag));
    } else {
      onChange([...selectedTags, tag]);
    }
  };

  return (
    <div className="space-y-3">
      <label className="text-sm font-semibold text-gray-600 flex items-center gap-2">
        <Tag size={16} /> Categories / Tags
      </label>
      <div className="flex flex-wrap gap-2">
        {PREDEFINED_CATEGORIES.map(tag => {
          const isSelected = selectedTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all border ${
                isSelected 
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' 
                  : 'bg-white text-gray-600 border-gray-300 hover:border-emerald-500 hover:text-emerald-600'
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-gray-400">Select all that apply. This helps users find your recipe.</p>
    </div>
  );
}