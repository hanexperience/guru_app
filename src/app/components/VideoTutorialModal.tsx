// app/components/VideoTutorialModal.tsx
"use client";
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface VideoTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  videoSrc: string;
  theme: string;
}

const VideoTutorialModal: React.FC<VideoTutorialModalProps> = ({
  isOpen,
  onClose,
  title,
  videoSrc,
  theme
}) => {
  const isDark = theme === 'dark';

  // Append the autoplay and mute parameters to the video source URL
  const videoSrcNoAutoplay = videoSrc;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[999] p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className={`relative w-full max-w-3xl rounded-2xl shadow-2xl border ${
              isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className={`flex items-center justify-between p-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
              <button
                onClick={onClose}
                className={`p-2 rounded-full transition-colors ${
                  isDark
                    ? 'text-gray-400 hover:bg-gray-700 hover:text-white'
                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
                }`}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Video Player */}
            <div className="p-4">
              <div className="w-full aspect-video overflow-hidden rounded-xl bg-black">
                <iframe
                  // --- THIS IS THE FIX ---
                 src={videoSrcNoAutoplay}
                  title={title}
                  frameBorder="0"
                  // Add this comment to ignore the TypeScript error on the next line
                  // @ts-ignore 
                  playsInline
                  referrerPolicy="origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; autoplay"
                  allowFullScreen
                  className="w-full h-full"
                ></iframe>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default VideoTutorialModal;