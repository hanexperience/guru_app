"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sun, Moon } from "lucide-react";

import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import { supabase } from '@/lib/supabaseClient'
import PersonalizedAdvisor from '../components/PersonalizedAdvisor';



export default function InvoicesPage() {
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [session, setSession] = useState<any>(null);
  const [userName, setUserName] = useState<string>("");


  // Load theme from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("theme") as "light" | "dark" | null;
    if (saved) setTheme(saved);
  }, []);

  // Persist theme changes
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Guard and fetch session + user info
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return router.replace("/auth/login");
      setSession(session);
      // Optionally fetch a display name for the sidebar
      supabase
        .from("users")
        .select("user_nickname")
        .eq("user_id", session.user.id)
        .single()
        .then(({ data }) => setUserName(data?.user_nickname || ""));
      fetchInvoices(session.user.id);
    });
  }, []);

  return (
    <div className={`relative min-h-screen overflow-hidden ${theme === "light" ? "bg-white text-gray-900" : "bg-gray-900 text-white"}`}>
      {/* Theme toggle button */}
      <button
        onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
        className="fixed top-4 right-4 p-2 rounded-full bg-gray-200 dark:bg-gray-800 z-50"
      >
        {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
      </button>

      {/* Header */}
      <NavBar theme={theme} toggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))} />

      <div className="flex h-screen pt-16">
        {/* Sidebar */}
        <Sidebar theme={theme} userName={userName} />

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6">
   

      {/* Integrate Advisor */}
      <div className="mt-8">
        <PersonalizedAdvisor />
      </div>
  
        </main>
      </div>
    </div>
  );
}
