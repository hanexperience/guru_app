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

  const messages = [
    "📊 Analyzing your habits to make smarter shopping choices...",
    "🌱 Making shopping easier, healthier, and more efficient...",
    "✨ Your grocery shopping, but smarter, faster, and effortless...",
    "🎉 Turning every trip into a perfectly curated experience..."
  ];
// Handle the text animation sequence
useEffect(() => {
    let currentIndex = 0; // Track the current message index
    let intervalId: NodeJS.Timeout;
  
    // ✅ Function to change messages in sequence
    const startMessageCycle = () => {
      intervalId = setInterval(() => {
        setVisible(false); // Fade out message
        setTimeout(() => {
          if (currentIndex === messages.length - 1) {
            clearInterval(intervalId); // ✅ Stop cycling after the last message
            setShowLogin(true); // ✅ Trigger login screen
          } else {
            currentIndex += 1; // Move to the next message
            setCurrentMessage(currentIndex);
            setVisible(true); // Fade in new message
          }
        }, 300); // ✅ Delay before showing the next message
      }, 3000); // ✅ Keep each message visible for 6 seconds
    };
  
    // ✅ Start the cycle when the component mounts
    const messageTimer = setTimeout(startMessageCycle, 1000); // ✅ Initial delay before first message
  
    return () => {
      clearTimeout(messageTimer);
      clearInterval(intervalId);
    };
  }, []);
  
  // Check session on mount
  useEffect(() => {
    async function checkSession() {
      try {
        console.log("[DEBUG] Checking session...");
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] User Logged In:", data.user_id);
          setUserId(data.user_id);

          if (data.has_invoice) {
            router.push("/smart_groceries");
          }
        } else {
          console.warn("[WARNING] No active session, redirecting to login...");
        }
      } catch (error) {
        console.error("[ERROR] Checking Session:", error);
      }
    }

    checkSession();
  }, [router]);

  // Handle login
  const handleLogin = async () => {
    if (!userId.trim()) {
      setMessage("Username is required.");
      console.error("[ERROR] Username is required.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),
        credentials: "include",
      });

      if (!res.ok) {
        setMessage("Login failed. Please try again.");
        throw new Error("Login failed");
      }

      const data = await res.json();
      console.log("[DEBUG] Login Successful:", data);
      router.push("/dashboard");
    } catch (error) {
      setMessage("An error occurred. Please try again.");
      console.error("[ERROR] Login Failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center text-white overflow-hidden">
      {/* Animated background */}
      <div className="fixed inset-0 bg-black">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/30 to-teal-900/30 blur-3xl" />
      </div>

      {/* Central pulsing orb */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.4, 0.8, 0.4],
          rotate: 360,
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
          rotate: {
            duration: 8,
            ease: "linear",
          },
        }}
        className="absolute w-32 h-32 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-xl"
      />

      {/* Orbiting particles */}
      {[...Array(3)].map((_, i) => (
        <motion.div
          key={i}
          animate={{
            rotate: 360,
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            delay: i * 2,
            ease: "linear",
          }}
          style={{
            position: "absolute",
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            background: "white",
            filter: "blur(2px)",
            transformOrigin: "50% 100px",
          }}
        />
      ))}

      {/* Animated text */}
      <AnimatePresence mode="wait">
        {!showLogin && visible && (
          <motion.div
            key={currentMessage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="relative z-10 text-center"
          >
            <motion.h2
              animate={{
                opacity: [0.7, 1, 0.7],
              }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="text-3xl font-bold tracking-wider"
            >
              {messages[currentMessage]}
            </motion.h2>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Login form */}
      {showLogin && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 w-full max-w-md p-8 rounded-2xl overflow-hidden"
        >
          {/* Glassmorphic background */}
          <div className="absolute inset-0 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20" />

          {/* Content */}
          <div className="relative z-10">
            <motion.h1
              animate={{
                opacity: [0.7, 1, 0.7],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="text-4xl font-bold mb-8 text-center bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-orange-400"
            >
              Login
            </motion.h1>

            {/* Input with glow effect */}
            <div className="relative mb-6">
              <motion.div
                animate={{
                  opacity: [0.5, 0.8, 0.5],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 blur-xl"
              />
              <input
                className="relative w-full p-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-300 focus:outline-none focus:border-white/40 transition-all duration-300"
                placeholder="Enter User ID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              />
            </div>

            {/* Animated button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="relative w-full overflow-hidden group"
              onClick={handleLogin}
              disabled={isLoading}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg" />
              <motion.div
                animate={{
                  x: ["0%", "100%"],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"
              />
              <span className="relative block px-6 py-3 font-semibold text-white">
                {isLoading ? "Logging in..." : "Login"}
              </span>
            </motion.button>

            {/* Animated error message */}
            <AnimatePresence>
              {message && (
                <motion.p
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 text-center text-red-400 text-sm"
                >
                  {message}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </div>
  );
}