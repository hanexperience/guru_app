"use client";
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, ShieldCheck, ShoppingBasket } from 'lucide-react';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';

export const SignupValuePreview = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    async function getSampleItem() {
      // Fetch a real high-increase item from Pantry or Fruit/Veg
      const { data: gouge } = await supabase.rpc('get_daily_gouge');
      if (gouge) setData(gouge);
    }
    getSampleItem();
  }, []);

  if (!data) return null;

  const savingPotential = data.currentPrice - data.previousLow;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 text-white"
    >
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck className="text-emerald-400" size={20} />
        <span className="text-xs font-bold uppercase tracking-wider">Smart Price Watch</span>
      </div>

      <div className="flex gap-4 items-center mb-6">
        <div className="relative w-20 h-20 bg-white rounded-xl p-2 shrink-0">
          <Image src={data.image_url} alt={data.name} fill className="object-contain p-1" />
        </div>
        <div>
          <h4 className="font-bold text-sm leading-tight mb-1">{data.name}</h4>
          <p className="text-white/60 text-xs">Typical Weekly Volatility</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white/5 rounded-xl p-3 border border-white/5">
          <p className="text-[10px] uppercase font-bold text-white/50">Fair Price</p>
          <p className="text-xl font-bold text-emerald-400">${data.previousLow.toFixed(2)}</p>
        </div>
        <div className="bg-red-500/10 rounded-xl p-3 border border-red-500/20">
          <p className="text-[10px] uppercase font-bold text-red-400">Current Peak</p>
          <p className="text-xl font-bold text-red-400">${data.currentPrice.toFixed(2)}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl p-3">
        <TrendingUp className="text-emerald-400 shrink-0" size={18} />
        <p className="text-xs leading-snug">
          Track historical lows and <strong>save up to ${savingPotential.toFixed(2)}</strong> on everyday items by shopping at the right time.
        </p>
      </div>
    </motion.div>
  );
};