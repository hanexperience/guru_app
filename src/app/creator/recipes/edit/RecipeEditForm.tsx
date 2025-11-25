// /app/creator/recipes/edit/RecipeEditForm.tsx

"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSupabase } from '@/app/supabase-provider';
import toast from 'react-hot-toast';
import { Loader2, X, Trash2, Plus, ChefHat, Clock, Users, ArrowLeft, Eye, EyeOff, UploadCloud } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { v4 as uuidv4 } from 'uuid';
import CategorySelector from '@/app/components/CategorySelector';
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

// 1. Accept a redirectPath prop
interface RecipeEditFormProps {
    redirectPath?: string; 
}

export function RecipeEditForm({ redirectPath = '/creator?tab=recipes' }: RecipeEditFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { supabase, session } = useSupabase();
  const { theme } = useUserData();
  
  const hasLoaded = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isStep2Loading, setIsStep2Loading] = useState(false); 
  const recipeId = searchParams.get('id');
  
  const [recipeName, setRecipeName] = useState('');
  const [cookingTime, setCookingTime] = useState<number | null>(null);
  const [servings, setServings] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState('easy');
  const [isPublic, setIsPublic] = useState(true);
  const [instructions, setInstructions] = useState<string[]>([]);
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [linkedIngredients, setLinkedIngredients] = useState<LinkedIngredient[] | null>(null);

  // --- LOAD DATA ---
  useEffect(() => {
    if (!recipeId || !supabase || !session) {
      if (!session) toast.error('Not authenticated.');
      else if (!recipeId) toast.error('Invalid recipe ID.');
      router.push(redirectPath);
      return;
    }

    if (hasLoaded.current) return; 

    const fetchAndHydrateRecipe = async () => {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .from('meals')
        .select('*')
        .eq('id', recipeId)
        .eq('user_id', session.user.id) // Security: Ensures user owns the recipe
        .single();

      if (error || !data) {
        toast.error('Recipe not found or access denied.');
        router.push(redirectPath);
        return;
      }

      // Map Basic Fields
      setRecipeName(data.name || '');
      setCookingTime(data.cookingTime || null);
      setTags(data.tags || []);
      setServings(data.servings || null);
      setDifficulty(data.difficulty || 'easy');
      setImagePreview(data.image || null);
      setIsPublic(data.is_public ?? true);

      // Map Instructions (Handle string vs array)
      if (Array.isArray(data.instructions)) {
          setInstructions(data.instructions.filter(Boolean));
      } else if (typeof data.instructions === 'string') {
          setInstructions(data.instructions.split('\n').map((s: string) => s.replace(/^\d+\.\s*/, '')).filter(Boolean));
      }

      // Map Ingredients
      const rawIngredients = (Array.isArray(data.ingredients) ? data.ingredients : []) as RawDbIngredient[];
      
      // (Optional) Fetch latest prices here if you wish, skipping for brevity/speed logic remains same as your file
      
      const hydratedIngredients: LinkedIngredient[] = rawIngredients.map(ing => {
        // Logic to check if products exist
        const hasWw = !!ing.woolworths_product_id;
        const hasColes = !!ing.coles_product_id;

        return {
          id: uuidv4(),
          name: ing.name,
          amount: ing.amount,
          // Restore Woolworths
          woolworths_product: hasWw ? {
             db_id: ing.woolworths_product_id,
             product_name: ing.woolworths_product_name,
             image_url: ing.woolworths_image_url,
             price: 0, // Use 0 or cached price
             id: String(ing.woolworths_product_id),
             category_path: '',
             brand: ''
          } : null,
          ww_status: hasWw ? 'found' : 'idle', // 'idle' lets ProductLinkerStep search if needed

          // Restore Coles
          coles_product: hasColes ? {
             db_id: ing.coles_product_id,
             product_name: ing.coles_product_name,
             image_url: ing.coles_image_url,
             price: 0,
             id: String(ing.coles_product_id),
             category_path: '',
             brand: ''
          } : null,
          coles_status: hasColes ? 'found' : 'idle',
        };
      });
      
      setLinkedIngredients(hydratedIngredients);
      setIsLoading(false);
      hasLoaded.current = true;
    };

    fetchAndHydrateRecipe();
  }, [recipeId, supabase, router, session, redirectPath]); 

  // --- HANDLERS ---
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
        const file = event.target.files[0];
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    }
  };
  const handleAddIngredient = () => {
    if (!linkedIngredients) return;
    setLinkedIngredients([...linkedIngredients, { id: uuidv4(), name: '', amount: '', woolworths_product: null, coles_product: null, ww_status: 'idle', coles_status: 'idle' }]);
  };
  const handleIngredientChange = (id: string, field: 'name' | 'amount', value: string) => {
    if (!linkedIngredients) return;
    setLinkedIngredients(linkedIngredients.map(ing => ing.id === id ? { ...ing, [field]: value } : ing));
  };
  const handleRemoveIngredient = (id: string) => {
    if (!linkedIngredients) return;
    setLinkedIngredients(linkedIngredients.filter(ing => ing.id !== id));
  };
  const handleAddInstruction = () => setInstructions([...instructions, '']);
  const handleInstructionChange = (index: number, value: string) => {
    const newInstructions = [...instructions]; newInstructions[index] = value; setInstructions(newInstructions);
  };
  const handleRemoveInstruction = (index: number) => {
    const newInstructions = [...instructions]; newInstructions.splice(index, 1); setInstructions(newInstructions);
  };
  const handleGoToStep2 = () => {
    if (!recipeName) return toast.error("Please enter a recipe name.");
    if (!linkedIngredients || linkedIngredients.length === 0) return toast.error("Please add at least one ingredient.");
    setStep(2);
  };

  // --- SAFE SAVE LOGIC ---
  const handleSaveRecipe = async () => {
    if (!linkedIngredients || !recipeId || !supabase || !session) return;

    const allIngredientsResolved = linkedIngredients.every(
      ing => (ing.ww_status === 'found' || ing.ww_status === 'skipped') && (ing.coles_status === 'found' || ing.coles_status === 'skipped')
    );

    if (!allIngredientsResolved) return toast.error("Please either Link or Skip all ingredients.");

    setIsSaving(true);
    const toastId = toast.loading('Saving changes...');
    let finalImageUrl = imagePreview;

    try {
      // 1. Handle Image
      if (imageFile) {
         const cleanFileName = imageFile.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
         const filePath = `${session.user.id}/${Date.now()}-${cleanFileName}`;
         const { error: uploadError } = await supabase.storage.from('recipe-images').upload(filePath, imageFile);
         if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
         const { data } = supabase.storage.from('recipe-images').getPublicUrl(filePath);
         finalImageUrl = data.publicUrl;
      }

      // 2. Prepare JSON Data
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
        image: finalImageUrl, 
        is_public: isPublic,
        tags: tags,
      };

      // 3. DIRECT UPDATE (Avoids 500 Error from Edge Function)
      const { error: updateError } = await supabase
          .from('meals')
          .update(recipeData)
          .eq('id', recipeId);

      if (updateError) throw updateError;

      toast.success('Recipe updated!', { id: toastId });
      router.refresh();
      router.push(redirectPath); // Redirect to the correct place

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
        <button onClick={() => router.push(redirectPath)} className="p-2 rounded-full hover:bg-gray-100"><X size={20} /></button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div key="step1" initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column: Details */}
                <div className="space-y-6">
                  <div><label className="text-sm font-semibold text-gray-600">Recipe Name</label><input type="text" value={recipeName} onChange={(e) => setRecipeName(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" /></div>
                  <div className="grid grid-cols-3 gap-4">
                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><Clock size={14}/> Time</label><input type="number" value={cookingTime || ''} onChange={(e) => setCookingTime(e.target.value ? parseInt(e.target.value) : null)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" /></div>
                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><Users size={14}/> Servings</label><input type="number" value={servings || ''} onChange={(e) => setServings(e.target.value ? parseInt(e.target.value) : null)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" /></div>
                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><ChefHat size={14}/> Diff</label><select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div>
                  </div>

                  {/* Image Upload */}
                  <div>
                    <label className="text-sm font-semibold text-gray-600">Recipe Image</label>
                    <div onClick={() => fileInputRef.current?.click()} className="mt-1 w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition-colors overflow-hidden relative">
                        {imagePreview ? (
                            <><img src={imagePreview} alt="Recipe preview" className="w-full h-full object-cover" /><div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"><span className="text-white font-semibold flex items-center gap-2"><UploadCloud size={20} /> Change</span></div></>
                        ) : (<div className="text-gray-500"><UploadCloud size={32} className="mx-auto mb-2" /><p>Click to upload</p></div>)}
                    </div>
                    <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg" className="hidden" />
                  </div>

                  <div onClick={() => setIsPublic(!isPublic)} className="flex items-center justify-between space-x-4 p-4 border rounded-lg bg-gray-50 cursor-pointer">
                      <div className="flex items-center gap-3">{isPublic ? <Eye size={20} className="text-blue-600" /> : <EyeOff size={20} className="text-gray-500" />}<div><label className="font-semibold text-gray-700">Public</label></div></div>
                      <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} className="h-5 w-5 text-blue-600 rounded" />
                  </div>
                  <div className="pt-4 border-t border-gray-100">
                    <CategorySelector selectedTags={tags} onChange={setTags} />
                </div>
                </div>

                {/* Right Column: Ingredients & Instructions */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Ingredients</h3>
                    <div className="space-y-2">
                      {linkedIngredients.map((ing) => (
                        <div key={ing.id} className="flex items-center gap-2">
                          <input type="text" value={ing.amount} onChange={(e) => handleIngredientChange(ing.id, 'amount', e.target.value)} placeholder="Amount" className="w-1/3 p-2 border border-gray-300 rounded-lg" />
                          <input type="text" value={ing.name} onChange={(e) => handleIngredientChange(ing.id, 'name', e.target.value)} placeholder="Ingredient" className="flex-1 p-2 border border-gray-300 rounded-lg" />
                          <button onClick={() => handleRemoveIngredient(ing.id)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                        </div>
                      ))}
                      <button onClick={handleAddIngredient} className="text-sm text-green-600 font-semibold flex items-center gap-1 mt-2"><Plus size={16}/> Add Ingredient</button>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Instructions</h3>
                    <div className="space-y-2">
                      {instructions.map((step, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <span className="font-semibold text-gray-500">{index + 1}.</span>
                          <input type="text" value={step} onChange={(e) => handleInstructionChange(index, e.target.value)} className="flex-1 p-2 border border-gray-300 rounded-lg" />
                          <button onClick={() => handleRemoveInstruction(index)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                        </div>
                      ))}
                      <button onClick={handleAddInstruction} className="text-sm text-green-600 font-semibold flex items-center gap-1 mt-2"><Plus size={16}/> Add Step</button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="step2" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}>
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

      <div className="mt-8 pt-6 border-t flex justify-between gap-4">
        <button onClick={step === 1 ? () => router.push(redirectPath) : () => setStep(1)} className="px-6 py-3 rounded-lg text-gray-700 bg-gray-200 hover:bg-gray-300 font-semibold flex items-center gap-2">
          {step === 1 ? 'Cancel' : <><ArrowLeft size={16} /> Back</>}
        </button>
        {step === 1 ? (
          <button onClick={handleGoToStep2} className="px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold">Next: Link Products</button>
        ) : (
          <button onClick={handleSaveRecipe} disabled={isSaving || isStep2Loading} className="px-6 py-3 rounded-lg text-white bg-green-600 hover:bg-green-700 font-semibold flex items-center justify-center gap-2 w-48 disabled:opacity-50 disabled:cursor-wait">
            {isSaving ? <><Loader2 size={18} className="animate-spin" /> Saving...</> : (isStep2Loading ? <><Loader2 size={18} className="animate-spin" /> Loading...</> : 'Save Changes')}
          </button>
        )}
      </div>
    </div>
  );
}