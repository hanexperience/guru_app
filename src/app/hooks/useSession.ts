// hooks/useSession.ts
import { useState, useEffect } from "react";

export function useSession() {
  const [user, setUser] = useState<{ user_id: string; onboarding_complete: boolean; has_invoices: boolean } | null>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/check_session`, {
      credentials: "include"
    })
      .then(res => res.json())
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  return user;
}
