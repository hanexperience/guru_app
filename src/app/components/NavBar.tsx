// components/NavBar.tsx
import { Bell, User, Settings, Sun, Moon, ShoppingCart } from "lucide-react";
import { useTheme } from "./ThemeContent";
import { useSession } from "../hooks/useSession";
import AnimatedLogo from "./AnimatedLogo";

// add these two props
export interface NavBarProps {
  cartCount?: number;
  onCartClick?: () => void;
}

export default function NavBar({ cartCount, onCartClick }: NavBarProps) {
  const { theme, toggle } = useTheme();
  const sess = useSession();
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
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10">
            <AnimatedLogo />
          </div>
          <span className="text-xl font-bold">Your App</span>
        </div>
        <div className="flex items-center space-x-4">
          {/* theme toggle */}
          <button
            onClick={toggle}
            className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </button>

          {/* notifications */}
          <div className="relative p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
            <Bell />
            {notifCount > 0 && (
              <span className="absolute top-0 right-0 bg-red-500 text-xs rounded-full px-1.5">
                {notifCount}
              </span>
            )}
          </div>

          {/* user & settings */}
          <button className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
            <User />
          </button>
          <button className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
            <Settings />
          </button>

          {/* only render Cart if both props are passed in */}
          {typeof cartCount === "number" && onCartClick && (
            <button
              onClick={onCartClick}
              className="relative p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center"
            >
              <ShoppingCart />
              <span className="ml-1 text-sm">{cartCount}</span>
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
