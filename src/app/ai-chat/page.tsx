"use client";
import { useState } from "react";
import { motion } from "framer-motion";

export default function AiChat() {
    const [query, setQuery] = useState("");
    const [response, setResponse] = useState("");
    const [loading, setLoading] = useState(false);

    const handleAskAI = async () => {
        if (!query.trim()) return;  // ✅ Changed `input` to `query`

        setLoading(true);

        try {
            const apiResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/ai_assistant`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ query }),  // ✅ Sending `query` here
                credentials: "include",
            });

            const data = await apiResponse.json();
            if (apiResponse.ok) {
                setResponse(data.reply);  // ✅ Set response from API
            } else {
                console.error("[ERROR] Failed to get AI response:", data.error);
                setResponse("Oops! Something went wrong.");
            }
        } catch (error) {
            console.error("[ERROR] Network error:", error);
            setResponse("Failed to reach the server.");
        } finally {
            setLoading(false);
            setQuery("");  // ✅ Clear input after sending
        }
    };

    return (
            <div className="relative flex flex-col items-center justify-center min-h-screen text-white pb-24">
            <motion.div
                animate={{ opacity: [0.1, 1, 0.1] }}
                transition={{ duration: 10, repeat: Infinity }}
                className="absolute w-80 h-80 bg-gradient-to-r from-teal-400 to-purple-800 rounded-full blur-xl"
            />
            
            <h1 className="text-3xl font-bold mb-4 z-10">AI Assistant</h1>

            {/* ✅ Input field bound to `query` */}
            <textarea
                className="w-[48rem] h-24 p-3 bg-gray-800 bg-opacity-50 text-white rounded-lg z-10"
                placeholder="Ask me about groceries, budgeting, or meal planning..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
            />

            {/* ✅ Ask AI button */}
            <button
                onClick={handleAskAI}
                className="mt-4 px-6 py-3 bg-blue-500 hover:bg-blue-600 transition-all text-white rounded-lg z-10"
                disabled={loading}
            >
                {loading ? "Thinking..." : "Ask AI"}
            </button>

            {/* ✅ AI Response Display */}
            {response && (
                <div className="mt-4 p-4 w-[48rem] bg-gray-900 rounded-lg z-10">
                    <h2 className="text-xl font-semibold">AI Response:</h2>
                    <p className="text-gray-300 mt-2">{response}</p>
                </div>
            )}
        </div>
    );
}
