"use client";
import React from "react";

type CategoriesFilterProps = {
  categories: string[];
  filteredCategory: string;
  onCategoryChange: (category: string) => void;
};

export const CategoriesFilter: React.FC<CategoriesFilterProps> = ({
  categories,
  filteredCategory,
  onCategoryChange,
}) => {
  return (
    <div className="mb-6 px-3">
      <h3 className="text-lg font-semibold mb-2">Categories</h3>
      <nav className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => onCategoryChange(category)}
            className={`px-3 py-1 rounded-full transition-colors ${
              filteredCategory === category
                ? "bg-blue-500 text-white"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}
      </nav>
    </div>
  );
};
