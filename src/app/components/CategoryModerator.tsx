// components/CategoryModerator.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

const MAIN_CATEGORIES = ["Pantry", "Fruit & Veg", "Meat, Seafood & Deli", "Bakery", "Dairy, Eggs & Fridge", "Frozen", "Drinks", "Household", "Health & Beauty"];

type Subcategory = { id: number; name: string; };

export default function CategoryModerator() {
  const supabase = createClientComponentClient();
  const [selectedMainCategory, setSelectedMainCategory] = useState<string>(MAIN_CATEGORIES[0]);
  const [subcategories, setSubcategories] = useState<{ woolworths: Subcategory[]; coles: Subcategory[] }>({ woolworths: [], coles: [] });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', error: false });

  const fetchSubcategories = async () => {
    if (!selectedMainCategory) return;
    setLoading(true);
    setFeedback({ message: '', error: false });
    try {
      const { data, error } = await supabase.functions.invoke('get-subcategories-by-store', { body: { main_category_name: selectedMainCategory } });
      if (error) throw error;
      setSubcategories(data);
    } catch (e: any) {
      setFeedback({ message: 'Could not load subcategories.', error: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubcategories();
  }, [selectedMainCategory]);

  const handleBlacklist = async (categoryId: number, categoryName: string) => {
    if (!confirm(`Are you sure you want to blacklist and permanently delete "${categoryName}"? This cannot be undone.`)) {
      return;
    }
    try {
      const { data, error } = await supabase.functions.invoke('blacklist-category', { body: { category_id: categoryId } });
      if (error) throw error;
      setFeedback({ message: data.message, error: false });
      fetchSubcategories(); // Refresh the list after blacklisting
    } catch (e: any) {
      setFeedback({ message: e.message, error: true });
    }
  };

  return (
    <div className="p-4 rounded-lg bg-gray-800 border border-gray-700">
      <h2 className="text-xl font-bold mb-4">Category Moderation</h2>
      <div className="mb-4">
        <label htmlFor="main-category" className="block text-sm font-medium mb-1">Select Main Category</label>
        <select id="main-category" value={selectedMainCategory} onChange={(e) => setSelectedMainCategory(e.target.value)} className="w-full p-2 border rounded-md bg-gray-700 border-gray-600">
          {MAIN_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
        </select>
      </div>

      {feedback.message && <div className={`p-2 mb-4 rounded text-center ${feedback.error ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>{feedback.message}</div>}

      {loading ? <div className="text-center">Loading...</div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="text-lg font-semibold mb-2 text-green-400">Woolworths</h3>
            <ul className="space-y-1 p-2 rounded-md bg-gray-700/50">
              {subcategories.woolworths.map((sub) => (
                <li key={sub.id} className="flex justify-between items-center p-2 rounded hover:bg-gray-600">
                  <span>{sub.name}</span>
                  <button onClick={() => handleBlacklist(sub.id, sub.name)} className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 rounded">Blacklist</button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-2 text-red-400">Coles</h3>
            <ul className="space-y-1 p-2 rounded-md bg-gray-700/50">
              {subcategories.coles.map((sub) => (
                <li key={sub.id} className="flex justify-between items-center p-2 rounded hover:bg-gray-600">
                  <span>{sub.name}</span>
                  <button onClick={() => handleBlacklist(sub.id, sub.name)} className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 rounded">Blacklist</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
