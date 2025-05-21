// components/EnhancedControls.tsx
"use client";
import React from "react";
import Toggle from "..//Toggle"; // adjust this import to wherever your Toggle lives

interface EnhancedControlsProps {
    filteredCategory: string;
    setFilteredCategory: (val: string) => void;
    categories?: string[];              // make it optional
    listView: "predicted" | "saved";
    setListView: (val: "predicted" | "saved") => void;
    handleSelectAll: () => void;
    handleSelectNone: () => void;
  }

export default function EnhancedControls({
  filteredCategory,
  setFilteredCategory,
  categories = [],
  listView,
  setListView,
  handleSelectAll,
  handleSelectNone,
}: EnhancedControlsProps) {

  function titleCase(str: string) {
    return str
      .toLowerCase()
      .split(' ')
      .map(w => w[0].toUpperCase() + w.slice(1))
      .join(' ');
  }
  return (
    <div className="relative rounded-xl">
      {/* Glass background */}
      <div
        className="absolute inset-0 rounded-xl bg-white/30 border border-gray-200/50 backdrop-blur-lg"
        style={{ boxShadow: "0 8px 32px rgba(0, 0, 0, 0.05)" }}
      />
      {/* Content */}
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 px-4 py-3">
        {/* Category dropdown */}
        <select
          value={filteredCategory}
          onChange={(e) => setFilteredCategory(e.target.value)}
          className="bg-transparent border border-gray-300 text-gray-800 px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
            {cat === "all" ? "All Categories" : titleCase(cat)}
            </option>
          ))}
        </select>

        {/* View Toggle */}
        <Toggle
          options={[
            { value: "predicted", label: "Predicted" },
            { value: "saved", label: "Saved Items" },
          ]}
          value={listView}
          onChange={(v) => {
            setListView(v as any);
          }}
          theme="light"
        />

        {/* Select All / None Buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleSelectAll}
            disabled={listView !== "predicted"}
            className={`
              px-4 py-2 rounded-lg text-white transition
              ${
                listView === "predicted"
                  ? "bg-blue-500/50 hover:bg-blue-500/80"
                  : "bg-gray-300/80 text-gray-500 cursor-not-allowed"
              }
            `}
          >
            Select All
          </button>
          <button
            onClick={handleSelectNone}
            disabled={listView !== "predicted"}
            className={`
              px-4 py-2 rounded-lg text-white transition
              ${
                listView === "predicted"
                  ? "bg-red-500/50 hover:bg-red-500/80"
                  : "bg-gray-300/50 text-gray-500 cursor-not-allowed"
              }
            `}
          >
            Select None
          </button>
        </div>
      </div>
    </div>
  );
}
