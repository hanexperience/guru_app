// CreatorDashboardPage.tsx

"use client";

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import Papa from 'papaparse';
import {
  Loader2,
  CheckCircle,
  ArrowRight,
  Send,
  ChefHat,
  Plus,
  UploadCloud,
  X,
  Clock,
  Users,
  Trash2,
  Upload,
  FileText,
  Star,
  TrendingUp,
  DollarSign,
  Sparkles,
  Crown,
  Camera,
  Mail
} from 'lucide-react';

// Interfaces for data types
interface CreatorProfile {
  payout_account_id: string | null;
}

interface RecipeCsvRow {
  name: string;
  cookingTime?: string;
  servings?: string;
  difficulty?: string;
  ingredients?: string;
  instructions?: string;
  isPremium?: string;
  price?: string;
}

// ... (CreateRecipeModal and BulkRecipeUpload components are unchanged)
// --- PASTE UNCHANGED CreateRecipeModal and BulkRecipeUpload COMPONENTS HERE ---
// NOTE: For brevity, I've omitted the unchanged components. Please ensure they are included in your final file.
// =========================================================================
// CREATE RECIPE MODAL COMPONENT (UNCHANGED)
// =========================================================================
const CreateRecipeModal = ({ isOpen, onClose, session, onRecipeCreated, isCreator = false }) => {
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
    setPrice('');
    setIsPremium(false);
  };

  const handleImageChange = (event) => {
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
    if (!recipeName) {
      return toast.error("Please enter a recipe name.");
    }
    if (isPremium && !price) {
      return toast.error("Please set a price for your premium recipe.");
    }

    setIsSaving(true);
    const toastId = toast.loading('Crafting your culinary masterpiece...');
    let imageUrl = null;

    try {
      if (imageFile) {
        const cleanFileName = imageFile.name.replace(/[^a-zA-Z0-9.\-_]/g, '');
        const filePath = `${session.user.id}/${Date.now()}-${cleanFileName}`;
        
        const { error: uploadError } = await supabase.storage
          .from('recipe-images')
          .upload(filePath, imageFile);

        if (uploadError) {
          throw new Error(`Image upload failed: ${uploadError.message}`);
        }
        
        const { data } = supabase.storage.from('recipe-images').getPublicUrl(filePath);
        imageUrl = data.publicUrl;
      }

      const recipeData = {
        name: recipeName,
        cookingTime: parseInt(cookingTime) || null,
        servings: parseInt(servings) || null,
        difficulty,
        ingredients: ingredients.filter(i => i.name),
        instructions: instructions.filter(i => i),
        imageUrl,
        isPremium: isCreator && isPremium,
        price: isCreator && isPremium ? parseFloat(price) : null,
      };

      const { error: functionError } = await supabase.functions.invoke('create-user-recipe', {
        body: { recipeData },
      });

      if (functionError) {
        throw new Error(`Failed to save recipe: ${functionError.message}`);
      }
      
      toast.success('Recipe published successfully!', { id: toastId });
      resetForm();
      onRecipeCreated();
      onClose();
      
    } catch (error) {
      toast.error(error.message, { id: toastId });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-gradient-to-br from-black/80 via-emerald-900/20 to-black/80 backdrop-blur-xl z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div 
            initial={{ scale: 0.9, y: 20, opacity: 0 }} 
            animate={{ scale: 1, y: 0, opacity: 1 }} 
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col border border-white/20" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-8 bg-gradient-to-r from-emerald-500/10 via-emerald-600/5 to-teal-500/10 border-b border-white/10 flex justify-between items-center rounded-t-3xl">
              <div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent flex items-center gap-3">
                  <Sparkles className="text-emerald-500" size={32} />
                  Create Your Masterpiece
                </h2>
                <p className="text-emerald-700/70 mt-1">Share your culinary vision with the world</p>
              </div>
              <button 
                onClick={onClose} 
                className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all duration-300 group"
              >
                <X size={24} className="text-gray-600 group-hover:text-gray-800" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column: Details & Image */}
              <div className="space-y-6">
                <div className="group">
                  <label className="text-sm font-semibold text-emerald-700 flex items-center gap-2">
                    <ChefHat size={16} />
                    Recipe Name
                  </label>
                  <input 
                    type="text" 
                    value={recipeName} 
                    onChange={(e) => setRecipeName(e.target.value)} 
                    className="mt-2 w-full p-4 bg-white/50 backdrop-blur-sm border border-emerald-200/50 rounded-2xl focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 transition-all duration-300 placeholder-emerald-400" 
                    placeholder="e.g., Truffle Risotto Delight" 
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="group">
                    <label className="text-sm font-semibold text-emerald-700 flex items-center gap-1">
                      <Clock size={14}/> Time (min)
                    </label>
                    <input 
                      type="number" 
                      value={cookingTime} 
                      onChange={(e) => setCookingTime(e.target.value)} 
                      className="mt-2 w-full p-3 bg-white/50 backdrop-blur-sm border border-emerald-200/50 rounded-xl focus:border-emerald-500 transition-all duration-300" 
                      placeholder="30" 
                    />
                  </div>
                  <div className="group">
                    <label className="text-sm font-semibold text-emerald-700 flex items-center gap-1">
                      <Users size={14}/> Servings
                    </label>
                    <input 
                      type="number" 
                      value={servings} 
                      onChange={(e) => setServings(e.target.value)} 
                      className="mt-2 w-full p-3 bg-white/50 backdrop-blur-sm border border-emerald-200/50 rounded-xl focus:border-emerald-500 transition-all duration-300" 
                      placeholder="4" 
                    />
                  </div>
                  <div className="group">
                    <label className="text-sm font-semibold text-emerald-700 flex items-center gap-1">
                      <Star size={14}/> Level
                    </label>
                    <select 
                      value={difficulty} 
                      onChange={(e) => setDifficulty(e.target.value)} 
                      className="mt-2 w-full p-3 bg-white/50 backdrop-blur-sm border border-emerald-200/50 rounded-xl focus:border-emerald-500 transition-all duration-300"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Expert</option>
                    </select>
                  </div>
                </div>

                <div className="group">
                  <label className="text-sm font-semibold text-emerald-700 flex items-center gap-2 mb-3">
                    <Camera size={16} />
                    Recipe Photography
                  </label>
                  <div 
                    onClick={() => fileInputRef.current?.click()} 
                    className="w-full h-56 border-2 border-dashed border-emerald-300/50 rounded-2xl flex items-center justify-center text-center cursor-pointer hover:border-emerald-500 hover:bg-gradient-to-br hover:from-emerald-50 hover:to-teal-50 transition-all duration-300 group relative overflow-hidden"
                  >
                    {imagePreview ? (
                      <div className="relative w-full h-full">
                        <img src={imagePreview} alt="Recipe preview" className="w-full h-full object-cover rounded-xl" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-xl" />
                        <div className="absolute bottom-4 left-4 text-white">
                          <p className="font-semibold">Looking delicious! 🍽️</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-emerald-600 group-hover:text-emerald-700 transition-colors">
                        <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-4">
                          <UploadCloud size={32} className="text-white" />
                        </div>
                        <p className="font-semibold text-lg">Upload your masterpiece</p>
                        <p className="text-sm text-emerald-500 mt-1">PNG, JPG up to 5MB • High quality recommended</p>
                      </div>
                    )}
                  </div>
                  <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg" className="hidden" />
                </div>

                {isCreator && (
                  <div className="p-6 bg-gradient-to-r from-purple-500/10 to-pink-500/10 backdrop-blur-sm border border-purple-200/30 rounded-2xl space-y-4">
                    <h3 className="font-bold text-purple-800 flex items-center gap-2">
                      <Crown size={20} className="text-purple-600" />
                      Premium Creator Options
                    </h3>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="isPremium"
                        checked={isPremium}
                        onChange={(e) => setIsPremium(e.target.checked)}
                        className="h-5 w-5 rounded border-purple-300 text-purple-600 focus:ring-purple-500 focus:ring-offset-0"
                      />
                      <label htmlFor="isPremium" className="font-medium text-purple-800 flex items-center gap-2">
                        <Sparkles size={16} />
                        Make this a premium recipe
                      </label>
                    </div>
                    {isPremium && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-2"
                      >
                        <label htmlFor="price" className="text-sm font-semibold text-purple-700 flex items-center gap-2">
                          <DollarSign size={14} />
                          Set Your Price (USD)
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-purple-600 font-bold text-lg">$</span>
                          <input
                            type="number"
                            id="price"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            className="w-full p-4 pl-10 bg-white/50 backdrop-blur-sm border border-purple-200/50 rounded-xl focus:border-purple-500 transition-all duration-300"
                            placeholder="9.99"
                            step="0.01"
                          />
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Ingredients & Instructions */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-emerald-700 mb-4 flex items-center gap-2">
                    <div className="w-6 h-6 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xs">1</span>
                    </div>
                    Ingredients
                  </h3>
                  <div className="space-y-3">
                    {ingredients.map((ing, index) => (
                      <motion.div 
                        key={index} 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 p-3 bg-white/30 backdrop-blur-sm rounded-xl border border-emerald-100/50"
                      >
                        <input 
                          type="text" 
                          name="amount" 
                          value={ing.amount} 
                          onChange={(e) => handleDynamicChange(index, e, ingredients, setIngredients)} 
                          placeholder="1 cup" 
                          className="w-1/3 p-2 bg-white/50 border border-emerald-200/50 rounded-lg focus:border-emerald-500 transition-all duration-300" 
                        />
                        <input 
                          type="text" 
                          name="name" 
                          value={ing.name} 
                          onChange={(e) => handleDynamicChange(index, e, ingredients, setIngredients)} 
                          placeholder="Fresh basil" 
                          className="flex-1 p-2 bg-white/50 border border-emerald-200/50 rounded-lg focus:border-emerald-500 transition-all duration-300" 
                        />
                        <button 
                          onClick={() => handleRemoveDynamic(index, ingredients, setIngredients)} 
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all duration-300"
                        >
                          <Trash2 size={16} />
                        </button>
                      </motion.div>
                    ))}
                    <button 
                      onClick={() => handleAddDynamic(setIngredients, { name: '', amount: '' })} 
                      className="text-sm text-emerald-600 font-semibold flex items-center gap-2 p-3 rounded-xl bg-emerald-50/50 hover:bg-emerald-100/50 transition-all duration-300"
                    >
                      <Plus size={16}/> Add Ingredient
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-emerald-700 mb-4 flex items-center gap-2">
                    <div className="w-6 h-6 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-xs">2</span>
                    </div>
                    Instructions
                  </h3>
                  <div className="space-y-3">
                    {instructions.map((step, index) => (
                      <motion.div 
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 p-3 bg-white/30 backdrop-blur-sm rounded-xl border border-emerald-100/50"
                      >
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center">
                          <span className="font-bold text-white text-sm">{index + 1}</span>
                        </div>
                        <input 
                          type="text" 
                          value={step} 
                          onChange={(e) => handleDynamicChange(index, e, instructions, setInstructions)} 
                          placeholder="Describe this step in detail..." 
                          className="flex-1 p-3 bg-white/50 border border-emerald-200/50 rounded-lg focus:border-emerald-500 transition-all duration-300" 
                        />
                        <button 
                          onClick={() => handleRemoveDynamic(index, instructions, setInstructions)} 
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all duration-300"
                        >
                          <Trash2 size={16} />
                        </button>
                      </motion.div>
                    ))}
                    <button 
                      onClick={() => handleAddDynamic(setInstructions, '')} 
                      className="text-sm text-emerald-600 font-semibold flex items-center gap-2 p-3 rounded-xl bg-emerald-50/50 hover:bg-emerald-100/50 transition-all duration-300"
                    >
                      <Plus size={16}/> Add Step
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 bg-gradient-to-r from-gray-50/50 to-emerald-50/30 backdrop-blur-sm border-t border-white/10 flex justify-end gap-4 rounded-b-3xl">
              <button 
                onClick={onClose} 
                className="px-8 py-4 rounded-2xl text-gray-700 bg-white/50 hover:bg-white/80 backdrop-blur-sm border border-gray-200/50 font-semibold transition-all duration-300"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveRecipe} 
                disabled={isSaving} 
                className="px-8 py-4 rounded-2xl text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 font-bold flex items-center justify-center gap-2 min-w-[200px] disabled:opacity-50 shadow-lg shadow-emerald-500/25 transition-all duration-300"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={20} className="animate-spin" /> 
                    Publishing...
                  </>
                ) : (
                  <>
                    <Sparkles size={20} />
                    Publish Recipe
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
// =========================================================================
// BULK RECIPE UPLOAD COMPONENT (UNCHANGED)
// =========================================================================
const BulkRecipeUpload = ({ session, onUploadComplete }) => {
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            parseAndUpload(file);
        }
    };

    const parseAndUpload = (file: File) => {
        setIsLoading(true);
        const toastId = toast.loading('Processing your recipes...');

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const recipesToSave: any[] = results.data.map((row: RecipeCsvRow) => ({
                    name: row.name,
                    cookingTime: row.cookingTime ? parseInt(row.cookingTime, 10) : null,
                    servings: row.servings ? parseInt(row.servings, 10) : null,
                    difficulty: row.difficulty?.toLowerCase() || 'easy',
                    ingredients: row.ingredients ? JSON.parse(row.ingredients) : [],
                    instructions: row.instructions ? JSON.parse(row.instructions) : [],
                    isPremium: row.isPremium?.toLowerCase() === 'true',
                    price: row.price ? parseFloat(row.price) : null,
                }));

                if (recipesToSave.length === 0) {
                    toast.error('No valid recipes found in the CSV.', { id: toastId });
                    setIsLoading(false);
                    return;
                }

                try {
                    const { error: functionError } = await supabase.functions.invoke('create-user-recipe', {
                        body: { recipes: recipesToSave },
                    });

                    if (functionError) {
                      throw new Error(`Bulk upload failed: ${functionError.message}`);
                    }

                    toast.success(`${recipesToSave.length} recipes uploaded successfully!`, { id: toastId });
                    onUploadComplete();
                } catch (error) {
                    toast.error(error.message, { id: toastId });
                    console.error("Bulk upload error:", error);
                } finally {
                    setIsLoading(false);
                }
            },
            error: (error) => {
                toast.error('Failed to parse CSV file.', { id: toastId });
                setIsLoading(false);
            }
        });
    };

    const downloadCsvTemplate = () => {
        const template = "name,cookingTime,servings,difficulty,ingredients,instructions,isPremium,price\n";
        const example = "Classic Pizza,60,4,medium,\"[{\\\"name\\\":\\\"Pizza Dough\\\",\\\"amount\\\":\\\"1 ball\\\"},{\\\"name\\\":\\\"Tomato Sauce\\\",\\\"amount\\\":\\\"1 cup\\\"}]\", \"[\\\"Preheat oven to 400F\\\", \\\"Top dough with sauce and cheese\\\"]\",true,9.99";
        
        const blob = new Blob([template + example], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "recipe_template.csv");
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    return (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-white/80 to-emerald-50/50 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20 flex flex-col items-center justify-center text-center space-y-6"
        >
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".csv"
                className="hidden"
                disabled={isLoading}
            />
            <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center">
                <FileText className="text-white h-10 w-10" />
            </div>
            <div>
                <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    Bulk Recipe Magic
                </h3>
                <p className="text-gray-600 mt-2">Upload hundreds of recipes instantly with our CSV importer</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    className="px-8 py-4 rounded-2xl text-white bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 flex items-center gap-3 font-semibold disabled:opacity-50 shadow-lg shadow-blue-500/25"
                >
                    {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
                    {isLoading ? 'Processing...' : 'Upload CSV'}
                </button>
                <button
                    onClick={downloadCsvTemplate}
                    className="px-8 py-4 rounded-2xl text-blue-600 bg-blue-100/50 hover:bg-blue-200/50 backdrop-blur-sm border border-blue-200/50 transition-all duration-300 font-semibold"
                >
                    Download Template
                </button>
            </div>
            <p className="text-xs text-gray-500 bg-gray-100/50 px-4 py-2 rounded-full">
                💡 Pro tip: Images can be added individually after bulk upload
            </p>
        </motion.div>
    );
};

// =========================================================================
// APPLICATION FORM COMPONENT (MODIFIED)
// =========================================================================
const ApplicationForm = ({ session }) => {
    const [email, setEmail] = useState('');
    const [bio, setBio] = useState('');
    const [socials, setSocials] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    
    // Pre-fill email if user is already logged in
    useEffect(() => {
        if (session?.user?.email) {
            setEmail(session.user.email);
        }
    }, [session]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!bio || !email) {
            return toast.error("Please fill out your email and culinary story.");
        }
        setIsLoading(true);
        try {
            const { error } = await supabase.functions.invoke('apply-to-be-creator', {
                body: { email, bio, socialLink: socials },
            });
            if (error) throw error;
            toast.success("Application submitted successfully!");
            setIsSubmitted(true);
        } catch (error) {
            toast.error(error.message || "Something went wrong.");
        } finally {
            setIsLoading(false);
        }
    };

    if (isSubmitted) {
        return (
             <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               className="bg-gradient-to-br from-green-50 to-emerald-50 backdrop-blur-xl p-12 rounded-3xl shadow-2xl text-center border border-green-200/30"
             >
                <div className="w-20 h-20 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="text-white h-10 w-10" />
                </div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-4">
                    Application Received! 🎉
                </h2>
                <p className="text-gray-700 text-lg leading-relaxed">
                    Thank you for applying to join our exclusive creator community. Our team will review your application and get back to you within 48 hours.
                </p>
                <div className="mt-8 p-4 bg-white/50 rounded-2xl border border-green-200/30">
                    <p className="text-sm text-green-700">
                        💌 Check your email for next steps and exclusive creator resources
                    </p>
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-white/90 to-emerald-50/60 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/30"
        >
            <div className="text-center mb-8">
                <div className="w-16 h-16 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Crown className="text-white h-8 w-8" />
                </div>
                <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mb-2">
                    Join Our Elite Creator Program
                </h2>
                <p className="text-gray-600 text-lg">
                    Transform your culinary passion into a thriving business
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* NEW: Email Field */}
                <div className="space-y-2">
                    <label className="text-sm font-bold text-emerald-700 flex items-center gap-2">
                        <Mail size={16} />
                        Your Email Address
                    </label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full p-4 bg-white/50 backdrop-blur-sm border border-emerald-200/50 rounded-2xl focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 transition-all duration-300 placeholder-emerald-400 disabled:bg-emerald-50/50 disabled:cursor-not-allowed"
                        placeholder="your.email@example.com"
                        required
                        disabled={!!session} // Disable if the user is already logged in
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-emerald-700 flex items-center gap-2">
                        <Sparkles size={16} />
                        Tell Us Your Culinary Story
                    </label>
                    <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full p-4 bg-white/50 backdrop-blur-sm border border-emerald-200/50 rounded-2xl min-h-[140px] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 transition-all duration-300 placeholder-emerald-400"
                        placeholder="Share your cooking journey, signature style, culinary achievements, or what makes your recipes special."
                        required
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-bold text-emerald-700 flex items-center gap-2">
                        <TrendingUp size={16} />
                        Social Media & Portfolio (Optional)
                    </label>
                    <input
                        type="text"
                        value={socials}
                        onChange={(e) => setSocials(e.target.value)}
                        className="w-full p-4 bg-white/50 backdrop-blur-sm border border-emerald-200/50 rounded-2xl focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 transition-all duration-300 placeholder-emerald-400"
                        placeholder="Instagram, TikTok, YouTube, or your professional website"
                    />
                </div>

                <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 p-6 rounded-2xl border border-emerald-200/30">
                    <h3 className="font-bold text-emerald-800 mb-3 flex items-center gap-2">
                        <Star className="text-emerald-600" size={20} />
                        Creator Benefits
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center gap-2 text-emerald-700"><div className="w-2 h-2 bg-emerald-500 rounded-full"></div>Earn from premium recipes</div>
                        <div className="flex items-center gap-2 text-emerald-700"><div className="w-2 h-2 bg-emerald-500 rounded-full"></div>Featured creator spotlight</div>
                        <div className="flex items-center gap-2 text-emerald-700"><div className="w-2 h-2 bg-emerald-500 rounded-full"></div>Analytics dashboard</div>
                        <div className="flex items-center gap-2 text-emerald-700"><div className="w-2 h-2 bg-emerald-500 rounded-full"></div>Bulk upload tools</div>
                    </div>
                </div>

                <div className="pt-6">
                    <button 
                        type="submit" 
                        disabled={isLoading} 
                        className="w-full px-8 py-4 rounded-2xl text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 font-bold flex items-center justify-center gap-3 disabled:opacity-50 shadow-lg shadow-emerald-500/25 transition-all duration-300"
                    >
                        {isLoading ? (
                            <><Loader2 className="animate-spin" size={20} /> Submitting Application...</>
                        ) : (
                            <><Send size={20} /> Submit Creator Application</>
                        )}
                    </button>
                </div>
            </form>
        </motion.div>
    );
};


