"use client";
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const mealTypes = ["Breakfast", "Lunch", "Dinner", "Snacks"];

export default function AddToPlanModal({ isOpen, onClose, post, onConfirm }) {
  const [dayIndex, setDayIndex] = useState(0);
  const [mealType, setMealType] = useState("Dinner");
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    setIsLoading(true);
    await onConfirm({ dayIndex, mealType });
    setIsLoading(false);
  };

  if (!post) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="bg-white rounded-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-lg text-gray-800">Add to Meal Plan</h2>
              <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
                <X size={20} />
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-4">Add "<b>{post.title}</b>" to your weekly plan.</p>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Day of the Week</label>
                <select value={dayIndex} onChange={(e) => setDayIndex(Number(e.target.value))} className="w-full mt-1 p-2 border border-gray-300 rounded-lg">
                  {days.map((day, index) => (
                    <option key={day} value={index}>{day}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Meal Type</label>
                <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="w-full mt-1 p-2 border border-gray-300 rounded-lg">
                  {mealTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium">Cancel</button>
              <button onClick={handleConfirm} disabled={isLoading} className="px-4 py-2 rounded-lg bg-blue-500 text-white font-medium disabled:bg-blue-300">
                {isLoading ? "Adding..." : "Add to Plan"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}