// /app/components/CreateRecipeModal.tsx

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, UploadCloud, ChefHat, Clock, Users, Loader2, FileText, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient'; // We use the client directly
import BulkRecipeUpload from '../components/BulkRecipeUpload';
import { useUserData } from '@/contexts/UserDataContext';
import { v4 as uuidv4 } from 'uuid';
import ProductLinkerStep from './ProductLinkerStep';
import type { LinkedIngredient } from './ProductLinkerStep';
import { Session } from '@supabase/supabase-js';
import CategorySelector from './CategorySelector'; // Adjust path if needed (e.g., ../components/CategorySelector)

export interface SimpleIngredient {
    id: string;
    name: string;
    amount: string;
}

interface CreateRecipeModalProps {
    isOpen: boolean;
    onClose: () => void;
    session: Session | null;
    onRecipeCreated: () => void;
    isCreator?: boolean;
    recipeToEdit?: any;
}

export default function CreateRecipeModal({ 
    isOpen, 
    onClose, 
    session: propSession, // Rename prop to distinguish from state
    onRecipeCreated, 
    isCreator = false,
    recipeToEdit = null
}: CreateRecipeModalProps) {
    
    // --- ROBUST SESSION HANDLING ---
    // 1. Store session in local state
    const [currentSession, setCurrentSession] = useState<Session | null>(propSession);

    // 2. If propSession is missing, fetch it manually from Supabase
    useEffect(() => {
        if (propSession) {
            setCurrentSession(propSession);
        } else {
            const fetchSession = async () => {
                console.log("CreateRecipeModal: No session passed, fetching manually...");
                const { data } = await supabase.auth.getSession();
                if (data.session) {
                    console.log("CreateRecipeModal: Session found!");
                    setCurrentSession(data.session);
                } else {
                    console.error("CreateRecipeModal: No session found.");
                }
            };
            fetchSession();
        }
    }, [propSession]);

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
    const [linkedIngredients, setLinkedIngredients] = useState<LinkedIngredient[]>([]);
    const [tags, setTags] = useState<string[]>([]);
    // --- MODAL STATE ---
    const [isSaving, setIsSaving] = useState(false);
    const [isStep2Loading, setIsStep2Loading] = useState(false); 
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isBulkUpload, setIsBulkUpload] = useState(false); 
    const { theme } = useUserData();

