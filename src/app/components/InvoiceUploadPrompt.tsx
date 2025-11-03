'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
// --- 1. IMPORTED PlayCircle ---
import { UploadCloud, ArrowRight, ShieldCheck, PlayCircle } from 'lucide-react'; 
import Image from 'next/image';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import ActionPrompt from './invoices/ActionPrompt'; 
import AnimatedLogo from '@/components/AnimatedLogo'; 
// --- 2. IMPORTED THE VIDEO MODAL ---
import VideoTutorialModal from '../components/VideoTutorialModal'; // Adjust this path if needed

interface InvoiceUploadPromptProps {
  theme?: 'light' | 'dark';
  extensionInstalled: boolean;
  onStartWoolworthsSync: () => void;
  onStartColesSync: () => void;
}

export const InvoiceUploadPrompt: React.FC<InvoiceUploadPromptProps> = ({ 
  theme = 'light',
  extensionInstalled,
  onStartWoolworthsSync,
  onStartColesSync
}) => {
  const router = useRouter();
  const isDark = theme === 'dark';
  const isMobileApp = useIsMobileApp(); 
  const [promptConfig, setPromptConfig] = useState<{
    title: string;
    message: React.ReactNode;
    actionLabel?: string;
    gradientClass?: string;
    onConfirm: () => void;
  } | null>(null);

  // --- 3. ADDED STATE FOR THE TUTORIAL MODAL ---
  const [tutorialModal, setTutorialModal] = useState({
    isOpen: false,
    title: '',
    videoSrc: ''
  });

const openTutorial = () => {
    setTutorialModal({
      isOpen: true,
      title: 'How to Sync Your Invoices (2 Mins)',      
      videoSrc: 'https://www.youtube.com/embed/s0fiucI9URY' 
    });
  };

  const closeTutorial = () => {
    setTutorialModal({ isOpen: false, title: '', videoSrc: '' });
  };


  if (!extensionInstalled) {
    // ... (This section for non-extension users is unchanged)
    if (isMobileApp) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className={`text-center max-w-lg mx-auto my-16 p-8 rounded-2xl shadow-xl border ${
            isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}
        >
          <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6 ${
            isDark ? 'bg-red-900/50' : 'bg-red-100'
          }`}>
            <UploadCloud className="w-8 h-8 text-red-500" />
          </div>
          <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-800'}`}>
            Sync Your Invoices on Desktop
          </h3>
          <p className={`mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            To begin predictions immediately, sign into your account on a desktop. From there, you can sync your past store invoices directly from Woolworths or Coles, it takes about 2 mins.<br />
            Otherwise start fresh and we will start from your first shop with us.
          </p>
        </motion.div>
      );
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className={`text-center max-w-lg mx-auto my-16 p-8 rounded-2xl shadow-xl border ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}
      >
        <div className={`mx-auto w-24 h-24 flex items-center justify-center mb-4 text-orange-500`}>
          <AnimatedLogo className="w-full h-full" />
        </div>
       <h3 className="text-2xl font-bold mb-2">
          Unlock Automatic Insights
        </h3>
        <p className={`mb-6 text-base ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          To sync your shopping history securely, please add our free and safe browser extension.
        </p>
        
        <div className="text-left space-y-4 my-8">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-red-500 text-white font-bold rounded-full">1</div>
            <div>
              <h4 className="font-semibold">Go to the Official Chrome Store</h4>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>You'll be directed to our official, verified extension page.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-red-500 text-white font-bold rounded-full">2</div>
            <div>
              <h4 className="font-semibold">Click 'Add to Chrome'</h4>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Just look for the blue button at the top right of the page.</p>
            </div>
          </div>
        </div>
        
        <motion.a
          href="https://chrome.google.com/webstore/detail/memhohcbdglbiihnajdhokkpaimcpkob"
          target="_blank"
          rel="noopener noreferrer"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="inline-flex items-center justify-center gap-3 w-full px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all"
        >
          Take Me to the Chrome Store
          <ArrowRight className="w-5 h-5" />
        </motion.a>

        <div className="flex items-center justify-center gap-2 mt-6 text-xs text-gray-500">
            <ShieldCheck size={14} />
            <span>Verified and approved by Google</span>
        </div>
      </motion.div>
    );
  }

  // --- 4. THIS IS THE MODIFIED SECTION ---
  return (
    <>
      {promptConfig && (
        <ActionPrompt
          title={promptConfig.title}
          message={promptConfig.message}
          actionLabel={promptConfig.actionLabel}
          gradientClass={promptConfig.gradientClass}
          onConfirm={promptConfig.onConfirm}
          onCancel={() => setPromptConfig(null)}
        />
      )}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className={`text-center max-w-lg mx-auto my-16 p-8 rounded-2xl shadow-xl border ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}
      >
        <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6 ${
          isDark ? 'bg-red-900/50' : 'bg-red-100'
        }`}>
          <UploadCloud className="w-8 h-8 text-red-500" />
        </div>
        <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-800'}`}>
          Sync Your Purchase History
        </h3>
        {/* --- EMPHASIS TEXT --- */}
        <p className={`mb-4 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
          Connect your accounts to get the freshest predictions and insights.
        </p>
        <p className={`mb-8 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          It's a safe, **one-time sync that takes about 2 minutes.** We'll grab your last 5 invoices to get started.
        </p>

        {/* --- BUTTON CONTAINER --- */}
        <div className="w-full max-w-sm mx-auto space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <motion.button
                onClick={onStartWoolworthsSync}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-red-500 to-orange-500 rounded-lg shadow-md hover:shadow-lg transition-colors transform"
            >
                <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />
                <span>Sync Woolworths</span>
            </motion.button>
            <motion.button
                onClick={onStartColesSync}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-red-500 to-orange-500 rounded-lg shadow-md hover:shadow-lg transition-colors transform"
            >
                <Image src={ColesLogo} alt="Coles" width={16} height={16} />
                <span>Sync Coles</span>
            </motion.button>
          </div>
          
          {/* --- NEW TUTORIAL BUTTON --- */}
          <motion.button
            onClick={openTutorial}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`flex w-full items-center justify-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all transform ${
              isDark 
              ? 'bg-gray-700 hover:bg-gray-600 text-white' 
              : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            <PlayCircle size={16} />
            <span>Watch 1-min Tutorial</span>
          </motion.button>
        </div>

      </motion.div>

      {/* --- 5. RENDER THE MODAL --- */}
      <VideoTutorialModal
        isOpen={tutorialModal.isOpen}
        onClose={closeTutorial}
        title={tutorialModal.title}
        videoSrc={tutorialModal.videoSrc}
        theme={theme}
      />
    </>
  );
};