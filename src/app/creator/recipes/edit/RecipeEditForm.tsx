// /app/creator/recipes/edit/RecipeEditForm.tsx

"use client";

import React, { useState, useEffect, useRef } from 'react'; // Added useRef
import { useSearchParams, useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import toast from 'react-hot-toast';
import { Loader2, X, Trash2, Plus, ChefHat, Clock, Users, ArrowLeft, Eye, EyeOff, UploadCloud } from 'lucide-react'; // Added UploadCloud
import { motion, AnimatePresence } from 'framer-motion';
import { v4 as uuidv4 } from 'uuid';

// --- Import the new components and types ---
import ProductLinkerStep, { LinkedIngredient } from '@/app/components/ProductLinkerStep';
import { SearchResult } from '@/app/components/groceries/GrocerySearch';
import { useUserData } from '@/contexts/UserDataContext';
import { API_URL } from '@/lib/config'; 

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
  
  // --- REFS ---
  const hasLoaded = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null); // Added Ref for file input

  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isStep2Loading, setIsStep2Loading] = useState(false); 
  const recipeId = searchParams.get('id');
  
  // --- FORM STATE ---
  const [recipeName, setRecipeName] = useState('');
  const [cookingTime, setCookingTime] = useState<number | null>(null);
  const [servings, setServings] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState('easy');
  const [isPublic, setIsPublic] = useState(true);
  const [instructions, setInstructions] = useState<string[]>([]);
  
  // --- IMAGE STATE ---
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [linkedIngredients, setLinkedIngredients] = useState<LinkedIngredient[] | null>(null);

  useEffect(() => {
    if (!recipeId || !supabase || !session) {
      if (!session) toast.error('Not authenticated.');
      else if (!recipeId) toast.error('Invalid recipe ID.');
      router.push('/creator?tab=recipes');
      return;
    }

    if (hasLoaded.current) return; 

    const fetchAndHydrateRecipe = async () => {
      setIsLoading(true);
      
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

      setRecipeName(data.name || '');
      setCookingTime(data.cookingTime || null);
      setServings(data.servings || null);
      setDifficulty(data.difficulty || 'easy');
      setInstructions(Array.isArray(data.instructions) ? data.instructions.filter(Boolean) : []);
      setIsPublic(data.is_public ?? true);
      
      // --- SET EXISTING IMAGE ---
      setImagePreview(data.image || null);

      const rawIngredients = (Array.isArray(data.ingredients) ? data.ingredients : []) as RawDbIngredient[];
      const productIds = rawIngredients
        .flatMap(ing => [ing.woolworths_product_id, ing.coles_product_id])
        .filter(Boolean); 

      let priceMap = new Map<number, number>();

      if (productIds.length > 0) {
        try {
          const headers = { 
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${session.access_token}`
          };
          const response = await fetch(`${API_URL}/get-products-by-ids`, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ product_ids: productIds }),
          });
          if (!response.ok) throw new Error('Failed to fetch prices');
          const priceData: SearchResult[] = await response.json();
          priceMap = new Map(priceData.map(p => [p.db_id, p.price]));
        } catch (priceError: any) {
          console.error("Failed to fetch current prices:", priceError);
        }
      }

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
          id: uuidv4(),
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
      hasLoaded.current = true;
    };

    fetchAndHydrateRecipe();
  }, [recipeId, supabase, router, session]); 

  // --- IMAGE HANDLER ---
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
        const file = event.target.files[0];
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleAddIngredient = () => {
    if (!linkedIngredients) return;
    setLinkedIngredients([
      ...linkedIngredients,
      {
        id: uuidv4(),
        name: '',
        amount: '',
        woolworths_product: null,
        coles_product: null,
        ww_status: 'idle',
        coles_status: 'idle' 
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

  const handleGoToStep2 = () => {
    if (!recipeName) return toast.error("Please enter a recipe name.");
    if (!linkedIngredients || linkedIngredients.length === 0) return toast.error("Please add at least one ingredient.");
    setStep(2);
  };

  const handleSaveRecipe = async () => {
    if (!linkedIngredients || !recipeId || !supabase || !session) return;

    const allIngredientsResolved = linkedIngredients.every(
      ing => 
        (ing.ww_status === 'found' || ing.ww_status === 'skipped') && 
        (ing.coles_status === 'found' || ing.coles_status === 'skipped')
    );

    if (!allIngredientsResolved) {
      return toast.error("Please either Link or Skip all ingredients.");
    }

    setIsSaving(true);
    const toastId = toast.loading('Saving changes...');
    let finalImageUrl = imagePreview;

    try {
      // --- 1. HANDLE IMAGE UPLOAD ---
      if (imageFile) {
         const cleanFileName = imageFile.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
         const filePath = `${session.user.id}/${Date.now()}-${cleanFileName}`;
         
         const { error: uploadError } = await supabase.storage
             .from('recipe-images')
             .upload(filePath, imageFile);
         
         if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
         
         const { data } = supabase.storage.from('recipe-images').getPublicUrl(filePath);
         finalImageUrl = data.publicUrl;
      }

      // --- 2. PREPARE DATA ---
      const formattedIngredients = linkedIngredients.map(ing => ({
        name: ing.name,
        amount: ing.amount,
        woolworths_product_id: ing.woolworths_product?.db_id || null,
        coles_product_id: ing.coles_product?.db_id || null,
        woolworths_product_name: ing.woolworths_product?.product_name || null,
        coles_product_name: ing.coles_product?.product_name || null,
        woolworths_image_url: ing.woolworths_product?.image_url || null,
        coles_image_url: ing.coles_product?.image_url || null,
      }));

      const recipeData = {
        name: recipeName,
        cookingTime: cookingTime,
        servings: servings,
        difficulty: difficulty,
        ingredients: formattedIngredients,
        instructions: instructions.filter(i => i),
        image: finalImageUrl, // <--- Send the new (or existing) URL
        is_public: isPublic,
      };

      // --- 3. SAVE TO DB ---
      const { error: functionError } = await supabase.functions.invoke('update-user-recipe', {
          body: { recipeId, recipeData },
      });

      if (functionError) throw new Error(`Failed to save: ${functionError.message}`);

      toast.success('Recipe updated!', { id: toastId });
      router.refresh();
      router.push('/creator?tab=recipes');

    } catch (error: any) {
      toast.error(error.message, { id: toastId });
    } finally {
      setIsSaving(false);
    }
  };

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

                  {/* --- IMAGE UPLOAD SECTION --- */}
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Recipe Image</label>
                    <div 
                        onClick={() => fileInputRef.current?.click()} 
                        className="mt-1 w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition-colors overflow-hidden relative"
                    >
                        {imagePreview ? (
                            <>
                                <img src={imagePreview} alt="Recipe preview" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                    <span className="text-white font-semibold flex items-center gap-2">
                                        <UploadCloud size={20} /> Change Image
                                    </span>
                                </div>
                            </>
                        ) : (
                            <div className="text-gray-500">
                                <UploadCloud size={32} className="mx-auto mb-2" />
                                <p>Click to upload an image</p>
                                <p className="text-xs">PNG, JPG up to 5MB</p>
                            </div>
                        )}
                    </div>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImageChange} 
                        accept="image/png, image/jpeg" 
                        className="hidden" 
                    />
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
                  {/* Ingredients List (unchanged) */}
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
                  
                  {/* Instructions (unchanged) */}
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