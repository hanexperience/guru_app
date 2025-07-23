"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  ChevronDown,
  ChevronUp,
  Sparkles,
  X,
  TrendingUp,
  Award,
  BookOpen,
  PieChart,
  ShoppingBag,
  Target,
  MessageSquare,
  Calendar,
  Receipt,
  Eye,
  EyeOff,
} from "lucide-react";

// --- Component & Hook Imports ---
import { supabase } from "@/lib/supabaseClient";
import useSupabaseSession from "@/lib/useSupabaseSession";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";
import { API_URL } from '@/lib/config';

// --- Data Interfaces ---
interface InvoiceItem {
  item_name: string;
  quantity: number;
  price: number;
}

interface Invoice {
  id: string;
  purchase_date: string;
  source: string;
  total: number;
  items: InvoiceItem[];
}

interface PastWrapUp {
  id: string;
  created_at: string;
  title: string;
  summary: string;
  diet_alignment: string;
  wrapup_data?: {
    total_spent: number;
    total_items: number;
    points_earned: number;
    top_categories: {
      category: string;
      count: number;
      amount: number;
    }[];
    most_frequent_item: {
      name: string;
      count: number;
    };
  };
}

// --- Enhanced Sub-Components ---

const StatsCard = ({ icon, label, value, trend, color }: any) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    className={`bg-gradient-to-br ${color} p-6 rounded-3xl shadow-lg text-white relative overflow-hidden`}
  >
    <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full transform translate-x-8 -translate-y-8"></div>
    <div className="relative z-10">
      <div className="flex items-center justify-between mb-2">
        {icon}
        {trend && (
          <span className="text-xs bg-white/20 px-2 py-1 rounded-full">
            {trend}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold mb-1">{value}</p>
      <p className="text-sm opacity-90">{label}</p>
    </div>
  </motion.div>
);

const EnhancedWrapUpCard = ({ wrapUp, onClick }: { wrapUp: PastWrapUp; onClick: () => void; }) => (
  <motion.div
    whileHover={{ 
      y: -8, 
      boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)" 
    }}
    className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl overflow-hidden cursor-pointer group border border-gray-100 dark:border-gray-700"
    onClick={onClick}
  >
    <div className="p-6">
      <div className="flex justify-between items-start mb-4">
        <div className="bg-gradient-to-br from-purple-500 to-pink-500 p-3 rounded-2xl">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div className="text-right">
          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mb-1">
            <Calendar className="w-3 h-3 mr-1" />
            {new Date(wrapUp.created_at).toLocaleDateString()}
          </div>
          <span className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-full">
            AI Analysis
          </span>
        </div>
      </div>
      
      <h3 className="font-bold text-xl text-gray-800 dark:text-white mb-3 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
        {wrapUp.title}
      </h3>
      
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 line-clamp-3 leading-relaxed">
        {wrapUp.summary}
      </p>
      
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center">
          <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
            ${wrapUp.wrapup_data?.total_spent?.toFixed(0) || '0'}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Spent</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
            {wrapUp.wrapup_data?.total_items || 0}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Items</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold text-amber-600 dark:text-amber-400">
            {wrapUp.wrapup_data?.points_earned || 0}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Points</div>
        </div>
      </div>
      
      <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
        <span className="text-xs text-gray-500 dark:text-gray-400">
          Top item: {wrapUp.wrapup_data?.most_frequent_item?.name || 'N/A'}
        </span>
        <div className="flex items-center text-purple-600 dark:text-purple-400 group-hover:text-purple-700 dark:group-hover:text-purple-300">
          <span className="text-sm font-medium mr-2">View Details</span>
          <ChevronDown className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </div>
  </motion.div>
);

