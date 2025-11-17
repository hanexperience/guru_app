"use client";

import React, { useEffect, useState, useCallback } from 'react';
import { useSupabase } from '@/app/supabase-provider'; 
// --- UPDATED IMPORTS ---
import { Loader2, AlertTriangle, ChefHat, Sparkles, Save, X, ArrowRight, Instagram } from 'lucide-react'; 
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation'; 

// Main component for the "My Synced Feed" tab
export const CreatorFeedTab = ({ userId }) => {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isTokenMissing, setIsTokenMissing] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const { supabase } = useSupabase();
  const router = useRouter();

  useEffect(() => {
    const loadMedia = async () => {
      if (!userId || !supabase) return;

      setLoading(true);
      setError(null);
      setIsTokenMissing(false);
      
      try {
        const { data: mediaPosts, error: funcError } = await supabase.functions.invoke(
          'get-instagram-feed'
        );

        // --- CORRECTED LOGIC: Check for any function error (non-2xx status) ---
        if (funcError) {
           setIsTokenMissing(true); 
           setError("Edge Function failed (Likely missing Instagram token).");
           setLoading(false); // Stop loading here so the prompt can display immediately
           return; 
        }
        
        setMedia(mediaPosts);
      } catch (error: any) {
        // Handle unexpected network errors
        setError(error.message);
      }
      setLoading(false);
    };

    loadMedia();
  }, [userId, supabase, router]); // Added router to dependencies


