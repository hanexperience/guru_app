"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sun, Moon } from "lucide-react";

import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import InvoiceUploader from "../components/invoices/InvoiceUploader";
import Leaderboard from '../components/LeaderBoard';
import { supabase } from '@/lib/supabaseClient'

interface Invoice {
  id: number;
  purchase_date: string;
  source: string;
  timestamp: string;
  status: string;
}

export default function InvoicesPage() {
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [session, setSession] = useState<any>(null);
  const [userName, setUserName] = useState<string>("");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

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

  // Fetch invoices for list view
  const fetchInvoices = async (userId: string) => {
    setLoading(true);
    const { data, error } = await supabase
      .from("invoices")
      .select("id, purchase_date, source, timestamp, status")
      .eq("user_id", userId)
      .order("timestamp", { ascending: false });

    if (error) console.error("Failed to load invoices:", error);
    else setInvoices(data as Invoice[]);
    setLoading(false);
  };

  // After upload completes, re-fetch
  const handleUploadSuccess = () => {
    if (session?.user?.id) fetchInvoices(session.user.id);
  };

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
          <h1 className="text-3xl font-bold mb-6">
            {loading
              ? "Loading…"
              : invoices.length
              ? "Your Invoices"
              : "No Invoices Found"}
          </h1>
          <Leaderboard limit={5} />
          {loading ? (
            <div className="animate-pulse text-center">Just a sec…</div>
          ) : invoices.length === 0 ? (
            // Show uploader when no invoices exist
            <InvoiceUploader onSuccess={handleUploadSuccess} />
            
          ) : (
            // List existing invoices
            <div className="space-y-4">
              {invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 border rounded-lg shadow-sm hover:shadow-md transition flex justify-between"
                >
                  <div>
                    <div className="font-medium">{inv.source}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      Purchased on {inv.purchase_date}
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div>{new Date(inv.timestamp).toLocaleString()}</div>
                    <div>Status: {inv.status}</div>
                  </div>
                </div>
              ))}

              <button
                onClick={() => setInvoices([])}
                className="mt-6 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Upload More Invoices
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
