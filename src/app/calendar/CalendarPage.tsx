"use client";
import React, { useState, useEffect } from "react";
import Calendar from "react-calendar";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Bell,
  User,
  Settings,
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  BarChart2,
  Calendar as CalendarIcon,
  Plus,
  FileText,
  DollarSign,
  ShoppingBag,
  Gift,
  Heart,
  MoreHorizontal,
  ChevronRight,
  MessageCircle,
  Home,
  ChevronDown,
  AlertCircle,
  Info
} from "lucide-react";
import "react-calendar/dist/Calendar.css";
import "./calendar-overrides.css";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

// Remove dummy constant
// const dummyUserName = "John Doe";
// const dummyNotificationCount = 2;

// Define urgency colors as Tailwind classes
const urgencyColors = {
  high: "bg-red-500",
  medium: "bg-yellow-500",
  low: "bg-green-500",
};

function CalendarContent() {
  const [events, setEvents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [detailedEvent, setDetailedEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch predicted groceries data on mount
  useEffect(() => {
    async function fetchPredictedGroceries() {
      setIsLoading(true);
      try {
        const response = await fetch(`${API_URL}/get_predicted_groceries`, {
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch data: ${response.status}`);
        }
        const data = await response.json();
        if (data.predicted_groceries) {
          // Flatten data: each item becomes an event
          const eventsList = Object.values(data.predicted_groceries)
            .flat()
            .map((item) => {
              const estimatedDate = new Date(item.estimated_next_purchase);
              const today = new Date();
              const diffTime = estimatedDate.getTime() - today.getTime();
              const diffDays = Math.ceil(diffTime / (1000 * 3600 * 24));
              // Determine urgency based on days until purchase
              let urgency = "low";
              if (diffDays <= 1) urgency = "high";
              else if (diffDays <= 3) urgency = "medium";
              return {
                title: item.item_name,
                date: estimatedDate,
                category: item.category,
                price: item.price,
                urgency,
              };
            });
          setEvents(eventsList);
        }
        setError(null);
      } catch (err) {
        console.error("Failed to fetch predicted groceries:", err);
        setError("Failed to load your grocery predictions. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchPredictedGroceries();
  }, []);

  // Render dots inside each calendar tile
  const tileContent = ({ date, view }) => {
    if (view === "month") {
      const dayEvents = events.filter(
        (event) => event.date.toDateString() === date.toDateString()
      );
      if (dayEvents.length > 0) {
        return (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-wrap gap-1 mt-1 justify-center"
          >
            {dayEvents.slice(0, 3).map((ev, idx) => (
              <div
                key={idx}
                className={`w-2 h-2 rounded-full ${urgencyColors[ev.urgency]}`}
              ></div>
            ))}
            {dayEvents.length > 3 && (
              <span className="text-xs text-gray-400">
                +{dayEvents.length - 3}
              </span>
            )}
          </motion.div>
        );
      }
    }
    return null;
  };

  // When a day is clicked, show detailed event info
  const onClickDay = (value) => {
    setSelectedDate(value);
    const dayEvents = events.filter(
      (ev) => ev.date.toDateString() === value.toDateString()
    );
    setDetailedEvent(dayEvents.length > 0 ? dayEvents : null);
  };

  // Group events by category for detailed view
  const groupEventsByCategory = (events) => {
    return events.reduce((acc, event) => {
      acc[event.category] = acc[event.category] || [];
      acc[event.category].push(event);
      return acc;
    }, {});
  };

  // Return an icon for a given category (expand as needed)
  const getCategoryIcon = (category) => {
    switch (category.toLowerCase()) {
      case "dairy":
        return "🥛";
      case "produce":
        return "🥦";
      case "meat":
        return "🥩";
      case "bakery":
        return "🍞";
      case "beverages":
        return "🥤";
      default:
        return "🛒";
    }
  };

  // Calculate total price for the detailed events
  const calculateTotalPrice = (events) => {
    return events
      .reduce((sum, event) => sum + (parseFloat(event.price) || 0), 0)
      .toFixed(2);
  };

  return (
    <Card className="bg-black/30 border border-white/10 backdrop-blur-md rounded-xl overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center space-x-2">
          <div className="bg-gradient-to-r from-blue-500 to-purple-500 w-8 h-8 rounded-lg flex items-center justify-center">
            <CalendarIcon size={18} className="text-white" />
          </div>
          <CardTitle className="text-xl bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Grocery Calendar
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center p-6 text-center">
            <AlertCircle size={40} className="text-red-500 mb-2" />
            <p className="text-gray-400">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <Calendar
              onChange={setSelectedDate}
              value={selectedDate}
              onClickDay={onClickDay}
              tileContent={tileContent}
              className="react-calendar bg-black/20 text-white border-0 rounded-xl mb-4"
            />

            <AnimatePresence>
              {detailedEvent && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                  className="mt-4 p-4 bg-black/40 border border-white/10 rounded-lg"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-semibold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                      {selectedDate.toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "short",
                        day: "numeric",
                      })}
                    </h3>
                    <div className="flex items-center space-x-2">
                      <ShoppingBag size={16} className="text-gray-400" />
                      <span className="text-gray-400 text-sm">
                        {detailedEvent.length} items
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {Object.entries(groupEventsByCategory(detailedEvent)).map(
                      ([category, items]) => (
                        <div key={category} className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <span>{getCategoryIcon(category)}</span>
                            <h4 className="text-sm font-medium text-gray-300">
                              {category}
                            </h4>
                            <div className="flex-grow border-t border-gray-700/50 ml-2"></div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {items.map((item, index) => (
                              <motion.div
                                key={index}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: index * 0.05 }}
                                className="flex items-center justify-between bg-white/5 rounded-lg p-2"
                              >
                                <div className="flex items-center space-x-2">
                                  <div
                                    className={`w-2 h-2 rounded-full ${urgencyColors[item.urgency]}`}
                                  ></div>
                                  <span className="text-sm">{item.title}</span>
                                </div>
                                {item.price && (
                                  <span className="text-sm text-green-400">
                                    ${item.price}
                                  </span>
                                )}
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      )
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 flex justify-between items-center">
                    <span className="text-sm text-gray-400">Estimated Total</span>
                    <span className="text-lg font-semibold text-green-400">
                      ${calculateTotalPrice(detailedEvent)}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!detailedEvent && events.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-4 p-4 bg-black/20 border border-white/10 rounded-lg text-center"
              >
                <p className="text-gray-400 text-sm">
                  Select a date to view grocery predictions
                </p>
              </motion.div>
            )}

            {events.length === 0 && !isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-4 p-6 bg-black/20 border border-white/10 rounded-lg text-center"
              >
                <ShoppingBag size={24} className="text-gray-500 mx-auto mb-2" />
                <p className="text-gray-400 mb-2">
                  No grocery predictions available yet
                </p>
                <button className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors">
                  Import Your Shopping History
                </button>
              </motion.div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function CalendarPage() {
  const router = useRouter();
  // Fetch actual user session data instead of using dummy values
  const [userName, setUserName] = useState("");
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    async function fetchSession() {
      try {
        const response = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
        if (response.ok) {
          const data = await response.json();
          // Update these properties as per your API's response
          setUserName(data.username || data.user_id || "User");
          setNotificationCount(data.notificationCount || 0);
        }
      } catch (error) {
        console.error("[CalendarPage] Failed to fetch session data:", error);
      }
    }
    fetchSession();
  }, []);

  const [categories, setCategories] = useState(["all", "dairy", "bakery", "produce"]);
  const [filteredCategory, setFilteredCategory] = useState("all");

  return (
    <div className="relative min-h-screen bg-gray-900 text-white overflow-hidden">
      {/* Background effects */}
      <motion.div
        animate={{ 
          opacity: [0.3, 0.6, 0.3],
          scale: [1, 1.2, 1],
          rotate: [0, 45, 0]
        }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full blur-3xl"
      />
      <motion.div
        animate={{ 
          opacity: [0.2, 0.5, 0.2],
          scale: [1.2, 1, 1.2],
          rotate: [0, -45, 0]
        }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400 to-purple-600 rounded-full blur-3xl"
      />

      {/* Top Navigation */}
      <nav className="fixed top-0 w-full bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="text-xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
            Calendar
          </div>
          <div className="flex items-center space-x-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
              onClick={() => router.push("/profile")}
            >
              <User size={20} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
              onClick={() => router.push("/settings")}
            >
              <Settings size={20} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
            >
              <Bell size={20} />
              {notificationCount > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-xs text-white rounded-full px-1.5">
                  {notificationCount}
                </span>
              )}
            </motion.button>
          </div>
        </div>
      </nav>

      {/* Main layout with sidebar */}
      <div className="flex h-screen pt-16">
        {/* Sidebar */}
        <motion.div
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="hidden lg:block w-64 h-full bg-black/20 backdrop-blur-md border-r border-white/10"
        >
          <div className="p-4">
            <div className="flex items-center space-x-3 mb-8 p-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                <User size={24} />
              </div>
              <div>
                <p className="font-medium">{userName}</p>
                <p className="text-xs text-gray-400">Premium Member</p>
              </div>
            </div>
            <nav className="space-y-1">
              {[
                { icon: <LayoutDashboard size={18} />, label: "Dashboard", active: false, href: "/dashboard" },
                { icon: <ShoppingCart size={18} />, label: "Groceries", active: false, href: "/smart_groceries" },
                {
                  icon: <Heart size={18} />,
                  label: "Meals",
                  href: "/nutrition_dashboard",
                },
                { icon: <Receipt size={18} />, label: "Invoices", active: false, href: "/invoices" },
                { icon: <CalendarIcon size={18} />, label: "Calendar", active: true, href: "/calendar" },
              ].map((item, index) => (
                <motion.a
                  key={index}
                  whileHover={{ x: 5 }}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    item.active ? "bg-white/10 text-white" : "text-gray-300 hover:bg-white/5"
                  }`}
                  href={item.href}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.active && (
                    <motion.div
                      layoutId="activeTab"
                      className="w-1 h-6 bg-gradient-to-b from-blue-400 to-purple-400 rounded-full ml-auto"
                    />
                  )}
                </motion.a>
              ))}
            </nav>
          </div>
        </motion.div>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-5xl mx-auto">
            <h1 className="text-3xl font-bold mb-6">Grocery Calendar</h1>
            {/* Render your calendar card */}
            <CalendarContent />
          </div>
        </main>
      </div>
    </div>
  );
}
