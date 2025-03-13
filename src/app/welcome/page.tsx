"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function StepTwoWithLogin() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentMessage, setCurrentMessage] = useState(0);
  const [visible, setVisible] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [showEarlyAccessForm, setShowEarlyAccessForm] = useState(false);
  const [earlyAccessEmail, setEarlyAccessEmail] = useState("");
  const [earlyAccessMessage, setEarlyAccessMessage] = useState("");

  const messages = ["✨ WE GOT YOU", "✨ COVERED"];

  // Handle the text animation sequence
  useEffect(() => {
    let currentIndex = 0;
    let intervalId: NodeJS.Timeout;

    const startMessageCycle = () => {
      intervalId = setInterval(() => {
        setVisible(false);
        setTimeout(() => {
          if (currentIndex === messages.length - 1) {
            clearInterval(intervalId);
            setShowLogin(true);
          } else {
            currentIndex += 1;
            setCurrentMessage(currentIndex);
            setVisible(true);
          }
        }, 300);
      }, 3000);
    };

    const messageTimer = setTimeout(startMessageCycle, 1000);

    return () => {
      clearTimeout(messageTimer);
      clearInterval(intervalId);
    };
  }, []);

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center text-gray-900 overflow-hidden">
      {/* Background Gradient */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#e2fff4] to-[#baffe5]" />

      {/* Animated Pulsing Effect (Behind text) */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.8, 0.4], rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-32 h-32 bg-gradient-to-r from-[#00ff9f] to-[#3effb6] rounded-full blur-xl z-10"
      />

      {/* Animated Title (Dark Green Text for High Contrast) */}
      <AnimatePresence mode="wait">
        {!showLogin && visible && (
          <motion.div
            key={currentMessage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="relative z-20 text-center"
          >
            <motion.h2
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="text-4xl font-bold tracking-wider"
              style={{
                color: "#025f47", // Deep Emerald Green for High Contrast
              }}
            >
              {messages[currentMessage]}
            </motion.h2>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Login Form */}
      {showLogin && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-20 w-full max-w-md p-8 rounded-2xl bg-white/20 backdrop-blur-lg border border-[#3effb6]/30 text-center"
        >
          <h1 className="text-3xl font-bold text-[#00ff9f]">Private Invite Only</h1>
          <p className="mt-4 text-gray-800">Currently, we are only accepting private invites.</p>

          {/* Input Field */}
          <div className="relative mt-6">
            <input
              className="w-full p-3 rounded-lg bg-white/30 border border-[#3effb6]/30 text-gray-900 placeholder-gray-600 focus:outline-none focus:border-[#00ff9f] transition-all"
              placeholder="Enter Invite Code"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            />
          </div>

          {/* Login Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setMessage("Currently, we are only accepting private invites.")}
            className="mt-4 w-full bg-gradient-to-r from-[#00ff9f] to-[#3effb6] text-gray-900 font-semibold py-2 rounded-lg"
          >
            Login
          </motion.button>

          {/* Request Early Access */}
          <button className="mt-6 text-[#00ff9f] underline" onClick={() => setShowEarlyAccessForm(!showEarlyAccessForm)}>
            {showEarlyAccessForm ? "Cancel" : "Request Early Access"}
          </button>
        </motion.div>
      )}

      {/* Early Access Signup Form */}
      <AnimatePresence>
        {showEarlyAccessForm && (
          <motion.div className="relative z-20 w-full max-w-md mt-6 p-8 rounded-2xl bg-white/20 backdrop-blur-lg border border-[#3effb6]/30 text-center">
            <h2 className="text-2xl font-bold text-[#00ff9f]">Get Early Access</h2>
            <input className="w-full p-3 mt-4 bg-white/30 rounded-lg" placeholder="Enter your email" onChange={(e) => setEarlyAccessEmail(e.target.value)} />
            <button className="mt-4 bg-[#00ff9f] px-6 py-2 rounded-lg text-white" onClick={() => setEarlyAccessMessage("✅ Thank you! We’ll notify you when early access is available.")}>
              Submit
            </button>
            <p className="mt-4">{earlyAccessMessage}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
