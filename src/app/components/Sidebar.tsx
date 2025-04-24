// components/Sidebar.tsx
"use client";


import React, { useState, useEffect } from "react"

import { motion } from "framer-motion";
import { useRouter, usePathname } from "next/navigation";
import {
  User,
  LayoutDashboard,
  ShoppingCart,
  Heart,
  Receipt,
  Calendar as CalendarIcon,
} from "lucide-react";
import { supabase } from '@/lib/supabaseClient'

const navItems = [
  { icon: <LayoutDashboard size={18} />, label: "Dashboard", href: "/dashboard" },
  { icon: <ShoppingCart size={18} />, label: "Groceries", href: "/smart_groceries" },
  { icon: <Heart size={18} />,        label: "Meals",     href: "/nutrition_dashboard" },
  { icon: <Receipt size={18} />,      label: "Invoices",  href: "/invoices" },
  { icon: <CalendarIcon size={18} />, label: "Calendar",  href: "/calendar" },
];

export interface SidebarStats {
  totalItems: number;
  totalPrice: number;
  predictedSavings: number;
}

interface SidebarProps {
  theme: "dark" | "light";
  userName: string;
  /** If provided, renders the stats block */
  stats?: SidebarStats;
}

export default function Sidebar({ theme, userName, stats }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [nickname, setNickname] = useState<string>('')
  
  // 2) fetch nickname from your `users` table on mount
  useEffect(() => {
    async function loadNickname() {
      // A) get current supabase session
      const {
        data: { session },
        error: sessErr
      } = await supabase.auth.getSession()

      if (sessErr || !session) {
        console.error('No session:', sessErr)
        return
      }

      const userId = session.user.id

      // B) query your users table
      const { data: profile, error: profileErr } = await supabase
        .from('users')
        .select('user_nickname')
        .eq('user_id', userId)
        .maybeSingle()

      if (profileErr) {
        console.error('Failed to load nickname:', profileErr.message)
        return
      }

      // C) set it (fallback to email if empty)
      setNickname(profile?.user_nickname ??'')
    }

    loadNickname()
  }, [])
  // now that theme is in scope, define your class vars:
  const statCardClasses = theme === "dark"
    ? "bg-black/30 rounded-lg p-3"
    : "bg-gradient-to-br from-emerald-500/30 to-green-400/20 border border-emerald-200 shadow-sm rounded-lg p-3";

  const statLabelClasses = theme === "dark"
    ? "text-sm text-gray-400"
    : "text-sm text-gray-600";

  const statValueClasses = theme === "dark"
    ? "text-xl font-bold text-white"
    : "text-xl font-bold text-gray-900";

  return (
    <motion.div
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="hidden lg:block w-64 h-full backdrop-blur-md border-r"
      style={{
        backgroundColor: theme === "dark" ? "rgba(17, 24, 39, 0.7)" : "rgba(255,255,255,0.7)",
        borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
      }}
    >
      <div className="p-4">
        {/* User Profile */}
        <div className="flex items-center space-x-3 mb-8 p-2">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{
              background:
                theme === "dark"
                  ? "linear-gradient(to right, #3b82f6, #8b5cf6)"
                  : "linear-gradient(to right, #86efac, #6ee7b7)",
            }}
          >
            <User size={24} className={theme === "dark" ? "text-white" : "text-gray-900"} />
          </div>
          <div>
            <p className="font-medium">{nickname}</p>
            <p className="text-xs">{theme === "dark" ? "Premium Member" : "Member"}</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <motion.a
                key={item.href}
                whileHover={{ x: 5 }}
                onClick={(e) => {
                  e.preventDefault();
                  router.push(item.href);
                }}
                href={item.href}
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive
                    ? theme === "dark"
                      ? "bg-gray-700 text-white"
                      : "bg-gradient-to-br from-emerald-500/30 to-green-400/20"
                    : theme === "dark"
                    ? "hover:bg-gradient-to-br from-emerald-500"
                    : "hover:bg-gradient-to-br from-emerald-200/30 to-green-400/20"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </motion.a>
            );
          })}
        </nav>

        {/* Optional Stats Section */}
        {stats && (
          <div className="mt-8 p-3">
            <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
            <div className="space-y-3">
              <div className={statCardClasses}>
                <p className={statLabelClasses}>Total Items</p>
                <p className={statValueClasses}>{stats.totalItems}</p>
              </div>
              <div className={statCardClasses}>
                <p className={statLabelClasses}>Total Price</p>
                <p className={`${statValueClasses} text-green-400`}>
                  ${stats.totalPrice.toFixed(2)}
                </p>
              </div>
              <div className={statCardClasses}>
                <p className={statLabelClasses}>Predicted Savings</p>
                <p className={`${statValueClasses} text-blue-400`}>
                  ${stats.predictedSavings.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
