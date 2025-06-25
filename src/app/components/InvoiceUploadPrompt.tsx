// app/components/InvoiceUploadPrompt.tsx
'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { UploadCloud, ArrowRight } from 'lucide-react';

interface InvoiceUploadPromptProps {
  theme?: 'light' | 'dark';
}

export const InvoiceUploadPrompt: React.FC<InvoiceUploadPromptProps> = ({ theme = 'light' }) => {
  const router = useRouter();
  const isDark = theme === 'dark';

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`text-center max-w-lg mx-auto my-16 p-8 rounded-2xl shadow-xl border ${
        isDark 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}
    >
      <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6 ${
        isDark ? 'bg-emerald-900/50' : 'bg-emerald-100'
      }`}>
        <UploadCloud className="w-8 h-8 text-emerald-500" />
      </div>
      <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-800'}`}>
        Unlock Your Smart List
      </h3>
      <p className={`mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
        To get personalized predictions and insights, you need to upload your past shopping invoices. Our AI uses them to learn your habits and help you save.
      </p>
      <motion.button
        onClick={() => router.push('/invoices')} // Assumes you have an /invoices page
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 text-white font-semibold rounded-lg shadow-md hover:bg-emerald-600 transition-all"
      >
        Upload Invoices Now
        <ArrowRight className="w-5 h-5" />
      </motion.button>
    </motion.div>
  );
};
