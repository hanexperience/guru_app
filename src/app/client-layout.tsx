"use client"; // ✅ This file is now a client component

import { useRouter } from "next/navigation";
import { useEffect, ReactNode } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function ClientLayout({ children }: { children: ReactNode }) {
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
  }, [router]); // ✅ Only include `router`

  return <>{children}</>;
}
