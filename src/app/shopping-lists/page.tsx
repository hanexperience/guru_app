// app/shopping-lists/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { ListChecks, ChevronDown, ServerCrash, Inbox, Trash2, CheckCircle } from 'lucide-react';
import moment from 'moment';
import NavBar from '../components/Header'; // 1. Import the NavBar component
import CustomLoader from '../components/CustomLoader';

// Define the types for our list data
interface SavedItem {
  name: string;
  price: number;
  quantity: number;
  image_url: string | null;
  product_id: number;
}

interface ShoppingList {
  id: string;
  user_id: string;
  list_name: string;
  items: SavedItem[];
  created_at: string;
  vendor: 'woolworths' | 'coles' | 'all';
}

export default function ShoppingListsPage() {
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedListId, setExpandedListId] = useState<string | null>(null);
  
  // 2. Add state for theme management
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // Set theme from localStorage on component mount
    const storedTheme = localStorage.getItem("theme") || "light";
    setTheme(storedTheme as 'light' | 'dark');
  }, []);
  
  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  useEffect(() => {
    const fetchLists = async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setError("You must be logged in to view your lists.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('shopping_lists')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Error fetching shopping lists:", error);
        setError("Could not fetch your shopping lists. Please try again later.");
      } else {
        setLists(data as ShoppingList[]);
      }
      setLoading(false);
    };

    fetchLists();
  }, []);

  const toggleList = (listId: string) => {
    setExpandedListId(prevId => (prevId === listId ? null : listId));
  };

  const handleDeleteList = async (listId: string) => {
    // 3. Add a confirmation dialog before deleting
    if (window.confirm("Are you sure you want to delete this list? This action cannot be undone.")) {
      setLists(prevLists => prevLists.filter(list => list.id !== listId));

      const { error } = await supabase
        .from('shopping_lists')
        .delete()
        .match({ id: listId });
      
      if (error) {
        console.error("Error deleting list:", error);
        alert("Failed to delete the list. Please try refreshing the page.");
      }
    }
  };


  const ListCard = ({ list }: { list: ShoppingList }) => {
    const isExpanded = expandedListId === list.id;
    const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

    const toggleItemCheck = (productId: number) => {
        setCheckedItems(prev => ({...prev, [productId]: !prev[productId]}));
    }

    return (
        <motion.div layout className={`rounded-2xl shadow-md overflow-hidden border ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="w-full flex items-center justify-between p-4 text-left">
                <button onClick={() => toggleList(list.id)} className="flex-grow flex items-center gap-4">
                     <div className={`w-12 h-12 rounded-full flex items-center justify-center ${list.vendor === 'woolworths' ? 'bg-green-100' : list.vendor === 'coles' ? 'bg-red-100' : 'bg-gray-100'}`}>
                        <ListChecks className={`w-6 h-6 ${list.vendor === 'woolworths' ? 'text-green-600' : list.vendor === 'coles' ? 'text-red-600' : 'text-gray-600'}`} />
                    </div>
                    <div>
                        <h3 className={`font-bold text-lg ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}>{list.list_name}</h3>
                        <p className="text-sm text-gray-500">
                            {moment(list.created_at).format('MMMM Do, YYYY')} • {list.items.length} items
                        </p>
                    </div>
                </button>
                <div className="flex items-center gap-2">
                    <motion.button 
                        whileHover={{scale: 1.1}} 
                        whileTap={{scale: 0.9}}
                        onClick={() => handleDeleteList(list.id)}
                        className={`p-2 rounded-full transition-colors ${theme === 'dark' ? 'hover:bg-red-900/50' : 'hover:bg-red-100'}`}
                        title="Delete List"
                    >
                        <Trash2 className="w-5 h-5 text-red-500" />
                    </motion.button>
                    <motion.button onClick={() => toggleList(list.id)} animate={{ rotate: isExpanded ? 180 : 0 }}>
                        <ChevronDown className="text-gray-400" />
                    </motion.button>
                </div>
            </div>
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className={`border-t ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                            {list.items.map((item, index) => (
                                <div key={`${item.product_id}-${index}`} className={`flex items-center gap-4 p-4 ${index < list.items.length - 1 ? (theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-100') : ''} ${checkedItems[item.product_id] ? (theme === 'dark' ? 'bg-green-900/30' : 'bg-green-50') : ''}`}>
                                    <div className="relative w-16 h-16 flex-shrink-0">
                                        <Image src={item.image_url || '/api/placeholder/200/200'} alt={item.name} fill className="object-contain rounded-lg" onError={(e) => (e.currentTarget.src = '/api/placeholder/200/200')} />
                                    </div>
                                    <div className="flex-1">
                                        <p className={`font-semibold transition-colors ${checkedItems[item.product_id] ? `line-through ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}` : (theme === 'dark' ? 'text-white' : 'text-gray-800')}`}>{item.name}</p>
                                        <p className="text-sm text-gray-500">
                                            Qty: {item.quantity} • ${item.price.toFixed(2)}
                                        </p>
                                    </div>
                                    <button onClick={() => toggleItemCheck(item.product_id)} className={`w-8 h-8 flex-shrink-0 rounded-full border-2 flex items-center justify-center transition-all ${checkedItems[item.product_id] ? 'bg-green-500 border-green-500' : (theme === 'dark' ? 'border-gray-600 bg-gray-800' : 'border-gray-300 bg-white')}`}>
                                       {checkedItems[item.product_id] && <motion.div initial={{scale: 0}} animate={{scale: 1}}><CheckCircle className="w-5 h-5 text-white" /></motion.div>}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
  }

  if (loading) {
    return <div className={`flex justify-center items-center h-screen ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}><CustomLoader className="mr-3" size={48} speed="fast" /></div>;
  }
  
  if (error) {
    return <div className={`flex flex-col justify-center items-center h-screen text-center p-4 ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}><ServerCrash className="text-red-500 mb-4" size={48} /><p className="font-semibold text-red-600">{error}</p></div>;
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
        {/* 4. Add the NavBar to the page */}
        <NavBar 
            theme={theme} 
            toggleTheme={toggleTheme}
            subscriptionStatus={null} // Pass appropriate props if available
            trialEndsAt={null}        // Pass appropriate props if available
        />
        <div className="p-4 pt-24">
            <header className="text-center mb-8">
                <h1 className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}>My Shopping Lists</h1>
                <p className="text-gray-500">View and manage your saved lists.</p>
            </header>
            
            <div className="max-w-2xl mx-auto space-y-4 pb-16">
                {lists.length > 0 ? (
                    <AnimatePresence>
                       {lists.map(list => <ListCard key={list.id} list={list} />)}
                    </AnimatePresence>
                ) : (
                    <div className={`flex flex-col justify-center items-center text-center py-20 px-4 rounded-2xl shadow-sm ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
                        <Inbox className="text-gray-400 dark:text-gray-500 mb-4" size={48} />
                        <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-700'}`}>No Lists Yet</h3>
                        <p className="text-gray-500">Create a list in your cart and save it to see it here.</p>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
}
