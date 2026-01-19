"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Lock } from 'lucide-react';
import Link from 'next/link';

interface AuthWallModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  triggerSource?: string; // e.g. "analyze", "history", "sync"
}

export const AuthWallModal = ({ isOpen, onClose, title = "Unlock Smart Features", triggerSource }: AuthWallModalProps) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
            onClick={onClose}
        />
        
        {/* Modal */}
        <motion.div 
            initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
            className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
        >
          {/* Header Image/Color */}
          <div className="bg-gradient-to-r from-orange-400 to-red-500 h-32 flex items-center justify-center relative">
             <div className="bg-white/20 p-4 rounded-full backdrop-blur-md shadow-inner">
                <Lock className="text-white w-8 h-8" />
             </div>
             {/* Close Button */}
             <button 
                onClick={onClose} 
                className="absolute top-4 right-4 p-2 bg-black/10 hover:bg-black/20 rounded-full text-white/80 hover:text-white transition-colors"
             >
                <X size={20} />
             </button>
          </div>

          <div className="p-8 text-center">
            <h2 className="text-2xl font-bold mb-3 dark:text-white">{title}</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6 text-sm leading-relaxed">
              You've started a great cart! Create a free account to sync it to Woolworths & Coles, save your price history, and get AI predictions.
            </p>

            <ul className="text-left space-y-3 mb-8 bg-gray-50 dark:bg-gray-700/50 p-5 rounded-xl border border-gray-100 dark:border-gray-600">
                <li className="flex gap-3 text-sm text-gray-700 dark:text-gray-200">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" /> 
                    <span>Save items to your history</span>
                </li>
                <li className="flex gap-3 text-sm text-gray-700 dark:text-gray-200">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" /> 
                    <span>Export cart to Woolworths/Coles</span>
                </li>
                <li className="flex gap-3 text-sm text-gray-700 dark:text-gray-200">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" /> 
                    <span>Get AI Price Predictions</span>
                </li>
            </ul>

            <div className="space-y-3">
              {/* 🟢 ADDED onClick={onClose} HERE */}
              <Link 
                href={`/auth/signup?ref=${triggerSource || 'auth_wall'}`} 
                className="block w-full"
                onClick={onClose} 
              >
                  <button className="w-full py-3.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-green-500/30 transition-all transform hover:scale-[1.02]">
                      Create Free Account
                  </button>
              </Link>
              
              {/* 🟢 ADDED onClick={onClose} HERE */}
              <Link 
                href={`/auth/login?ref=${triggerSource || 'auth_wall'}`} 
                className="block w-full"
                onClick={onClose}
              >
                  <button className="w-full py-3.5 bg-white border-2 border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl font-bold text-lg transition-all">
                      Log In
                  </button>
              </Link>
            </div>
             <p className="mt-4 text-xs text-gray-400">No credit card required.</p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};