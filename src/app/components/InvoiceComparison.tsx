'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, CheckCircle, XCircle, HelpCircle, Store } from 'lucide-react';
import Image from 'next/image';
import WoolLogo from "@/public/woolworths.svg"; // Assuming you have these
import ColesLogo from "@/public/coles.svg";
import AnimatedLogo from '@/components/AnimatedLogo'; // Your app's logo

// Define the type for the data prop based on the edge function's response
interface ComparisonData {
  originalTotal: number;
  competitorTotal: number;
  itemsFound: number;
  totalItems: number;
  originalStore: string;
  competitorStore: string;
  purchaseDate: string;
  results: Array<{
    original: { item_name: string; price: number; };
    competitor: { product_name: string; price: number; image_url: string; } | null;
    status: 'FOUND' | 'NOT_FOUND' | 'NO_PRICE_HISTORY';
  }>;
}

interface InvoiceComparisonProps {
  data: ComparisonData;
}

const StoreLogo = ({ store, className }) => {
  const logos = {
    woolworths: WoolLogo,
    coles: ColesLogo,
  };
  if (!logos[store]) return <Store className={className} />;
  return <Image src={logos[store]} alt={`${store} logo`} className={className} width={32} height={32} />;
};

export const InvoiceComparison: React.FC<InvoiceComparisonProps> = ({ data }) => {
  const originalTotal = data?.originalTotal || 0;
  const competitorTotal = data?.competitorTotal || 0;
  
  const savings = originalTotal - competitorTotal;
  const savingsPercentage = originalTotal > 0 ? (savings / originalTotal) * 100 : 0;    

  // --- FIX START ---
  // 1. Filter the results to get only the items that were successfully found and have a competitor price.
  const foundItems = data.results.filter(item => item.status === 'FOUND' && item.competitor);
  // --- FIX END ---

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="max-w-2xl mx-auto my-12 bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200"
    >
      <div className="p-8 bg-gray-50">
        <h2 className="text-3xl font-bold text-center text-gray-800">Your Shopping Showdown</h2>
        <p className="text-center text-gray-600 mt-2">
          Here's how your shop on {new Date(data.purchaseDate).toLocaleDateString()} compares.
        </p>
      </div>
      <div className="p-8">
        {/* Totals Comparison */}
        <div className="grid grid-cols-2 gap-4 items-center text-center">
            <div>
                <StoreLogo store={data.originalStore} className="mx-auto h-10 w-10 mb-2" />
                <p className="text-sm text-gray-500">You Paid</p>
                {/* Use the safe variables */}
                <p className="text-3xl font-bold text-gray-800">${originalTotal.toFixed(2)}</p>
            </div>
             <div>
                <StoreLogo store={data.competitorStore} className="mx-auto h-10 w-10 mb-2" />
                <p className="text-sm text-gray-500">Could've Paid</p>
                {/* Use the safe variables */}
                <p className="text-3xl font-semibold text-red-500">${competitorTotal.toFixed(2)}</p>
            </div>
        </div>
        
        {/* Savings Callout */}
        <motion.div 
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: 'spring', stiffness: 100 }}
          className={`mt-8 p-6 rounded-xl text-center text-white ${savings > 0 ? 'bg-gradient-to-br from-green-500 to-emerald-600' : 'bg-gradient-to-br from-orange-400 to-red-500'}`}
        >
          <h3 className="text-2xl font-bold">
            {savings > 0 
                ? `You could have saved $${savings.toFixed(2)}!` 
                : `You got a great deal!`}
          </h3>
          <p className="opacity-90 mt-1">
            That's a difference of {Math.abs(savingsPercentage).toFixed(1)}% on this shop.
          </p>
        </motion.div>
        
        <p className="text-center text-xs text-gray-500 mt-4">
            *Based on {data.itemsFound} of {data.totalItems} items found at {data.competitorStore} on the date of purchase.
        </p>
      </div>
      
      {/* --- FIX START --- */}
      {/* 2. Update the Item Breakdown section to use the filtered `foundItems` array. */}
      <div className="border-t border-gray-200 p-6">
        <h4 className="text-lg font-semibold mb-4 text-gray-700">Item Breakdown</h4>
        <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
          {foundItems.length > 0 ? (
            foundItems.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <span className="flex-1 truncate pr-4">{item.original.item_name}</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono w-16 text-right">${item.original.price.toFixed(2)}</span>
                  <ArrowDown size={14} className="text-gray-400" />
                  {/* We can now safely assume item.competitor exists */}
                  <span className={`font-mono w-16 text-right font-semibold ${item.competitor!.price < item.original.price ? 'text-green-600' : 'text-red-600'}`}>
                    ${item.competitor!.price.toFixed(2)}
                  </span>
                </div>
              </div>
            ))
          ) : (
            // 3. Add a fallback message if no items had a price comparison.
            <div className="text-center py-4">
              <p className="text-sm text-gray-500">No directly comparable items were found for this invoice.</p>
            </div>
          )}
        </div>
      </div>
      {/* --- FIX END --- */}

    </motion.div>
  );
};