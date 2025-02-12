"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";

const features = [
  { title: "Personalized AI Assistant", description: "Your AI manages your shopping, health, and finances like a celebrity manager.", link: "/ai-chat" },
  { title: "Smart Grocery Planning", description: "AI-powered meal planning and automatic grocery list generation.", link: "/grocery-onboarding" },
  { title: "Budget Optimization", description: "Track spending, save money, and get the best deals.", link: "/features" },
  { title: "Health & Nutrition", description: "Get AI-recommended meals based on your fitness and health goals.", link: "/nutrition_dashboard" },
];

export default function Dashboard() {
  const router = useRouter();
  const [alerts, setAlerts] = useState([
    "🚀 New feature: AI-driven grocery insights now available!",
    "🔍 Update: Meal planning recommendations improved!",
  ]);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen text-white">
      
      {/* 🔥 Animated Background */}
      <motion.div
        animate={{ opacity: [0.1, 1, 0.1], scale: [1, 1.2, 1] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute w-80 h-80 bg-gradient-to-r from-teal-400 to-purple-800 rounded-full blur-xl"
      />

      {/* 🔹 Navigation Icons */}
      <div className="absolute top-4 right-4 flex items-center space-x-4">
        {/* Dashboard Icon */}
        <div className="cursor-pointer" onClick={() => router.push("/dashboard")}> 
          <Image 
            src="/dashboard-icon.png" 
            alt="Dashboard" 
            width={40} 
            height={40} 
            className="rounded-full border border-gray-300 shadow-md hover:shadow-lg transition"
          />
        </div>
        {/* Profile Icon */}
        <div className="cursor-pointer" onClick={() => router.push("/profile")}> 
          <Image 
            src="/profile-icon.png" 
            alt="Profile" 
            width={40} 
            height={40} 
            className="rounded-full border border-gray-300 shadow-md hover:shadow-lg transition"
          />
        </div>
      </div>

      {/* 🔹 Dashboard Header */}
      <h1 className="text-4xl font-bold text-center mb-6">Welcome to Your Dashboard</h1>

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
      <motion.div 
        className="glass-card p-6 rounded-xl shadow-lg hover:shadow-2xl w-full max-w-4xl"
        whileHover={{ scale: 1.02 }}
      >
        <h2 className="text-xl font-bold text-center">🔔 Important Updates</h2>
        <ul className="mt-4 space-y-2 text-gray-300">
          {alerts.length > 0 ? (
            alerts.map((alert, index) => (
              <li key={index} className="text-sm bg-gray-800 p-2 rounded-md">
                {alert}
              </li>
            ))
          ) : (
            <p className="text-center text-gray-400">No new updates.</p>
          )}
        </ul>
      </motion.div>

    </div>
  );
}
