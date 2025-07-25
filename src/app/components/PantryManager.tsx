"use client";
import React, { useEffect, useState } from "react";
import { format, parseISO, isBefore, addDays, differenceInDays } from "date-fns";
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Edit2,
  Trash2,
  AlertTriangle,
  Plus,
  Clock,
  Calendar,
  ShoppingBag
} from 'lucide-react';
import useSupabaseSession from '@/lib/useSupabaseSession'
import { API_URL } from '@/lib/config';


type PantryItem = {
  name: string;
  expiration_date: string | null;
  used?: boolean;
};

// Simple loading and error components
const Spinner = () => (
  <div className="flex justify-center items-center py-8">
    <div className="animate-spin h-8 w-8 border-4 border-gray-300 border-t-transparent rounded-full" />
  </div>
);

const ErrorBox = ({ message }: { message: string }) => (
  <div className="bg-red-100 text-red-800 p-4 rounded mb-4">
    Error: {message}
  </div>
);

export default function PantryManager() {
  const { session, userId, loading: authLoading } = useSupabaseSession();
  const [dataLoading, setDataLoading] = useState(true);
  const [items, setItems] = useState<PantryItem[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemDate, setNewItemDate] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeView, setActiveView] = useState<'expiring' | 'all' | 'expired'>('expiring');
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading || !session?.access_token) return; 
    
    setDataLoading(true);
    
    const headers = {
      'Authorization': `Bearer ${session.access_token}`
    };

    // ✅ FIX 1: Change the endpoint from /get_ordered_groceries to /get_predicted_groceries
    fetch(`${API_URL}/get_predicted_groceries`, { headers })
      .then(async res => {
        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`API Error: ${res.status} - ${errorText}`);
        }
        return res.json();
      })
      .then(json => {
            // ✅ FIX 2: Change the key to match the new endpoint's response
            const grouped = json.predicted_groceries || {};
            const mapped: PantryItem[] = Object.values(grouped)
              .flat()
              .map((r: any) => ({
                name: r.item_name,
                // ✅ FIX 3: Use the more logical 'estimated_next_purchase' date for the pantry
                expiration_date: r.estimated_next_purchase,
                used: false,
              }));
            setItems(mapped);
      })
      .catch(err => setError(err.message))
      .finally(() => setDataLoading(false));
  }, [authLoading, session]);
  
  // Date boundaries
  const today = new Date();
  const soonThreshold = addDays(today, 7);

  // CRUD handlers
  const updateItemExpiration = () => {
    if (!editing || !session?.access_token) return;
    fetch(`${API_URL}/update_pantry_item`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}` // ✅ ADDED
      },
      body: JSON.stringify({ item_name: editing, expiration_date: newDate || null })
    })
      .then(r => { if (!r.ok) throw new Error(`Status ${r.status}`); })
      .then(() => {
        setItems(curr => curr.map(i => i.name === editing ? { ...i, expiration_date: newDate } : i));
        setEditing(null);
      })
      .catch(err => alert(`Error updating item: ${err.message}`));
  };

  const addNewItem = () => {
    if (!newItemName.trim() || !session?.access_token) return;
    fetch(`${API_URL}/update_pantry_item`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}` // ✅ ADDED
      },
      body: JSON.stringify({ item_name: newItemName, expiration_date: newItemDate || null })
    })
      .then(r => { if (!r.ok) throw new Error(`Status ${r.status}`); })
      .then(() => {
        setItems(curr => [...curr, { name: newItemName, expiration_date: newItemDate, used: false }]);
        setNewItemName("");
        setNewItemDate("");
        setShowAddForm(false);
      })
      .catch(err => alert(`Error adding item: ${err.message}`));
  };

  const removeItem = (name: string) => {
    if (!session?.access_token) return;
    fetch(`${API_URL}/update_pantry_item`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}` // ✅ ADDED
      },
      body: JSON.stringify({ item_name: name, remove: true })
    })
      .then(r => { if (!r.ok) throw new Error(`Status ${r.status}`); })
      .then(() => setItems(curr => curr.map(i => i.name === name ? { ...i, used: true } : i)))
      .catch(err => alert(`Error removing item: ${err.message}`));
  };
  // Normalize
  const list = Array.isArray(items) ? items : [];

  // Buckets
  const expiredItems = list.filter(i => !i.used && i.expiration_date && isBefore(parseISO(i.expiration_date), today));
  const expiringItems = list.filter(i =>
    !i.used &&
    i.expiration_date &&
    !isBefore(parseISO(i.expiration_date), today) &&
    isBefore(parseISO(i.expiration_date), soonThreshold)
  );
  const goodItems = list.filter(i =>
    !i.used &&
    (!i.expiration_date || (
      !isBefore(parseISO(i.expiration_date), today) &&
      !isBefore(parseISO(i.expiration_date), soonThreshold)
    ))
  );

  // Sort expiring
  const sortedExpiringItems = expiringItems.slice().sort((a, b) => {
    if (!a.expiration_date) return 1;
    if (!b.expiration_date) return -1;
    return new Date(a.expiration_date).getTime() - new Date(b.expiration_date).getTime();
  });

  // Merge all
  const allItems = [...sortedExpiringItems, ...goodItems, ...expiredItems];

  // Badge util
  const getExpirationBadge = (date: string | null) => {
    if (!date) return null;
    const days = differenceInDays(parseISO(date), today);
    if (days < 0) return <span className="px-2 py-1 bg-red-600/80 text-white rounded">Expired</span>;
    if (days <= 2) return <span className="px-2 py-1 bg-red-500/80 text-white rounded">{days === 0 ? "Today" : `${days} days`}</span>;
    if (days <= 7) return <span className="px-2 py-1 bg-amber-500/80 text-white rounded">{days} days</span>;
    return <span className="px-2 py-1 bg-green-600/80 text-white rounded">{days} days</span>;
  };

  // Render helper
  const renderItemsView = () => {
    if (activeView === 'expiring') {
      return (
        <div className="space-y-6">
          {sortedExpiringItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {sortedExpiringItems.map(item => (
                <PantryItemRow key={item.name + item.expiration_date} {...item} badge={getExpirationBadge(item.expiration_date)} />
              ))}
            </div>
          ) : (
            <div className="bg-red-100 border border-red-300 p-8 text-center rounded">No expiring items.</div>
          )}
        </div>
      );
    }
    if (activeView === 'all') {
      return allItems.length > 0 ? (
        <table className="w-full text-sm border-collapse mb-4">
          <thead>
            <tr>
              <th className="px-4 py-2 text-left">Name</th>
              <th className="px-4 py-2 text-left">Expires On</th>
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {allItems.map((item, idx) => (
              <PantryItemRow
                key={`${item.name}-${item.expiration_date}-${idx}`}
                {...item}
                editing={editing === item.name}
                onEditClick={() => { setEditing(item.name); setNewDate(item.expiration_date || ""); }}
                onRemoveClick={() => removeItem(item.name)}
                onSaveClick={updateItemExpiration}
                newDate={newDate}
                setNewDate={setNewDate}
                badge={getExpirationBadge(item.expiration_date)}
              />
            ))}
          </tbody>
        </table>
      ) : (
        <div className="text-center py-8 text-gray-500">No items in your pantry yet.</div>
      );
    }
    if (activeView === 'expired') {
      return expiredItems.length > 0 ? (
        <table className="w-full text-sm border-collapse">
          <thead><tr><th>Name</th><th>Expired On</th></tr></thead>
          <tbody>
            {expiredItems.map(item => (
              <tr key={item.name + item.expiration_date} className="border-t">
                <td className="px-4 py-2">{item.name}</td>
                <td className="px-4 py-2 text-red-500">{format(parseISO(item.expiration_date!), 'MMM d, yyyy')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="bg-green-100 border border-green-300 p-8 text-center rounded">No expired items. Great job!</div>
      );
    }
    return null;
  };

  // Loading & error
  if (authLoading || dataLoading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  return (
    <div className="text-gray-900">
      {/* Header with stats */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-4 md:mb-0">
            Pantry Manager
          </h2>
          
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={() => setActiveView('expiring')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 shadow transition-colors ${
                activeView === 'expiring' 
                  ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-white' 
                  : 'bg-black/20 hover:bg-black/30 text-gray-300'
              }`}
            >
              <Clock size={16} />
              Expiring Soon ({sortedExpiringItems.length})
            </button>
            
            <button 
              onClick={() => setActiveView('all')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 shadow transition-colors ${
                activeView === 'all' 
                  ? 'bg-gradient-to-r from-blue-500 to-blue-400 text-white' 
                  : 'bg-black/20 hover:bg-black/30 text-gray-600'
              }`}
            >
              <ShoppingBag size={16} />
              All Items ({goodItems.length + sortedExpiringItems.length})
            </button>
            
            <button 
              onClick={() => setActiveView('expired')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 shadow transition-colors ${
                activeView === 'expired' 
                  ? 'bg-gradient-to-r from-red-500 to-red-400 text-white' 
                  : 'bg-black/20 hover:bg-black/30 text-gray-600'
              }`}
            >
              <AlertTriangle size={16} />
              Expired ({expiredItems.length})
            </button>
            
            <button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-gradient-to-r from-green-400 to-teal-400 px-4 py-2 rounded-lg flex items-center gap-2 text-white shadow"
            >
              <Plus size={16} />
              Add Item
            </button>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-amber-500/20 to-amber-600/20 rounded-xl p-4 border border-amber-500/30 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 top-0 w-16 h-16 opacity-20">
              <Clock size={64} className="text-amber-400" />
            </div>
            <h3 className="text-lg font-semibold text-amber-400 mb-1">Expiring Soon</h3>
            <div className="text-3xl font-bold text-amber-300">{sortedExpiringItems.length}</div>
            <p className="text-sm text-amber-500/80">Items to use in the next 7 days</p>
          </div>
          
          <div className="bg-gradient-to-br from-green-500/20 to-green-600/20 rounded-xl p-4 border border-green-500/30 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 top-0 w-16 h-16 opacity-20">
              <ShoppingBag size={64} className="text-green-400" />
            </div>
            <h3 className="text-lg font-semibold text-green-400 mb-1">Fresh Items</h3>
            <div className="text-3xl font-bold text-green-300">{goodItems.length}</div>
            <p className="text-sm text-green-600/80">Items with plenty of time left</p>
          </div>
          
          <div className="bg-gradient-to-br from-red-500/20 to-red-600/20 rounded-xl p-4 border border-red-500/30 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 top-0 w-16 h-16 opacity-20">
              <AlertTriangle size={64} className="text-red-400" />
            </div>
            <h3 className="text-lg font-semibold text-red-400 mb-1">Expired</h3>
            <div className="text-3xl font-bold text-red-300">{expiredItems.length}</div>
            <p className="text-sm text-red-700/90">Items past their expiration date</p>
          </div>
        </div>
      </div>
      <div className="mb-6 flex justify-between items-center">
        <div className="flex space-x-4">
          {['expiring', 'all', 'expired'].map(view => (
            <button
              key={view}
              className={`px-4 py-2 rounded ${activeView === view ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
              onClick={() => setActiveView(view as any)}
            >
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
        <button onClick={() => setShowAddForm(!showAddForm)} className="flex items-center space-x-2">
          <Plus /> <span>Add Item</span>
        </button>
      </div>

      {/* Add Item Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 bg-white rounded-xl border border-gray-200 p-4 shadow-sm"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Item Name</label>
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2 text-white"
                  placeholder="Enter item name"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Expiration Date (Optional)</label>
                <input
                  type="date"
                  value={newItemDate}
                  onChange={(e) => setNewItemDate(e.target.value)}
                  className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={addNewItem}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 px-4 py-2 rounded-lg w-full"
                >
                  Add to Pantry
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content based on activeView */}
      <AnimatePresence mode="wait">
        <motion.div key={activeView} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-10}} transition={{duration:0.2}}>
          {renderItemsView()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function PantryItemRow({
  name,
  expirationDate,
  editing,
  onEditClick,
  onRemoveClick,
  onSaveClick,
  newDate,
  setNewDate,
  badge = null
}) {
  const today = new Date();
  const daysRemainingClass = expirationDate ? 
    (isBefore(parseISO(expirationDate), today) ? 
      "text-red-400" : 
      isBefore(parseISO(expirationDate), addDays(today, 3)) ? 
        "text-amber-400" : "text-gray-300"
    ) : "text-gray-400";

  return (
    <tr className="border-t border-white/5 hover:bg-white/5 transition-colors">
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <span>{name}</span>
          {badge}
        </div>
      </td>
      <td className={`py-3 px-4 ${daysRemainingClass}`}>
        {editing ? (
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="bg-black/50 border border-white/20 rounded-lg px-2 py-1 text-white"
          />
        ) : (
          expirationDate ? format(parseISO(expirationDate), "MMM d, yyyy") : "—"
        )}
      </td>
      <td className="py-3 px-4 text-right">
        {editing ? (
          <div className="flex justify-end gap-2">
            <button
              onClick={onSaveClick}
              className="px-2 py-1 bg-green-600/50 text-green-200 rounded-lg hover:bg-green-600/70 transition-colors"
            >
              <Check size={16} />
            </button>
            <button
              onClick={() => setNewDate(expirationDate || "")}
              className="px-2 py-1 bg-red-600/50 text-red-200 rounded-lg hover:bg-red-600/70 transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <button
              onClick={onEditClick}
              className="px-2 py-1 bg-blue-600/30 text-blue-200 rounded-lg hover:bg-blue-600/50 transition-colors"
            >
              <Edit2 size={16} />
            </button>
            <button
              onClick={onRemoveClick}
              className="px-2 py-1 bg-red-600/30 text-red-200 rounded-lg hover:bg-red-600/50 transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}