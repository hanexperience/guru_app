"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API_URL = "http://172.18.112.95:5000"; // ✅ Ensure API URL is correct

export default function Login() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // ✅ Check if user is already logged in
  useEffect(() => {
    async function checkLogin() {
      try {
        const response = await fetch(`${API_URL}/check_login`, {
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Unauthorized");
        }

        const data = await response.json();
        if (data.logged_in) {
          setIsLoggedIn(true);
          router.push("/grocery-onboarding"); // ✅ Redirect if logged in
        }
      } catch (error) {
        console.error("User not logged in:", error);
      }
    }

    checkLogin();
  }, [router]);

  // ✅ Handle login submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); // ✅ Prevent page refresh

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username }),
      });

      const data = await response.json();

      if (response.ok) {
        console.log("Login successful", data);
        router.push("/grocery-onboarding");
      } else {
        setError(data.error || "Login failed. Try again.");
      }
    } catch (err) {
      console.error("Login request failed:", err);
      setError("Failed to connect to the server.");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white">
      <h1 className="text-4xl font-bold mb-6">Join Personal Assistant</h1>
      <form onSubmit={handleLogin} className="glass-card p-6">
        <label className="block text-lg">Enter your username:</label>
        <input
          type="text"
          className="w-full p-2 text-black rounded-lg mt-2"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <button type="submit" className="mt-4 bg-primary text-white px-6 py-3 rounded-lg">
          Log In
        </button>
        {error && <p className="text-red-500 mt-2">{error}</p>}
      </form>
    </div>
  );
}
