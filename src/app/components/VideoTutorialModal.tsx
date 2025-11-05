// app/components/VideoTutorialModal.tsx
"use client";
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, PlayCircle } from 'lucide-react'; // Added PlayCircle
import { Browser } from '@capacitor/browser';     // Import the browser plugin
import { Capacitor } from '@capacitor/core';   // Import Capacitor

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

  // --- Platform Check ---
  // We check if the native platform is 'ios'
  const isIos = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';

  // --- Browser/Android Logic ---
  // This is the original logic that worked for you
  const autoPlaySrc = `${videoSrc}?autoplay=1&mute=1`;

  // --- iOS Logic ---
  // This function will open the video in the native In-App Browser
  const openVideoInBrowser = async () => {
    await Browser.open({ url: videoSrc });
  };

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
            className={`relative w-full ${
              isIos ? 'max-w-lg' : 'max-w-3xl' // Smaller modal for iOS button
            } rounded-2xl shadow-2xl border ${
              isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header (unchanged) */}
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
            
            {/* --- CONDITIONAL BODY --- */}
            {isIos ? (
              // --- 1. iOS RENDER (Button) ---
              <div className="p-6 flex flex-col items-center justify-center">
                <p className={`text-center mb-6 text-lg ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  Tap below to watch the tutorial.
                </p>
                <button
                  onClick={openVideoInBrowser}
                  className="w-full max-w-xs flex items-center justify-center gap-3 px-6 py-4 bg-green-500 text-white rounded-xl shadow-lg font-bold text-lg hover:bg-green-600 transition-all"
                >
                  <PlayCircle size={24} />
                  Watch Tutorial
                </button>
              </div>
            ) : (
              // --- 2. ANDROID / WEB RENDER (Original iFrame) ---
              <div className="p-4">
                <div className="w-full aspect-video overflow-hidden rounded-xl bg-black">
                  <iframe
                    src={autoPlaySrc} // Back to using autoplay
                    title={title}
                    frameBorder="0"
                    // @ts-ignore
                    playsInline // This is needed for Android/Web
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  ></iframe>
                </div>
              </div>
            )}
            {/* --- END OF CONDITIONAL BODY --- */}

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default VideoTutorialModal;