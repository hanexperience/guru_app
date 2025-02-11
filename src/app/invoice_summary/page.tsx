"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

export default function InvoiceSummary() {
  const router = useRouter();
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await fetch("http://127.0.0.1:5000/invoice_summary");

        // ✅ Handle cases where the response is not JSON
        const text = await response.text();
        try {
          const data = JSON.parse(text); // Convert text to JSON
          setSummary(data);
        } catch (jsonError) {
          console.error("[ERROR] Server returned an invalid JSON response.");
          setError("Server returned an invalid response.");
        }
      } catch (error) {
        console.error("[ERROR] Failed to fetch summary:", error);
        setError("Failed to connect to the server.");
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white">
      <motion.h1
        className="text-4xl font-bold mb-6 bg-gradient-to-r from-green-400 to-purple-600 bg-clip-text text-transparent"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        🛒 Invoice Summary
      </motion.h1>

      {loading ? (
        <p>Loading summary...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : (
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* Upcoming Grocery Needs (Primary Focus) */}
          <motion.div
            className="col-span-1 md:col-span-2 p-6 glass-card rounded-xl shadow-lg"
            whileHover={{ scale: 1.02 }}
          >
            <h2 className="text-2xl font-bold text-center mb-4">
              🛍️ Upcoming Grocery Needs
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {summary.extracted_items?.map((item: any, index: number) => (
                <motion.div
                  key={index}
                  className="glass-card p-4 rounded-lg text-center transition shadow-lg"
                  whileHover={{ scale: 1.05 }}
                >
                  <h3 className="text-lg font-semibold">{item.name}</h3>
                  <p className="text-sm text-gray-300">{item.category}</p>
                  <p className="text-lg font-bold">${item.price || "N/A"}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Shopping Trends */}
          <motion.div className="glass-card p-6 rounded-xl shadow-lg" whileHover={{ scale: 1.02 }}>
            <h2 className="text-xl font-bold text-center">📊 Shopping Trends</h2>
            <ul className="mt-4 space-y-2">
              <li>🛍️ Frequent Purchases: {summary.shopping_trends.frequent_purchases?.join(", ") || "No data"}</li>
              <li>📅 Common Shopping Day: {summary.purchase_patterns.most_common_purchase_day || "No data"}</li>
              <li>📊 Avg. Per Trip: ${summary.purchase_patterns.average_spent_per_trip || "0"}</li>
            </ul>
          </motion.div>

          {/* Shopping Analysis */}
          <motion.div className="glass-card p-6 rounded-xl shadow-lg" whileHover={{ scale: 1.02 }}>
            <h2 className="text-xl font-bold text-center">🧐 Shopping Analysis</h2>
            <p className="mt-4">{summary.shopping_analysis.diet_analysis || "No analysis available"}</p>
            <p className="mt-2">{summary.shopping_analysis.optimization_insights || "No insights available"}</p>
          </motion.div>
        </motion.div>
      )}

      {/* Next Step Button */}
      <motion.button
        onClick={() => router.push("/smart_groceries")}
        className="mt-8 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white text-lg font-semibold rounded-lg shadow-lg transition-transform transform hover:scale-105"
        whileHover={{ scale: 1.05 }}
        transition={{ duration: 0.2 }}
      >
        Smart Groceries →
      </motion.button>
    </div>
  );
}
