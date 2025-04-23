"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@supabase/auth-helpers-nextjs";
import { motion, AnimatePresence } from "framer-motion";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function LoginPage() {
  const router = useRouter();
  const [supabase] = useState(() => createBrowserSupabaseClient());
  const [email,    setEmail   ] = useState("");
  const [password, setPassword] = useState("");
  const [message,  setMessage ] = useState("");
  const [isLoading,setIsLoading] = useState(false);

  // If already logged in with Supabase, skip to dashboard
  useEffect(() => {
    async function check() {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      if (session) {
        router.push("/dashboard");
      }
    }
    check();
  }, [supabase, router]);

  const handleLogin = async () => {
    if (!email || !password) {
      setMessage("Email & password are required.");
      return;
    }
    setIsLoading(true);
    setMessage("");

    // 1) Sign in with Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email, password
    });
    if (error || !data.user) {
      setMessage(error?.message || "Login failed.");
      setIsLoading(false);
      return;
    }

    // 2) Call our Flask callback to set session["user_id"]
    const res = await fetch(`${API_URL}/auth/callback`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auth_id: data.user.id,
        email:   data.user.email
      })
    });

    if (!res.ok) {
      const err = await res.json();
      setMessage(err.error || "Auth callback failed.");
      setIsLoading(false);
      return;
    }

    // 3) Success → redirect
    router.push("/dashboard");
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-purple-900 to-indigo-900">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 bg-white/10 backdrop-blur-xl rounded-2xl text-white"
      >
        <h1 className="text-3xl font-bold mb-6 text-center">
          Welcome Back
        </h1>

        <div className="mb-4">
          <label className="block text-sm mb-1">Email</label>
          <input
            type="email"
            className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/30"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm mb-1">Password</label>
          <input
            type="password"
            className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/30"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </div>

        <button
          className="w-full py-2 rounded-lg bg-blue-500 hover:bg-blue-600 transition-colors"
          onClick={handleLogin}
          disabled={isLoading}
        >
          {isLoading ? "Logging in…" : "Log in"}
        </button>

        <AnimatePresence>
          {message && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-4 text-sm text-red-400 text-center"
            >
              {message}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
