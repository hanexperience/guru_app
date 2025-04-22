"use client";
import React, { useState, useEffect } from "react";
import Calendar from "react-calendar";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Bell,
  User,
  Settings,
  Calendar as CalendarIcon,
  ShoppingBag,
  AlertCircle,
  Sun,
  Moon
} from "lucide-react";
import "react-calendar/dist/Calendar.css";
import "./calendar-overrides.css";
import { useRouter } from "next/navigation";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

// Dot colors based on urgency
type Urgency = "high" | "medium" | "low";
const urgencyColors: Record<Urgency, string> = {
  high: "bg-red-500",
  medium: "bg-yellow-500",
  low: "bg-green-500",
};

function CalendarContent() {
  const [events, setEvents] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [detailedEvent, setDetailedEvent] = useState<any[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      try {
        const res = await fetch(`${API_URL}/get_predicted_groceries`, { credentials: "include" });
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        const list = Object.values(data.predicted_groceries || {}).flat().map((item: any) => {
          const date = new Date(item.estimated_next_purchase);
          const diff = Math.ceil((date.getTime() - Date.now()) / (1000 * 3600 * 24));
          let urgency: Urgency = "low";
          if (diff <= 1) urgency = "high";
          else if (diff <= 3) urgency = "medium";
          return { ...item, date, urgency };
        });
        setEvents(list);
        setError(null);
      } catch (e) {
        console.error(e);
        setError("Failed to load predictions.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  const tileContent = ({ date, view }: any) => {
    if (view === "month") {
      const day = events.filter((e) => e.date.toDateString() === date.toDateString());
      if (day.length) {
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap gap-1 mt-1 justify-center">
            {day.slice(0, 3).map((e, i) => (
              <div key={i} className={`w-2 h-2 rounded-full ${urgencyColors[e.urgency]}`} />
            ))}
            {day.length > 3 && (
              <span className="text-xs text-gray-800 dark:text-gray-400">+{day.length - 3}</span>
            )}
          </motion.div>
        );
      }
    }
    return null;
  };

  const onClickDay = (d: Date) => {
    setSelectedDate(d);
    const day = events.filter((e) => e.date.toDateString() === d.toDateString());
    setDetailedEvent(day.length ? day : null);
  };

  const groupBy = (arr: any[]) =>
    arr.reduce((acc, cur) => {
      (acc[cur.category] = acc[cur.category] || []).push(cur);
      return acc;
    }, {} as Record<string, any[]>);

  const totalPrice = (arr: any[]) =>
    arr.reduce((sum, e) => sum + (parseFloat(e.price) || 0), 0).toFixed(2);

  return (
    <Card className="bg-white dark:bg-green-800 border border-gray-300 dark:border-gray-700 shadow-lg rounded-xl">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <div className="bg-blue-600 p-2 rounded-lg">
            <CalendarIcon size={18} className="text-white" />
          </div>
          <CardTitle className="text-xl text-gray-900 dark:text-white">Grocery Calendar</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-600" />
          </div>
        ) : error ? (
          <div className="text-center p-6">
            <AlertCircle size={40} className="mx-auto text-red-500 mb-2" />
            <p className="text-gray-700 dark:text-gray-400">{error}</p>
          </div>
        ) : (
          <>
            <Calendar
              onChange={setSelectedDate}
              value={selectedDate}
              onClickDay={onClickDay}
              tileContent={tileContent}
              className="react-calendar bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl shadow-md mb-4"
            />
            <AnimatePresence>
              {detailedEvent && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 shadow rounded-lg"
                >
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                    </h3>
                    <div className="flex items-center space-x-2 text-gray-700 dark:text-gray-400">
                      <ShoppingBag size={16} />
                      <span>{detailedEvent.length} items</span>
                    </div>
                  </div>
                  {Object.entries(groupBy(detailedEvent)).map(([cat, items]) => (
                    <div key={cat} className="mb-4">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-gray-800 dark:text-gray-300 font-medium">{cat}</span>
                        <div className="flex-1 border-t border-gray-300 dark:border-gray-700" />
                      </div>
                      {items.map((it, i) => (
                        <div key={i} className="flex justify-between bg-gray-100 dark:bg-gray-700 p-2 rounded mb-1">
                          <span className="flex items-center space-x-2 text-gray-900 dark:text-gray-100">
                            <div className={`w-2 h-2 rounded-full ${urgencyColors[it.urgency]}`} />
                            <span>{it.item_name}</span>
                          </span>
                          <span className="text-green-700 dark:text-green-400">${it.price}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-3 border-t border-gray-300 dark:border-gray-700">
                    <span className="text-gray-700 dark:text-gray-400">Total</span>
                    <span className="font-semibold text-green-700 dark:text-green-400">${totalPrice(detailedEvent)}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function CalendarPage() {
  const router = useRouter();
  const [theme, setTheme] = useState("light");
  const [userName, setUserName] = useState<string>("");
  const [notifCount, setNotifCount] = useState<number>(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const saved = localStorage.getItem('theme') as "light" | "dark";
    if (saved) setTheme(saved);
  }, []);

  useEffect(() => {
    async function sesh() {
      try {
        const res = await fetch(`${API_URL}/check_session`, { credentials: 'include' });
        if (res.ok) { const d = await res.json(); setUserName(d.user_id || 'User'); setNotifCount(d.notificationCount || 0); }
      } catch {}
    }
    sesh();
  }, []);

  return (
    <div className={`relative min-h-screen ${theme === 'light' ? 'bg-white text-gray-900' : 'bg-gray-900 text-white'} overflow-hidden`}>
      <button onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')} className="fixed top-4 right-4 bg-gray-200 dark:bg-gray-800 p-2 rounded-full shadow z-50 transition-colors">
        {theme === 'light' ? <Moon size={20} className="text-gray-700" /> : <Sun size={20} className="text-yellow-400" />}
      </button>
      <NavBar
  theme={theme}
  toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}

/>
      <div className="flex h-screen pt-16">
        <Sidebar theme={theme} userName={userName} />
        <main className="flex-1 overflow-y-auto p-6">
          <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">Grocery Calendar</h1>
          <CalendarContent />
        </main>
      </div>
    </div>
  );
}
