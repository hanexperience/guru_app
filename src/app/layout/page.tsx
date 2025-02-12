import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Layout({ children }) {
  const router = useRouter();

  useEffect(() => {
    async function checkSession() {
      const res = await fetch("http://127.0.0.1:5000/check_session", { credentials: "include" });
      if (res.ok) {
        router.push("/dashboard");
      }
    }
    checkSession();
  }, []);

  return <>{children}</>;
}
