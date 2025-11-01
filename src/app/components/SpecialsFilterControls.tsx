// SpecialsFilterControls.tsx

"use client";
import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { SpecialsFilterType } from '../app/smart_groceries/page'; // Adjust path if needed
import { motion, AnimatePresence } from 'framer-motion';

// --- Icons ---
import { 
  Star, Sparkles, Percent, Zap, BadgePercent, TrendingUp, 
  Clock, Tag, Flame, Gift, RefreshCw 
} from "lucide-react";

// --- Logos ---
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

type Vendor = 'woolworths' | 'coles';

// --- SyncDropdown component remains unchanged ---
const SyncDropdown = ({ onStartWoolworthsSync, onStartColesSync, isDark, extensionInstalled, onShowInstallPrompt }: { onStartWoolworthsSync: () => void; onStartColesSync: () => void; isDark: boolean; extensionInstalled: boolean; onShowInstallPrompt: () => void; }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleButtonClick = () => {
    if (extensionInstalled) {
      setIsOpen(!isOpen);
    } else {
      onShowInstallPrompt();
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* ... (SyncDropdown's internal JSX remains unchanged) ... */}
      <button
        onClick={handleButtonClick}
        className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-xl border transition-colors duration-200 focus:ring-1 focus:ring-offset-2 focus:outline-none ${
          isDark
            ? "bg-gray-700 border-gray-600 hover:bg-gray-600 text-white focus:ring-blue-500"
            : "bg-white border-gray-300 hover:bg-gray-50 text-gray-800 focus:ring-blue-500 shadow-sm"
        }`}
      >
        <RefreshCw size={16} />
        <span>Update Purchase History</span>
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className={`absolute top-full right-0 mt-2 w-56 rounded-xl shadow-2xl border z-50 ${
              isDark ? "bg-gray-800 border-gray-600" : "bg-white border-gray-200"
            }`}
          >
            <div className="p-3 space-y-1">
              <button
                onClick={() => { onStartWoolworthsSync(); setIsOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors duration-150 ${isDark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-50"}`}
              >
                <Image src={WoolLogo} alt="Woolworths" width={18} height={18} />
                <span className="font-medium">Sync Woolworths</span>
              </button>
              <button
                onClick={() => { onStartColesSync(); setIsOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors duration-150 ${isDark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-50"}`}
              >
                <Image src={ColesLogo} alt="Coles" width={18} height={18} />
                <span className="font-medium">Sync Coles</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Config remains unchanged ---
const specialsFilterConfig = {
    for_you: { label: "For You", icon: Sparkles, gradient: "from-purple-500 to-pink-500", description: "Personalized deals" },
    trending: { label: "Trending", icon: TrendingUp, gradient: "from-green-500 to-emerald-500", description: "Popular right now" },
    half_price: { label: "Half Price", icon: Zap, gradient: "from-yellow-500 to-orange-500", description: "50% off deals" },
    big_discounts: { label: "Big Savings", icon: Percent, gradient: "from-red-500 to-pink-500", description: "Massive discounts" },
    past_orders: { label: "Past Orders", icon: Clock, gradient: "from-teal-500 to-cyan-500", description: "Deals on your items" },
    new_deals: { label: "New Deals", icon: Gift, gradient: "from-blue-500 to-cyan-500", description: "Fresh offers" },
    clearance: { label: "Clearance", icon: Tag, gradient: "from-orange-500 to-red-600", description: "Last chance deals" },
    all: { label: "All Specials", icon: BadgePercent, gradient: "from-gray-500 to-gray-600", description: "Everything on sale" }
};

interface SpecialsControlsProps {
  specialsStore: Vendor;
  setSpecialsStore: (vendor: Vendor) => void;
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  isDark: boolean;
}

// --- FIX: This component NOW ONLY shows the store selection header ---
export const DesktopSpecialsSection = ({
  specialsStore,
  setSpecialsStore,
  specialsFilter,
  setSpecialsFilter,
  isDark,
  onStartWoolworthsSync,
  onStartColesSync,
  extensionInstalled,
  onShowInstallPrompt,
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
}) => {
  return (
    <div className={`border-t ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
      {/* Store Selection Header */}
      <div className={`p-4 border-b relative ${isDark ? 'border-gray-700 bg-gray-750' : 'border-gray-200 bg-gray-50'}`}>
        <div className="flex items-center justify-center">
          <div className="flex items-center gap-4">
            <span className={`text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              Shop at:
            </span>
            <div className={`flex flex-row p-1 rounded-xl border-2 ${isDark ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'} shadow-sm`}>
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
                  style={{ marginRight: vendor === 'woolworths' ? '2px' : 0 }}
                >
                  <Image src={vendor === 'woolworths' ? WoolLogo : ColesLogo} alt={vendor} width={18} height={18} />
                  {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="absolute right-4 top-1/2 -translate-y-1/2">
            <SyncDropdown 
                onStartWoolworthsSync={onStartWoolworthsSync} 
                onStartColesSync={onStartColesSync} 
                isDark={isDark} 
                extensionInstalled={extensionInstalled}
                onShowInstallPrompt={onShowInstallPrompt}
            />
        </div>
      </div>
      
      {/* --- The main content area with filter cards has been REMOVED from here --- */}
      
    </div>
  );
};

// --- NEW: This component contains ONLY the filter cards ---
export const SpecialsFilterCards = ({
  specialsFilter,
  setSpecialsFilter,
  isDark,
}: {
  specialsFilter: SpecialsFilterType;
  setSpecialsFilter: (filter: SpecialsFilterType) => void;
  isDark: boolean;
}) => {
  const primaryFilters: SpecialsFilterType[] = ['for_you', 'trending', 'half_price', 'big_discounts'];
  
  return (
    <div className={`p-4 ${isDark ? 'bg-gray-800/50' : 'bg-gray-50/50'}`}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {primaryFilters.map(filter => {
          const config = specialsFilterConfig[filter];
          const Icon = config.icon;
          const isActive = specialsFilter === filter;
          
          return (
            <button
              key={filter}
              onClick={() => setSpecialsFilter(filter)}
              className={`group relative p-1.5 rounded-xl border-2 transition-all duration-300 transform h-16 min-h-0 ${
              isActive 
                ? `border-transparent bg-gradient-to-br ${config.gradient} text-white shadow-lg scale-105` 
                : isDark 
                ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 hover:border-gray-500 hover:scale-102' 
                : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 hover:scale-102'
              }`}
              style={{ height: '4.5rem' }}
            >
              <div className="flex flex-col items-center text-center">
              <div className={`p-1 rounded-lg mb-0.5 transition-all ${
                isActive 
                ? 'bg-white/20' 
                : isDark 
                  ? 'bg-gray-600 group-hover:bg-gray-500' 
                  : 'bg-gray-100 group-hover:bg-gray-200'
              }`}>
                <Icon size={16} className={isActive ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-600'} />
              </div>
              <span className={`font-semibold text-xs leading-tight ${isActive ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                {config.label}
              </span>
              <span className={`text-[10px] mt-0.5 opacity-80 leading-tight ${isActive ? 'text-white/80' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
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
  );
};


// --- MobileSpecialsSection remains unchanged ---
export const MobileSpecialsSection = ({ specialsStore, setSpecialsStore, specialsFilter, setSpecialsFilter, isDark }: SpecialsControlsProps) => {
    // ... (code for mobile section remains unchanged)
    const allFilters: SpecialsFilterType[] = ['for_you', 'trending', 'half_price', 'past_orders', 'all'];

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