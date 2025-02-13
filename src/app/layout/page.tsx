"use client";  // ✅ Ensure this is at the top

import { useRouter } from "next/navigation";
import { useEffect, ReactNode } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function Layout({ children }: { children: ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch(`${API_URL}/check_session`, {
          credentials: "include",
        });

        if (res.ok) {
          router.push("/dashboard");
        }
      } catch (error) {
        console.error("[ERROR] Failed to check session:", error);
      }
    }

    checkSession();
  }, [router]); // ✅ Only include `router`, NOT `API_URL`

  return <>{children}</>;
}
