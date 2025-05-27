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

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

type PantryItem = {
  name: string;
  expiration_date: string | null;
  used?: boolean;
};

type PantryManagerProps = {
  userId: string;
};

export default function PantryManager() {
  const { session, userId, loading: authLoading } = useSupabaseSession()
  const [dataLoading, setDataLoading] = useState(true);
  const [items, setItems] = useState<PantryItem[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");
  const [error, setError] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemDate, setNewItemDate] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeView, setActiveView] = useState<'expiring' | 'all' | 'expired'>('expiring');

  useEffect(() => {
    if (authLoading) return
  
    if (!session || !userId) {
      setError("User must be logged in")
      setDataLoading(false)
      return
    }
  
    setDataLoading(true)
    fetch(`${API_URL}/get_ordered_groceries`, {
      credentials: 'include',
    })
      .then(async res => {
        const text = await res.text()
        console.group('Pantry API response:')
        console.log('Status:', res.status, res.statusText)
        console.log(text)
        console.groupEnd()
        if (!res.ok) throw new Error(`API Error: ${res.status}`)
        return JSON.parse(text)
      })
       .then(json => {
           const grouped = json.ordered_groceries || {}
           const flatList = Object.values(grouped).flat()
           setItems(flatList)
         })
      .catch(err => {
        console.error('Pantry load failed:', err)
        setError(err.message)
      })
      .finally(() => {
        setDataLoading(false)
      })
  }, [authLoading, session, userId])
  

  const today = new Date();
  const soonThreshold = addDays(today, 7); // Increased to 7 days for better planning

  const updateItemExpiration = () => {
    if (!editing) return;
    
    fetch(`${API_URL}/update_pantry_item`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        item_name: editing, 
        expiration_date: newDate || null 
      }),
    })
    .then(r => {
      if (!r.ok) throw new Error(`Status ${r.status}`);
      setItems(currentItems => 
        currentItems.map(item => 
          item.name === editing 
            ? { ...item, expiration_date: newDate } 
            : item
        )
      );
      setEditing(null);
    })
    .catch(err => alert(`Error updating item: ${err.message}`));
  };

  const addNewItem = () => {
    if (!newItemName.trim()) return;
    
    fetch(`${API_URL}/update_pantry_item`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        item_name: newItemName, 
        expiration_date: newItemDate || null 
      }),
    })
    .then(r => {
      if (!r.ok) throw new Error(`Status ${r.status}`);
      setItems(currentItems => [
        ...currentItems, 
        { name: newItemName, expiration_date: newItemDate }
      ]);
      setNewItemName("");
      setNewItemDate("");
      setShowAddForm(false);
    })
    .catch(err => alert(`Error adding item: ${err.message}`));
  };

  const removeItem = (name: string) => {
    fetch(`${API_URL}/update_pantry_item`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_name: name, remove: true }),
    })
    .then(r => {
      if (!r.ok) throw new Error(`Status ${r.status}`);
      setItems(items =>
        items.map(it =>
          it.name === name
            ? { ...it, used: true }
            : it
        )
      );
    })
    .catch(err => alert(`Error removing item: ${err.message}`));
  };
// 1) Normalize your source list
const list: PantryItem[] = Array.isArray(items) ? items : []

// 2) Derive your three buckets
const expiredItems = list.filter(item =>
  !item.used &&
  item.expiration_date &&
  isBefore(parseISO(item.expiration_date), today)
)

const expiringItems = list.filter(item =>
  !item.used &&
  item.expiration_date &&
  !isBefore(parseISO(item.expiration_date), today) &&
  isBefore(parseISO(item.expiration_date), soonThreshold)
)

const goodItems = list.filter(item =>
  !item.used &&
  (
    !item.expiration_date ||
    (
      !isBefore(parseISO(item.expiration_date), today) &&
      !isBefore(parseISO(item.expiration_date), soonThreshold)
    )
  )
)

