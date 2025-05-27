'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, animate } from 'framer-motion'; // Added animate
import { FileText, DollarSign, ShoppingBag, Gift, MoreHorizontal } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface StatsSectionProps {
  totalInvoices: number;
  totalGroceryItems: number;
  // Removed userId as it's fetched internally now
  // Removed monthlySavings as it was 'TBD' and not really used as a dynamic prop
}

// Animated Number Component
function AnimatedNumber({ targetValue, isCurrency = false, isPoints = false }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (typeof targetValue === 'number') {
      const controls = animate(0, targetValue, {
        duration: 1.5,
        ease: "easeOut",
        onUpdate(value) {
          if (ref.current) {
            ref.current.textContent = isCurrency 
              ? `$${value.toFixed(2)}` 
              : Math.round(value).toString() + (isPoints ? " pts" : "");
          }
        }
      });
      return () => controls.stop();
    } else if (ref.current) { // For non-numeric initial values or errors
        ref.current.textContent = String(targetValue);
    }
  }, [targetValue, isCurrency, isPoints]);

  // Render initial value or placeholder before animation starts if needed
  return <span ref={ref}>{typeof targetValue === 'number' ? (isCurrency ? '$0.00' : '0') : String(targetValue)}</span>;
}


export default function StatsSection({
  totalInvoices,
  totalGroceryItems,
}: StatsSectionProps) {
  const [rewardPoints, setRewardPoints] = useState<number | string | null>(null); // Allow string for '…' or '!'
  const [loadingPoints, setLoadingPoints] = useState<boolean>(true);
  const [errorPoints, setErrorPoints] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Get user ID from Supabase session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
    });
  }, []);

  // Fetch user's reward points when userId is available
  useEffect(() => {
    if (!userId) {
      // If no user ID yet, but we want to show loading for points specifically
      if (!rewardPoints && !errorPoints) setLoadingPoints(true);
      return;
    }
    
    setLoadingPoints(true);
    setErrorPoints(null); // Reset error before new fetch
    setRewardPoints('…'); // Initial loading indicator for points value

    fetch(`${API_URL}/points/get?user_id=${encodeURIComponent(userId)}`)
      .then(async res => {
        if (!res.ok) {
          const jsonError = await res.json().catch(() => ({ error: 'Failed to parse error response' }));
          throw new Error(jsonError.error || `HTTP error ${res.status}`);
        }
        return res.json();
      })
      .then(data => {
        setRewardPoints(data.points as number); // Assuming points is a number
      })
      .catch(err => {
        console.error('Error fetching points:', err);
        setErrorPoints(err.message);
        setRewardPoints('!'); // Error indicator
      })
      .finally(() => {
        setLoadingPoints(false);
      });
  }, [userId]);


  const stats = [
    {
      label: 'Total Invoices',
      value: totalInvoices, // Should be a number
      icon: <FileText size={20} className="text-white/90" />, // Slightly larger, ensure color contrast
      color: 'from-sky-500 to-cyan-400', // Original: from-blue-500
      textColor: 'text-sky-700 dark:text-sky-300',
    },
    {
      label: 'Monthly Savings',
      value: 'N/A', // Explicitly N/A or fetch actual data; AnimatedNumber handles string
      icon: <DollarSign size={20} className="text-white/90" />,
      color: 'from-emerald-500 to-green-400', // Original: from-green-500
      textColor: 'text-emerald-700 dark:text-emerald-300',
      isCurrency: true,
    },
    {
      label: 'Grocery Items',
      value: totalGroceryItems, // Should be a number
      icon: <ShoppingBag size={20} className="text-white/90" />,
      color: 'from-amber-500 to-yellow-400',
      textColor: 'text-amber-700 dark:text-amber-300',
    },
    {
      label: 'Reward Points',
      value: loadingPoints ? '…' : errorPoints ? '!' : (rewardPoints ?? '—'),
      icon: <Gift size={20} className="text-white/90" />,
      color: 'from-rose-500 to-pink-400',
      textColor: 'text-rose-700 dark:text-rose-300',
      isPoints: true, // Custom flag for AnimatedNumber if needed for " pts" suffix
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8"> {/* Increased gap slightly */}
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: index * 0.15, type: "spring", stiffness: 100, damping: 15 }}
          className="rounded-xl p-4 bg-gradient-to-br from-blue-100 to-emerald-200" // More subtle background
        >
          {/* Optional: Subtle background pattern or gradient overlay */}
          <div className={`absolute -top-1/4 -right-1/4 w-32 h-32 rounded-full opacity-20 dark:opacity-10 ${stat.color.split(' ')[0].replace('from-','bg-')}-500 blur-2xl`}></div>

          <div className="flex items-center justify-between mb-3">
            <motion.div 
              className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-md`}
              whileHover={{ scale: 1.15, rotate: -10, boxShadow: "0px 5px 15px rgba(0,0,0,0.2)"}} // Icon interaction
            >
              {stat.icon}
            </motion.div>
            <motion.div 
              whileHover={{ rotate: [0, 15, -10, 0], scale: 1.2 }} 
              className="text-gray-400 dark:text-gray-500 cursor-pointer hover:text-emerald-500"
            >
              <MoreHorizontal size={18} />
            </motion.div>
          </div>
          <p className={`text-sm mb-1 ${stat.textColor || 'text-gray-600 dark:text-gray-400'}`}>{stat.label}</p>
          <p className={`text-3xl font-bold ${stat.textColor || 'text-gray-900 dark:text-white'}`}>
            <AnimatedNumber 
                targetValue={stat.value as number} // Cast, ensure value is appropriate
                isCurrency={stat.isCurrency} 
                isPoints={stat.isPoints}
            />
          </p>
        </motion.div>
      ))}
    </div>
  );
}