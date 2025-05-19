'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface ActionPromptProps {
  title: string;
  message: React.ReactNode;
  actionLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  gradientClass?: string;
}

export default function ActionPrompt({
  title,
  message,
  actionLabel = 'Continue',
  onConfirm,
  onCancel,
  gradientClass = 'bg-gradient-to-br from-emerald-400 to-blue-500',
}: ActionPromptProps) {
  return (
    <AnimatePresence>
      <motion.div
        key="action-prompt"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center"
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/50"
          onClick={onCancel}
        />

        {/* Modal */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={`relative rounded-2xl p-6 shadow-xl ${gradientClass} text-white max-w-md w-full mx-4`}
        >
          {/* Close button */}
          {onCancel && (
            <button
              onClick={onCancel}
              className="absolute top-4 right-4 text-white"
            >
              <X size={20} />
            </button>
          )}

          <h3 className="text-2xl font-bold mb-4">{title}</h3>
          <div className="mb-6 text-base">{message}</div>
          <button
            onClick={onConfirm}
            className="bg-white text-gray-900 font-medium px-5 py-2 rounded-lg"
          >
            {actionLabel}
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