// 3) Sort your “expiring soon” bucket
const sortedExpiringItems = expiringItems.slice().sort((a, b) => {
  if (!a.expiration_date) return 1
  if (!b.expiration_date) return -1
  return (
    new Date(a.expiration_date).getTime() -
    new Date(b.expiration_date).getTime()
  )
})


  const getExpirationBadge = (date: string | null) => {
    if (!date) return null;
    
    const expirationDate = parseISO(date);
    const daysRemaining = differenceInDays(expirationDate, today);
    
    if (daysRemaining < 0) {
      return (
        <span className="px-2 py-1 bg-red-600/80 text-white text-xs rounded-full font-medium">
          Expired
        </span>
      );
    } else if (daysRemaining <= 2) {
      return (
        <span className="px-2 py-1 bg-red-500/80 text-white text-xs rounded-full font-medium animate-pulse">
          {daysRemaining === 0 ? "Today" : `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}`}
        </span>
      );
    } else if (daysRemaining <= 7) {
      return (
        <span className="px-2 py-1 bg-amber-500/80 text-white text-xs rounded-full font-medium">
          {daysRemaining} days
        </span>
      );
    } else {
      return (
        <span className="px-2 py-1 bg-green-600/80 text-white text-xs rounded-full font-medium">
          {daysRemaining} days
        </span>
      );
    }
  };

  const getDaysRemainingClass = (date: string | null) => {
    if (!date) return "text-gray-400";
    
    const expirationDate = parseISO(date);
    const daysRemaining = differenceInDays(expirationDate, today);
    
    if (daysRemaining < 0) return "text-red-500 font-medium";
    if (daysRemaining <= 2) return "text-red-400 font-medium";
    if (daysRemaining <= 7) return "text-amber-400 font-medium";
    return "text-green-400";
  };

// 1) While Supabase auth is loading, show nothing (or a tiny loader)
if (authLoading) {
  return (
    <div className="flex justify-center items-center py-12">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
    </div>
  )
}

// 2) Then while *data* is loading, show the same spinner
if (dataLoading) {
  return (
    <div className="flex justify-center items-center py-12">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
    </div>
  )
}

