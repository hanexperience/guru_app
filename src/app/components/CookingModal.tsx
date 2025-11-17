"use client";

import React, { useState, useEffect, useCallback, Fragment } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, Camera, Plus, ShoppingCart, Check, ChefHat } from 'lucide-react';
import { useSupabase } from '@/app/supabase-provider'; // Import the hook
import { Session } from '@supabase/supabase-js';
import toast from 'react-hot-toast';
import Image from 'next/image';

// --- NEW --- Define type for matched products
interface MatchedProduct {
  id: number;
  name: string;
  price: number;
  image_url: string;
  store: string;
  original_ingredient: string; // Match the function's output
}

// --- NEW HELPER FUNCTION ---
// This robustly converts data into an array
const ensureArray = (data: any): any[] => {
    if (Array.isArray(data)) {
        return data; // It's already a good array
    }
    if (typeof data === 'string') {
        try {
            // Try parsing it as JSON
            const parsed = JSON.parse(data);
            if (Array.isArray(parsed)) {
                return parsed; // It was a JSON string of an array
            }
        } catch (e) {
            // It was a string, but not JSON. Fall through.
        }
    }
    // It's null, undefined, a non-JSON string, or a non-array type. Return empty.
    return []; 
};
// --- END HELPER FUNCTION ---

