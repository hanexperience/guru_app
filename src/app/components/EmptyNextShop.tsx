"use client";

import React, { useEffect, useState } from "react";
import { Chrome, Upload, CheckCircle, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface EmptyNextShopProps {
  extensionInstalled: boolean;
}

export default function EmptyNextShop({ extensionInstalled }: EmptyNextShopProps) {
  // Debug flags for testing
  const debugExtensionInstalled = true; // flip to true for testing
  const debugInvoicesUploaded = true;   // flip to true for testing

  // Effective states
  const effectiveExtensionInstalled = debugExtensionInstalled ? true : extensionInstalled;
  const effectiveInvoicesUploaded = debugInvoicesUploaded ? true : false;

  // Popup states
  const [showCongratsExtension, setShowCongratsExtension] = useState(false);
  const [showCongratsInvoices, setShowCongratsInvoices] = useState(false);
  const [showReadyMessage, setShowReadyMessage] = useState(false);
  const [backgroundPulse, setBackgroundPulse] = useState(false);

  useEffect(() => {
    if (effectiveExtensionInstalled) {
      setTimeout(() => {
        setShowCongratsExtension(true);
        playSuccessSound();
        setTimeout(() => setShowCongratsExtension(false), 4000); // auto-hide after 4s
      }, 1000);
    }
  }, [effectiveExtensionInstalled]);
  
  useEffect(() => {
    if (effectiveInvoicesUploaded) {
      setTimeout(() => {
        setShowCongratsInvoices(true);
        playSuccessSound();
        setTimeout(() => setShowCongratsInvoices(false), 4000); // auto-hide after 4s
      }, 1000);
    }
  }, [effectiveInvoicesUploaded]);
  

  useEffect(() => {
    if (effectiveExtensionInstalled && effectiveInvoicesUploaded) {
      setTimeout(() => {
        setShowReadyMessage(true);
        setBackgroundPulse(true);
        playSuccessSound();
        setTimeout(() => {
          setBackgroundPulse(false);
          setShowReadyMessage(false); // hide after ~6 seconds
        }, 6000);
      }, 1500);
    }
  }, [effectiveExtensionInstalled, effectiveInvoicesUploaded]);

  const playSuccessSound = () => {
    const audio = new Audio("/sounds/level-up.mp3");
    audio.volume = 0.5; // nice and soft
    audio.play();
  };

  return (
    <motion.div
      className={`min-h-[80vh] flex flex-col justify-center items-center bg-gradient-to-tr from-green-50 to-white py-16 px-6 relative`}
      animate={backgroundPulse ? { backgroundColor: "#bbf7d0" } : { backgroundColor: "#f0fdf4" }}
      transition={{ duration: 1.5 }}
    >
      {/* Congrats Popups */}
      <AnimatePresence>
        {showCongratsExtension && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-10 bg-white shadow-lg rounded-full px-6 py-3 flex items-center gap-3 text-green-600 font-semibold"
          >
            <Sparkles size={24} />
            +50 Points (Extension Installed)
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCongratsInvoices && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-24 bg-white shadow-lg rounded-full px-6 py-3 flex items-center gap-3 text-green-600 font-semibold"
          >
            <Sparkles size={24} />
            +50 Points (Invoices Synced)
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showReadyMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-40 bg-green-100 shadow-md rounded-xl px-8 py-5 text-center text-green-800 font-semibold max-w-md mx-auto"
          >
            🚀 You're ready to start!<br />
            Use our prediction model, or shop directly at Woolworths or Coles!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="max-w-3xl w-full text-center">

        {/* Headline */}
        <h1 className="text-4xl md:text-5xl font-bold mb-6 text-gray-800 leading-tight">
          Start your journey in <span className="text-green-600">two easy steps</span>
        </h1>

        <p className="text-gray-600 text-lg mb-10">
          Get the best grocery predictions and smarter shopping in minutes.
        </p>

        {/* Step 1: Install Extension */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-md p-6 mb-8 flex items-center justify-between gap-6"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-full">
              <Chrome className="text-green-600" size={28} />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-semibold text-gray-800 mb-1">
                1. Install the Extension
              </h3>
              <p className="text-gray-600 text-sm">
                Seamlessly connect your shopping experience to Smart Groceries.
              </p>
            </div>
          </div>

          {!effectiveExtensionInstalled ? (
            <a
              href="https://your-extension-link.com"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-semibold shadow transition"
            >
              Install
            </a>
          ) : (
            <div className="flex items-center gap-2 text-green-600 font-semibold">
              <CheckCircle size={20} />
              Installed
            </div>
          )}
        </motion.div>

        {/* Step 2: Upload Invoices */}
        {effectiveExtensionInstalled && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow-md p-6 flex items-center justify-between gap-6"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-full">
                <Upload className="text-green-600" size={28} />
              </div>
              <div className="text-left">
                <h3 className="text-xl font-semibold text-gray-800 mb-1">
                  2. Sync Your Past Invoices
                </h3>
                <p className="text-gray-600 text-sm">
                  Upload invoices to predict your next perfect shop.
                </p>
              </div>
            </div>

            {effectiveInvoicesUploaded ? (
              <div className="flex items-center gap-2 text-green-600 font-semibold">
                <CheckCircle size={20} />
                Synced
              </div>
            ) : (
              <a
                href="/upload" // <-- your upload page
                className="px-5 py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-semibold shadow transition"
              >
                Upload
              </a>
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
