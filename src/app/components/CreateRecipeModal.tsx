// /app/components/CreateRecipeModal.tsx (UPDATED)

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, UploadCloud, ChefHat, Clock, Users, Loader2, FileText, ArrowLeft, Eye, EyeOff  } from 'lucide-react'; 
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';
import BulkRecipeUpload from '../components/BulkRecipeUpload'; 
import { useUserData } from '@/contexts/UserDataContext';
import { v4 as uuidv4 } from 'uuid';

// --- NEW IMPORTS ---
import ProductLinkerStep from './ProductLinkerStep'; // The new Step 2
import type { LinkedIngredient } from './ProductLinkerStep'; // The type we get back

// The simple ingredient type for Step 1
export interface SimpleIngredient {
  id: string;
  name: string;
  amount: string;
}

export default function CreateRecipeModal({ isOpen, onClose, session, onRecipeCreated, isCreator = false }) {
    // --- WIZARD STEP ---
    const [step, setStep] = useState(1);
    
    // --- RECIPE DATA STATE ---
    const [recipeName, setRecipeName] = useState('');
    const [cookingTime, setCookingTime] = useState('');
    const [servings, setServings] = useState('');
    const [difficulty, setDifficulty] = useState('easy');
    const [simpleIngredients, setSimpleIngredients] = useState<SimpleIngredient[]>([]);
    const [instructions, setInstructions] = useState(['']);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [price, setPrice] = useState('');
    const [isPremium, setIsPremium] = useState(false);
    const [isPublic, setIsPublic] = useState(true);
    // --- LINKED DATA STATE (for Step 2) ---
    const [linkedIngredients, setLinkedIngredients] = useState<LinkedIngredient[]>([]);

    // --- MODAL STATE ---
    const [isSaving, setIsSaving] = useState(false);
    const [isStep2Loading, setIsStep2Loading] = useState(false); // <-- 1. ADD NEW STATE
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isBulkUpload, setIsBulkUpload] = useState(false); 
    const { theme } = useUserData();

    const resetForm = () => {
        setRecipeName('');
        setCookingTime('');
        setServings('');
        setDifficulty('easy');
        setSimpleIngredients([]);
        setInstructions(['']);
        setImageFile(null);
        setImagePreview(null);
        setLinkedIngredients([]);
        setStep(1); // Reset to step 1
        setIsStep2Loading(false); // Reset loader
        setIsPublic(true);
    };

    const handleModalClose = () => {
        if (!isBulkUpload) {
            resetForm();
        }
        setIsBulkUpload(false); 
        onClose();
    };

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            const file = event.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    // --- Handlers for SIMPLE ingredients (Step 1) ---
    const handleAddSimpleIngredient = () => {
      setSimpleIngredients(prev => [...prev, { id: uuidv4(), name: '', amount: '' }]);
    };
    
    const handleSimpleIngredientChange = (id: string, field: 'name' | 'amount', value: string) => {
      setSimpleIngredients(prev =>
        prev.map(ing => ing.id === id ? { ...ing, [field]: value } : ing)
      );
    };

    const handleRemoveSimpleIngredient = (id: string) => {
      setSimpleIngredients(prev => prev.filter(ing => ing.id !== id));
    };

    // --- Handlers for instructions (Step 1) ---
    const handleInstructionChange = (index: number, event: React.ChangeEvent<HTMLInputElement>) => {
        const newValues = [...instructions];
        newValues[index] = event.target.value;
        setInstructions(newValues);
    };
    const handleAddInstruction = () => {
        setInstructions(prev => [...prev, '']);
    };
    const handleRemoveInstruction = (index: number) => {
        const newValues = [...instructions];
        newValues.splice(index, 1);
        setInstructions(newValues);
    };

    // --- Go to Step 2 ---
