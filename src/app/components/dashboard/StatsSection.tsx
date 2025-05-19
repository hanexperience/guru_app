'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, DollarSign, ShoppingBag, Gift, MoreHorizontal } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

// Base URL of your Flask API
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface StatsSectionProps {
  totalInvoices: number;
  totalGroceryItems: number;
}

export default function StatsSection({
  totalInvoices,
  totalGroceryItems,
}: StatsSectionProps) {
  const [rewardPoints, setRewardPoints] = useState<number | null>(null);
  const [loadingPoints, setLoadingPoints] = useState<boolean>(false);
  const [errorPoints, setErrorPoints] = useState<string | null>(null);

  // Placeholder for monthly savings until implemented
  const monthlySavings: string = 'TBD';

  // Get user ID from Supabase session
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
    });
  }, []);

  // Fetch user's reward points when userId is available
  useEffect(() => {
    if (!userId) return;
    console.log('Fetching points for user:', userId, 'from', API_URL);
    setLoadingPoints(true);
    fetch(`${API_URL}/points/get?user_id=${encodeURIComponent(userId)}`)
      .then(async res => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Failed to fetch points');
        }
        return json;
      })
      .then(data => {
        setRewardPoints(data.points);
        setErrorPoints(null);
      })
      .catch(err => {
        console.error('Error fetching points:', err);
        setErrorPoints(err.message);
        setRewardPoints(null);
      })
      .finally(() => {
        setLoadingPoints(false);
      });
  }, [userId]);

  // Stats configuration
  const stats = [
    {
      label: 'Total Invoices',
      value: totalInvoices,
      icon: <FileText size={18} />,
      color: 'from-blue-500 to-cyan-400',
    },
    {
      label: 'Monthly Savings',
      value: monthlySavings,
      icon: <DollarSign size={18} />,
      color: 'from-green-500 to-emerald-400',
    },
    {
      label: 'Grocery Items',
      value: totalGroceryItems,
      icon: <ShoppingBag size={18} />,
      color: 'from-amber-500 to-yellow-400',
    },
    {
      label: 'Reward Points',
      value: loadingPoints ? '…' : errorPoints ? '!' : (rewardPoints ?? '—'),
      icon: <Gift size={18} />,
      color: 'from-rose-500 to-pink-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="rounded-xl p-4 bg-gradient-to-br from-emerald-100 to-teal-100"
        >
          <div className="flex items-center justify-between mb-2">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
              {stat.icon}
            </div>
            <motion.div whileHover={{ rotate: 15 }} className="text-gray-400 cursor-pointer">
              <MoreHorizontal size={16} />
            </motion.div>
          </div>
          <p className="text-gray-600 text-sm">{stat.label}</p>
          <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
        </motion.div>
      ))}
    </div>
  );
}
