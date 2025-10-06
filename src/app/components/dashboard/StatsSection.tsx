'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, animate } from 'framer-motion';
import { FileText, DollarSign, ShoppingBag, Gift, MoreHorizontal } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { API_URL } from '@/lib/config';
import { useCart } from '@/contexts/CartContext'; // NEW

interface StatsSectionProps {
  totalInvoices: number;
  totalGroceryItems: number;
}

export interface SidebarStats {
  totalLifetimeSavings: number; // NEW
}

function AnimatedNumber({ targetValue, isCurrency = false, isPoints = false }) {
  const ref = useRef<HTMLSpanElement>(null);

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
    } else if (ref.current) {
        ref.current.textContent = String(targetValue);
    }
  }, [targetValue, isCurrency, isPoints]);

  return <span ref={ref}>{typeof targetValue === 'number' ? (isCurrency ? '$0.00' : '0') : String(targetValue)}</span>;
}


export default function StatsSection({
  totalInvoices,
  totalGroceryItems,
}: StatsSectionProps) {
  const [rewardPoints, setRewardPoints] = useState<number | string | null>(null);
  const [loadingPoints, setLoadingPoints] = useState<boolean>(true);
  const [errorPoints, setErrorPoints] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const { totalLifetimeSavings } = useCart();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
    });
  }, []);

  useEffect(() => {
    if (!userId) {
      if (!rewardPoints && !errorPoints) setLoadingPoints(true);
      return;
    }

    const fetchPoints = async () => {
      setLoadingPoints(true);
      setErrorPoints(null);
      setRewardPoints('…');

      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
          throw new Error("User session not found. Cannot fetch points.");
        }

        const response = await fetch(
          `https://buzwriwmcanlaqjtdqzi.supabase.co/functions/v1/points/get`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
            },
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          throw new Error(errorData?.error || `HTTP error ${response.status}`);
        }

        const data = await response.json();
        setRewardPoints(data.points as number);

      } catch (err: any) {
        console.error('Error fetching points:', err);
        setErrorPoints(err.message);
        setRewardPoints('!');
      } finally {
        setLoadingPoints(false);
      }
    };

    fetchPoints();
  }, [userId]);

  const stats = [
    {
      label: 'Total Invoices',
      value: totalInvoices,
      icon: <FileText size={16} className="text-white/90" />, // smaller icon
      color: 'from-sky-500 to-cyan-400',
      textColor: 'text-white',
    },
    {
      label: 'Estimated Savings',
      value: totalLifetimeSavings,
      icon: <DollarSign size={16} className="text-white/90" />, // smaller icon
      color: 'from-emerald-500 to-green-400',
      textColor: 'text-white',
      isCurrency: true,
    },
    {
      label: 'Grocery Items',
      value: totalGroceryItems,
      icon: <ShoppingBag size={16} className="text-white/90" />, // smaller icon
      color: 'from-amber-500 to-yellow-400',
      textColor: 'text-white',
    },
  //  {
  //    label: 'Reward Points',
  //    value: loadingPoints ? '…' : errorPoints ? '!' : (rewardPoints ?? '—'),
  //    icon: <Gift size={16} className="text-white/90" />, // smaller icon
  //    color: 'from-rose-500 to-pink-400',
  //    textColor: 'text-white',
  //    isPoints: true,
  //  },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6"> {/* smaller gap and margin */}
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: index * 0.12, type: "spring", stiffness: 100, damping: 15 }}
          className={`relative rounded-lg p-2.5 overflow-hidden shadow-md transition-all duration-300
            ${
              stat.label === 'Total Invoices' && 'bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/50 dark:to-blue-800/50'
            }
            ${
              stat.label === 'Monthly Savings' && 'bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/50 dark:to-emerald-800/50'
            }
            ${
              stat.label === 'Grocery Items' && 'bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/50 dark:to-amber-800/50'
            }
            ${
              stat.label === 'Reward Points' && 'bg-gradient-to-br from-rose-50 to-rose-100 dark:from-rose-900/50 dark:to-rose-800/50'
            }
          `}
        >
          <motion.div
            className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-50 group-hover:opacity-20 transition-opacity duration-300`}
          />

          <div className="flex items-center justify-between mb-2 relative z-10">
            <motion.div 
              className={`w-7 h-7 rounded-full bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-md`} // smaller circle
              whileHover={{ scale: 1.12, rotate: -8, boxShadow: "0px 3px 10px rgba(0,0,0,0.15)"}}
            >
              {stat.icon}
            </motion.div>
            <motion.div 
              whileHover={{ rotate: [0, 15, -10, 0], scale: 1.1 }} 
              className="text-gray-400 dark:text-gray-500 cursor-pointer hover:text-emerald-500"
            >
              <MoreHorizontal size={14} /> {/* smaller icon */}
            </motion.div>
          </div>
          <p className={`text-xs mb-0.5 ${stat.textColor || 'text-gray-600 dark:text-gray-400'} relative z-10`}>{stat.label}</p> {/* smaller text */}
          <p className={`text-xl font-bold ${stat.textColor || 'text-gray-900 dark:text-white'} relative z-10`}>
            <AnimatedNumber 
                targetValue={stat.value as number}
                isCurrency={stat.isCurrency} 
                isPoints={stat.isPoints}
            />
          </p>
        </motion.div>
      ))}
    </div>
  );
}
