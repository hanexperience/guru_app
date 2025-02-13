"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function LoginPage() {
  const router = useRouter();
  const [userId, setUserId] = useState(""); // ✅ Correct state variable
  const [message, setMessage] = useState(""); // ✅ Use for error messages

  useEffect(() => {
    async function checkSession() {
      try {
        console.log("[DEBUG] Checking session...");
  
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",  // ✅ Ensures session cookies are sent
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
          router.push("/login");
        }
      } catch (error) {
        console.error("[ERROR] Checking Session:", error);
      }
    }
  
    checkSession();
  }, [router]); // ✅ Add router dependency
  
  
  const handleLogin = async () => {
    if (!userId.trim()) {
      setMessage("Username is required."); // ✅ Show error message
      console.error("[ERROR] Username is required.");
      return;
    }
  
    try {
      const res = await fetch(`${API_URL}/login`, {  // ✅ Ensure correct endpoint
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),  // ✅ Send user_id instead of query
        credentials: "include",
      });
  
      if (!res.ok) {
        setMessage("Login failed. Please try again."); // ✅ Show error message
        throw new Error("Login failed");
      }
  
      const data = await res.json();
      console.log("[DEBUG] Login Successful:", data);
  
      router.push("/dashboard");
    } catch (error) {
      setMessage("An error occurred. Please try again.");
      console.error("[ERROR] Login Failed:", error);
    }
  };
  
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-purple-900 to-indigo-900 text-white p-6">
      {/* Glassmorphic Login Container */}
      <div className="glass-card p-8 rounded-2xl backdrop-blur-lg bg-white/10 border border-white/10 shadow-2xl w-full max-w-md">
        <h1 className="text-4xl font-bold mb-8 text-center bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-orange-400">
          Login
        </h1>

        {/* User ID Input */}
        <input
          className="w-full p-3 mb-6 rounded-lg bg-white/10 border border-white/10 text-white placeholder-gray-300 focus:outline-none focus:border-white/20 transition-all duration-300"
          placeholder="Enter User ID"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        />

        {/* Login Button */}
        <button
          className="w-full bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 rounded-lg text-white font-semibold hover:from-blue-600 hover:to-purple-600 transition-all duration-300"
          onClick={handleLogin}
        >
          Login
        </button>

        {/* Error Message */}
        {message && (
          <p className="mt-4 text-center text-red-400 text-sm">{message}</p>
        )}
      </div>
    </div>
  );
}
