"use client";
import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function InvoiceSummary() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await fetch(`${API_URL}/invoice_summary?user_id=123`);
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
        
        const data = await response.json();
        setSummary(data);
      } catch (error) {
        console.error("[ERROR] Fetching Invoice Summary:", error);
      } finally {
        setLoading(false);
      }
    };
  
    fetchSummary();
  }, []);
  

  if (loading) return <p className="text-white">Loading...</p>;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white">
      <h1 className="text-3xl font-bold">Your Grocery Insights</h1>
      <p className="text-lg mt-4">Total Spent: ${summary?.total_spent}</p>

      <div className="mt-6 w-96">
        <h2 className="text-xl font-semibold">Shopping Trends</h2>
        <ul>
          {summary?.shopping_trends?.frequent_purchases?.map((item, index) => (
            <li key={index} className="text-gray-300">{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
