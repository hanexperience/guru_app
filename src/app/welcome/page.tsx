"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabaseClient"; // Import Supabase client

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function StepTwoWithLogin() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentMessage, setCurrentMessage] = useState(0);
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
        setTimeout(() => {
          if (currentIndex === messages.length - 1) {
            clearInterval(intervalId);
            setTimeout(() => setShowLogin(true), 500); // ✅ Delays login appearance after messages
          } else {
            currentIndex += 1;
            setCurrentMessage(currentIndex);
          }
        }, 300);
      }, 1500);
    };

    const messageTimer = setTimeout(startMessageCycle, 1000);

    return () => {
      clearTimeout(messageTimer);
      clearInterval(intervalId);
    };
  }, []);

  const handleEarlyAccessSignup = async () => {
    if (!earlyAccessEmail.trim()) {
      setEarlyAccessMessage("⚠️ Please enter a valid email address.");
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from("early_access_requests") // Ensure this table name is correct
        .insert([{ email: earlyAccessEmail.trim() }]);

      if (error) {
        console.error("Supabase Error:", error);
        throw error;
      }

      setEarlyAccessMessage("✅ Thank you! We’ll notify you when early access is available.");
    } catch (error) {
      console.error("Error submitting email:", error);
      setEarlyAccessMessage("⚠️ Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };
  const handleLogin = async () => {
    if (!userId.trim()) {
      setMessage("⚠️ Username is required.");
      console.error("[ERROR] Username is required.");
      return;
    }
  
    setIsLoading(true);
    setMessage(""); // ✅ Clear any previous messages before starting login
  
    try {
      console.log("[DEBUG] Checking if user exists in Supabase...");
  
      // 🔹 Step 1: Check if the username exists in Supabase
      const { data: existingUser, error } = await supabase
        .from("users") // ✅ Your actual table name
        .select("user_id")  // ✅ Ensure we're checking against the username column
        .eq("user_id", userId) // ✅ Match input username with `user_id` column
        .single(); // Expect only one result
  
      if (error || !existingUser) {
        console.warn("[WARNING] User not found:", userId);
        setMessage("❌ Sorry, username not found.");
        setIsLoading(false);
        return;
      }
  
      console.log("[DEBUG] User found, proceeding to login:", existingUser);
  
      // 🔹 Step 2: Proceed with login request (if user exists)
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }), // ✅ Send the correct username
        credentials: "include",
      });
  
      if (!res.ok) {
        setMessage("❌ Login failed. Please try again.");
        throw new Error("Login failed");
      }
  
      const data = await res.json();
      console.log("[DEBUG] Login Successful:", data);
      router.push("/dashboard"); // ✅ Redirect to dashboard
  
    } catch (error) {
      console.error("[ERROR] Login Failed:", error);
      setMessage("❌ An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };
  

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

      {/* Animated Welcome Messages */}
      <AnimatePresence mode="wait">
        {!showLogin && (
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
              className="text-4xl font-bold tracking-wider text-[#025f47]"
            >
              {messages[currentMessage]}
            </motion.h2>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Forms: Show Either Login OR Early Access */}
      <AnimatePresence mode="wait">
        {showLogin && !showEarlyAccessForm ? (
          // 🔹 Login Form
          <motion.div
            key="login-form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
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
            
              {/* 🔹 Show Message Below Input (Error Handling) */}
              {message && (
                <motion.p
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-2 text-red-500 text-sm"
                >
                  {message}
                </motion.p>
              )}

            {/* Login Button */}
            <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="mt-4 w-full bg-gradient-to-r from-[#00ff9f] to-[#3effb6] text-gray-900 font-semibold py-2 rounded-lg"
            onClick={handleLogin}  // ✅ Add this line
          >
            Login
          </motion.button>


            {/* Request Early Access */}
            <button className="mt-6 text-[#00ff9f] underline" onClick={() => setShowEarlyAccessForm(true)}>
              Request Early Access
            </button>
          </motion.div>
        ) : showLogin && showEarlyAccessForm ? (
          // 🔹 Early Access Signup Form (Replaces Login)
          <motion.div
            key="early-access-form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="relative z-20 w-full max-w-md p-8 rounded-2xl bg-white/20 backdrop-blur-lg border border-[#3effb6]/30 text-center"
          >
            <h2 className="text-2xl font-bold text-[#00ff9f]">Get Early Access</h2>
            <p className="mt-4 text-gray-800">Sign up to be notified when we launch.</p>

            <input
              className="w-full p-3 mt-4 bg-white/30 border border-[#3effb6]/30 rounded-lg text-gray-900 placeholder-gray-600 focus:outline-none focus:border-[#00ff9f] transition-all"
              placeholder="Enter your email"
              onChange={(e) => setEarlyAccessEmail(e.target.value)}
            />

            {/* Submit Button */}
            <button
              className="mt-4 bg-[#00ff9f] px-6 py-2 rounded-lg text-white"
              onClick={handleEarlyAccessSignup}
            >
              {isLoading ? "Submitting..." : "Submit"}
            </button>

            {/* Confirmation Message */}
            <p className="mt-4">{earlyAccessMessage}</p>

            {/* Switch Back to Login */}
            <button className="mt-6 text-[#00ff9f] underline" onClick={() => setShowEarlyAccessForm(false)}>
              Back to Login
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
