import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, UploadCloud, ChefHat, Clock, Users, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabaseClient';

export default function CreateRecipeModal({ isOpen, onClose, session, onRecipeCreated, isCreator = false }) {
    const [recipeName, setRecipeName] = useState('');
    const [cookingTime, setCookingTime] = useState('');
    const [servings, setServings] = useState('');
    const [difficulty, setDifficulty] = useState('easy');
    const [ingredients, setIngredients] = useState([{ name: '', amount: '' }]);
    const [instructions, setInstructions] = useState(['']);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [price, setPrice] = useState('');
    const [isPremium, setIsPremium] = useState(false);

    const resetForm = () => {
        setRecipeName('');
        setCookingTime('');
        setServings('');
        setDifficulty('easy');
        setIngredients([{ name: '', amount: '' }]);
        setInstructions(['']);
        setImageFile(null);
        setImagePreview(null);
    };

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            const file = event.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleDynamicChange = (index, event, list, setList) => {
        const newValues = [...list];
        if (typeof newValues[index] === 'object') {
            newValues[index][event.target.name] = event.target.value;
        } else {
            newValues[index] = event.target.value;
        }
        setList(newValues);
    };

    const handleAddDynamic = (setList, defaultValue) => {
        setList(prev => [...prev, defaultValue]);
    };

    const handleRemoveDynamic = (index, list, setList) => {
        const newValues = [...list];
        newValues.splice(index, 1);
        setList(newValues);
    };


const handleSaveRecipe = async () => {
    if (!recipeName) return toast.error("Please enter a recipe name.");
    
    setIsSaving(true);
    const toastId = toast.loading('Saving your masterpiece...');
    let imageUrl = null;

    try {
        // 1. Upload image if it exists
        if (imageFile) {
            const cleanFileName = imageFile.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
            
            // FIX: Removed the "public/" prefix from the file path to match the security policy.
            const filePath = `${session.user.id}/${Date.now()}-${cleanFileName}`;
            
            const { error: uploadError } = await supabase.storage
                .from('recipe-images')
                .upload(filePath, imageFile);

            if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
            
            const { data } = supabase.storage.from('recipe-images').getPublicUrl(filePath);
            imageUrl = data.publicUrl;
        }

        // 2. Prepare recipe data payload
        const recipeData = {
            name: recipeName,
            cookingTime: parseInt(cookingTime) || null,
            servings: parseInt(servings) || null,
            difficulty,
            ingredients: ingredients.filter(i => i.name),
            instructions: instructions.filter(i => i),
            imageUrl,
            isPremium: isCreator && isPremium, // Only set to true if the user is a creator
            price: isCreator && isPremium ? parseFloat(price) : null,
        };


        // 3. Call Supabase Edge Function
        const { error: functionError } = await supabase.functions.invoke('create-user-recipe', {
            body: { recipeData },
        });

        if (functionError) throw new Error(`Failed to save recipe: ${functionError.message}`);
        
        toast.success('Recipe published!', { id: toastId });
        resetForm();
        onRecipeCreated();
        
    } catch (error) {
        toast.error(error.message, { id: toastId });
    } finally {
        setIsSaving(false);
    }
};


    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
                    <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                        <div className="p-6 border-b flex justify-between items-center">
                            <h2 className="text-2xl font-bold text-gray-800">Create a New Recipe</h2>
                            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100"><X size={20} /></button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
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
                                </div>
                                               {isCreator && (
                    <div className="p-4 border border-purple-200 bg-purple-50 rounded-lg space-y-4">
                        <h3 className="font-semibold text-purple-800">Creator Options</h3>
                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                id="isPremium"
                                checked={isPremium}
                                onChange={(e) => setIsPremium(e.target.checked)}
                                className="h-5 w-5 rounded text-purple-600 focus:ring-purple-500"
                            />
                            <label htmlFor="isPremium" className="font-medium text-gray-700">Make this a premium recipe</label>
                        </div>
                        {isPremium && (
                            <div>
                                <label htmlFor="price" className="text-sm font-semibold text-gray-600">Price (USD)</label>
                                <div className="relative mt-1">
                                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">$</span>
                                    <input
                                        type="number"
                                        id="price"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        className="w-full p-3 pl-7 border border-gray-300 rounded-lg"
                                        placeholder="e.g., 2.99"
                                        step="0.01"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
                            </div>

                            {/* Right Column: Ingredients & Instructions */}
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Ingredients</h3>
                                    <div className="space-y-2">
                                        {ingredients.map((ing, index) => (
                                            <div key={index} className="flex items-center gap-2">
                                                <input type="text" name="amount" value={ing.amount} onChange={(e) => handleDynamicChange(index, e, ingredients, setIngredients)} placeholder="e.g., 1 cup" className="w-1/3 p-2 border border-gray-300 rounded-lg" />
                                                <input type="text" name="name" value={ing.name} onChange={(e) => handleDynamicChange(index, e, ingredients, setIngredients)} placeholder="e.g., Flour" className="flex-1 p-2 border border-gray-300 rounded-lg" />
                                                <button onClick={() => handleRemoveDynamic(index, ingredients, setIngredients)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                                            </div>
                                        ))}
                                        <button onClick={() => handleAddDynamic(setIngredients, { name: '', amount: '' })} className="text-sm text-green-600 font-semibold flex items-center gap-1 mt-2"><Plus size={16}/> Add Ingredient</button>
                                    </div>
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Instructions</h3>
                                    <div className="space-y-2">
                                        {instructions.map((step, index) => (
                                            <div key={index} className="flex items-center gap-2">
                                                <span className="font-semibold text-gray-500">{index + 1}.</span>
                                                <input type="text" value={step} onChange={(e) => handleDynamicChange(index, e, instructions, setInstructions)} placeholder="e.g., Mix all ingredients..." className="flex-1 p-2 border border-gray-300 rounded-lg" />
                                                <button onClick={() => handleRemoveDynamic(index, instructions, setInstructions)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                                            </div>
                                        ))}
                                        <button onClick={() => handleAddDynamic(setInstructions, '')} className="text-sm text-green-600 font-semibold flex items-center gap-1 mt-2"><Plus size={16}/> Add Step</button>
                                    </div>
                                </div>
                            </div>
                            
                        </div>

                        <div className="p-6 border-t bg-gray-50 flex justify-end gap-4">
                            <button onClick={onClose} className="px-6 py-3 rounded-lg text-gray-700 bg-gray-200 hover:bg-gray-300 font-semibold">Cancel</button>
                            <button onClick={handleSaveRecipe} disabled={isSaving} className="px-6 py-3 rounded-lg text-white bg-green-600 hover:bg-green-700 font-semibold flex items-center justify-center gap-2 w-48">
                                {isSaving ? <><Loader2 size={18} className="animate-spin" /> Publishing...</> : 'Publish Recipe'}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}