"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";
import { Bell, Settings, Home, User, Sun, Moon, LogOut, ShoppingCart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

interface NavBarProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
  notificationCount?: number;
  cartCount?: number;
}

export default function NavBar({ theme, toggleTheme, onCartClick, notificationCount = 0 }: NavBarProps) {
  const { selectedItems, toggleCart } = useCart();
  const cartCount = Object.values(selectedItems).reduce((acc, item) => acc + item.quantity, 0);
  const router = useRouter();
  const [cartBounce, setCartBounce] = React.useState(false);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Sign out failed:", error.message);
    } else {
      router.replace("/auth/login");
    }
  };

  React.useEffect(() => {
    if (typeof cartCount === "number" && cartCount > 0) {
      setCartBounce(true);
      const timeout = setTimeout(() => setCartBounce(false), 500); // reset after 0.5s
      return () => clearTimeout(timeout);
    }
  }, [cartCount]);
  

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
          {/* Theme toggle */}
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

          {/* Home */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            className="relative p-2 rounded-full transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={() => router.push("/dashboard")}
          >
            <Home size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
          </motion.button>

          {/* Notifications */}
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

 

          {/* Profile */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            className="p-2 rounded-full transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={() => router.push("/profile")}
          >
            <Settings size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
          </motion.button>
          
                   {/* Cart Button */}
                   
                   <motion.button
                    whileHover={{ scale: 1.05 }}
                    onClick={toggleCart}   // <<< ✅ NOT onCartClick
                    animate={cartCount > 0 ? { boxShadow: "0 0 10px 2px #22c55e" } : { boxShadow: "none" }}
                    transition={{ duration: 0.6 }}
                    className={`relative flex items-center p-2 rounded-full transition-colors ${
                      cartCount > 0 
                        ? "bg-green-500 hover:bg-green-600 text-white" 
                        : "hover:bg-gray-200 dark:hover:bg-gray-700"
                    }`}
>

                      <ShoppingCart 
                        size={20} 
                        className={cartCount > 0 
                          ? "text-white" 
                          : (theme === "dark" ? "text-gray-300" : "text-gray-700")
                        } 
                      />
                      {cartCount > 0 && (
                        <motion.span
                          key={cartCount}
                          initial={{ y: 10, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -10, opacity: 0 }}
                          transition={{ duration: 0.3 }}
                          className="ml-1 text-sm"
                        >
                          {cartCount}
                        </motion.span>
                      )}
                    </motion.button>
               


          {/* Sign Out */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            className="p-2 rounded-full transition-colors hover:bg-red-100 dark:hover:bg-red-700"
            onClick={handleSignOut}
            title="Sign Out"
          >
            <LogOut size={20} className={theme === "dark" ? "text-red-400" : "text-red-600"} />
          </motion.button>
        </div>
      </div>
    </nav>
  );
}
