"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bell, Settings, Home, User, Sun, Moon } from "lucide-react";

interface NavBarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  notificationCount?: number;
}

export default function NavBar({ theme, toggleTheme, notificationCount = 0 }: NavBarProps) {
  const router = useRouter();

  return (
    <nav
      className="fixed top-0 w-full backdrop-blur-md z-50"
      style={{
        backgroundColor: theme === "dark"
          ? "rgba(17,24,39,0.75)"
          : "rgba(255,255,255,0.75)",
      }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
        <div className="flex items-center space-x-2">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-xl font-bold"
          >
            Dashboard
          </motion.div>
        </div>

        <div className="flex items-center space-x-4">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            {theme === "dark" ? (
              <Sun size={20} className="text-yellow-400" />
            ) : (
              <Moon size={20} className="text-gray-700" />
            )}
          </button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            className="relative p-2 rounded-full transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={() => router.push("/dashboard")}
          >
            <Home size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            className="relative p-2 rounded-full transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            <Bell size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
            {notificationCount > 0 && (
              <span className="absolute top-0 right-0 bg-red-500 text-xs text-white rounded-full px-1.5">
                {notificationCount}
              </span>
            )}
          </motion.button>

            {/* <motion.button
            whileHover={{ scale: 1.05 }}
            className="p-2 rounded-full transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={() => router.push("/profile")}
            >
            <User size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
            </motion.button> */}

          <motion.button
            whileHover={{ scale: 1.05 }}
            className="p-2 rounded-full transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={() => router.push("/profile")}
          >
            <Settings size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
          </motion.button>
        </div>
      </div>
    </nav>
  );
}