const handleManualSync = async () => {
    if (!supabase) return;
    setIsSyncing(true);
    toast.loading("Starting manual sync...", { id: 'manualSync' });

    try {
        // Call the new dedicated manual sync function
        const { data, error } = await supabase.functions.invoke(
          'manual-instagram-sync'
        );

        if (error) throw error;
        
        // After sync, re-fetch the raw media feed to show the user the latest status
        await loadMedia(); 

        toast.success("Sync complete! Recipes created in the background.", { id: 'manualSync' });
        
    } catch (e: any) {
        toast.error(`Sync Failed: ${e.message || "Could not connect to sync service."}`, { id: 'manualSync' });
    } finally {
        setIsSyncing(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>;
  }
  
  // --- FRIENDLY PROMPT RENDER ---
  if (isTokenMissing) {
     return (
        <motion.div 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }}
            className="bg-pink-50 border-2 border-pink-200 text-pink-800 p-8 rounded-xl shadow-lg space-y-4 max-w-lg mx-auto text-center"
        >
          <Instagram size={32} className="text-pink-600 mx-auto" />
          <h3 className="text-xl font-bold">Connect Your Instagram Feed!</h3>
          <p className="text-gray-600">
             To automatically import and convert your latest recipe posts, please connect your Instagram Business Account in the **Sync Settings** tab.
          </p>
        </motion.div>
     );
  }
  // --- END FRIENDLY PROMPT RENDER ---
  
  // General error handling (for non-token errors)
  if (error) {
     return (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg flex items-center gap-3">
          <AlertTriangle size={20} />
          <span>{error}</span>
        </div>
     );
  }

  if (media.length === 0) {
    return <div className="text-center text-gray-500 py-10">No Instagram posts found.</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white">My Synced Feed</h2>
      <button 
          onClick={handleManualSync}
          disabled={loading || isSyncing || isTokenMissing}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center gap-2 text-sm disabled:opacity-50"
        >
          {isSyncing ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} 
          {isSyncing ? 'Syncing...' : 'Sync New Posts'}
        </button>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {media.map((post) => (
          <div key={post.id} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg shadow-md overflow-hidden flex flex-col">
            <img 
              src={post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url} 
              alt={post.caption?.substring(0, 50)} 
              className="w-full h-48 object-cover"
            />
            <div className="p-4 flex-grow">
              <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3">
                {post.caption || "No caption"}
              </p>
            </div>
            <div className="p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              <button 
                onClick={() => setSelectedPost(post)}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center gap-2 text-sm"
              >
                <ChefHat size={16} /> Create Recipe
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Render the modal when a post is selected */}
      <AnimatePresence>
        {selectedPost && (
          <CreateRecipeFromPostModal
            post={selectedPost}
            onClose={() => setSelectedPost(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};


// --- The Modal Component (No changes needed, but must get supabase from hook) ---
interface AiRecipeResponse {
  name: string;
  ingredients: { name: string; amount: string }[];
  instructions: string[];
  cookingTime?: number;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
}

const CreateRecipeFromPostModal = ({ post, onClose }) => {
  // --- FIX: Get the supabase client from the hook ---
  const { supabase } = useSupabase();

  const [isLoadingAi, setIsLoadingAi] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [recipeData, setRecipeData] = useState<AiRecipeResponse | null>(null);

  const handleAnalyze = useCallback(async () => {
    if (!post.caption) {
      toast.error("This post has no caption to analyze.");
      setIsLoadingAi(false);
      onClose();
      return;
    }
    
    try {
      // This function call is correct
      const { data, error } = await supabase.functions.invoke('analyze-recipe-from-caption', {
        body: { caption: post.caption }
      });
      if (error) throw error;
      if (data.error) {
        toast.error(data.error);
        onClose();
        return;
      }
      setRecipeData(data.recipe); 
      toast.success("AI analysis complete!");
    } catch (err: any) {
      console.error("Analysis function failed:", err);
      toast.error("Analysis service failed. Please try again later.");
      onClose();
    } finally {
      setIsLoadingAi(false);
    }
  }, [post, onClose, supabase]); // Add supabase to dependency array

  useEffect(() => {
    handleAnalyze();
  }, [handleAnalyze]);

  const handleSave = async () => {
    if (!recipeData) {
      toast.error("Please analyze the post first.");
      return;
    }

    setIsSaving(true);
    try {
      // This function call is correct
      const { data, error } = await supabase.functions.invoke('create-recipe-from-import', {
        body: {
          recipeData: recipeData,
          postDetails: {
            imageUrl: post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url,
            caption: post.caption,
            authorUsername: "YourUsername",
          },
          originalUrl: post.permalink,
          hasLicenseGrant: true
        }
      });

      if (error) throw error;
      toast.success("Recipe saved successfully!");
      onClose();
    } catch (err: any)  {
      toast.error(err.message || "Failed to save recipe.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- Return logic for modal is unchanged ---
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 50, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">Create Recipe from Post</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="flex gap-4">
            <img src={post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url} className="w-24 h-24 rounded-lg object-cover" />
            <div className="flex-1 text-sm text-gray-700 dark:text-gray-300">
              <h3 className="font-semibold mb-1 dark:text-white">Post Caption:</h3>
              <p className="border dark:border-gray-700 p-2 rounded-md bg-gray-50 dark:bg-gray-700 max-h-24 overflow-y-auto">{post.caption || "No caption"}</p>
            </div>
          </div>
          <hr className="dark:border-gray-700"/>
          {isLoadingAi && ( 
            <div className="flex justify-center items-center py-10">
              <Loader2 size={24} className="animate-spin text-blue-600" />
              <span className="ml-3 text-gray-600 dark:text-gray-300">Analyzing with AI...</span>
            </div>
          )}
          {recipeData && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold dark:text-white">Review AI Result</h3>
              <div className="border dark:border-gray-700 p-4 rounded-lg bg-gray-50 dark:bg-gray-700 space-y-2">
                 <div>
                    <label className="text-sm font-medium dark:text-gray-200">Recipe Name</label>
                    <input 
                       type="text" 
                       defaultValue={recipeData.name} 
                       className="w-full p-2 border dark:border-gray-600 rounded-md dark:bg-gray-800 dark:text-white"
                    />
                 </div>
                 <p className="text-sm dark:text-gray-300">Ingredients: {recipeData.ingredients?.length || 0}</p>
                 <p className="text-sm dark:text-gray-300">Instructions: {recipeData.instructions?.length || 0}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex justify-end gap-3">
          <button onClick={onClose} className="py-2 px-4 rounded-lg text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!recipeData || isSaving}
            className="py-2 px-4 rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 flex items-center gap-2 disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={18} />}
            {isSaving ? 'Saving...' : 'Save Recipe'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};