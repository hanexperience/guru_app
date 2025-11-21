// SpecialsFilterControls.tsx

"use client";
import React from 'react';
import Image from 'next/image';
import { SpecialsFilterType } from '../app/smart_groceries/page'; // Adjust path if needed

// --- Icons ---
import { 
  Sparkles, BadgePercent, TrendingUp, Zap, 
  Percent, Clock, Gift, Tag 
} from "lucide-react";

// --- Logos ---
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

type Vendor = 'woolworths' | 'coles';

// --- Config ---
const specialsFilterConfig = {
    for_you: { label: "For You", icon: Sparkles, gradient: "from-purple-500 to-pink-500", description: "Personalized deals" },
    all: { label: "All Specials", icon: BadgePercent, gradient: "from-yellow-500 to-orange-500", description: "Everything on sale" }
};

interface SpecialsControlsProps {
  specialsStore: Vendor;
  setSpecialsStore: (vendor: Vendor) => void;
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  isDark: boolean;
}

// --- 1. COMPACT STORE SELECTOR ---
export const DesktopSpecialsSection = ({
  specialsStore,
  setSpecialsStore,
  isDark,
  isForcingChoice,
  setIsForcingChoice,
}: {
  specialsStore: Vendor;
  setSpecialsStore: (vendor: Vendor) => void;
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  isDark: boolean;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
  extensionInstalled: boolean;
  onShowInstallPrompt: () => void;
  isForcingChoice: boolean;
  setIsForcingChoice: (val: boolean) => void;
}) => {
  return (
    <div className={`flex flex-col lg:flex-row items-stretch lg:items-center lg:justify-center p-2 border-b gap-2 lg:gap-4 lg:relative ${isDark ? `bg-gradient-to-r from-gray-800 to-gray-750 border-gray-600` : `bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200`}`}>      
      <div className="flex flex-col sm:flex-row items-center justify-center gap-2"> 
        <div className={`flex flex-col sm:flex-row items-stretch sm:items-center rounded-xl border overflow-hidden shadow-sm w-full sm:w-auto ${isDark ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-300'}`}>
          <div className="flex flex-row flex-1">
              {(['woolworths', 'coles'] as Vendor[]).map(vendor => {
                const isActive = !isForcingChoice && specialsStore === vendor;
                return (
                  <button 
                    key={vendor} 
                    onClick={() => { 
                      setSpecialsStore(vendor); 
                      setIsForcingChoice(false); 
                    }}
                    // Compact padding (py-2 px-4)
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm border-r last:border-r-0 transition-all duration-200 focus:ring-1 focus:ring-inset focus:outline-none ${isDark ? 'border-gray-600' : 'border-gray-300'} ${
                      isActive ? 'bg-orange-500 text-white focus:ring-orange-300' : isDark ? 'text-gray-300 hover:bg-gray-700 focus:ring-orange-400' : 'text-gray-700 hover:bg-gray-50 focus:ring-orange-400'
                    }`}
                  >
                    <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={16} height={16} />
                    <span className="font-medium">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                  </button>
                )
              })}
            </div>
        </div>
      </div>
    </div>
  );
};

// --- 2. SPACE-EFFICIENT FILTER CARDS ---
export const SpecialsFilterCards = ({
  specialsFilter,
  setSpecialsFilter,
  isDark,
}: {
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  isDark: boolean;
}) => {
  // 1. STRICTLY limit to only these two filters
  const filtersToShow: SpecialsFilterType[] = ['for_you', 'all'];
  
  return (
    // Remove padding that might cause misalignment with the neighbor column
    <div className="w-full h-full">
      <div className="flex flex-row gap-3 h-full"> 
        {filtersToShow.map(filter => {
          const config = specialsFilterConfig[filter];
          // Note: We are NOT using config.icon or config.description anymore
          const isActive = specialsFilter === filter;
          
          return (
            <button
              key={filter}
              onClick={() => setSpecialsFilter(filter)}
              className={`
                flex-1 flex items-center justify-center px-4 py-3 rounded-xl border transition-all duration-200
                text-sm font-bold tracking-wide shadow-sm
                ${isActive 
                  ? `border-transparent bg-gradient-to-br ${config.gradient} text-white` 
                  : isDark 
                    ? 'border-gray-600 bg-gray-750 text-gray-300 hover:bg-gray-700' 
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }
              `}
            >
              {/* Only Text - No Icon, No Description */}
              {config.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// --- 3. OPTIMIZED MOBILE SECTION (If used independently) ---
export const MobileSpecialsSection = ({ specialsStore, setSpecialsStore, specialsFilter, setSpecialsFilter, isDark }: SpecialsControlsProps) => {
    const allFilters: SpecialsFilterType[] = Object.keys(specialsFilterConfig) as SpecialsFilterType[];

    return (
        <div className="space-y-3">
            {/* Store Selection - Tighter Grid */}
            <div className="grid grid-cols-2 gap-2">
                {(['woolworths', 'coles'] as Vendor[]).map(vendor => (
                    <button key={vendor} onClick={() => setSpecialsStore(vendor)} className={`flex items-center justify-center gap-2 p-3 rounded-xl border transition-all ${specialsStore === vendor ? `border-orange-500 bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-sm` : isDark ? 'border-gray-600 bg-gray-700 hover:border-orange-300' : 'border-gray-200 bg-white hover:border-orange-300'}`}>
                        <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={18} height={18} />
                        <span className="font-medium text-sm">{vendor.charAt(0).toUpperCase() + vendor.slice(1)}</span>
                    </button>
                ))}
            </div>

            {/* Filter Categories - Smaller Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {allFilters.map(filter => {
                    const config = specialsFilterConfig[filter];
                    const Icon = config.icon;
                    const isActive = specialsFilter === filter;
                    return (
                        <button key={filter} onClick={() => setSpecialsFilter(filter)} className={`flex flex-col items-center text-center gap-1.5 p-3 rounded-xl border transition-all ${isActive ? `border-transparent bg-gradient-to-br ${config.gradient} text-white shadow-sm` : isDark ? 'border-gray-600 bg-gray-700 hover:border-gray-500' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                            <div className={`p-1.5 rounded-lg ${isActive ? 'bg-white/20' : isDark ? 'bg-gray-600' : 'bg-gray-100'}`}>
                                <Icon size={16} className={isActive ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-600'} />
                            </div>
                            <span className={`font-medium text-xs ${isActive ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>{config.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};