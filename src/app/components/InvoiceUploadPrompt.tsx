'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { UploadCloud, ArrowRight, Chrome } from 'lucide-react';
import Image from 'next/image';
import { useIsMobileApp } from "@/hooks/useIsMobileApp";
// Assuming you have these logos in your public folder
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";
import ActionPrompt from './invoices/ActionPrompt'; // Import the ActionPrompt component

interface InvoiceUploadPromptProps {
  theme?: 'light' | 'dark';
  extensionInstalled: boolean;
  // Add props for the sync functions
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
  // Add state to manage the action prompt
  const [promptConfig, setPromptConfig] = useState<{
    title: string;
    message: React.ReactNode;
    actionLabel?: string;
    gradientClass?: string;
    onConfirm: () => void;
  } | null>(null);


  // Create local handlers that show the prompt
  const handleWoolworthsClick = () => {
    setPromptConfig({
      title: 'Sync Woolworths History',
      message: "Please ensure you are logged into Woolworths in another browser tab before continuing.",
      gradientClass: 'bg-gradient-to-br from-green-400 to-emerald-600',
      onConfirm: () => {
        setPromptConfig(null);
        onStartWoolworthsSync();
      },
    });
  };

  const handleColesClick = () => {
    setPromptConfig({
      title: 'Sync Coles History',
      message: "This will open the extension to sync your Coles purchase history. Please ensure you are logged in.",
      gradientClass: 'bg-gradient-to-br from-red-400 to-pink-600',
      onConfirm: () => {
        setPromptConfig(null);
        onStartColesSync();
      },
    });
  };

  if (!extensionInstalled) {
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
            isDark ? 'bg-emerald-900/50' : 'bg-emerald-100'
          }`}>
            <UploadCloud className="w-8 h-8 text-emerald-500" />
          </div>
          <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-800'}`}>
            Sync Your Invoices on Desktop
          </h3>
          <p className={`mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            To use predictions, sign into your account on a desktop. From there, you can sync your past store invoices directly from Woolworths or Coles, it takes about 2 mins.
          </p>
        </motion.div>
      );
    }

    // This is the original message for DESKTOP users.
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
          isDark ? 'bg-blue-900/50' : 'bg-blue-100'
        }`}>
          <Chrome className="w-8 h-8 text-blue-500" />
        </div>
        <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-800'}`}>
          Install Our Browser Extension
        </h3>
        <p className={`mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
          To automatically sync your shopping history and unlock insights, you need our free browser extension.
        </p>
        <motion.a
          href="https://chrome.google.com/webstore/detail/memhohcbdglbiihnajdhokkpaimcpkob"
          target="_blank"
          rel="noopener noreferrer"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg shadow-md hover:bg-blue-600 transition-all"
        >
          Install for Chrome
          <ArrowRight className="w-5 h-5" />
        </motion.a>
      </motion.div>
    );
  }

  // If the extension IS installed, the component behaves as before.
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
          isDark ? 'bg-emerald-900/50' : 'bg-emerald-100'
        }`}>
          <UploadCloud className="w-8 h-8 text-emerald-500" />
        </div>
        <h3 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-800'}`}>
          Sync Your Purchase History
        </h3>
        <p className={`mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
          Connect to your shopping accounts to get the freshest predictions and insights for your smart list.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <motion.button
              onClick={handleWoolworthsClick}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors transform"
          >
              <Image src={WoolLogo} alt="Woolworths" width={16} height={16} />
              <span>Sync Woolworths</span>
          </motion.button>
          <motion.button
              onClick={handleColesClick}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors transform"
          >
              <Image src={ColesLogo} alt="Coles" width={16} height={16} />
              <span>Sync Coles</span>
          </motion.button>
        </div>
      </motion.div>
    </>
  );
};