const handleGoToStep2 = () => {
      if (!recipeName) return toast.error("Please enter a recipe name.");
      if (simpleIngredients.length === 0) return toast.error("Please add at least one ingredient.");
      
      // Merge logic: Preserve existing links if the simple ingredient ID matches
      setLinkedIngredients(prevLinked => {
          return simpleIngredients.map(simpleIng => {
              // Check if we already have this ingredient linked from a previous visit to Step 2
              const existing = prevLinked.find(p => p.id === simpleIng.id);
              
              if (existing) {
                  // Update name/amount if they changed in Step 1, but keep the links
                  return { ...existing, name: simpleIng.name, amount: simpleIng.amount };
              }
              
              // Otherwise, create a new idle entry
              return {
                ...simpleIng,
                woolworths_product: null,
                coles_product: null,
                ww_status: 'idle',
                coles_status: 'idle'
              };
          });
      });

      setStep(2);
    };

    // --- FINAL SAVE (from Step 2) ---
    const handleSaveRecipe = async () => {
        // Updated validation: Allow 'found' OR 'skipped'
        const allIngredientsResolved = linkedIngredients.every(
          ing => 
            (ing.ww_status === 'found' || ing.ww_status === 'skipped') && 
            (ing.coles_status === 'found' || ing.coles_status === 'skipped')
        );

        if (!allIngredientsResolved) {
          return toast.error("Please either Link or Skip all ingredients.");
        }
        
        setIsSaving(true);
        const toastId = toast.loading('Saving your masterpiece...');
        let imageUrl = null;

        try {
            // 1. Upload image (unchanged)
            if (imageFile) {
                const cleanFileName = imageFile.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
                const filePath = `${session.user.id}/${Date.now()}-${cleanFileName}`;
                const { error: uploadError } = await supabase.storage
                    .from('recipe-images')
                    .upload(filePath, imageFile);
                if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
                const { data } = supabase.storage.from('recipe-images').getPublicUrl(filePath);
                imageUrl = data.publicUrl;
            }

            // 2. Prepare recipe data payload
            const formattedIngredients = linkedIngredients.map(ing => ({
              name: ing.name,
              amount: ing.amount,
              woolworths_product_id: ing.woolworths_product!.db_id, 
              coles_product_id: ing.coles_product!.db_id, // Add ! assertion
              woolworths_product_name: ing.woolworths_product!.product_name,
              coles_product_name: ing.coles_product!.product_name,
              woolworths_image_url: ing.woolworths_product!.image_url,
              coles_image_url: ing.coles_product!.image_url,
            }));

            const recipeData = {
                name: recipeName,
                cookingTime: parseInt(cookingTime) || null,
                servings: parseInt(servings) || null,
                difficulty,
                ingredients: formattedIngredients,
                instructions: instructions.filter(i => i),
                image: imageUrl,
                isPremium: isCreator && isPremium,
                price: isCreator && isPremium ? parseFloat(price) : null,
                is_public: isPublic,
            };

            // 3. Call Supabase Edge Function
            const { error: functionError } = await supabase.functions.invoke('create-user-recipe', {
                body: { recipeData },
            });
            if (functionError) throw new Error(`Failed to save recipe: ${functionError.message}`);
            
            toast.success('Recipe published!', { id: toastId });
            resetForm(); 
            onClose(); 
            onRecipeCreated();
            
        } catch (error: any) {
            toast.error(error.message, { id: toastId });
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleBulkUploadComplete = () => { 
        onRecipeCreated(); 
        setIsBulkUpload(false);
        onClose(); 
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={handleModalClose}>
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} 
                        className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col" 
                        onClick={(e) => e.stopPropagation()}>
                        
                        <div className="p-6 border-b flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800">
                                  {isBulkUpload ? 'Bulk Upload Recipes' : 'Create a New Recipe'}
                                </h2>
                                {!isBulkUpload && (
                                  <div className="text-sm font-medium text-gray-500">
                                    Step {step} of 2: {step === 1 ? 'Recipe Details' : 'Link Products'}
                                  </div>
                                )}
                            </div>
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={() => setIsBulkUpload(prev => !prev)}
                                    className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 p-2 rounded-lg bg-blue-50 transition-colors"
                                >
                                    {isBulkUpload ? (
                                        <><ChefHat size={16} /> Go to Manual Form</>
                                    ) : (
                                        <><FileText size={16} /> Switch to Bulk Upload</>
                                    )}
                                </button>
                                <button onClick={handleModalClose} className="p-2 rounded-full hover:bg-gray-100"><X size={20} /></button>
                            </div>
                        </div>

                        {/* --- WIZARD CONTENT --- */}
                        <div className="flex-1 overflow-y-auto p-8">
                            <AnimatePresence mode="wait">
                                {isBulkUpload ? (
                                    <motion.div key="bulk">
                                        <BulkRecipeUpload 
                                            session={session} 
                                            onUploadComplete={handleBulkUploadComplete} 
                                            isModal={true} 
                                        />
                                    </motion.div>
                                ) : step === 1 ? (
                                    <motion.div
                                      key="step1"
                                      initial={{ opacity: 0, x: -50 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      exit={{ opacity: 0, x: 50 }}
                                    >
                                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                          {/* Left Column: Details & Image */}
                                          <div className="space-y-6">
                                              <div><label className="text-sm font-semibold text-gray-600">Recipe Name</label><input type="text" value={recipeName} onChange={(e) => setRecipeName(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" placeholder="e.g., Spicy Tomato Pasta" /></div>
                                                <div className="grid grid-cols-3 gap-4">
                                                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><Clock size={14}/> Time (min)</label><input type="number" value={cookingTime} onChange={(e) => setCookingTime(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" placeholder="30" /></div>
                                                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><Users size={14}/> Servings</label><input type="number" value={servings} onChange={(e) => setServings(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" placeholder="4" /></div>
                                                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><ChefHat size={14}/> Difficulty</label><select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div>
                                                </div>
                                                <div>
                                                    <label className="text-sm font-semibold text-gray-600">Recipe Image</label>
                                                    <div onClick={() => fileInputRef.current?.click()} className="mt-1 w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition-colors">
                                                        {imagePreview ? (<img src={imagePreview} alt="Recipe preview" className="w-full h-full object-cover rounded-md" />) : (<div className="text-gray-500"><UploadCloud size={32} className="mx-auto mb-2" /><p>Click to upload an image</p><p className="text-xs">PNG, JPG up to 5MB</p></div>)}
                                                    </div>
                                                    <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg" className="hidden" />
                                                    <div className="flex items-center gap-3">
                                                            {isPublic ? <Eye size={20} className="text-blue-600" /> : <EyeOff size={20} className="text-gray-500" />}
                                                            <div>
                                                                <label htmlFor="isPublic" className="font-semibold text-gray-700">Public Recipe</label>
                                                                <p className="text-xs text-gray-500">{isPublic ? "Visible to everyone." : "Only visible to you."}</p>
                                                            </div>
                                                        </div>
                                                        <input 
                                                            type="checkbox" 
                                                            id="isPublic" 
                                                            checked={isPublic} 
                                                            onChange={e => setIsPublic(e.target.checked)} 
                                                            className="h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500" 
                                                        />
                                                </div>
                                                {isCreator && (
                                                  <div className="flex items-center space-x-4 p-4 border rounded-lg bg-gray-50">
                                                      <input type="checkbox" id="isPremium" checked={isPremium} onChange={e => setIsPremium(e.target.checked)} className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500" />
                                                      <label htmlFor="isPremium" className="text-sm font-semibold text-gray-700">Make this a Premium Recipe</label>
                                                      {isPremium && (
                                                          <div className="flex items-center ml-auto">
                                                              <span className="text-gray-600 mr-2">$</span>
                                                              <input type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="9.99" className="w-20 p-2 border rounded-lg text-sm" step="0.01" min="0.01" />
                                                          </div>
                                                      )}
                                                  </div>
                                                )}
                                          </div>
                                          {/* Right Column: Ingredients & Instructions */}
                                          <div className="space-y-6">
                                              
                                              {/* --- SIMPLE INGREDIENTS (Step 1) --- */}
                                                        <div>
                                                        <h3 className="text-lg font-semibold text-gray-700 mb-2">Ingredients</h3>
                                                        <div className="space-y-2">
                                                            {simpleIngredients.map((ing) => (
                                                                <div key={ing.id} className="flex items-center gap-2">
                                                                    <input type="text" name="amount" value={ing.amount} onChange={(e) => handleSimpleIngredientChange(ing.id, 'amount', e.target.value)} placeholder="e.g., 1 cup" className="w-1/3 p-2 border border-gray-300 rounded-lg" />
                                                                    <input type="text" name="name" value={ing.name} onChange={(e) => handleSimpleIngredientChange(ing.id, 'name', e.target.value)} placeholder="e.g., Flour" className="flex-1 p-2 border border-gray-300 rounded-lg" />
                                                                    <button onClick={() => handleRemoveSimpleIngredient(ing.id)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                                                                </div>
                                                            ))}
                                                            <p className="text-xs text-gray-500 pl-1">
                                                                Try to keep amounts (e.g., "1 cup") and names (e.g., "Pasta") separate.
                                                            </p>
                                                            <button onClick={handleAddSimpleIngredient} className="text-sm text-green-600 font-semibold flex items-center gap-1 mt-2"><Plus size={16}/> Add Ingredient</button>
                                                        </div>
                                                        </div>
                                              
                                              {/* --- INSTRUCTIONS (Step 1) --- */}
                                              <div>
                                                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Instructions</h3>
                                                  <div className="space-y-2">
                                                      {instructions.map((step, index) => (
                                                          <div key={index} className="flex items-center gap-2">
                                                              <span className="font-semibold text-gray-500">{index + 1}.</span>
                                                              <input type="text" value={step} onChange={(e) => handleInstructionChange(index, e)} placeholder="e.g., Mix all ingredients..." className="flex-1 p-2 border border-gray-300 rounded-lg" />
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
                        {!isBulkUpload && (
                            <div className="p-6 border-t bg-gray-50 flex justify-between gap-4">
                                <button 
                                  onClick={step === 1 ? handleModalClose : () => setStep(1)} 
                                  className="px-6 py-3 rounded-lg text-gray-700 bg-gray-200 hover:bg-gray-300 font-semibold flex items-center gap-2"
                                >
                                  {step === 1 ? 'Cancel' : <><ArrowLeft size={16} /> Back</>}
                                </button>
                                
                                {step === 1 ? (
                                  <button 
                                    onClick={handleGoToStep2} 
                                    className="px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold"
                                  >
                                    Next: Link Products
                                  </button>
                                ) : (
                                  <button 
                                    onClick={handleSaveRecipe} 
                                    // --- 3. DISABLE BUTTON WHEN LOADING ---
                                    disabled={isSaving || isStep2Loading} 
                                    className="px-6 py-3 rounded-lg text-white bg-green-600 hover:bg-green-700 font-semibold flex items-center justify-center gap-2 w-48 disabled:opacity-50 disabled:cursor-wait"
                                  >
                                      {isSaving ? <><Loader2 size={18} className="animate-spin" /> Publishing...</> : (isStep2Loading ? <><Loader2 size={18} className="animate-spin" /> Loading...</> : 'Publish Recipe')}
                                  </button>
                                )}
                            </div>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}