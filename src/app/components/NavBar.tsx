// components/NavBar.tsx
"use client";

import { Bell, User, Settings, Sun, Moon, ShoppingCart } from "lucide-react";
import { useTheme } from "./ThemeContent";
import { useSession } from "../hooks/useSession";
import AnimatedLogo from "./AnimatedLogo";
import { useRouter } from "next/navigation";

export interface NavBarProps {
  cartCount?: number;
  onCartClick?: () => void;
}

export default function NavBar({ cartCount, onCartClick }: NavBarProps) {
  const { theme, toggle } = useTheme();
  const sess = useSession();
  const router = useRouter();

  const notifCount = sess
    ? (+!sess.onboarding_complete + +!sess.has_invoices)
    : 0;

  return (
    <nav
      className="fixed top-0 w-full backdrop-blur-lg border-b z-50"
      style={{
        backgroundColor:
          theme === "dark" ? "rgba(17,24,39,0.7)" : "rgba(255,255,255,0.7)",
        borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10">
            <AnimatedLogo />
          </div>
          <span className="text-xl font-bold">Smart Groceries</span>
        </div>

        {/* Buttons Section */}
        <div className="flex items-center space-x-4">
          {/* Theme Toggle */}
          <button
            onClick={toggle}
            className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </button>

          {/* Notifications */}
          <div className="relative p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
            <Bell />
            {notifCount > 0 && (
              <span className="absolute top-0 right-0 bg-red-500 text-xs rounded-full px-1.5 text-white">
                {notifCount}
              </span>
            )}
          </div>

          {/* Profile */}
          <button
            onClick={() => router.push("/profile")}
            className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            <User />
          </button>

          {/* Settings */}
          <button
            onClick={() => router.push("/settings")}
            className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            <Settings />
          </button>

          {/* Cart - only show if passed */}
          {typeof cartCount === "number" && onCartClick && (
            <button
              onClick={onCartClick}
              className="relative flex items-center px-3 py-2 rounded-full bg-gray-700 text-white hover:bg-gray-600"
            >
              <ShoppingCart size={18} />
              <span className="ml-2 text-sm">{cartCount}</span>
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
