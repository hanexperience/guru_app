"use client";
import React, { useEffect, useState } from "react";
import { format, parseISO, isBefore, addDays } from "date-fns";
import { motion } from 'framer-motion';
import { Check, Edit2, Trash2, AlertTriangle, Plus } from 'lucide-react';

type PantryItem = {
  name: string;
  expiration_date: string | null;
};

type PantryManagerProps = {
  userId: string;
};

export default function PantryManager({ userId }: PantryManagerProps) {
  const [items, setItems] = useState<PantryItem[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemDate, setNewItemDate] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    if (!userId) {
      setError("User ID is required.");
      setLoading(false);
      return;
    }

    setLoading(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/get_ordered_groceries`, {
      credentials: 'include'
    })
    .then(async res => {
      if (!res.ok) {
        throw new Error(`API Error: ${res.status}`);
      }
      const data = await res.json();
      setItems(data.ordered_groceries || []);
      setLoading(false);
    })
    .catch(err => {
      setError(err.message);
      setLoading(false);
    });
  }, [userId]);

  const today = new Date();
  const soonThreshold = addDays(today, 2);

  const updateItemExpiration = () => {
    if (!editing) return;
    
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/update_pantry_item`, {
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
    
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/update_pantry_item`, {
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
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/update_pantry_item`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_name: name, remove: true }),
    })
    .then(r => {
      if (!r.ok) throw new Error(`Status ${r.status}`);
      setItems(items => items.filter(it => it.name !== name));
    })
    .catch(err => alert(`Error removing item: ${err.message}`));
  };

  // Group items by expiration status
  const expiredItems = items.filter(item => 
    item.expiration_date && isBefore(parseISO(item.expiration_date), today)
  );
  
  const expiringItems = items.filter(item => 
    item.expiration_date && 
    !isBefore(parseISO(item.expiration_date), today) && 
    isBefore(parseISO(item.expiration_date), soonThreshold)
  );
  
  const goodItems = items.filter(item => 
    !item.expiration_date || 
    (!isBefore(parseISO(item.expiration_date), today) && 
     !isBefore(parseISO(item.expiration_date), soonThreshold))
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-500/50 rounded-xl p-6 text-center">
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <div className="text-gray-900">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          Your Pantry
        </h2>
        <button 
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-gradient-to-r from-green-400 to-teal-400 px-4 py-2 rounded-lg flex items-center gap-2 text-white shadow"
        >
          <Plus size={16} />
          Add Item
        </button>
      </div>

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

      {/* Expired Items Section */}
      {expiredItems.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-red-500" />
            <h3 className="text-lg font-semibold text-red-400">Expired Items</h3>
          </div>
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
                {expiredItems.map(({ name, expiration_date }) => (
                  <PantryItemRow
                    key={name}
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
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Expiring Soon Section */}
      {expiringItems.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-yellow-500" />
            <h3 className="text-lg font-semibold text-yellow-400">Expiring Soon</h3>
          </div>
          <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-black/30">
                <tr>
                  <th className="py-3 px-4 text-left text-gray-400 font-medium">Item</th>
                  <th className="py-3 px-4 text-left text-gray-400 font-medium">Expires On</th>
                  <th className="py-3 px-4 text-right text-gray-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expiringItems.map(({ name, expiration_date }) => (
                  <PantryItemRow
                    key={name}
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
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      

      {/* Good Items Section */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <Check size={16} className="text-green-500" />
          <h3 className="text-lg font-semibold text-green-400">Current Items</h3>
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
                goodItems.map(({ name, expiration_date }) => (
                  <PantryItemRow
                    key={name}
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
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-gray-500">
                    No items in your pantry. Add some to get started!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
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
}) {
  return (
    <tr className="border-t border-white/5 hover:bg-white/5 transition-colors">
      <td className="py-3 px-4">{name}</td>
      <td className="py-3 px-4">
        {editing ? (
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="bg-black/50 border border-white/20 rounded-lg px-2 py-1 text-white"
          />
        ) : (
          expirationDate ? format(parseISO(expirationDate), "yyyy-MM-dd") : "—"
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