// =========================================================================
// DASHBOARD VIEW COMPONENT (UNCHANGED)
// =========================================================================
const DashboardView = ({ creator, session, refreshDashboard }) => {
    const [isConnecting, setIsConnecting] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleConnectStripe = async () => {
        setIsConnecting(true);
        try {
            const { data, error } = await supabase.functions.invoke('create-stripe-connect-link');
            if (error) throw error;
            if (data.url) {
                window.location.href = data.url;
            } else {
                 toast.error("Could not get Stripe URL. Please try again.");
            }
        } catch (error) {
            toast.error("Could not connect to Stripe. Please try again.");
            console.error("Stripe connect error:", error);
        } finally {
            setIsConnecting(false);
        }
    };

    return (
        <div className="space-y-8">
            <div className="grid md:grid-cols-2 gap-8">
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-gradient-to-br from-white/80 to-blue-50/50 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20"
                >
                    <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-6 flex items-center gap-3">
                        <DollarSign className="text-blue-500" size={28} />
                        Monetization Setup
                    </h2>
                    {creator.payout_account_id ? (
                        <div className="flex items-start gap-4 text-emerald-600 bg-gradient-to-r from-emerald-50 to-green-50 p-6 rounded-2xl border border-emerald-200/50">
                            <div className="w-12 h-12 bg-gradient-to-r from-emerald-400 to-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                                <CheckCircle size={24} className="text-white" />
                            </div>
                            <div>
                                <h3 className="font-bold text-emerald-800 text-lg">All Set to Earn! 💰</h3>
                                <p className="text-emerald-700 mt-1">Your payout account is connected and ready to receive payments from your premium recipes.</p>
                                <div className="mt-4 p-3 bg-white/50 rounded-xl">
                                    <p className="text-sm text-emerald-600">
                                        ✨ You'll receive payments directly to your account within 2-7 business days
                                    </p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <p className="text-gray-700 text-lg leading-relaxed">
                                Connect your bank account via Stripe to start earning from your premium recipes.
                            </p>
                            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-2xl border border-yellow-200/50">
                                <p className="text-sm text-yellow-800 flex items-center gap-2">
                                    <Sparkles size={16} />
                                    Secure, trusted by millions of creators worldwide
                                </p>
                            </div>
                            <button 
                                onClick={handleConnectStripe} 
                                disabled={isConnecting}
                                className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white font-bold px-8 py-4 rounded-2xl flex items-center justify-center gap-3 disabled:opacity-50 shadow-lg shadow-blue-500/25 transition-all duration-300"
                            >
                                {isConnecting ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} /> 
                                        Connecting...
                                    </>
                                ) : (
                                    <>
                                        <ArrowRight size={20} />
                                        Connect with Stripe
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </motion.div>
                
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-gradient-to-br from-white/80 to-emerald-50/50 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-white/20 flex flex-col justify-center items-center text-center"
                >
                    <div className="w-20 h-20 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mb-6">
                        <ChefHat className="text-white h-10 w-10" />
                    </div>
                    <h3 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mb-2">
                        Ready to Create?
                    </h3>
                    <p className="text-gray-600 mb-6 text-lg">
                        Share your first culinary masterpiece with food lovers worldwide
                    </p>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold px-8 py-4 rounded-2xl flex items-center gap-3 shadow-lg shadow-emerald-500/25 transition-all duration-300"
                    >
                        <Plus size={20} />
                        Create New Recipe
                    </button>
                </motion.div>
            </div>

            <BulkRecipeUpload session={session} onUploadComplete={refreshDashboard} />

            <CreateRecipeModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                session={session}
                onRecipeCreated={refreshDashboard}
                isCreator={true}
            />
        </div>
    );
};

// =========================================================================
// MAIN PAGE COMPONENT (MODIFIED)
// =========================================================================
export default function CreatorDashboardPage() {
    const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [session, setSession] = useState(null);

    const checkCreatorStatus = async () => {
        setIsLoading(true);
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (session) {
            setSession(session);
            const { user } = session;
            const { data } = await supabase
                .from('creators')
                .select('payout_account_id')
                .eq('user_id', user.id)
                .eq('is_verified', true)
                .single();

            if (data) {
                setCreatorProfile(data);
            }
        }
        setIsLoading(false);
    };

    useEffect(() => {
        checkCreatorStatus();
    }, []);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 flex justify-center items-center">
                <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Loader2 className="animate-spin text-white" size={32} />
                    </div>
                    <p className="text-emerald-700 font-semibold">Loading your creator dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50">
            {/* Background Elements */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-gradient-to-r from-emerald-400/20 to-teal-400/20 rounded-full blur-3xl"></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-teal-400/15 to-green-400/15 rounded-full blur-3xl"></div>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-emerald-300/10 to-teal-300/10 rounded-full blur-3xl"></div>
            </div>

            <div className="relative z-10 max-w-6xl mx-auto p-4 sm:p-8 py-12">
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center mb-12"
                >
                    <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 bg-clip-text text-transparent mb-4 flex items-center justify-center gap-4">
                        <Crown className="text-emerald-500" size={48} />
                        {creatorProfile ? "Creator Hub" : "Become a Creator"}
                    </h1>
                    <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
                        {creatorProfile 
                            ? "Where culinary artists build their empire. Share your passion, inspire others, and earn from your creativity."
                            : "Join our community of elite chefs and food lovers. Share your recipes and start earning today."
                        }
                    </p>
                </motion.div>
                
                {creatorProfile ? (
                    <DashboardView
                        creator={creatorProfile}
                        session={session}
                        refreshDashboard={checkCreatorStatus}
                    />
                ) : (
                    <div className="max-w-2xl mx-auto">
                        <ApplicationForm session={session} />
                    </div>
                )}
            </div>
        </div>
    );
}