"use client";
import React, { useEffect, useState, useRef } from "react";
import { format, parseISO, isBefore, addDays, differenceInDays } from "date-fns";
import { motion, AnimatePresence } from 'framer-motion';
import { Session, createClient } from '@supabase/supabase-js';
import {
  Check,
  Edit2,
  Trash2,
  AlertTriangle,
  Plus,
  Clock,
  ShoppingBag,
  X,
  RefreshCcw
} from 'lucide-react';

// The function name, as deployed in Supabase
const PANTRY_FUNCTION_NAME = 'pantry-manager';

// Initialize Supabase client inside the component file
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Define the new, more detailed PantryItem type
type PantryItem = {
  name: string;
  expiration_date: string | null;
  last_purchased: string | null;
  is_estimate: boolean;
  image_url?: string;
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

export default function PantryManager({ isActive }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [items, setItems] = useState<PantryItem[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemDate, setNewItemDate] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeView, setActiveView] = useState<'expiring' | 'all' | 'expired'>('expiring');
  const [error, setError] = useState("");
  const hasFetched = useRef(false);

  useEffect(() => {
    const fetchSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setAuthLoading(false);
    };
    fetchSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription?.unsubscribe();
  }, []);

  const fetchPantryItems = async () => {
    if (authLoading || !session) return;
    
    setDataLoading(true);
    setError("");
    
    try {
      const { data, error: invokeError } = await supabase.functions.invoke(PANTRY_FUNCTION_NAME, {
        method: 'GET',
      });

      if (invokeError) throw new Error(invokeError.message);

      setItems(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    // Fetch data only when the tab becomes active for the first time with a valid user.
    if (isActive && !hasFetched.current && session?.user.id) {
      fetchPantryItems();
      hasFetched.current = true; // Mark as fetched to prevent re-fetching on session refreshes.
    }

    // If the user logs out, reset the fetched status so it re-fetches for the next user.
    if (!session?.user.id) {
      hasFetched.current = false;
      setItems([]);
    }
  }, [isActive, session?.user.id]); // Depend on the stable user ID, not the entire session object.
  
  const today = new Date();
  const soonThreshold = addDays(today, 7);

  const callApi = async (body: object, successCallback?: () => void) => {
    if (!session) return;

    try {
      const { error: invokeError } = await supabase.functions.invoke(PANTRY_FUNCTION_NAME, {
        method: 'POST',
        body: body,
      });

      if (invokeError) throw new Error(invokeError.message);
      
      if (successCallback) successCallback();

    } catch (err: any) {
      alert(`An error occurred: ${err.message}`);
      fetchPantryItems(); // Refetch to sync state on error
    }
  };

  const updateItemExpiration = () => {
    if (!editing) return;
    setItems(curr => curr.map(i => i.name === editing ? { ...i, expiration_date: newDate, is_estimate: false } : i));
    setEditing(null);
    callApi({ item_name: editing, expiration_date: newDate || null });
  };
  
  const resetItemToEstimate = (name: string) => {
    setEditing(null);
    callApi({ item_name: name, expiration_date: null }, fetchPantryItems); // Refetch on success
  };

  const addNewItem = () => {
    if (!newItemName.trim()) return;
    const newItem: PantryItem = { 
        name: newItemName, 
        expiration_date: newItemDate, 
        is_estimate: !newItemDate,
        last_purchased: new Date().toISOString().split('T')[0]
    };
    
    setItems(curr => [...curr, newItem]);
    setShowAddForm(false);
    setNewItemName("");
    setNewItemDate("");
    callApi({ item_name: newItemName, expiration_date: newItemDate || null });
  };

  const removeItem = (name: string) => {
    setItems(curr => curr.filter(i => i.name !== name));
    callApi({ item_name: name, remove: true });
  };

  const list = Array.isArray(items) ? items : [];

  const expiredItems = list.filter(i => i.expiration_date && isBefore(parseISO(i.expiration_date), today));
  const expiringItems = list.filter(i =>
    i.expiration_date &&
    !isBefore(parseISO(i.expiration_date), today) &&
    isBefore(parseISO(i.expiration_date), soonThreshold)
  );

  const sortedExpiringItems = expiringItems.slice().sort((a, b) => 
    new Date(a.expiration_date!).getTime() - new Date(b.expiration_date!).getTime()
  );

  const allItems = [...list].sort((a,b) => {
    if (!a.expiration_date) return 1;
    if (!b.expiration_date) return -1;
    return new Date(a.expiration_date).getTime() - new Date(b.expiration_date).getTime()
  });

  const getExpirationBadge = (date: string | null) => {
    if (!date) return null;
    const days = differenceInDays(parseISO(date), today);
    if (days < 0) return <span className="text-xs font-semibold bg-red-100 text-red-700 px-2 py-1 rounded-full">Expired</span>;
    if (days <= 2) return <span className="text-xs font-semibold bg-red-100 text-red-700 px-2 py-1 rounded-full">{days === 0 ? "Today" : `${days}d`}</span>;
    if (days <= 7) return <span className="text-xs font-semibold bg-amber-100 text-amber-700 px-2 py-1 rounded-full">{`${days}d`}</span>;
    return null;
  };

  const renderItemsView = () => {
    let dataSet: PantryItem[] = [];
    if (activeView === 'expiring') dataSet = sortedExpiringItems;
    if (activeView === 'all') dataSet = allItems;
    if (activeView === 'expired') dataSet = expiredItems;

    if (dataSet.length > 0) {
      return (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-50 text-left text-gray-600 font-semibold">
              <th className="p-3">Item</th>
              <th className="p-3">Expiration Date</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {dataSet.map((item) => (
              <PantryItemRow
                key={item.name}
                {...item}
                editing={editing === item.name}
                onEditClick={() => { setEditing(item.name); setNewDate(item.expiration_date || ""); }}
                onRemoveClick={() => removeItem(item.name)}
                onSaveClick={updateItemExpiration}
                onCancelClick={() => setEditing(null)}
                onResetClick={() => resetItemToEstimate(item.name)}
                newDate={newDate}
                setNewDate={setNewDate}
                badge={getExpirationBadge(item.expiration_date)}
              />
            ))}
          </tbody>
        </table>
      );
    }
    
    let message = "No items in this category.";
    if (activeView === 'expired') message = "No expired items. Great job! 👍";
    if (activeView === 'expiring') message = "Nothing is expiring soon. You're all caught up!";
    if (activeView === 'all' && !authLoading && hasFetched.current) message = "Your pantry is empty. Add an item to get started!";
    return <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">{message}</div>;
  };
  
  if (authLoading || (dataLoading && !items.length && !hasFetched.current)) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  
  return (
    <div className="text-gray-900">
      <div className="mb-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-4 md:mb-0">
            Pantry Manager
          </h2>
          <div className="flex flex-wrap gap-2">
             <button 
              onClick={() => setActiveView('expiring')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-colors border ${activeView === 'expiring' ? 'bg-amber-500 text-white border-amber-500' : 'bg-white hover:bg-gray-100 text-gray-600'}`}
            ><Clock size={16} /> Expiring ({expiringItems.length})</button>
            <button 
              onClick={() => setActiveView('all')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-colors border ${activeView === 'all' ? 'bg-blue-500 text-white border-blue-500' : 'bg-white hover:bg-gray-100 text-gray-600'}`}
            ><ShoppingBag size={16} /> All Items ({list.length})</button>
            <button 
              onClick={() => setActiveView('expired')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-colors border ${activeView === 'expired' ? 'bg-red-500 text-white border-red-500' : 'bg-white hover:bg-gray-100 text-gray-600'}`}
            ><AlertTriangle size={16} /> Expired ({expiredItems.length})</button>
            <button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-gradient-to-r from-green-400 to-teal-400 px-4 py-2 rounded-lg flex items-center gap-2 text-white shadow"
            ><Plus size={16} /> Add Item</button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="mb-6 bg-white rounded-xl border border-gray-200 p-4 shadow-sm"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-500 mb-1">Item Name</label>
                <input type="text" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2" placeholder="e.g., Milk 2L" />
              </div>
              <div>
                <label className="block text-sm text-gray-500 mb-1">Expiration Date (Optional)</label>
                <input type="date" value={newItemDate} onChange={(e) => setNewItemDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
              </div>
              <div className="flex items-end">
                <button onClick={addNewItem} className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-lg w-full">Add to Pantry</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <AnimatePresence mode="wait">
          <motion.div key={activeView} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-10}} transition={{duration:0.2}}>
            {renderItemsView()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function PantryItemRow({ name, expiration_date, last_purchased, is_estimate, image_url, editing, onEditClick, onRemoveClick, onSaveClick, onCancelClick, onResetClick, newDate, setNewDate, badge }) {
  return (
    <tr className="border-t border-gray-200 hover:bg-gray-50 transition-colors">
      <td className="p-3">
        <div className="flex items-center gap-4">
          <img 
            src={image_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`} 
            alt={name} 
            className="w-12 h-12 rounded-lg object-cover bg-gray-100"
          />
          <div className="flex flex-col">
            <span className="font-medium text-gray-800">{name}</span>
            {last_purchased && <span className="text-xs text-gray-500">Purchased: {format(parseISO(last_purchased), "MMM d, yyyy")}</span>}
          </div>
        </div>
      </td>
      <td className="p-3">
        {editing ? (
          <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="border border-gray-300 rounded-lg px-2 py-1 w-full"/>
        ) : (
          <div className="flex items-center gap-2">
            <span className="font-mono text-gray-700">{expiration_date ? format(parseISO(expiration_date), "MMM d, yyyy") : "—"}</span>
            {is_estimate && expiration_date && (
                <span title="This is an automatically generated estimate. Click edit to set a specific date." className="text-xs font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full cursor-help">ESTIMATE</span>
            )}
          </div>
        )}
      </td>
      <td className="p-3">{badge}</td>
      <td className="p-3 text-right">
        {editing ? (
          <div className="flex justify-end gap-2">
            <button onClick={onSaveClick} className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200" title="Save"><Check size={16} /></button>
            {!is_estimate && <button onClick={onResetClick} className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200" title="Reset to Estimate"><RefreshCcw size={16} /></button>}
            <button onClick={onCancelClick} className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200" title="Cancel"><X size={16} /></button>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <button onClick={onEditClick} className="p-2 text-gray-500 rounded-lg hover:bg-gray-100" title="Edit"><Edit2 size={16} /></button>
            <button onClick={onRemoveClick} className="p-2 text-red-500 rounded-lg hover:bg-red-100" title="Mark as Used"><Trash2 size={16} /></button>
          </div>
        )}
      </td>
    </tr>
  );
}

