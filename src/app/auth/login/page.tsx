"use client";

import { useState, useEffect } from "react";
import { useRouter }      from "next/navigation";
import { createPagesBrowserClient } from "@supabase/auth-helpers-nextjs";
import { motion, AnimatePresence }  from "framer-motion";

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

export default function LoginPage() {
  const router = useRouter();
  // ← initialize once
  const [supabase] = useState(() => createPagesBrowserClient());
  const [mode, setMode] = useState<"login"|"signup">("login");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage]   = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // 0) Redirect if already authed
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.push("/dashboard");
    });
  }, [supabase, router]);

  // 1) Handle magic-link callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("from_confirm")) {
      setIsLoading(true);
      supabase.auth
        .getSessionFromUrl({ storeSession: true })
        .then(({ data: { session }, error }) => {
          setIsLoading(false);
          if (error) {
            setMessage(error.message);
          } else if (session) {
            fetch(`${API_URL}/auth/callback`, {
              method:      "POST",
              credentials: "include",
              headers:     { "Content-Type": "application/json" },
              body:        JSON.stringify({
                auth_id: session.user.id,
                email:   session.user.email,
              }),
            })
              .then((r) => r.ok ? router.push("/dashboard") : r.json().then((j) => setMessage(j.error)))
              .catch(() => setMessage("Network error"));
          }
        });
    }
  }, [supabase, router]);

  // 2) Sign up (magic link → email)
  const handleSignUp = async () => {
    if (!email || !password) {
      setMessage("Email & password are required.");
      return;
    }
    setIsLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login?from_confirm=true`,
      },
    });
    setIsLoading(false);
    if (error) setMessage(error.message);
    else setMessage("Check your inbox for a confirmation link!");
  };

  // 3) Traditional password login
  const handleLogin = async () => {
    if (!email || !password) {
      setMessage("Email & password are required.");
      return;
    }
    setIsLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setIsLoading(false);
    if (error || !data.user) {
      setMessage(error?.message || "Login failed");
    } else {
      // immediately finish
      const user = data.user;
      fetch(`${API_URL}/auth/callback`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auth_id: user.id, email: user.email }),
      })
        .then((r) => {
          if (r.ok) router.push("/dashboard");
          else r.json().then((j) => setMessage(j.error || "Callback failed"));
        })
        .catch(() => setMessage("Network error"));
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-purple-900 to-indigo-900">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 bg-white/10 backdrop-blur-xl rounded-2xl text-white"
      >
        <h1 className="text-3xl font-bold mb-6 text-center">
          {mode === "login" ? "Log In" : "Sign Up"}
        </h1>

        <div className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/30"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/30"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            onClick={mode === "login" ? handleLogin : handleSignUp}
            disabled={isLoading}
            className="w-full py-2 rounded-lg bg-blue-500 hover:bg-blue-600 transition-colors"
          >
            {isLoading
              ? mode === "login"
                ? "Logging in…"
                : "Signing up…"
              : mode === "login"
              ? "Log In"
              : "Sign Up"}
          </button>

          <p className="text-center text-sm">
            {mode === "login" ? "No account? " : "Already have one? "}
            <button
              className="underline"
              onClick={() =>
                setMode((m) => (m === "login" ? "signup" : "login"))
              }
            >
              {mode === "login" ? "Sign up" : "Log in"}
            </button>
          </p>

          <AnimatePresence>
            {message && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-2 text-center text-red-400 text-sm"
              >
                {message}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