const InvoiceCard = ({ invoice }: { invoice: Invoice }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const sortedItems = [...invoice.items].sort((a, b) => 
    (b.price > 0 ? 1 : 0) - (a.price > 0 ? 1 : 0)
  );

  return (
    <motion.div
      layout
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow"
    >
      <div 
        className="p-5 flex justify-between items-center cursor-pointer hover:bg-emerald-50 dark:hover:bg-gray-700 transition-colors" // ✅ FIX
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center">
          <div className="bg-gradient-to-br from-emerald-500 to-teal-500 p-3 rounded-xl mr-4">
            <Receipt className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-800 dark:text-white">
              {invoice.source}
            </h3>
            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
              <Calendar className="w-3 h-3 mr-1" />
              {new Date(invoice.purchase_date).toLocaleDateString()}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold text-gray-800 dark:text-white">
            ${invoice.total.toFixed(2)}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {invoice.items.length} items
          </div>
        </div>
        <motion.div 
          animate={{ rotate: isExpanded ? 180 : 0 }}
          className="ml-4"
        >
          <ChevronDown className="w-5 h-5 text-gray-400" />
        </motion.div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-gray-100 dark:border-gray-700"
          >
            <div className="p-5 bg-black-50 dark:bg-gray-750">
              <h4 className="font-medium text-sm mb-3 text-gray-700 dark:text-gray-300">
                Purchase Details
              </h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {/* ✅ FIX: Map over the new 'sortedItems' array */}
                {sortedItems.map((item, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-center py-2 px-3 bg-white dark:bg-gray-800 rounded-lg"
                  >
                    <div className="flex-1">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {item.item_name}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                        ×{item.quantity}
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                      {item.price > 0 ? `$${(item.price * item.quantity).toFixed(2)}` : 'N/A'}
                    </span>
                  </div>
                ))}
              </div>            
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const CollapsibleInvoicesSection = ({ invoices }: { invoices: Invoice[] }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  
  const displayedInvoices = showAll ? invoices : invoices.slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden"
    >
      <div 
        className="p-5 flex justify-between items-center cursor-pointer hover:bg-emerald-50 dark:hover:bg-gray-700 transition-colors" // ✅ FIX
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="bg-gradient-to-br from-blue-500 to-indigo-500 p-3 rounded-2xl mr-4">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
          Recent Purchases
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
          {invoices.length} invoice{invoices.length !== 1 ? 's' : ''} found
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4 ml-8">
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-800 dark:text-white">
          ${invoices.reduce((sum, inv) => sum + inv.total, 0).toFixed(2)}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Total Spent</div>
            </div>
            <motion.div 
              animate={{ rotate: isExpanded ? 180 : 0 }}
              className="text-gray-400"
            >
              {isExpanded ? <ChevronUp className="w-6 h-6" /> : <ChevronDown className="w-6 h-6" />}
            </motion.div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-gray-100 dark:border-gray-700"
          >
            <div className="p-6 space-y-4 bg-gray-50 dark:bg-gray-750">
              {displayedInvoices.map((invoice, index) => (
                <motion.div
                  key={invoice.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <InvoiceCard invoice={invoice} />
                </motion.div>
              ))}
              
              {invoices.length > 3 && (
                <div className="text-center pt-4">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAll(!showAll);
                    }}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors"
                  >
                    {showAll ? (
                      <>
                        <EyeOff className="w-4 h-4 mr-2" />
                        Show Less
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 mr-2" />
                        Show All {invoices.length} Invoices
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// --- Enhanced Modal Component ---
const WrapUpDetailModal = ({
  isOpen,
  onClose,
  data,
}: {
  isOpen: boolean;
  onClose: () => void;
  data: PastWrapUp | null;
}) => {
  if (!isOpen || !data) return null;

  const { 
    title = "Grocery Wrap-Up", 
    summary = "No summary available.", 
    diet_alignment = "No dietary alignment analysis available.",
    wrapup_data,
    created_at
  } = data;

  const DetailItem = ({ icon, label, value, color }: any) => (
    <div className={`bg-white/80 dark:bg-gray-900/80 p-6 rounded-3xl text-center shadow-lg backdrop-blur-sm`}>
      <div className={`inline-block p-4 rounded-full bg-gradient-to-br ${color} mb-4`}>
        {icon}
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{label}</p>
      <p className="text-2xl font-bold text-gray-800 dark:text-white">{value}</p>
    </div>
  );

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-3xl w-full max-w-4xl shadow-2xl relative max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute top-6 right-6 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-2 text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100 z-10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="p-8 md:p-12">
            <div className="text-center mb-10">
              <div className="inline-block bg-gradient-to-br from-purple-500 to-pink-500 p-4 rounded-full mb-4">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-4xl font-bold text-gray-800 dark:text-white mb-2">{title}</h2>
              <p className="text-gray-500 dark:text-gray-400">Generated on {new Date(created_at).toLocaleDateString()}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
              <DetailItem 
                icon={<TrendingUp className="w-7 h-7 text-white"/>} 
                label="Total Spent" 
                value={`$${(wrapup_data?.total_spent ?? 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`}
                color="from-green-400 to-emerald-500"
              />
              <DetailItem 
                icon={<ShoppingBag className="w-7 h-7 text-white"/>} 
                label="Total Items" 
                value={wrapup_data?.total_items ?? 0}
                color="from-sky-400 to-blue-500"
              />
              <DetailItem 
                icon={<Award className="w-7 h-7 text-white"/>} 
                label="Points Earned" 
                value={(wrapup_data?.points_earned ?? 0).toLocaleString()}
                color="from-yellow-400 to-orange-500"
              />
              <DetailItem 
                icon={<Target className="w-7 h-7 text-white"/>} 
                label="Top Item" 
                value={wrapup_data?.most_frequent_item?.name ?? 'N/A'}
                color="from-red-400 to-rose-500"
              />
            </div>

            <div className="grid lg:grid-cols-2 gap-8 mb-8">
              <div className="bg-white/80 dark:bg-gray-900/80 p-8 rounded-3xl shadow-lg backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-6">
                  <MessageSquare className="w-7 h-7 text-purple-500" />
                  <h3 className="text-2xl font-semibold text-gray-800 dark:text-white">Monthly Summary</h3>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-lg">{summary}</p>
              </div>

              <div className="bg-white/80 dark:bg-gray-900/80 p-8 rounded-3xl shadow-lg backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-6">
                  <Sparkles className="w-7 h-7 text-amber-500" />
                  <h3 className="text-2xl font-semibold text-gray-800 dark:text-white">Dietary Alignment</h3>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-lg">{diet_alignment}</p>
              </div>
            </div>

            <div className="bg-white/80 dark:bg-gray-900/80 p-8 rounded-3xl shadow-lg backdrop-blur-sm">
              <div className="flex items-center gap-3 mb-6">
                <PieChart className="w-7 h-7 text-cyan-500"/>
                <h3 className="text-2xl font-semibold text-gray-800 dark:text-white">Spending Breakdown</h3>
              </div>
              <div className="space-y-4">
                {(wrapup_data?.top_categories ?? []).length > 0 ? (wrapup_data.top_categories.map((cat, index) => (
                  <div key={cat.category} className="bg-white/50 dark:bg-gray-800/50 p-4 rounded-2xl">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold text-gray-700 dark:text-gray-200">{cat.category}</span>
                      <span className="font-bold text-gray-800 dark:text-white">${(cat.amount ?? 0).toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${((cat.amount ?? 0) / (wrapup_data?.total_spent || 1)) * 100}%` }}
                        transition={{ delay: index * 0.1, duration: 0.8 }}
                        className="bg-gradient-to-r from-cyan-500 to-blue-500 h-3 rounded-full"
                      />
                    </div>
                  </div>
                ))) : (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-8">No category spending data available.</p>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// --- Main Component ---
export default function JourneyPage() {
  const { session } = useSupabaseSession();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [pastWrapUps, setPastWrapUps] = useState<PastWrapUp[]>([]);
  const [savedListItems, setSavedListItems] = useState<{ item_name: string; quantity: number }[]>([]); // ✅ ADD THIS
  const [selectedWrapUp, setSelectedWrapUp] = useState<PastWrapUp | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [authToken, setAuthToken] = useState<string | null>(null);

    useEffect(() => {
    // We can't do anything without a Supabase user session
    if (!session?.user?.id) {
      return;
    }

    const loginToBackend = async () => {
      try {
        console.log("Supabase session found, logging into backend...");
        const response = await fetch(`${API_URL}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: session.user.id })
        });

        if (!response.ok) {
          throw new Error('Backend login failed. Status: ' + response.status);
        }

        const data = await response.json();
        
        // This is the crucial step that was missing
        setAuthToken(data.token); 
        
        console.log("Successfully stored backend auth token.");
      } catch (error) {
        console.error("Failed to log in to backend:", error);
        setError("Could not authenticate with the server.");
      }
    };

    loginToBackend();
  }, [session]); 
  useEffect(() => {
    const savedTheme = (localStorage.getItem("theme") as "light" | "dark") || "light";
    setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);
  
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');


  useEffect(() => {
    // We only need the main Supabase session to make our authenticated calls.
    if (!session?.access_token) {
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const userId = session.user.id;
        
        const [invoicesRes, wrapUpRes] = await Promise.all([
          // This RPC call is correctly authenticated by the Supabase client library.
          supabase.rpc('get_invoices_with_details', { p_user_id: userId }),

          // This fetch call now uses the session's access token directly.
          fetch(`${API_URL}/get_past_wrapups`, {
            headers: {
              'Authorization': `Bearer ${session.access_token}`
            }
          }),
        ]);

        // Process invoices response
        if (invoicesRes.error) {
          throw new Error(`Failed to fetch invoices: ${invoicesRes.error.message}`);
        }
        setInvoices(invoicesRes.data as Invoice[]);

        // Process wrap-ups response
        if (wrapUpRes.ok) {
          setPastWrapUps(await wrapUpRes.json());
        } else {
          const errorData = await wrapUpRes.text();
          throw new Error(`Failed to fetch past wrap-ups (Status: ${wrapUpRes.status}): ${errorData}`);
        }

      } catch (err: any) {
        console.error("Failed to fetch journey data:", err);
        setError("Could not load your journey data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [session]);
  
  const handleWrapUpClick = (wrapUp: PastWrapUp) => {
    setSelectedWrapUp(wrapUp);
    setIsModalOpen(true);
  };

  const totalSpent = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const totalItems = invoices.reduce((sum, inv) => sum + inv.items.length, 0);

const SavedListCard = ({ items }: { items: { item_name: string; quantity: number }[] }) => {
  if (items.length === 0) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 p-8"
    >
      <div className="flex items-center mb-6">
        <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-3 rounded-2xl mr-4">
          <ShoppingBag className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Your Shopping List</h2>
          <p className="text-gray-600 dark:text-gray-400">{items.length} items currently in your list</p>
        </div>
      </div>
      <div className="space-y-3 max-h-48 overflow-y-auto">
        {items.map((item, index) => (
          <div key={index} className="flex justify-between items-center py-2 px-3 bg-gray-50 dark:bg-gray-750 rounded-lg">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{item.item_name}</span>
            <span className="text-sm font-bold bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
              Qty: {item.quantity}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

  return (
    <div className={`flex min-h-screen ${theme === 'light' ? 'bg-gradient-to-br from-gray-50 to-gray-100' : 'bg-gradient-to-br from-gray-900 to-gray-800'}`}>
      <div className="hidden lg:block">
      <Sidebar theme={theme} userName={session?.user?.id || 'User'} /></div>
      <div className="flex-1 flex flex-col">
        <NavBar theme={theme} toggleTheme={toggleTheme} />
        <main className="flex-1 p-6 lg:p-10 overflow-y-auto mt-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* Header Section */}
            <div className="mb-12">
              <h1 className="text-5xl font-bold mb-4 text-gray-900 dark:text-gray-500">
                My Journey
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl">
                Discover insights from your generated wrap-ups and track your spending patterns over time.
              </p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                <span className="ml-4 text-gray-600 dark:text-gray-400">Loading your journey...</span>
              </div>
            ) : error ? (
              <div className="text-center py-20">
                <div className="bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-2xl p-8 max-w-md mx-auto">
                  <p className="text-red-600 dark:text-red-400">{error}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-12">
                {/* Quick Stats */}
                {(invoices.length > 0 || pastWrapUps.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <StatsCard
                      icon={<Sparkles className="w-6 h-6" />}
                      label="AI Wrap-ups Generated"
                      value={pastWrapUps.length}
                      color="from-purple-500 to-pink-500"
                    />
                    <StatsCard
                      icon={<TrendingUp className="w-6 h-6" />}
                      label="Total Spent"
                      value={`$${totalSpent.toFixed(2)}`}
                      color="from-emerald-500 to-teal-500"
                    />
                    <StatsCard
                      icon={<ShoppingBag className="w-6 h-6" />}
                      label="Items Purchased"
                      value={totalItems}
                      color="from-blue-500 to-indigo-500"
                    />
                  </div>
                )}

                <SavedListCard items={savedListItems} />

                {/* Wrap-ups Section */}
                <section>
                  <div className="flex items-center mb-8">
                    <div className="bg-gradient-to-br from-purple-500 to-pink-500 p-3 rounded-2xl mr-4">
                      <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-gray-600 dark:text-grey">Wrap-ups</h2>
                      <p className="text-gray-600 dark:text-gray-400">Your personalized spending insights</p>
                    </div>
                  </div>
                  
                  {pastWrapUps.length > 0 ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
                      {pastWrapUps.map((wrapUp, index) => (
                        <motion.div
                          key={wrapUp.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <EnhancedWrapUpCard
                            wrapUp={wrapUp}
                            onClick={() => handleWrapUpClick(wrapUp)}
                          />
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-16 bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700"
                    >
                      <div className="bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 p-6 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                        <BookOpen className="w-12 h-12 text-purple-600 dark:text-purple-400" />
                      </div>
                      <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">No Wrap-ups Yet</h3>
                      <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                        Your AI-generated insights will appear here once you start uploading invoices and our system processes them.
                      </p>
                    </motion.div>
                  )}
                </section>

                {/* Invoices Section */}
                <section>
                  {invoices.length > 0 ? (
                    <CollapsibleInvoicesSection invoices={invoices} />
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                      className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 p-12 text-center"
                    >
                      <div className="bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 p-6 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                        <FileText className="w-12 h-12 text-blue-600 dark:text-blue-400" />
                      </div>
                      <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">No Invoices Found</h3>
                      <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                        Upload your first grocery receipt to start tracking your spending and get personalized insights.
                      </p>
                    </motion.div>
                  )}
                </section>
              </div>
            )}
          </motion.div>
        </main>
      </div>

      <WrapUpDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        data={selectedWrapUp}
      />
    </div>
  );
}