// /app/creator/recipes/edit/RecipeEditForm.tsx (FIXED)

"use client";

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import toast from 'react-hot-toast';
import { Loader2, Save, X, Trash2, Plus, ChefHat, Clock, Users, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { v4 as uuidv4 } from 'uuid';
import { Session } from '@supabase/supabase-js';

// --- Import the new components and types ---
import ProductLinkerStep, { LinkedIngredient } from '@/app/components/ProductLinkerStep';
import { SearchResult } from '@/app/components/groceries/GrocerySearch';
import { useUserData } from '@/contexts/UserDataContext';
import { API_URL } from '@/lib/config'; // Make sure this path is correct

// Type for the raw ingredient data we expect from the DB
interface RawDbIngredient {
  name: string;
  amount: string;
  woolworths_product_id: number;
  coles_product_id: number;
  woolworths_product_name: string;
  coles_product_name: string;
  woolworths_image_url: string;
  coles_image_url: string;
}

export function RecipeEditForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { supabase, session } = useSupabase();
  const { theme } = useUserData();

  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isStep2Loading, setIsStep2Loading] = useState(false); 
  const recipeId = searchParams.get('id');
  const [isPublic, setIsPublic] = useState(true);
  // --- Form State ---
  // Step 1 fields
  const [recipeName, setRecipeName] = useState('');
  const [cookingTime, setCookingTime] = useState<number | null>(null);
  const [servings, setServings] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState('easy');
  const [instructions, setInstructions] = useState<string[]>([]);
  
  // Step 1 & 2 "Single Source of Truth" for ingredients
  const [linkedIngredients, setLinkedIngredients] = useState<LinkedIngredient[] | null>(null);

  // Fetch and "re-hydrate" the recipe data
  useEffect(() => {
    if (!recipeId || !supabase || !session) {
      if (!session) toast.error('Not authenticated.');
      else if (!recipeId) toast.error('Invalid recipe ID.');
      router.push('/creator?tab=recipes');
      return;
    }

    const fetchAndHydrateRecipe = async () => {
      setIsLoading(true);
      
      // 1. Fetch the core recipe data
      const { data, error } = await supabase
        .from('meals')
        .select('*')
        .eq('id', recipeId)
        .eq('user_id', session.user.id)
        .single();

      if (error || !data) {
        toast.error('Recipe not found or you do not have permission.');
        router.push('/creator?tab=recipes');
        return;
      }

      // 2. Set simple fields
      setRecipeName(data.name || '');
      setCookingTime(data.cookingTime || null);
      setServings(data.servings || null);
      setDifficulty(data.difficulty || 'easy');
      setInstructions(Array.isArray(data.instructions) ? data.instructions.filter(Boolean) : []);
      setIsPublic(data.is_public ?? true);

      // 3. Hydrate Ingredients
      const rawIngredients = (Array.isArray(data.ingredients) ? data.ingredients : []) as RawDbIngredient[];
      const productIds = rawIngredients
        .flatMap(ing => [ing.woolworths_product_id, ing.coles_product_id])
        .filter(Boolean); 

      let priceMap = new Map<number, number>();

      if (productIds.length > 0) {
        // 4. Fetch current prices for all linked products
        try {
            
          // --- FIX #2: Use the session.access_token, not ANON_KEY ---
          const headers = { 
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${session.access_token}` // <-- THE FIX
          };
          const response = await fetch(`${API_URL}/get-products-by-ids`, { // <-- Correct URL
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ product_ids: productIds }),
          });
          if (!response.ok) {
             const err = await response.json();
             throw new Error(err.error || 'Failed to fetch product prices.');
          }
          const priceData: SearchResult[] = await response.json(); // <-- Use SearchResult type
          // Use db_id as the key for the price map
          priceMap = new Map(priceData.map(p => [p.db_id, p.price]));
          } catch (priceError: any) {
          console.error("Failed to fetch current prices, will default to 0:", priceError);
          toast.error("Could not fetch current prices for linked items.");
        }
      }

      // 5. Build the final LinkedIngredient[] state
      const hydratedIngredients: LinkedIngredient[] = rawIngredients.map(ing => {
        const wwProduct: SearchResult | null = ing.woolworths_product_id ? {
          db_id: ing.woolworths_product_id,
          product_name: ing.woolworths_product_name,
          image_url: ing.woolworths_image_url,
          price: priceMap.get(ing.woolworths_product_id) || 0,
          id: ing.woolworths_product_id.toString(),
          category_path: '',
          brand: ''
        } : null;

        const colesProduct: SearchResult | null = ing.coles_product_id ? {
          db_id: ing.coles_product_id,
          product_name: ing.coles_product_name,
          image_url: ing.coles_image_url,
          price: priceMap.get(ing.coles_product_id) || 0,
          id: ing.coles_product_id.toString(),
          category_path: '',
          brand: ''
        } : null;
        
        return {
          id: uuidv4(), // Give it a new React key
          name: ing.name,
          amount: ing.amount,
          woolworths_product: wwProduct,
          coles_product: colesProduct,
          ww_status: wwProduct ? 'found' : 'not_found',
          coles_status: colesProduct ? 'found' : 'not_found',
        };
      });
      
      setLinkedIngredients(hydratedIngredients);
      setIsLoading(false);
    };

    fetchAndHydrateRecipe();
    
    // --- FIX #1: Remove API_URL from the dependency array ---
  }, [recipeId, supabase, router, session]); // <-- THE FIX

  // --- Handlers for Step 1 ---

  const handleAddIngredient = () => {
    if (!linkedIngredients) return;
    
    // --- THIS IS THE FIX ---
    setLinkedIngredients([
      ...linkedIngredients,
      {
        id: uuidv4(),
        name: '',
        amount: '',
        woolworths_product: null,
        coles_product: null,
        ww_status: 'idle', // <-- FIX
        coles_status: 'idle' // <-- FIX
      }
    ]);
  };

  const handleIngredientChange = (id: string, field: 'name' | 'amount', value: string) => {
    if (!linkedIngredients) return;
    setLinkedIngredients(
      linkedIngredients.map(ing => ing.id === id ? { ...ing, [field]: value } : ing)
    );
  };

  const handleRemoveIngredient = (id: string) => {
    if (!linkedIngredients) return;
    setLinkedIngredients(linkedIngredients.filter(ing => ing.id !== id));
  };

  const handleAddInstruction = () => {
    setInstructions([...instructions, '']);
  };

  const handleInstructionChange = (index: number, value: string) => {
    const newInstructions = [...instructions];
    newInstructions[index] = value;
    setInstructions(newInstructions);
  };

  const handleRemoveInstruction = (index: number) => {
    const newInstructions = [...instructions];
    newInstructions.splice(index, 1);
    setInstructions(newInstructions);
  };

  // --- Wizard Navigation ---

  const handleGoToStep2 = () => {
    if (!recipeName) return toast.error("Please enter a recipe name.");
    if (!linkedIngredients || linkedIngredients.length === 0) return toast.error("Please add at least one ingredient.");
    setStep(2);
  };

  // --- Save Handler ---
const handleSaveRecipe = async () => {
    if (!linkedIngredients || !recipeId || !supabase || !session) return;

    console.log("Checking ingredients before save:", JSON.stringify(linkedIngredients, null, 2));

    const allIngredientsLinked = linkedIngredients.every(
      ing => ing.ww_status === 'found' && ing.coles_status === 'found'
    );
    if (!allIngredientsLinked) {
      return toast.error("Please make sure all ingredients are linked ('Found').");
    }

    setIsSaving(true);
    const toastId = toast.loading('Saving changes...');

    const formattedIngredients = linkedIngredients.map(ing => ({
      name: ing.name,
      amount: ing.amount,
      woolworths_product_id: ing.woolworths_product!.db_id,
      coles_product_id: ing.coles_product!.db_id,
      woolworths_product_name: ing.woolworths_product!.product_name,
      coles_product_name: ing.coles_product!.product_name,
      woolworths_image_url: ing.woolworths_product!.image_url,
      coles_image_url: ing.coles_product!.image_url,
    }));

    // --- START OF MODIFIED DEBUG CODE ---

    // We will now capture 'data' and 'error' from the update
    const { data, error } = await supabase
      .from('meals')
      .update({
        name: recipeName,
        cookingTime: cookingTime,
        servings: servings,
        difficulty: difficulty,
        ingredients: formattedIngredients,
        instructions: instructions.filter(i => i),
        is_public: isPublic,
      })
      .eq('id', recipeId)
      .eq('user_id', session.user.id)
      .select(); // <-- This returns the updated row(s)

    // --- END OF MODIFIED DEBUG CODE ---

    setIsSaving(false);
    
    if (error) {
      // This is a real database/network error
      toast.error(`Failed to save: ${error.message}`, { id: toastId });
      console.error("Supabase update error:", error); // <-- Add this
    
    } else if (data && data.length > 0) {
      // THIS IS A TRUE SUCCESS!
      // The update worked AND returned the new data.
      console.log("Supabase update successful. Rows updated:", data.length);
      console.log("Data returned from Supabase:", data);
      
      toast.success('Recipe updated!', { id: toastId });
      router.refresh(); // Invalidate cache
      router.push('/creator?tab=recipes'); // Then navigate
    
    } else {
      // THIS IS THE SILENT FAIL!
      // error is null, but data is an empty array [].
      // This means 0 rows were updated.
      console.warn("Supabase update reported success but 0 rows were changed.");
      console.warn("This is likely an RLS (Row Level Security) policy issue.");
      console.warn("The 'UPDATE' policy on your 'meals' table might be blocking the query.");
      toast.error('Save Failed: 0 rows updated. Check RLS policies.', { id: toastId, duration: 6000 });
    }
  };

  // --- Render Logic ---

  if (isLoading || !linkedIngredients) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-emerald-500" size={32} />
        <p className="ml-4 text-lg">Loading recipe...</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Edit Recipe</h2>
          <div className="text-sm font-medium text-gray-500">
            Step {step} of 2: {step === 1 ? 'Recipe Details' : 'Link Products'}
          </div>
        </div>
        <button
          onClick={() => router.push('/creator?tab=recipes')}
          className="p-2 rounded-full hover:bg-gray-100"
        >
          <X size={20} />
        </button>
      </div>

      {/* --- WIZARD CONTENT --- */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column: Details */}
                <div className="space-y-6">
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Recipe Name</label>
                    <input
                      type="text"
                      value={recipeName}
                      onChange={(e) => setRecipeName(e.target.value)}
                      className="mt-1 w-full p-3 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><Clock size={14}/> Time (min)</label>
                      <input
                        type="number"
                        value={cookingTime || ''}
                        onChange={(e) => setCookingTime(e.target.value ? parseInt(e.target.value) : null)}
                        className="mt-1 w-full p-3 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><Users size={14}/> Servings</label>
                      <input
                        type="number"
                        value={servings || ''}
                        onChange={(e) => setServings(e.target.value ? parseInt(e.target.value) : null)}
                        className="mt-1 w-full p-3 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><ChefHat size={14}/> Difficulty</label>
                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                        className="mt-1 w-full p-3 border border-gray-300 rounded-lg"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>
                  </div>
                  <div 
                      onClick={() => setIsPublic(!isPublic)}
                      className="flex items-center justify-between space-x-4 p-4 border rounded-lg bg-gray-50 cursor-pointer"
                  >
                      <div className="flex items-center gap-3">
                          {isPublic ? <Eye size={20} className="text-blue-600" /> : <EyeOff size={20} className="text-gray-500" />}
                          <div>
                              <label htmlFor="isPublicEdit" className="font-semibold text-gray-700">Public Recipe</label>
                              <p className="text-xs text-gray-500">{isPublic ? "Visible to everyone." : "Only visible to you."}</p>
                          </div>
                      </div>
                      <input 
                          type="checkbox" 
                          id="isPublicEdit" 
                          checked={isPublic} 
                          onChange={e => setIsPublic(e.target.checked)} 
                          className="h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500" 
                      />
                  </div>
                </div>

                {/* Right Column: Ingredients & Instructions */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Ingredients</h3>
                    <div className="space-y-2">
                      {linkedIngredients.map((ing) => (
                        <div key={ing.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            name="amount"
                            value={ing.amount}
                            onChange={(e) => handleIngredientChange(ing.id, 'amount', e.target.value)}
                            placeholder="e.g., 1 cup"
                            className="w-1/3 p-2 border border-gray-300 rounded-lg"
                          />
                          <input
                            type="text"
                            name="name"
                            value={ing.name}
                            onChange={(e) => handleIngredientChange(ing.id, 'name', e.target.value)}
                            placeholder="e.g., Flour"
                            className="flex-1 p-2 border border-gray-300 rounded-lg"
                          />
                          <button onClick={() => handleRemoveIngredient(ing.id)} className="p-2 text-gray-400 hover:text-red-500">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                      <p className="text-xs text-gray-500 pl-1">
                        Try to keep amounts (e.g., "1 cup") and names (e.g., "Pasta") separate.
                      </p>
                      <button onClick={handleAddIngredient} className="text-sm text-green-600 font-semibold flex items-center gap-1 mt-2">
                        <Plus size={16}/> Add Ingredient
                      </button>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Instructions</h3>
                    <div className="space-y-2">
                      {instructions.map((step, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <span className="font-semibold text-gray-500">{index + 1}.</span>
                          <input
                            type="text"
                            value={step}
                            onChange={(e) => handleInstructionChange(index, e.target.value)}
                            placeholder="e.g., Mix all ingredients..."
                            className="flex-1 p-2 border border-gray-300 rounded-lg"
                          />
                          <button onClick={() => handleRemoveInstruction(index)} className="p-2 text-gray-400 hover:text-red-500">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                      <button onClick={handleAddInstruction} className="text-sm text-green-600 font-semibold flex items-center gap-1 mt-2">
                        <Plus size={16}/> Add Step
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
            >
              {/* --- 2. PASS THE SETTER PROP --- */}
              <ProductLinkerStep
                ingredients={linkedIngredients}
                onIngredientsUpdate={setLinkedIngredients}
                theme={theme as 'light' | 'dark'}
                session={session}
                setIsLoading={setIsStep2Loading}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* --- WIZARD FOOTER --- */}
      <div className="mt-8 pt-6 border-t flex justify-between gap-4">
        <button
          onClick={step === 1 ? () => router.push('/creator?tab=recipes') : () => setStep(1)}
          className="px-6 py-3 rounded-lg text-gray-700 bg-gray-200 hover:bg-gray-300 font-semibold flex items-center gap-2"
        >
          {step === 1 ? 'Cancel' : <><ArrowLeft size={16} /> Back</>}
        </button>

        {step === 1 ? (
          <button
            onClick={handleGoToStep2}
            className="px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold"
          >
            Next: Edit Linked Products
          </button>
        ) : (
          <button
            onClick={handleSaveRecipe}
            // --- 3. DISABLE BUTTON WHEN LOADING ---
            disabled={isSaving || isStep2Loading}
            className="px-6 py-3 rounded-lg text-white bg-green-600 hover:bg-green-700 font-semibold flex items-center justify-center gap-2 w-48 disabled:opacity-50 disabled:cursor-wait"
          >
            {isSaving ? <><Loader2 size={18} className="animate-spin" /> Saving...</> : (isStep2Loading ? <><Loader2 size={18} className="animate-spin" /> Loading...</> : 'Save Changes')}
          </button>
        )}
      </div>
    </div>
  );
}