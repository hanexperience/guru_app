"use client";
import React from "react";
import Toggle from "./Toggle"; // adjust this import to wherever your Toggle lives
import { Filter, CheckSquare, XSquare, Layers } from "lucide-react";

interface EnhancedControlsProps {
  filteredCategory: string;
  setFilteredCategory: (val: string) => void;
  categories?: string[];
  handleSelectAll: () => void;
  handleSelectNone: () => void;

  // view toggle (now includes "shop")
  listView: "predicted" | "saved" | "shop";
  setListView: (val: "predicted" | "saved" | "shop") => void;

  // vendor toggle (only used when listView === "shop")
  vendor?: "woolworths" | "coles";
  setVendor?: (val: "woolworths" | "coles") => void;
}

export default function EnhancedControls({
  filteredCategory,
  setFilteredCategory,
  categories = [],
  handleSelectAll,
  handleSelectNone,
  listView,
  setListView,
  vendor,
  setVendor,
}: EnhancedControlsProps) {

  return (
    <div className="relative rounded-xl overflow-hidden">
      {/* Glass background with gradient */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-white/80 to-white/50 border border-gray-200/30 backdrop-blur-md"
        style={{ boxShadow: "0 10px 30px rgba(0, 0, 0, 0.08)" }}
      />
      
      {/* Content */}
      <div className="relative p-4">
        <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between">
          {/* Left section with Category filter */}
          <div className="flex items-center space-x-2">
            <Filter size={18} className="text-blue-600" />
            <div className="relative">
              <select
                value={filteredCategory}
                onChange={(e) => setFilteredCategory(e.target.value)}
                className="appearance-none bg-white/70 border border-gray-200 text-gray-800 pl-3 pr-8 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all hover:bg-white"
                aria-label="Filter by category"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all"
                      ? "All Categories"
                      : cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <svg width="12" height="6" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M1 1L6 5L11 1" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>
          </div>
          
          {/* Middle section with View Toggle */}
          <div className="flex items-center space-x-4">
            {/* 1) Your existing Predicted/History toggle */}
            <div className="flex items-center">
              <Layers size={18} className="text-blue-600" />
              <Toggle
                options={[
                  { value: "predicted", label: "Predicted" },
                  { value: "saved",     label: "History"   },
                  { value: "shop",      label: "Shop"      },  // ← new
                ]}
                value={listView}
                onChange={(v) => setListView(v as any)}
                theme="light"
              />
            </div>

         
          </div>

          
          {/* Right section with Selection buttons */}
          <div className="flex items-center space-x-2">
            <button
              onClick={handleSelectAll}
              disabled={listView !== "predicted"}
              className={`
                flex items-center px-3 py-2 rounded-lg text-white text-sm font-medium transition
                ${
                  listView === "predicted"
                    ? "bg-blue-500 hover:bg-blue-600 active:bg-blue-700"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }
              `}
              aria-label="Select all items"
            >
              <CheckSquare size={16} className="mr-1" />
              <span>Select All</span>
            </button>
            <button
              onClick={handleSelectNone}
              disabled={listView !== "predicted"}
              className={`
                flex items-center px-3 py-2 rounded-lg text-white text-sm font-medium transition
                ${
                  listView === "predicted"
                    ? "bg-red-500 hover:bg-red-600 active:bg-red-700"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }
              `}
              aria-label="Deselect all items"
            >
              <XSquare size={16} className="mr-1" />
              <span>Select None</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}