useEffect(() => {
        if (recipeToEdit) {
            console.log("Populating Edit Form:", recipeToEdit);
            
            // 1. Basic Fields
            setRecipeName(recipeToEdit.name || '');
            setCookingTime(recipeToEdit.cooking_time ? String(recipeToEdit.cooking_time) : '');
            setServings(recipeToEdit.servings ? String(recipeToEdit.servings) : '');
            setDifficulty(recipeToEdit.difficulty || 'easy');
            setInstructions(recipeToEdit.instructions || ['']);
            setTags(recipeToEdit.tags || []);
            setImagePreview(recipeToEdit.image_url || null); // Use image_url from DB
            setIsPublic(recipeToEdit.is_public !== false); 
            
            if(isCreator && (recipeToEdit.is_premium || recipeToEdit.isPremium)) {
                setIsPremium(true);
                setPrice(String(recipeToEdit.price || ''));
            }

            // 2. Map Ingredients for "Step 1" (Simple Text View)
            const loadedIngredients = (recipeToEdit.ingredients || []).map((ing: any) => ({
                id: ing.id || uuidv4(), 
                name: ing.name,
                amount: ing.amount
            }));
            setSimpleIngredients(loadedIngredients);

            // 3. Map Ingredients for "Step 2" (Product Linker View)
            // CRITICAL FIX: Check for IDs to determine status
            const loadedLinked = (recipeToEdit.ingredients || []).map((ing: any) => {
                const newId = ing.id || uuidv4(); 
                
                // Does Woolworths data exist?
                const hasWw = !!(ing.woolworths_product_id || ing.woolworths_product?.db_id);
                // Does Coles data exist?
                const hasColes = !!(ing.coles_product_id || ing.coles_product?.db_id);

                return {
                    id: newId,
                    name: ing.name,
                    amount: ing.amount,
                    
                    // --- RESTORE WOOLWORTHS ---
                    // If we have an ID, build the product object so UI shows "Green/Found"
                    // We use || null to ensure we don't pass empty strings which break images
                    woolworths_product: hasWw ? {
                        db_id: ing.woolworths_product_id,
                        product_name: ing.woolworths_product_name || ing.name, 
                        image_url: ing.woolworths_image_url || null, // <--- Fixes the broken image box
                        price: ing.woolworths_price || 0
                    } : null,
                    // If ID exists, mark as 'found'. If not, mark as 'idle' (which triggers search)
                    ww_status: hasWw ? 'found' : 'idle',

                    // --- RESTORE COLES ---
                    coles_product: hasColes ? {
                        db_id: ing.coles_product_id,
                        product_name: ing.coles_product_name || ing.name,
                        image_url: ing.coles_image_url || null, // <--- Fixes the broken image box
                        price: ing.coles_price || 0
                    } : null,
                    coles_status: hasColes ? 'found' : 'idle',
                };
            });
            
            setLinkedIngredients(loadedLinked);
        }
    }, [recipeToEdit, isCreator]);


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
        setTags([]);
        setStep(1);
        setIsStep2Loading(false);
        setIsPublic(true);
        setIsPremium(false);
    };

    const handleModalClose = () => {
        if (!isBulkUpload) resetForm();
        setIsBulkUpload(false); 
        onClose();
    };

    // --- Copied Handlers ---
    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            const file = event.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };
    const handleAddSimpleIngredient = () => setSimpleIngredients(prev => [...prev, { id: uuidv4(), name: '', amount: '' }]);
    const handleSimpleIngredientChange = (id: string, field: 'name' | 'amount', value: string) => setSimpleIngredients(prev => prev.map(ing => ing.id === id ? { ...ing, [field]: value } : ing));
    const handleRemoveSimpleIngredient = (id: string) => setSimpleIngredients(prev => prev.filter(ing => ing.id !== id));
    const handleInstructionChange = (index: number, event: React.ChangeEvent<HTMLInputElement>) => { const newValues = [...instructions]; newValues[index] = event.target.value; setInstructions(newValues); };
    const handleAddInstruction = () => setInstructions(prev => [...prev, '']);
    const handleRemoveInstruction = (index: number) => { const newValues = [...instructions]; newValues.splice(index, 1); setInstructions(newValues); };

    const handleGoToStep2 = () => {
      if (!recipeName) return toast.error("Please enter a recipe name.");
      if (simpleIngredients.length === 0) return toast.error("Please add at least one ingredient.");
      
      setLinkedIngredients(prevLinked => {
          return simpleIngredients.map(simpleIng => {
              const existing = prevLinked.find(p => p.id === simpleIng.id);
              if (existing) return { ...existing, name: simpleIng.name, amount: simpleIng.amount };
              return { ...simpleIng, woolworths_product: null, coles_product: null, ww_status: 'idle', coles_status: 'idle' };
          });
      });

      setStep(2);
    };

