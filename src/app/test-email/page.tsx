// src/app/test-email/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function TestEmailPage() {
  const router = useRouter();

  // ─── State ─────────────────────────────────────────────────────────
  const [session, setSession] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // ─── 1) Guard & grab session ────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        // exactly like your InvoicesPage guard
        return router.replace("/auth/login");
      }
      setSession(session);
    });
  }, [router]);

  // ─── 2) Send Test Email ─────────────────────────────────────────────
  const handleSend = async () => {
    if (!session?.user?.id) return;

    setSending(true);
    setMessage(null);

    try {
      const res = await fetch("http://localhost:5000/test_email", {
        method: "POST",
        credentials: "include"
      });

      const text = await res.text();
      let json: any;
      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        setMessage(`Unexpected response: ${text}`);
        return;
      }

      if (res.ok) {
        setMessage(json.message || "✅ Email queued");
      } else {
        setMessage(json.error || `❌ Error ${res.status}`);
      }
    } catch (err: any) {
      setMessage("Exception: " + err.message);
    } finally {
      setSending(false);
    }
  };

  // ─── 3) Render ──────────────────────────────────────────────────────
  // (you could show a spinner here while session===null, 
  //  but router.replace will navigate you away)
  if (!session) return null;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-emerald-50 p-6">
      <div className="w-full max-w-md space-y-6">
        <h1 className="text-2xl font-bold text-emerald-600 text-center">
          Test Grocery Wrap-Up Email
        </h1>
        <button
          onClick={handleSend}
          disabled={sending}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-md disabled:opacity-50 transition"
        >
          {sending ? "Sending…" : "Send Test Wrap-Up Email"}
        </button>
        {message && (
          <p className="mt-4 text-center text-gray-700 whitespace-pre-wrap">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
