"use client";
import { useState } from "react";
import { motion } from "framer-motion";

export default function AiChat() {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAskAI = async () => {
    if (!query) return;
    setLoading(true);
  
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/ai_assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // ✅ Ensure cookies are included
        body: JSON.stringify({ query }),
      });
  
      if (!res.ok) {
        throw new Error("Failed to fetch AI response");
      }
  
      const data = await res.json();
      if (data.error) {
        throw new Error(data.error); // ✅ Handle backend errors
      }
  
      setResponse(data.reply);
    } catch (error) {
      console.error("[ERROR] AI Chat failed:", error);
      setResponse("Sorry, the AI assistant is currently unavailable.");
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen text-white">
      <motion.div
        animate={{ opacity: [0.1, 1, 0.1] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute w-80 h-80 bg-gradient-to-r from-teal-400 to-purple-800 rounded-full blur-xl"
      />
      <h1 className="text-3xl font-bold mb-4 z-10">AI Assistant</h1>
      <textarea
        className="w-[48rem] h-24 p-3 bg-gray-800 bg-opacity-50 text-white rounded-lg z-10"
        placeholder="Ask me about groceries, budgeting, or meal planning..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button
        onClick={handleAskAI}
        className="mt-4 px-6 py-3 bg-blue-500 hover:bg-blue-600 transition-all text-white rounded-lg z-10"
      >
        {loading ? "Thinking..." : "Ask AI"}
      </button>
      {response && (
        <div className="mt-4 p-4 w-[48rem] bg-gray-900 rounded-lg z-10">
          <h2 className="text-xl font-semibold">AI Response:</h2>
          <p className="text-gray-300 mt-2">{response}</p>
        </div>
      )}
    </div>
  );

}
