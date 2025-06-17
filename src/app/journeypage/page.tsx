"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  ChevronDown,
  Sparkles,
  X,
  TrendingUp,
  Award,
  BookOpen,
  PieChart, // New icon for wrap-up details
  ShoppingBag, // New icon for wrap-up details
} from "lucide-react";

// --- Component & Hook Imports ---
import { supabase } from "@/lib/supabaseClient"; // Assuming supabase client is here
import useSupabaseSession from "@/lib/useSupabaseSession";
import Sidebar from "../components/Sidebar";
import NavBar from "../components/Header";

// This URL is kept for fetching wrap-up data, which is separate from invoices
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

// --- Data Interfaces (Updated) ---

// Represents an item within an invoice, based on your grocery_items table
interface InvoiceItem {
  item_name: string;
  quantity: number;
  price: number;
}

// Represents a single invoice from your 'invoices' table, enriched with items
interface Invoice {
  id: string;
  purchase_date: string;
  source: string; // e.g., 'Woolworths', 'Coles'
  total: number;
  items: InvoiceItem[];
}

// Represents a past wrap-up with more detailed data fields
interface PastWrapUp {
  id: string;
  created_at: string;
  title: string;
  summary: string;
  wrapup_data?: {
    total_spent: number;
    points: number;
    diet_score: string;
    // --- NEW: More detailed fields for the modal ---
    top_categories?: { category: string; amount: number }[];
    most_frequent_item?: { name: string; count: number };
  };
}

// --- Sub-Components (With Updates) ---