export default function CookingModal({
  isOpen,
  meal,
  onClose,
  session, // We need the session for user ID
  onMealImageUpdate,
}) {
  const { supabase } = useSupabase(); // Get Supabase client from hook
  const [mealDetails, setMealDetails] = useState({ full_ingredients: [], instructions: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('ingredients');

  // --- NEW STATE ---
  const [matchedProducts, setMatchedProducts] = useState<MatchedProduct[]>([]);
  const [isFindingProducts, setIsFindingProducts] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [itemsInCart, setItemsInCart] = useState<Set<number>>(new Set());
  // --- END NEW STATE ---

  const loadMealDetails = useCallback(async () => {
    if (!meal || !meal.id || !supabase) return;
    
    setIsLoading(true);
    setMatchedProducts([]);
    setItemsInCart(new Set());
    
    try {
      const { data, error } = await supabase
        .from('meals')
        .select('full_ingredients, instructions')
        .eq('id', meal.id)
        .single();
      
      if (error) throw error;
      
      // --- THIS IS THE FIX ---
      // Use the robust helper function to prevent .map error
      const cleanData = {
          full_ingredients: ensureArray(data.full_ingredients),
          instructions: ensureArray(data.instructions)
      };
      
      setMealDetails(cleanData);
      // --- END FIX ---
      
      // --- NEW --- Call function to find products
      findMatchingProducts(cleanData.full_ingredients);
      // --- END NEW ---

    } catch (error) {
      console.error("Error fetching meal details:", error);
    } finally {
      setIsLoading(false);
    }
  }, [meal, supabase]);

  // --- NEW --- Function to find matching products
  const findMatchingProducts = useCallback(async (ingredients: any[]) => {
    if (!ingredients || ingredients.length === 0 || !supabase) return;

    setIsFindingProducts(true);
    try {
      // This function name matches the one in your Nutrition Dashboard
      const { data, error } = await supabase.functions.invoke('find-missing-ingredients-from-pantry', {
        body: { ingredients: ingredients }
      });

      if (error) throw error;
      setMatchedProducts(data || []); 
    } catch (error) {
      console.error('Error finding matching products:', error);
      toast.error("Could not find matching products.");
    } finally {
      setIsFindingProducts(false);
    }
  }, [supabase]);

  // --- NEW --- Function to add item to cart
  const handleAddToCart = async (product) => {
    if (!session?.user?.id || !supabase) {
      toast.error("You must be logged in to add items.");
      return;
    }
    setCartLoading(true);
    try {
      const { error } = await supabase.from('cart_items').insert({
        user_id: session.user.id,
        product_id: product.id,
        quantity: 1,
      });
      if (error) throw error;
      
      toast.success(`${product.name} added to cart!`);
      setItemsInCart(prev => new Set(prev).add(product.id));
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCartLoading(false);
    }
  };
  // --- END NEW ---

  useEffect(() => {
    if (isOpen) {
      loadMealDetails();
    }
  }, [isOpen, loadMealDetails]);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0 || !meal) {
      return;
    }
    const file = event.target.files[0];
    const fileExt = file.name.split('.').pop();
    const fileName = `${session.user.id}/${meal.id}.${fileExt}`;
    
    setIsUploading(true);
    const { error: uploadError } = await supabase.storage
      .from('meal-images')
      .upload(fileName, file, { upsert: true });

    if (uploadError) {
      toast.error(uploadError.message);
    } else {
      const { data } = supabase.storage.from('meal-images').getPublicUrl(fileName);
      const newImageUrl = `${data.publicUrl}?t=${new Date().getTime()}`; // Cache-busting
      
      // Call the prop function to update the parent
      if (onMealImageUpdate) {
          onMealImageUpdate(meal.id, newImageUrl);
      }
      toast.success('Image updated!');
    }
    setIsUploading(false);
  };

  return (
    <AnimatePresence>
      {isOpen && meal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b dark:border-gray-700">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{meal.name}</h2>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                <X size={20} />
              </button>
            </div>

            {/* Content (Scrolling) */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Left Side: Image & Ingredients */}
              <div className="space-y-6">
                {/* Image */}
                <div className="relative aspect-video rounded-lg overflow-hidden group">
                  <Image
                    src={meal.image || 'https://placehold.co/600x400/e2e8f0/64748b?text=Recipe'}
                    alt={meal.name}
                    layout="fill"
                    objectFit="cover"
                  />
                  <label htmlFor="meal-image-upload" className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                    {isUploading ? <Loader2 className="animate-spin" /> : <Camera size={24} />}
                    <input id="meal-image-upload" type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>

                {/* Tabs */}
                <div className="flex border-b dark:border-gray-700">
                  <button
                    onClick={() => setActiveTab('ingredients')}
                    className={`py-2 px-4 font-semibold ${activeTab === 'ingredients' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-gray-500'}`}
                  >
                    Ingredients
                  </button>
                  <button
                    onClick={() => setActiveTab('instructions')}
                    className={`py-2 px-4 font-semibold ${activeTab === 'instructions' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-gray-500'}`}
                  >
                    Instructions
                  </button>
                </div>

                {/* Tab Content */}
                <div>
                  {isLoading ? (
                    <div className="flex justify-center py-4">
                      <Loader2 className="animate-spin" />
                    </div>
                  ) : (
                    <>
                      {activeTab === 'ingredients' && (
                        <ul className="space-y-3">
                          {/* This is now safe, no '|| []' needed */}
                          {mealDetails.full_ingredients.map((ing, index) => (
                            <li key={index} className="flex items-center text-gray-700 dark:text-gray-300">
                              <span className="flex-shrink-0 w-5 h-5 bg-emerald-100 text-emerald-700 rounded-full text-xs flex items-center justify-center font-bold mr-3">{index + 1}</span>
                              <span>{ing.amount} <strong>{ing.name}</strong></span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {activeTab === 'instructions' && (
                        <ol className="list-decimal list-inside space-y-4 text-gray-700 dark:text-gray-300">
                          {/* This is now safe, no '|| []' needed */}
                          {mealDetails.instructions.map((step, index) => (
                            <li key={index} className="leading-relaxed">{step}</li>
                          ))}
                        </ol>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Right Side: Shop Ingredients */}
              <div className="space-y-4 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <ShoppingCart size={20} /> Shop Ingredients
                </h3>

                {/* --- NEW --- Product Matching Section */}
                {isFindingProducts ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="animate-spin text-emerald-500" />
                    <span className="ml-2 text-gray-500">Finding best matches...</span>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {matchedProducts.length > 0 ? (
                      matchedProducts.map((item, index) => (
                        <div key={item.id} className="bg-white dark:bg-gray-700 p-3 rounded-lg shadow-sm flex items-center gap-3">
                          <Image
                            src={item.image_url || 'https://placehold.co/48x48'}
                            alt={item.name}
                            width={48}
                            height={48}
                            className="rounded-md object-contain w-12 h-12 border dark:border-gray-600"
                          />
                          <div className="flex-1">
                            <p className="text-xs text-gray-500 dark:text-gray-400" title={item.original_ingredient}>
                              For: {item.original_ingredient}
                            </p>
                            <p className="font-semibold text-sm text-gray-800 dark:text-white truncate">
                              {item.name}
                            </p>
                            <p className="text-sm font-bold text-emerald-600">
                              ${item.price.toFixed(2)}
                            </p>
                          </div>
                          {itemsInCart.has(item.id) ? (
                            <button
                              className="flex-shrink-0 bg-gray-100 text-gray-500 py-2 px-3 rounded-lg text-sm font-semibold flex items-center gap-2"
                              disabled
                            >
                              <Check size={16} /> Added
                            </button>
                          ) : (
                            <button
                              onClick={() => handleAddToCart(item)}
                              disabled={cartLoading}
                              className="flex-shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 rounded-lg text-sm font-semibold flex items-center gap-2"
                            >
                              {cartLoading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                               Add
                            </button>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-gray-500 text-sm">
                        <ChefHat size={24} className="mx-auto mb-2" />
                        Looks like you have all the ingredients!
                      </div>
                    )}
                  </div>
                )}
                {/* --- END NEW --- */}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}