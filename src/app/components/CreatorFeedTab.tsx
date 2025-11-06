"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Loader2, Bookmark, BookOpen, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from "framer-motion";

// This interface must match the 'creator_posts' table
interface CreatorPost {
  id: string;
  media_id: string;
  is_recipe: boolean;
  post_url: string;
  recipe_name: string;
  image_url: string;
  caption: string;
  ingredients_json: string; // Assuming stored as JSON string
  instructions_json: string; // Assuming stored as JSON string
  created_at: string;
}

const PostCard = ({ post, onSaveRecipe }: { post: CreatorPost, onSaveRecipe: (postId: string) => void }) => {
  const isRecipe = post.is_recipe;

  return (
    <div className="bg-white shadow-lg rounded-2xl overflow-hidden border border-gray-200 flex flex-col">
      <img src={post.image_url} alt={post.recipe_name || 'Instagram Post'} className="w-full h-64 object-cover" />
      <div className="p-5 flex-grow flex flex-col">
        {isRecipe ? (
          <span className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-0.5 rounded-full mb-2 self-start">
            <BookOpen size={14} />
            Recipe Detected
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 bg-gray-100 text-gray-800 text-xs font-semibold px-2.5 py-0.5 rounded-full mb-2 self-start">
            <ImageIcon size={14} />
            Post
          </span>
        )}
        <h3 className="text-xl font-bold text-gray-900 mb-2">{post.recipe_name}</h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-3 flex-grow">
          {post.caption}
        </p>
        <div className="pt-4 border-t border-gray-100">
          <a 
            href={post.post_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-sm font-semibold text-pink-600 hover:text-pink-700"
          >
            View on Instagram &rarr;
          </a>
          {isRecipe && (
            <button
              onClick={() => onSaveRecipe(post.id)}
              className="flex items-center gap-2 px-3 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg shadow-md hover:bg-emerald-700 transition-colors"
            >
              <Bookmark size={14} />
              Save to Cookbook
            </button>
          )}
          {/* TODO: Add "Save to My Cookbook" button here for users.
            This button would call a function like:
            supabase.rpc('save_creator_recipe', { post_id: post.id })
          */}
        </div>
      </div>
    </div>
  );
};

export const CreatorFeedTab = ({ userId }) => {
  const [posts, setPosts] = useState<CreatorPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null); // Track saving state

  useEffect(() => {
    const fetchPosts = async () => {
      if (!userId) return;

      setIsLoading(true);
      const { data, error } = await supabase
        .from('creator_posts')
        .select('*')
        .eq('creator_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        toast.error('Could not fetch your synced posts.');
        console.error(error);
      } else {
        setPosts(data || []);
      }
      setIsLoading(false);
    };

    fetchPosts();
  }, [userId]);


const handleSaveToCookbook = async (postId: string) => {
    setIsSaving(postId); // Set loading state for this specific card
    
    const { data, error } = await supabase.rpc('save_creator_recipe', {
      p_post_id: postId,
      // p_user_id is handled by RLS, but we pass it just in case
      // The function will use the authenticated user's ID
    });

    if (error || (data && data.error)) {
      toast.error(error?.message || data.error || 'Failed to save recipe.');
    } else {
      toast.success('Recipe saved to your cookbook!');
      // TODO: You could add optimistic UI here by disabling the button
    }
    setIsSaving(null);
  };

  if (isLoading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>;
  }


  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">My Synced Feed</h2>
      {posts.length === 0 ? (
        <div className="text-center py-10 bg-gray-50 rounded-lg">
          <p className="text-gray-600">No posts have been synced yet.</p>
          <p className="text-sm text-gray-500 mt-2">Make a new post on Instagram to test the webhook!</p>
        </div>
      ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {posts.map(post => (
                        <PostCard 
                        key={post.id} 
                        post={post} 
                        onSaveRecipe={handleSaveToCookbook} // Pass the handler
                        />
                    ))}
                    </div>
                )}
                </motion.div>
            );
            };