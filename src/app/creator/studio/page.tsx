// /app/creator/studio/page.tsx

"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Loader2, PlusCircle, BookCopy, Edit, Trash2, MoreVertical, ShieldCheck, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Define the type for the cookbooks we'll fetch
interface CreatedCookbook {
  id: string;
  name: string;
  is_published: boolean;
  created_at: string;
  // Add any other fields you might need, like recipe_count
}

export default function CreatorStudioPage() {
  const [cookbooks, setCookbooks] = useState<CreatedCookbook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchMyCookbooks = async () => {
      setIsLoading(true);
      setError(null);

      // Call the new database function you created
      const { data, error } = await supabase.rpc('get_my_created_cookbooks');

      if (error) {
        console.error("Error fetching cookbooks:", error);
        setError("Could not load your cookbooks. Please try again.");
      } else {
        setCookbooks(data || []);
      }
      setIsLoading(false);
    };

    fetchMyCookbooks();
  }, []);

  // Placeholder functions for navigation
  const handleCreateNew = () => {
    // You'll later navigate to your editor page, e.g., /creator/cookbooks/new
    alert("Navigate to 'Create New Cookbook' form");
  };

  const handleEdit = (cookbookId: string) => {
    // Navigate to the editor for this specific cookbook
    alert(`Maps to editor for cookbook ID: ${cookbookId}`);
    // router.push(`/creator/cookbooks/${cookbookId}`);
  };

  const handleDelete = async (cookbookId: string) => {
    if (confirm("Are you sure you want to delete this cookbook? This cannot be undone.")) {
        // Perform delete operation
        const { error } = await supabase.from('cookbooks').delete().eq('id', cookbookId);
        if (error) {
            alert(`Error: ${error.message}`);
        } else {
            setCookbooks(current => current.filter(c => c.id !== cookbookId));
        }
    }
  };

  // Main render logic
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (error) {
    return <div className="p-4 text-center text-red-500">{error}</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ## Page Header ## */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-gray-200">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Creator Studio</h1>
            <p className="mt-1 text-md text-gray-500">Manage your cookbooks and share your creations.</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleCreateNew}
            className="mt-4 sm:mt-0 w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white font-semibold rounded-lg shadow-md hover:bg-emerald-700 transition-colors"
          >
            <PlusCircle size={20} />
            <span className="truncate">Create New Cookbook</span>
          </motion.button>
        </div>

        {/* ## Cookbooks Grid / List ## */}
        <div className="mt-8">
          <AnimatePresence>
            {cookbooks.length > 0 ? (
              <motion.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {cookbooks.map((cookbook, index) => (
                  <motion.div
                    key={cookbook.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: index * 0.05 } }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-shadow border border-gray-100 flex flex-col"
                  >
                    <div className="p-5 flex-grow">
                      <div className="flex justify-between items-start">
                        <h3 className="text-lg font-bold text-gray-800 pr-4">{cookbook.name}</h3>
                        {cookbook.is_published ? (
                          <span className="flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
                            <ShieldCheck size={14} /> Published
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">
                            <ShieldAlert size={14} /> Draft
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-2">
                        Created on: {new Date(cookbook.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="border-t border-gray-100 bg-gray-50/70 p-3 flex items-center justify-end gap-2 rounded-b-xl">
                      <button onClick={() => handleEdit(cookbook.id)} className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-200 rounded-md transition-colors">
                        <Edit size={14} /> Edit
                      </button>
                      <button onClick={() => handleDelete(cookbook.id)} className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-100 rounded-md transition-colors">
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              // ## Empty State ##
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-20 px-6 border-2 border-dashed border-gray-200 rounded-xl"
              >
                <BookCopy className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-4 text-xl font-semibold text-gray-900">No cookbooks yet</h3>
                <p className="mt-2 text-md text-gray-500">Get started by creating your first cookbook collection.</p>
                <button onClick={handleCreateNew} className="mt-6 px-5 py-2.5 bg-emerald-600 text-white font-semibold rounded-lg shadow-sm hover:bg-emerald-700">
                  Create Your First Cookbook
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}