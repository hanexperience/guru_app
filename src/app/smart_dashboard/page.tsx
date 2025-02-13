"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function SmartGroceryDashboard() {
  const router = useRouter();
  const [userId, setUserId] = useState(null); // ✅ Store dynamically fetched user ID
  const [shoppingTrends, setShoppingTrends] = useState({
    frequent_purchases: [],
    most_common_purchase_day: "N/A",
    average_spent_per_trip: 0,
  });

  // ✅ Fetch user ID from session on component mount

  useEffect(() => {
    async function fetchUserId() {
      try {
        console.log("[DEBUG] Fetching user ID...");
  
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
  
        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] User Logged In:", data.user_id);
          setUserId(data.user_id);
        } else {
          console.warn("[WARNING] No active session, redirecting to login...");
          router.push("/login");
        }
      } catch (error) {
        console.error("[ERROR] Fetching User ID:", error);
      }
    }
  
    fetchUserId();
  }, []);


  const [shoppingTrends, setShoppingTrends] = useState({
    frequent_purchases: [],
    most_common_purchase_day: "N/A",
    average_spent_per_trip: 0,
  });
  
  useEffect(() => {
    async function fetchShoppingTrends() {
      try {
        const response = await fetch(`${API_URL}/get_shopping_trends?user_id=${userId}`);
        if (response.ok) {
          const data = await response.json();
          console.log("[DEBUG] Shopping Trends Data:", data);
  
          // ✅ Now using `setShoppingTrends`
          setShoppingTrends({
            frequent_purchases: data.frequent_purchases || [],
            most_common_purchase_day: data.most_common_purchase_day || "N/A",
            average_spent_per_trip: data.average_spent_per_trip || 0,
          });
        }
      } catch (error) {
        console.error("[ERROR] Fetching Shopping Trends:", error);
      }
    }
  
    if (userId) {
      fetchShoppingTrends();
    }
  }, [userId]);
  

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen text-white p-6 bg-black overflow-hidden">
      
      {/* 🔥 Animated Background */}
      <motion.div
        animate={{ opacity: [0.2, 1, 0.2], scale: [1, 1.2, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-64 h-64 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl top-20 left-10"
      />
      <motion.div
        animate={{ opacity: [0.2, 1, 0.2], scale: [1, 1.2, 1] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-72 h-72 bg-gradient-to-r from-indigo-400 to-blue-500 rounded-full blur-3xl bottom-16 right-16"
      />

      {/* ✅ Top Right Icons */}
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

      {/* 🔹 Title */}
      <h1 className="text-6xl font-bold text-center mb-8 bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-purple-400">
        Smart Grocery Dashboard
      </h1>

      {/* Display User ID (Debugging) */}
      <p className="text-center text-gray-400 text-lg">
        {userId ? `Logged in as: ${userId}` : "Loading user..."}
      </p>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 w-full max-w-7xl">
        
        {/* Upload Invoices Card */}
        <motion.a 
          href="/invoices"
          className="glass-card p-8 rounded-4xl shadow-lg hover:shadow-2xl block col-span-1 md:col-span-1"
          whileHover={{ scale: 1.03 }}
        >
          <h2 className="text-3xl font-bold text-center mb-4">📂 Upload Invoices</h2>
          <p className="mt-2 text-gray-300 text-center text-lg">
            For full customization, upload your invoices and let us analyze your grocery trends.
          </p>
        </motion.a>

        {/* Shopping Trends Card */}
        <motion.div 
          className="glass-card p-8 rounded-2xl shadow-lg hover:shadow-2xl col-span-1 md:col-span-1"
          whileHover={{ scale: 1.03 }}
        >
          <h2 className="text-3xl font-bold text-center mb-4">📊 Shopping Trends</h2>
          <ul className="mt-4 space-y-3 text-center text-lg">
            <li>🛍️ <strong>Frequent Purchases:</strong> {shoppingTrends.frequent_purchases.length > 0 ? shoppingTrends.frequent_purchases.join(", ") : "No data"}</li>
            <li>📅 <strong>Common Shopping Day:</strong> {shoppingTrends.most_common_purchase_day || "No data"}</li>
            <li>📊 <strong>Avg. Per Trip:</strong> ${shoppingTrends.average_spent_per_trip || "0"}</li>
          </ul>
        </motion.div>

        {/* Smart Grocery Card */}
        <motion.a 
          href="/smart_groceries"
          className="glass-card p-8 rounded-2xl shadow-lg hover:shadow-2xl block col-span-2"
          whileHover={{ scale: 1.03 }}
        >
          <h2 className="text-6xl font-bold text-center mb-4">🛒 Smart Grocery</h2>
          <p className="mt-2 text-gray-300 text-center text-lg">
            Get AI-powered grocery recommendations tailored to your habits.
          </p>
        </motion.a>

        {/* Alerts & Updates Card */}
        <motion.div 
          className="glass-card p-8 rounded-2xl shadow-lg hover:shadow-2xl col-span-1 md:col-span-4"
          whileHover={{ scale: 1.02 }}
        >
          <h2 className="text-3xl font-bold text-center mb-4">🔔 Important Updates</h2>
          <ul className="mt-4 space-y-3 text-gray-300 text-lg">
            <li className="bg-gray-800 p-3 rounded-md">
              No new updates.
            </li>
          </ul>
        </motion.div>
      </div>
    </div>
  );
}
