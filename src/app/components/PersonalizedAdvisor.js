// components/PersonalizedAdvisor.js
import React from 'react';
import usePersonalizedAdvisor from '../hooks/usePersonalizedAdvisor';
import { motion } from 'framer-motion';
import { ShoppingCart } from 'lucide-react';

export default function PersonalizedAdvisor() {
  const { recommendations, loading, error } = usePersonalizedAdvisor();

  if (loading) return <div>Loading personalized recommendations...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }}
      className="p-4 bg-black/30 border border-white/10 rounded-xl backdrop-blur-md"
    >
      <h2 className="text-xl font-semibold flex items-center gap-2">
        <ShoppingCart size={20} /> Personalized Grocery Advisor
      </h2>
      <ul className="mt-4 space-y-3">
        {recommendations.map((rec, index) => (
          <motion.li 
            key={index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="p-3 bg-white/10 rounded-lg"
          >
            <p className="font-semibold">{rec.item_name} - <span className="text-green-400">${rec.price}</span></p>
            <p className="text-sm text-gray-400">{rec.reason}</p>
            <span className="text-xs text-blue-300">Available at {rec.store}</span>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}
