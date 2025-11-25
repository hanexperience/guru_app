// app/cookbook/components/CookbookManagerModal.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import Link from 'next/link';
import CustomLoader from '../../components/CustomLoader'; 
import { useRouter } from 'next/navigation';

export default function CookbookManagerModal({ isOpen, onClose, onDataRefresh }: any) {
    const router = useRouter(); 
    const [cookbooks, setCookbooks] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [newCookbookName, setNewCookbookName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
  
    useEffect(() => {
      if (isOpen) {
        const fetchMyCookbooks = async () => {
          setIsLoading(true);
          const { data } = await supabase.rpc('get_my_created_cookbooks');
          setCookbooks(data || []);
          setIsLoading(false);
        };
        fetchMyCookbooks();
      }
    }, [isOpen]);
  
    const handleCreateCookbook = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newCookbookName.trim()) return;
      setIsSaving(true);
  
      const { data, error } = await supabase.functions.invoke('create-cookbook', {
          body: { newCookbookName: newCookbookName },
      });
  
      if (error) {
          toast.error(error.message);
      } else {
          toast.success(`Cookbook "${data.cookbook.name}" created!`);
          
          // 🛑 FIX: Removed onDataRefresh() here.
          // It was triggering window.location.reload() which cancelled the router.push below.
          
          onClose();
          router.push(`/cookbook/edit?id=${data.cookbook.id}`);
      }
      setIsSaving(false);
    };

    const handleDeleteCookbook = async (e: React.MouseEvent, cookbookId: string, cookbookName: string) => {
        e.stopPropagation(); e.preventDefault();
        if (confirm(`Are you sure you want to delete "${cookbookName}"?`)) {
            const { error } = await supabase.from('cookbooks').delete().eq('id', cookbookId);
            if (error) { toast.error(error.message); } 
            else {
                toast.success(`"${cookbookName}" was deleted.`);
                setCookbooks(prev => prev.filter(cb => cb.id !== cookbookId));
                // We keep onDataRefresh() here because we stay on the same page
                onDataRefresh();
            }
        }
    };

    if (!isOpen) return null;

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md relative p-6" onClick={(e) => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"><X size={24} /></button>
                <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Manage Your Cookbooks</h2>
                <form onSubmit={handleCreateCookbook} className="flex gap-2 mb-4 pb-4 border-b dark:border-gray-700">
                    <input type="text" value={newCookbookName} onChange={(e) => setNewCookbookName(e.target.value)} placeholder="New Cookbook Name..."
                        className="flex-grow rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white focus:border-emerald-500 focus:ring-emerald-500" />
                    <button type="submit" disabled={isSaving || !newCookbookName.trim()} className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-md disabled:opacity-50 flex items-center justify-center">
                        {isSaving ? <CustomLoader className="mr-3" size={24} speed="fast" /> : 'Create'}
                    </button>
                </form>
                <h3 className="font-semibold mb-2 text-gray-800 dark:text-gray-200">Your Existing Cookbooks:</h3>
                {isLoading ? <div className="flex justify-center py-4"><CustomLoader className="mr-3" size={48} speed="fast" /></div> : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {cookbooks.map(cb => (
                            <Link href={`/creator/cookbooks/edit?id=${cb.id}`} key={cb.id} onClick={onClose}
                                className="flex justify-between items-center p-3 group bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                                <div>
                                    <span className="font-medium text-gray-800 dark:text-gray-100">{cb.name}</span>
                                    {cb.is_published ? <span className="block text-xs text-green-700 dark:text-green-400">Published</span> : <span className="block text-xs text-amber-700 dark:text-amber-400">Draft</span>}
                                </div>
                                <button onClick={(e) => handleDeleteCookbook(e, cb.id, cb.name)}
                                    className="p-2 rounded-full text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-red-100 dark:hover:bg-red-900/50 hover:text-red-600 dark:hover:text-red-400">
                                    <Trash2 size={16} />
                                </button>
                            </Link>
                        ))}
                        {cookbooks.length === 0 && <p className="text-center text-gray-500 dark:text-gray-400 py-4">You haven't created any cookbooks yet.</p>}
                    </div>
                )}
            </motion.div>
        </motion.div>
    );
}