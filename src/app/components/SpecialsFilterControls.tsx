// new file: components/SpecialsFilterControls.tsx
"use client";
import React from 'react';
import Image from 'next/image';
import { SpecialsFilterType } from '../app/smart_groceries/page'; // Adjust path if needed

// --- 1. Add all the new icons ---
import { 
  Star, Sparkles, Percent, Zap, BadgePercent, TrendingUp, 
  Clock, Tag, Flame, Gift 
} from "lucide-react";

// You'll need to import your logos here
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

type Vendor = 'woolworths' | 'coles';

// --- 2. The configuration object for all the filters ---
const specialsFilterConfig = {
    for_you: { label: "For You", icon: Sparkles, gradient: "from-purple-500 to-pink-500", description: "Personalized deals" },
    trending: { label: "Trending", icon: TrendingUp, gradient: "from-green-500 to-emerald-500", description: "Popular right now" },
    half_price: { label: "Half Price", icon: Zap, gradient: "from-yellow-500 to-orange-500", description: "50% off deals" },
    big_discounts: { label: "Big Savings", icon: Percent, gradient: "from-red-500 to-pink-500", description: "Massive discounts" },
    new_deals: { label: "New Deals", icon: Gift, gradient: "from-blue-500 to-cyan-500", description: "Fresh offers" },
    clearance: { label: "Clearance", icon: Tag, gradient: "from-orange-500 to-red-600", description: "Last chance deals" },
    past_orders: { label: "My Items", icon: Clock, gradient: "from-indigo-500 to-purple-500", description: "Items you've bought" },
    all: { label: "All Specials", icon: BadgePercent, gradient: "from-gray-500 to-gray-600", description: "Everything on sale" }
};

interface SpecialsControlsProps {
  specialsStore: Vendor;
  setSpecialsStore: (vendor: Vendor) => void;
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  isDark: boolean;
}

// --- 3. The new Desktop Component ---
export const DesktopSpecialsSection = ({
  specialsStore,
  setSpecialsStore,
  specialsFilter,
  setSpecialsFilter,
  isDark
}: {
  specialsStore: Vendor;
  setSpecialsStore: (vendor: Vendor) => void;
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  isDark: boolean;
}) => {
  // Restore the primary and secondary filter groups
  const primaryFilters: SpecialsFilterType[] = ['for_you', 'trending', 'half_price', 'big_discounts'];
  const secondaryFilters: SpecialsFilterType[] = ['new_deals', 'clearance', 'past_orders', 'all'];

  return (
    <div className={`border-t ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
      {/* Store Selection Header */}
      <div className={`p-4 border-b ${isDark ? 'border-gray-700 bg-gray-750' : 'border-gray-200 bg-gray-50'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              Shopping at:
            </span>
            <div className={`p-1 rounded-xl border-2 ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'} shadow-sm`}>
              {(['woolworths', 'coles'] as Vendor[]).map(vendor => (
                <button
                  key={vendor}
                  onClick={() => setSpecialsStore(vendor)}
                  className={`px-4 py-2 text-sm rounded-lg flex items-center gap-2 font-medium transition-all duration-200 ${
                    specialsStore === vendor 
                      ? `bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-md transform scale-105` 
                      : isDark 
                        ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-600' 
                        : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={18} height={18} />
                  {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Flame className="text-orange-500" size={16} />
            <span className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              Hot Deals Available
            </span>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="p-4">
        {/* Primary Filter Cards (Now smaller) */}
        <div className="mb-4">
          <h3 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            Popular Categories
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {primaryFilters.map(filter => {
              const config = specialsFilterConfig[filter];
              const Icon = config.icon;
              const isActive = specialsFilter === filter;
              
              return (
                <button
                  key={filter}
                  onClick={() => setSpecialsFilter(filter)}
                  // --- CHANGES FOR SMALLER CARDS ---
                  className={`group relative p-3 rounded-xl border-2 transition-all duration-300 transform ${ // Reduced padding from p-4 to p-3
                    isActive 
                      ? `border-transparent bg-gradient-to-br ${config.gradient} text-white shadow-lg scale-105` 
                      : isDark 
                        ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 hover:border-gray-500 hover:scale-102' 
                        : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 hover:scale-102'
                  }`}
                >
                  <div className="flex flex-col items-center text-center">
                    <div className={`p-2 rounded-lg mb-1.5 transition-all ${ // Reduced margin-bottom from mb-2
                      isActive 
                        ? 'bg-white/20' 
                        : isDark 
                          ? 'bg-gray-600 group-hover:bg-gray-500' 
                          : 'bg-gray-100 group-hover:bg-gray-200'
                    }`}>
                      <Icon size={18} className={isActive ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-600'} />
                    </div>
                    <span className={`font-semibold text-sm ${isActive ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {config.label}
                    </span>
                    <span className={`text-xs mt-1 opacity-80 ${isActive ? 'text-white/80' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {config.description}
                    </span>
                  </div>
                  {isActive && (
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Secondary Filter Pills (Unchanged) */}
        <div className="border-t pt-4 mt-4">
          <h3 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            More Options
          </h3>
          <div className="flex flex-wrap gap-2">
            {secondaryFilters.map(filter => {
              const config = specialsFilterConfig[filter];
              const Icon = config.icon;
              const isActive = specialsFilter === filter;
              return (
                <button
                  key={filter}
                  onClick={() => setSpecialsFilter(filter)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                    isActive 
                      ? `${config.bgColor} ${config.hoverColor} text-white shadow-md transform scale-105` 
                      : isDark 
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600' 
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                  }`}
                >
                  <Icon size={14} />
                  {config.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
// --- 4. The new Mobile Component ---
export const MobileSpecialsSection = ({ specialsStore, setSpecialsStore, specialsFilter, setSpecialsFilter, isDark }: SpecialsControlsProps) => {
    const allFilters: SpecialsFilterType[] = ['for_you', 'trending', 'half_price', 'big_discounts', 'new_deals', 'clearance', 'past_orders', 'all'];

    return (
        <div className="space-y-4">
            {/* Store Selection */}
            <div className="grid grid-cols-2 gap-3">
                {(['woolworths', 'coles'] as Vendor[]).map(vendor => (
                    <button key={vendor} onClick={() => setSpecialsStore(vendor)} className={`flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all ${specialsStore === vendor ? `border-orange-500 bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg` : isDark ? 'border-gray-600 bg-gray-700 hover:border-orange-300' : 'border-gray-200 bg-white hover:border-orange-300'}`}>
                        <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={20} height={20} />
                        <span className="font-medium">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                    </button>
                ))}
            </div>

            {/* Filter Categories */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {allFilters.map(filter => {
                    const config = specialsFilterConfig[filter];
                    const Icon = config.icon;
                    const isActive = specialsFilter === filter;
                    return (
                        <button key={filter} onClick={() => setSpecialsFilter(filter)} className={`flex flex-col items-center text-center gap-2 p-4 rounded-xl border-2 transition-all ${isActive ? `border-transparent bg-gradient-to-br ${config.gradient} text-white shadow-lg` : isDark ? 'border-gray-600 bg-gray-700 hover:border-gray-500' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                            <div className={`p-2 rounded-lg ${isActive ? 'bg-white/20' : isDark ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                <Icon size={18} className={isActive ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-600'} />
                            </div>
                            <span className={`font-medium text-sm ${isActive ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>{config.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};