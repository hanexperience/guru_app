import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, PieChart, TrendingUp } from 'lucide-react';

const SavingsCalculator = () => {
  const [monthlyGroceries, setMonthlyGroceries] = useState(500);
  const [wastePercentage, setWastePercentage] = useState(20);
  
  // Calculate savings
  const monthlySavings = monthlyGroceries * (wastePercentage / 100);
  const yearlySavings = monthlySavings * 12;
  
return (
    <motion.div 
        className="bg-white/90 backdrop-blur-md rounded-xl p-6 shadow-lg border border-gray-100 w-full max-w-2xl"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
    >
        <h3 className="text-2xl font-bold mb-4 text-teal-600">Calculate Your Savings</h3>
        <p className="mb-6 text-teal-700">
            The average household wastes 312kg of food annually.<br />
            See how much you could save by reducing food waste and shopping smarter
        </p>
        
        <div className="space-y-6">
            {/* Monthly Groceries Slider */}
            <div>
                <div className="flex justify-between items-center mb-2">
                    <label className="text-teal-700 font-medium flex items-center">
                        <DollarSign size={18} className="mr-1 text-teal-500" />
                        Monthly Grocery Spend
                    </label>
                    <span className="text-teal-500 font-bold">${monthlyGroceries}</span>
                </div>
                <input
                    type="range"
                    min="100"
                    max="1500"
                    step="50"
                    value={monthlyGroceries}
                    onChange={(e) => setMonthlyGroceries(parseInt(e.target.value))}
                    className="w-full accent-teal-500"
                />
                <div className="flex justify-between text-xs text-teal-600 mt-1">
                    <span>$100</span>
                    <span>$1500</span>
                </div>
            </div>
            
            {/* Waste Percentage Slider */}
            <div>
                <div className="flex justify-between items-center mb-2">
                    <label className="text-teal-700 font-medium flex items-center">
                        <PieChart size={18} className="mr-1 text-teal-500" />
                        Current Waste Percentage
                    </label>
                    <span className="text-teal-500 font-bold">{wastePercentage}%</span>
                </div>
                <input
                    type="range"
                    min="5"
                    max="40"
                    step="1"
                    value={wastePercentage}
                    onChange={(e) => setWastePercentage(parseInt(e.target.value))}
                    className="w-full accent-teal-500"
                />
                <div className="flex justify-between text-xs text-teal-600 mt-1">
                    <span>5%</span>
                    <span>40%</span>
                </div>
            </div>
        </div>
        
        {/* Results */}
        <motion.div 
            className="mt-8 bg-gradient-to-r from-teal-50 to-green-50 p-4 rounded-lg border border-teal-100"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            key={`${monthlyGroceries}-${wastePercentage}`} // Force re-animation on change
        >
            <div className="flex items-center mb-2">
                <TrendingUp size={20} className="mr-2 text-teal-500" />
                <h4 className="text-lg font-semibold text-teal-700">Your Potential Savings</h4>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="text-center">
                    <p className="text-teal-600 font-medium">Monthly</p>
                    <p className="text-3xl font-bold text-teal-500">${monthlySavings.toFixed(0)}</p>
                </div>
                <div className="text-center">
                    <p className="text-teal-600 font-medium">Yearly</p>
                    <p className="text-3xl font-bold text-teal-500">${yearlySavings.toFixed(0)}</p>
                </div>
            </div>
            <p className="mt-4 text-sm text-teal-600 text-center">
                That's enough for {Math.floor(yearlySavings / 120)} restaurant meals per year!
            </p>
        </motion.div>
        
        <div className="mt-6 text-center">
            <motion.a
                href="/welcome"
                className="px-6 py-3 rounded-full text-white font-bold shadow-md transition-all duration-300"
                style={{ background: "linear-gradient(to right, #00ff9f, #3effb6)" }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
            >
                Start Saving Today
            </motion.a>
        </div>
    </motion.div>
);
};

export default SavingsCalculator;