// 1. Collapsible Invoice Card (Updated to handle new data structure)
const InvoiceCard = ({ invoice }: { invoice: Invoice }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      layout
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden"
    >
      <div
        className="p-6 flex justify-between items-center cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center">
          <div className="bg-emerald-100 dark:bg-emerald-900 p-3 rounded-full mr-4">
            <FileText className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
              {invoice.source} Purchase
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {new Date(invoice.purchase_date).toLocaleDateString()} - $
              {invoice.total.toFixed(2)}
            </p>
          </div>
        </div>
        <motion.div animate={{ rotate: isExpanded ? 180 : 0 }}>
          <ChevronDown className="w-5 h-5 text-gray-400" />
        </motion.div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-6 pb-6"
          >
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <h4 className="font-semibold text-sm mb-3 text-gray-600 dark:text-gray-300">Items ({invoice.items.length})</h4>
              <ul className="space-y-2">
                {invoice.items.map((item, index) => (
                  <li
                    key={index}
                    className="flex justify-between items-center text-sm"
                  >
                    <span className="text-gray-700 dark:text-gray-300">
                      {item.item_name} (x{item.quantity})
                    </span>
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// 2. Wrap-Up Card for the Grid (No changes needed)
const WrapUpCard = ({ wrapUp, onClick }: { wrapUp: PastWrapUp; onClick: () => void; }) => (
    <motion.div
      whileHover={{ y: -5, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)" }}
      className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-md cursor-pointer group"
      onClick={onClick}
    >
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-2">{wrapUp.title}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {new Date(wrapUp.created_at).toLocaleDateString()}
          </p>
        </div>
         <Sparkles className="w-6 h-6 text-purple-400 group-hover:text-purple-500 transition-colors" />
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mt-4 line-clamp-2">
        {wrapUp.summary}
      </p>
       <div className="text-right mt-4 text-sm font-semibold text-emerald-600 dark:text-emerald-400 group-hover:underline">
        View Details &rarr;
      </div>
    </motion.div>
  );

// 3. Modal to display a past wrap-up's details (Updated for more details)
const WrapUpDetailModal = ({
  isOpen,
  onClose,
  data,
}: {
  isOpen: boolean;
  onClose: () => void;
  data: PastWrapUp | null;
}) => {
  if (!isOpen || !data || !data.wrapup_data) return null;
  const { title, wrapup_data } = data;

  const DetailItem = ({ icon, label, value, color }: any) => (
     <div className={`bg-white/50 dark:bg-gray-900/50 p-6 rounded-2xl text-center shadow-inner`}>
      <div className={`inline-block p-3 rounded-full bg-gradient-to-br ${color} mb-4`}>
        {icon}
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-800 dark:text-white">{value}</p>
    </div>
  );

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-50 dark:bg-gray-800 rounded-3xl w-full max-w-2xl shadow-2xl relative"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="p-8 md:p-12">
            <h2 className="text-center text-3xl font-bold text-gray-800 dark:text-white mb-2">{title}</h2>
            <p className="text-center text-gray-500 dark:text-gray-400 mb-8">A look back at your shopping highlights.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
               <DetailItem 
                icon={<TrendingUp className="w-6 h-6 text-white"/>} 
                label="Total Spent" 
                value={`$${wrapup_data.total_spent.toLocaleString()}`}
                color="from-green-400 to-emerald-500"
              />
               <DetailItem 
                icon={<Award className="w-6 h-6 text-white"/>} 
                label="Points Earned" 
                value={wrapup_data.points.toLocaleString()}
                color="from-yellow-400 to-orange-500"
              />
               <DetailItem 
                icon={<Sparkles className="w-6 h-6 text-white"/>} 
                label="Health Score" 
                value={wrapup_data.diet_score}
                color="from-sky-400 to-blue-500"
              />
            </div>

            {/* --- NEW: Added details section --- */}
            <div className="space-y-6 bg-white/50 dark:bg-gray-900/50 p-6 rounded-2xl">
                {wrapup_data.most_frequent_item && (
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-full bg-gradient-to-br from-purple-400 to-pink-500">
                           <ShoppingBag className="w-6 h-6 text-white"/>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600 dark:text-gray-300">Top Purchase</p>
                            <p className="font-bold text-lg text-gray-800 dark:text-white">{wrapup_data.most_frequent_item.name}</p>
                        </div>
                    </div>
                )}
                {wrapup_data.top_categories && wrapup_data.top_categories.length > 0 && (
                     <div>
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-3 rounded-full bg-gradient-to-br from-cyan-400 to-teal-500">
                                <PieChart className="w-6 h-6 text-white"/>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-300">Top Categories</p>
                            </div>
                        </div>
                        <ul className="space-y-2 text-sm">
                            {wrapup_data.top_categories.map(cat => (
                                <li key={cat.category} className="flex justify-between items-center bg-gray-100 dark:bg-gray-800 p-2 rounded-lg">
                                    <span className="text-gray-700 dark:text-gray-200">{cat.category}</span>
                                    <span className="font-medium text-gray-800 dark:text-white">${cat.amount.toFixed(2)}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
            
             <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-8">
              Full details are available on the main Wrap-Up page.
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// --- Main Page Component (Updated Data Fetching) ---
export default function JourneyPage() {
  const { session } = useSupabaseSession();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [pastWrapUps, setPastWrapUps] = useState<PastWrapUp[]>([]);
  const [selectedWrapUp, setSelectedWrapUp] = useState<PastWrapUp | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Load and apply theme from localStorage
  useEffect(() => {
    const savedTheme = (localStorage.getItem("theme") as "light" | "dark") || "light";
    setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);
  
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  // --- NEW: Rewritten data fetching logic ---
  useEffect(() => {
    if (!session?.user?.id) return;
    
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const userId = session.user.id;

        // --- Step 1: Fetch invoices and past wrap-ups in parallel ---
        const [invoiceListRes, wrapUpRes] = await Promise.all([
           supabase
            .from('invoices')
            .select('id, purchase_date, source')
            .eq('user_id', userId)
            .order('purchase_date', { ascending: false }),
          fetch(`${API_URL}/get_past_wrapups`, { credentials: "include" }),
        ]);

        if (invoiceListRes.error) throw new Error(`Failed to fetch invoices: ${invoiceListRes.error.message}`);
        if (wrapUpRes.ok) setPastWrapUps(await wrapUpRes.json());
        
        // --- Step 2: Fetch items for each invoice ---
        // Note: Assumes 'grocery_items' has an 'invoice_id' column.
        // If not, you'd need to link by user_id and purchase_date, which can be less reliable.
        const enrichedInvoices = await Promise.all(
            (invoiceListRes.data || []).map(async (invoice) => {
                const { data: items, error: itemsError } = await supabase
                    .from('grocery_items')
                    .select('item_name, quantity, price')
                    .eq('invoice_id', invoice.id); // This is the crucial link

                if (itemsError) {
                    console.error(`Failed to fetch items for invoice ${invoice.id}:`, itemsError);
                    return { ...invoice, items: [], total: 0 };
                }

                const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                return { ...invoice, items, total };
            })
        );
        
        setInvoices(enrichedInvoices as Invoice[]);

      } catch (err: any) {
        console.error("Failed to fetch journey data:", err);
        setError("Could not load your journey data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [session]);

  const handleWrapUpClick = async (wrapUp: PastWrapUp) => {
    try {
        const res = await fetch(`${API_URL}/get_wrapup_details/${wrapUp.id}`, { credentials: 'include' });
        if (!res.ok) throw new Error("Failed to fetch wrap-up details");
        const detailedData: PastWrapUp = await res.json();
        
        setSelectedWrapUp(detailedData);
        setIsModalOpen(true);
    } catch (error) {
        console.error(error);
        setSelectedWrapUp(wrapUp); 
        setIsModalOpen(true);
    }
  };
  
  return (
    <div className={`flex min-h-screen ${theme === 'light' ? 'bg-gray-50 text-gray-800' : 'bg-gray-900 text-white'}`}>
       <Sidebar theme={theme} userName={session?.user?.id || 'User'} />
      <div className="flex-1 flex flex-col">
        <NavBar theme={theme} toggleTheme={toggleTheme} />
        <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold mb-4">Your Journey</h1>
            <p className="text-gray-600 dark:text-gray-400 mb-12 max-w-2xl">
              Review your spending with recent invoices and look back at your personalized grocery wrap-ups over time.
            </p>

            {loading ? (
                <p className="text-center text-gray-500 dark:text-gray-400">Loading your history...</p>
            ) : error ? (
                <p className="text-center text-red-500">{error}</p>
            ) : (
              <div className="space-y-12">
                <section>
                  <h2 className="text-2xl font-semibold mb-6">Recent Invoices</h2>
                   {/* --- NEW: Display a list of invoices --- */}
                  {invoices.length > 0 ? (
                    <div className="space-y-6">
                        {invoices.map((invoice) => (
                           <InvoiceCard key={invoice.id} invoice={invoice} />
                        ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                       <FileText className="mx-auto w-12 h-12 text-gray-300 dark:text-gray-600 mb-4"/>
                       <p className="text-gray-500 dark:text-gray-400">No invoices found.</p>
                       <p className="text-sm text-gray-400 dark:text-gray-500">Your purchases will appear here once an invoice is processed.</p>
                    </div>
                  )}
                </section>

                <section>
                  <h2 className="text-2xl font-semibold mb-6">Past Wrap-Ups</h2>
                  {pastWrapUps.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {pastWrapUps.map((wrapUp) => (
                        <WrapUpCard
                          key={wrapUp.id}
                          wrapUp={wrapUp}
                          onClick={() => handleWrapUpClick(wrapUp)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-2xl shadow-sm">
                       <BookOpen className="mx-auto w-12 h-12 text-gray-300 dark:text-gray-600 mb-4"/>
                      <p className="text-gray-500 dark:text-gray-400">No past wrap-ups found yet.</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">They will appear here once generated.</p>
                    </div>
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