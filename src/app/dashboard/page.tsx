"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import React, { useState, useEffect } from "react";


const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

const features = [
  { title: "Personalized AI Assistant", description: "Your AI manages your shopping, health, and finances like a celebrity manager.", link: "/ai-chat" },
  { title: "Smart Grocery Planning", description: "AI-powered meal planning and automatic grocery list generation.", link: "/grocery-onboarding" },
  { title: "Budget Optimization", description: "Track spending, save money, and get the best deals.", link: "/features" },
  { title: "Health & Nutrition", description: "Get AI-recommended meals based on your fitness and health goals.", link: "/nutrition_dashboard" },
];

export default function Dashboard() {
  const router = useRouter();


  // At the top of your Dashboard component, import useState and useEffect if not already imported
const [userName, setUserName] = useState("");

// In your component's useEffect (or add a new one) to fetch session info:
useEffect(() => {
  async function fetchSession() {
    try {
      const response = await fetch(`${API_URL}/check_session`, {
        method: "GET",
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        setUserName(data.user_id); // or data.username if available
      }
    } catch (error) {
      console.error("[ERROR] Fetching session failed:", error);
    }
  }
  fetchSession();
}, []);


  return (
        <>
        {/* Navigation Icons fixed at the top of the viewport */}
        <div className="fixed top-0 left-0 w-full z-50">
          <div className="relative w-full max-w-7xl mx-auto p-4">
            <div className="flex items-center justify-end space-x-4">
              <motion.div 
                whileHover={{ scale: 1.1 }}
                className="backdrop-blur-md bg-white/10 p-2 rounded-xl cursor-pointer"
                onClick={() => router.push("/dashboard")}
              >
                <Image 
                  src="/dashboard-icon.png" 
                  alt="Dashboard" 
                  width={40} 
                  height={40} 
                  className="rounded-lg"
                />
              </motion.div>
              <motion.div 
                whileHover={{ scale: 1.1 }}
                className="backdrop-blur-md bg-white/10 p-2 rounded-xl cursor-pointer"
                onClick={() => router.push("/profile")}
              >
                <Image 
                  src="/profile-icon.png" 
                  alt="Profile" 
                  width={40} 
                  height={40} 
                  className="rounded-lg"
                />
              </motion.div>
            </div>
          </div>
        </div>
    <div className="relative flex flex-col items-center justify-center min-h-screen text-white">
      
      {/* 🔥 Animated Background */}
      <motion.div
        animate={{ opacity: [0.1, 1, 0.1], scale: [1, 1.2, 1] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute w-80 h-80 bg-gradient-to-r from-teal-400 to-purple-800 rounded-full blur-xl"
      />

      
      {/* 🔹 Dashboard Header */}
      
      <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent mb-4">
      Welcome to Your Dashboard{userName ? `, ${userName.toUpperCase()}` : ""}
  </h1>
      {/* 🔹 Feature Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        {features.map((feature, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.9 }}
            className="glass-card p-6 rounded-xl shadow-lg cursor-pointer flex flex-col justify-between"
            onClick={() => router.push(feature.link)}
          >
            <h2 className="text-2xl font-semibold">{feature.title}</h2>
            <p className="text-gray-300 mt-2">{feature.description}</p>
          </motion.div>
        ))}
      </div>

      {/* 🔹 Extra Spacing for Notification Box */}
      <div className="mt-12 w-full max-w-4xl"></div>

      {/* 🔔 Alerts & Updates Card */}
      {/* 🔔 Alerts & Updates Card */}
      <motion.div 
        className="glass-card p-6 rounded-xl shadow-lg hover:shadow-2xl w-full max-w-4xl"
        whileHover={{ scale: 1.02 }}
      >
        <h2 className="text-xl font-bold text-center">🔔 Important Updates</h2>
        <p className="text-center text-gray-400 mt-4">No new updates.</p>
      </motion.div>

    </div>
    </>
  );
}
