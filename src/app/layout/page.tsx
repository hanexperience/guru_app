"use client";  // ✅ Ensure this is at the top

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Layout({ children }) {
  const router = useRouter();

  // ✅ Automatically switch between local & production
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

  useEffect(() => {
    async function checkSession() {
      const res = await fetch(`${API_URL}/check_session`, {
        credentials: "include",
      });

      if (res.ok) {
        router.push("/dashboard");
      }
    }
    checkSession();
  }, [API_URL]); // ✅ Dependency array ensures it updates dynamically

  return <>{children}</>;
}