const handleSaveRecipe = async () => {
    if (!currentSession) return toast.error("You must be logged in.");
    
    // 1. Validate
    const allIngredientsResolved = linkedIngredients.every(
      ing => (ing.ww_status === 'found' || ing.ww_status === 'skipped') && 
             (ing.coles_status === 'found' || ing.coles_status === 'skipped')
    );
    if (!allIngredientsResolved) return toast.error("Please either Link or Skip all ingredients.");
    
    setIsSaving(true);
    const toastId = toast.loading(recipeToEdit ? 'Updating recipe...' : 'Publishing recipe...');
    
    try {
        let imageUrl = imagePreview; 

        // 2. Upload Image (Only if new file)
        if (imageFile) {
            const cleanFileName = imageFile.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
            const filePath = `${currentSession.user.id}/${Date.now()}-${cleanFileName}`;
            const { error: uploadError } = await supabase.storage.from('recipe-images').upload(filePath, imageFile);
            if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
            const { data } = supabase.storage.from('recipe-images').getPublicUrl(filePath);
            imageUrl = data.publicUrl;
        }

        // 3. Format Ingredients
        const formattedIngredients = linkedIngredients.map(ing => ({
          id: ing.id, 
          name: ing.name,
          amount: ing.amount,
          // Store Links
          woolworths_product_id: ing.woolworths_product?.db_id || null, 
          coles_product_id: ing.coles_product?.db_id || null,
          // Store Cache (Fixes the "0" price issue next time you load)
          woolworths_product_name: ing.woolworths_product?.product_name || null,
          coles_product_name: ing.coles_product?.product_name || null,
          woolworths_image_url: ing.woolworths_product?.image_url || null,
          coles_image_url: ing.coles_product?.image_url || null,
          woolworths_price: ing.woolworths_product?.price || 0,
          coles_price: ing.coles_product?.price || 0,
        }));

        // 4. Prepare Data
        const recipePayload = {
            name: recipeName,
            cookingTime: parseInt(cookingTime) || null,
            servings: parseInt(servings) || null,
            difficulty,
            ingredients: formattedIngredients,
            instructions: instructions.filter(i => i),
            image: imageUrl,
            is_premium: isCreator && isPremium,
            price: isCreator && isPremium ? parseFloat(price) : null,
            is_public: isPublic,
            tags: tags,
            user_id: currentSession.user.id,
        };

        // 5. SPLIT LOGIC: Update (Direct) vs Create (Edge Function)
        if (recipeToEdit) {
            // DIRECT UPDATE (Fixes 500 error)
            const { error: updateError } = await supabase
                .from('meals')
                .update(recipePayload)
                .eq('id', recipeToEdit.id);

            if (updateError) throw updateError;
        } else {
            // CREATE (Edge Function)
            const { error: functionError } = await supabase.functions.invoke('create-user-recipe', {
                body: { recipeData: recipePayload },
            });
            if (functionError) throw new Error(`Error: ${functionError.message}`);
        }
        
        toast.success(recipeToEdit ? 'Recipe updated!' : 'Recipe published!', { id: toastId });
        resetForm(); 
        onClose(); 
        onRecipeCreated(); 
        
    } catch (error: any) {
        console.error("Save Error:", error);
        toast.error("Failed to save recipe.", { id: toastId });
    } finally {
        setIsSaving(false);
    }
};

    const handleBulkUploadComplete = () => { onRecipeCreated(); setIsBulkUpload(false); onClose(); }

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={handleModalClose}>
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                        
                        {/* HEADER */}
                        <div className="p-6 border-b flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800">{isBulkUpload ? 'Bulk Upload Recipes' : 'Create a New Recipe'}</h2>
                                {!isBulkUpload && (<div className="text-sm font-medium text-gray-500">Step {step} of 2: {step === 1 ? 'Recipe Details' : 'Link Products'}</div>)}
                            </div>
                            <div className="flex items-center gap-4">
                                <button onClick={() => setIsBulkUpload(prev => !prev)} className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 p-2 rounded-lg bg-blue-50 transition-colors">
                                    {isBulkUpload ? <><ChefHat size={16} /> Go to Manual Form</> : <><FileText size={16} /> Switch to Bulk Upload</>}
                                </button>
                                <button onClick={handleModalClose} className="p-2 rounded-full hover:bg-gray-100"><X size={20} /></button>
                            </div>
                        </div>

                        {/* CONTENT */}
                        <div className="flex-1 overflow-y-auto p-8">
                            <AnimatePresence mode="wait">
                                {isBulkUpload ? (
                                    <motion.div key="bulk">
                                        {/* Pass currentSession to Bulk Upload too */}
                                        <BulkRecipeUpload session={currentSession} onUploadComplete={handleBulkUploadComplete} isModal={true} />
                                    </motion.div>
                                ) : step === 1 ? (
                                    <motion.div key="step1" initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }}>
                                      {/* STEP 1 FORM FIELDS */}
                                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                          <div className="space-y-6">
                                              <div><label className="text-sm font-semibold text-gray-600">Recipe Name</label><input type="text" value={recipeName} onChange={(e) => setRecipeName(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" placeholder="e.g., Spicy Tomato Pasta" /></div>
                                                <div className="grid grid-cols-3 gap-4">
                                                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><Clock size={14}/> Time (min)</label><input type="number" value={cookingTime} onChange={(e) => setCookingTime(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" placeholder="30" /></div>
                                                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><Users size={14}/> Servings</label><input type="number" value={servings} onChange={(e) => setServings(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" placeholder="4" /></div>
                                                    <div><label className="text-sm font-semibold text-gray-600 flex items-center gap-1"><ChefHat size={14}/> Difficulty</label><select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div>
                                                </div>
                                                <CategorySelector selectedTags={tags} onChange={setTags} />
                                                <div>
                                                    <label className="text-sm font-semibold text-gray-600">Recipe Image</label>
                                                    <div onClick={() => fileInputRef.current?.click()} className="mt-1 w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition-colors">
                                                        {imagePreview ? (<img src={imagePreview} alt="Recipe preview" className="w-full h-full object-cover rounded-md" />) : (<div className="text-gray-500"><UploadCloud size={32} className="mx-auto mb-2" /><p>Click to upload an image</p><p className="text-xs">PNG, JPG up to 5MB</p></div>)}
                                                    </div>
                                                    <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg" className="hidden" />
                                                    <div className="flex items-center gap-3 mt-4">
                                                            {isPublic ? <Eye size={20} className="text-blue-600" /> : <EyeOff size={20} className="text-gray-500" />}
                                                            <div>
                                                                <label htmlFor="isPublic" className="font-semibold text-gray-700">Public Recipe</label>
                                                                <p className="text-xs text-gray-500">{isPublic ? "Visible to everyone." : "Only visible to you."}</p>
                                                            </div>
                                                        </div>
                                                        <input type="checkbox" id="isPublic" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} className="h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 ml-auto" />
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
                                          <div className="space-y-6">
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
                                                    <button onClick={handleAddSimpleIngredient} className="text-sm text-green-600 font-semibold flex items-center gap-1 mt-2"><Plus size={16}/> Add Ingredient</button>
                                                </div>
                                                </div>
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
                                    <motion.div key="step2" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}>
                                      {/* PASS currentSession HERE */}
                                      <ProductLinkerStep
                                        ingredients={linkedIngredients}
                                        onIngredientsUpdate={setLinkedIngredients}
                                        theme={theme as 'light' | 'dark'}
                                        session={currentSession} 
                                        setIsLoading={setIsStep2Loading} 
                                      />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* FOOTER */}
                        {!isBulkUpload && (
                            <div className="p-6 border-t bg-gray-50 flex justify-between gap-4">
                                <button onClick={step === 1 ? handleModalClose : () => setStep(1)} className="px-6 py-3 rounded-lg text-gray-700 bg-gray-200 hover:bg-gray-300 font-semibold flex items-center gap-2">
                                  {step === 1 ? 'Cancel' : <><ArrowLeft size={16} /> Back</>}
                                </button>
                                {step === 1 ? (
                                  <button onClick={handleGoToStep2} className="px-6 py-3 rounded-lg text-white bg-blue-600 hover:bg-blue-700 font-semibold">Next: Link Products</button>
                                ) : (
                                  <button onClick={handleSaveRecipe} disabled={isSaving || isStep2Loading} className="px-6 py-3 rounded-lg text-white bg-green-600 hover:bg-green-700 font-semibold flex items-center justify-center gap-2 w-48 disabled:opacity-50 disabled:cursor-wait">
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