// 3) If there was an error, render your error box
if (error) {
  return (
    <div className="bg-red-900/30 border border-red-500/50 rounded-xl p-6 text-center">
      <p className="text-red-400">{error}</p>
    </div>
  )
}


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
        <motion.div
          key={activeView}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* Expiring Soon View (Default and Primary Focus) */}
          {activeView === 'expiring' && (
            <div className="space-y-6">
              {sortedExpiringItems.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {sortedExpiringItems.map(({ name, expiration_date }) => {
                    const daysRemaining = expiration_date 
                      ? differenceInDays(parseISO(expiration_date), today)
                      : null;
                    
                    let urgencyClass = "border-amber-500/30";
                    if (daysRemaining !== null) {
                      if (daysRemaining <= 0) urgencyClass = "border-red-500/60";
                      else if (daysRemaining <= 2) urgencyClass = "border-red-500/40";
                      else if (daysRemaining <= 4) urgencyClass = "border-amber-500/50";
                    }
                    
                    return (
                      <motion.div 
                        key={name}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`bg-gradient-to-br from-amber-500/10 to-amber-600/20 rounded-xl p-4 shadow-md border ${urgencyClass} flex flex-col md:flex-row justify-between items-start md:items-center gap-4`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-semibold text-gray-700">{name}</h3>
                            {getExpirationBadge(expiration_date)}
                          </div>
                          <p className={`text-sm ${getDaysRemainingClass(expiration_date)}`}>
                            {expiration_date 
                              ? `Expires: ${format(parseISO(expiration_date), "MMMM d, yyyy")}`
                              : "No expiration date"}
                          </p>
                        </div>
                        
                        <div className="flex gap-2 self-end md:self-center">
                          {editing === name ? (
                            <>
                              <input
                                type="date"
                                value={newDate}
                                onChange={(e) => setNewDate(e.target.value)}
                                className="bg-black/50 border border-white/20 rounded-lg px-2 py-1 text-white mr-2"
                              />
                              <button
                                onClick={updateItemExpiration}
                                className="p-2 bg-green-600/50 text-green-200 rounded-lg hover:bg-green-600/70 transition-colors"
                              >
                                <Check size={16} />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => {
                                  setEditing(name);
                                  setNewDate(expiration_date || "");
                                }}
                                className="p-2 bg-blue-600/30 text-blue-200 rounded-lg hover:bg-blue-600/50 transition-colors"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => removeItem(name)}
                                className="p-2 bg-red-600/30 text-red-200 rounded-lg hover:bg-red-600/50 transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-amber-900/10 border border-amber-500/20 rounded-xl p-8 text-center">
                  <Clock size={48} className="mx-auto mb-3 text-amber-400/50" />
                  <p className="text-amber-300">No items expiring soon. Everything's fresh!</p>
                </div>
              )}
            </div>
          )}
          
          {/* All Items View */}
          {activeView === 'all' && (
            <div className="space-y-8">
              {/* Expiring Items First */}
              {sortedExpiringItems.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Clock size={16} className="text-amber-400" />
                    <h3 className="text-lg font-semibold text-amber-400">Expiring Soon</h3>
                  </div>
                  <div className="bg-amber-900/20 border border-amber-500/30 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-black/30">
                        <tr>
                          <th className="py-3 px-4 text-left text-gray-400 font-medium">Item</th>
                          <th className="py-3 px-4 text-left text-gray-400 font-medium">Expires On</th>
                          <th className="py-3 px-4 text-right text-gray-400 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedExpiringItems.map(({ name, expiration_date }, idx) => (
                          <PantryItemRow
                          key={`${name}-${expiration_date}-${idx}`}
                          name={name}
                          expirationDate={expiration_date}
                            editing={editing === name}
                            onEditClick={() => {
                              setEditing(name);
                              setNewDate(expiration_date || "");
                            }}
                            onRemoveClick={() => removeItem(name)}
                            onSaveClick={updateItemExpiration}
                            newDate={newDate}
                            setNewDate={setNewDate}
                            badge={getExpirationBadge(expiration_date)}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              
              {/* Fresh Items */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Check size={16} className="text-green-500" />
                  <h3 className="text-lg font-semibold text-green-400">Fresh Items</h3>
                </div>
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <table className="w-full text-sm">
                    <thead className="bg-black/30">
                      <tr>
                        <th className="py-3 px-4 text-left text-gray-400 font-medium">Item</th>
                        <th className="py-3 px-4 text-left text-gray-400 font-medium">Expires On</th>
                        <th className="py-3 px-4 text-right text-gray-400 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {goodItems.length ? (
                        goodItems.map(({ name, expiration_date }, idx) => (
                          <PantryItemRow
                            key={`${name}-${expiration_date}-${idx}`}
                            name={name}
                            expirationDate={expiration_date}
                            editing={editing === name}
                            onEditClick={() => {
                              setEditing(name);
                              setNewDate(expiration_date || "");
                            }}
                            onRemoveClick={() => removeItem(name)}
                            onSaveClick={updateItemExpiration}
                            newDate={newDate}
                            setNewDate={setNewDate}
                            badge={getExpirationBadge(expiration_date)}
                          />
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="py-6 text-center text-gray-500">
                            No fresh items in your pantry.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          
          {/* Expired Items View */}
          {activeView === 'expired' && (
            <div>
              {expiredItems.length > 0 ? (
                <div className="bg-red-900/20 border border-red-500/30 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-black/30">
                      <tr>
                        <th className="py-3 px-4 text-left text-gray-400 font-medium">Item</th>
                        <th className="py-3 px-4 text-left text-gray-400 font-medium">Expired On</th>
                        <th className="py-3 px-4 text-right text-gray-400 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expiredItems.map(({ name, expiration_date }, idx) => (
                          <PantryItemRow
                          key={`${name}-${expiration_date}-${idx}`}
                          name={name}
                          expirationDate={expiration_date}
                          editing={editing === name}
                          onEditClick={() => {
                            setEditing(name);
                            setNewDate(expiration_date || "");
                          }}
                          onRemoveClick={() => removeItem(name)}
                          onSaveClick={updateItemExpiration}
                          newDate={newDate}
                          setNewDate={setNewDate}
                          badge={getExpirationBadge(expiration_date)}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-red-900/10 border border-red-500/20 rounded-xl p-8 text-center">
                  <Check size={48} className="mx-auto mb-3 text-green-400/50" />
                  <p className="text-green-300">No expired items. Great job managing your pantry!</p>
                </div>
              )}
            </div>
          )}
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