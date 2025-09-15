// app/creator/page.tsx
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import Papa from 'papaparse';
import {
  Loader2, CheckCircle, ArrowRight, Send, ChefHat, Plus, UploadCloud, X, Clock, Users, Trash2, Upload, FileText, Star, TrendingUp, DollarSign, Sparkles, Crown, Camera, Mail
} from 'lucide-react';

// Main App Layout Components
import NavBar from '../components/Header';
import Sidebar from '../components/Sidebar';

// Interfaces for data types
interface CreatorProfile {
  payout_account_id: string | null;
  is_verified: boolean;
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

// =========================================================================
// CREATE RECIPE MODAL COMPONENT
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
    if (!session?.user?.id) {
      return toast.error("You must be logged in to create a recipe.");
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

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div 
          initial={{ scale: 0.9, y: 20, opacity: 0 }} 
          animate={{ scale: 1, y: 0, opacity: 1 }} 
          exit={{ scale: 0.9, y: 20, opacity: 0 }}
          className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col border border-gray-200" 
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6 border-b flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
              <Sparkles className="text-emerald-500" />
              Create Your Masterpiece
            </h2>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-600" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700">Recipe Name</label>
                <input type="text" value={recipeName} onChange={(e) => setRecipeName(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg focus:border-emerald-500 focus:ring-emerald-500/50" placeholder="e.g., Truffle Risotto Delight" />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700">Time (min)</label>
                  <input type="number" value={cookingTime} onChange={(e) => setCookingTime(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" placeholder="30" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700">Servings</label>
                  <input type="number" value={servings} onChange={(e) => setServings(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg" placeholder="4" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700">Level</label>
                  <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full p-3 border border-gray-300 rounded-lg">
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Expert</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">Recipe Photography</label>
                <div onClick={() => fileInputRef.current?.click()} className="mt-1 w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Recipe preview" className="w-full h-full object-cover rounded-md" />
                  ) : (
                    <div className="text-gray-600">
                      <UploadCloud size={32} className="mx-auto text-gray-400" />
                      <p className="font-semibold">Upload your masterpiece</p>
                      <p className="text-xs">PNG, JPG up to 5MB</p>
                    </div>
                  )}
                </div>
                <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/png, image/jpeg" className="hidden" />
              </div>

              {isCreator && (
                <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg space-y-3">
                  <h3 className="font-bold text-purple-800 flex items-center gap-2"><Crown size={16} />Premium Options</h3>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="isPremium" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500" />
                    <label htmlFor="isPremium" className="font-medium text-purple-800">Make this a premium recipe</label>
                  </div>
                  {isPremium && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                      <label htmlFor="price" className="text-sm font-semibold text-purple-700">Set Price (USD)</label>
                      <input type="number" id="price" value={price} onChange={(e) => setPrice(e.target.value)} className="mt-1 w-full p-3 border border-purple-300 rounded-lg" placeholder="9.99" step="0.01" />
                    </motion.div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Ingredients</h3>
                <div className="space-y-2">
                  {ingredients.map((ing, index) => (
                    <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2">
                      <input type="text" name="amount" value={ing.amount} onChange={(e) => handleDynamicChange(index, e, ingredients, setIngredients)} placeholder="1 cup" className="w-1/3 p-2 border rounded-md" />
                      <input type="text" name="name" value={ing.name} onChange={(e) => handleDynamicChange(index, e, ingredients, setIngredients)} placeholder="Fresh basil" className="flex-1 p-2 border rounded-md" />
                      <button onClick={() => handleRemoveDynamic(index, ingredients, setIngredients)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                    </motion.div>
                  ))}
                  <button onClick={() => handleAddDynamic(setIngredients, { name: '', amount: '' })} className="text-sm text-emerald-600 font-semibold flex items-center gap-1"><Plus size={14}/> Add Ingredient</button>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Instructions</h3>
                <div className="space-y-2">
                  {instructions.map((step, index) => (
                    <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2">
                      <span className="font-bold text-emerald-600 pt-2">{index + 1}.</span>
                      <textarea value={step} onChange={(e) => handleDynamicChange(index, e, instructions, setInstructions)} placeholder="Describe this step..." className="flex-1 p-2 border rounded-md" rows={2}/>
                      <button onClick={() => handleRemoveDynamic(index, instructions, setInstructions)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                    </motion.div>
                  ))}
                  <button onClick={() => handleAddDynamic(setInstructions, '')} className="text-sm text-emerald-600 font-semibold flex items-center gap-1"><Plus size={14}/> Add Step</button>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-gray-50 border-t flex justify-end gap-3">
            <button onClick={onClose} className="px-6 py-2 rounded-lg text-gray-700 bg-gray-200 hover:bg-gray-300 font-semibold">Cancel</button>
            <button onClick={handleSaveRecipe} disabled={isSaving} className="px-6 py-2 rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 font-bold flex items-center gap-2 disabled:opacity-50">
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {isSaving ? 'Publishing...' : 'Publish Recipe'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};


// =========================================================================
// BULK RECIPE UPLOAD COMPONENT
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
          className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 flex flex-col items-center text-center space-y-4"
        >
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <FileText className="text-blue-500 h-8 w-8" />
            </div>
            <div>
                <h3 className="text-xl font-bold text-gray-800">Bulk Recipe Upload</h3>
                <p className="text-gray-600 mt-1">Upload multiple recipes at once using a CSV file.</p>
            </div>
            <div className="flex gap-4">
                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    className="px-6 py-2 rounded-lg text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-2 font-semibold disabled:opacity-50"
                >
                    {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
                    {isLoading ? 'Processing...' : 'Upload CSV'}
                </button>
                <button
                    onClick={downloadCsvTemplate}
                    className="px-6 py-2 rounded-lg text-blue-600 bg-blue-100 hover:bg-blue-200 font-semibold"
                >
                    Download Template
                </button>
            </div>
             <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".csv"
                className="hidden"
                disabled={isLoading}
            />
        </motion.div>
    );
};


// =========================================================================
// APPLICATION FORM COMPONENT
// =========================================================================
const ApplicationForm = ({ session }) => {
    const [email, setEmail] = useState('');
    const [bio, setBio] = useState('');
    const [socials, setSocials] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    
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
               className="bg-white p-10 rounded-2xl shadow-lg text-center border"
             >
                <CheckCircle className="text-white bg-green-500 rounded-full p-2 h-16 w-16 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Application Received! 🎉</h2>
                <p className="text-gray-600">
                    Thank you for applying. Our team will review your application and get back to you within 48 hours.
                </p>
            </motion.div>
        );
    }

    return (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-2xl shadow-lg border"
        >
            <div className="text-center mb-6">
                <h2 className="text-3xl font-bold text-gray-800">Join Our Creator Program</h2>
                <p className="text-gray-600">Transform your passion into a business.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                 <div>
                    <label className="text-sm font-bold text-gray-700">Email Address</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full mt-1 p-3 border border-gray-300 rounded-lg focus:border-emerald-500 focus:ring-emerald-500/50 disabled:bg-gray-100"
                        placeholder="your.email@example.com"
                        required
                        disabled={!!session?.user?.email}
                    />
                </div>
                <div>
                    <label className="text-sm font-bold text-gray-700">Tell Us Your Culinary Story</label>
                    <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full mt-1 p-3 border border-gray-300 rounded-lg min-h-[120px]"
                        placeholder="Share your cooking journey, signature style, and what makes your recipes special."
                        required
                    />
                </div>
                <div>
                    <label className="text-sm font-bold text-gray-700">Social Media or Portfolio (Optional)</label>
                    <input
                        type="text"
                        value={socials}
                        onChange={(e) => setSocials(e.target.value)}
                        className="w-full mt-1 p-3 border border-gray-300 rounded-lg"
                        placeholder="Instagram, TikTok, YouTube, or your website"
                    />
                </div>
                <div className="pt-2">
                    <button 
                        type="submit" 
                        disabled={isLoading} 
                        className="w-full px-6 py-3 rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                        {isLoading ? 'Submitting...' : 'Submit Application'}
                    </button>
                </div>
            </form>
        </motion.div>
    );
};


// =========================================================================
// DASHBOARD VIEW COMPONENT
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
        } finally {
            setIsConnecting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white p-6 rounded-2xl shadow-lg border"
                >
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Monetization</h2>
                    {creator.payout_account_id ? (
                        <div className="flex items-start gap-3 text-emerald-700 bg-emerald-50 p-4 rounded-lg border border-emerald-200">
                            <CheckCircle size={24} className="text-emerald-500 flex-shrink-0 mt-1" />
                            <div>
                                <h3 className="font-bold">Payouts Active!</h3>
                                <p>Your Stripe account is connected and ready to receive payments.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <p className="text-gray-600">
                                Connect with Stripe to start earning from your premium recipes.
                            </p>
                            <button 
                                onClick={handleConnectStripe} 
                                disabled={isConnecting}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {isConnecting ? <Loader2 className="animate-spin" size={20} /> : <ArrowRight size={20} />}
                                {isConnecting ? 'Connecting...' : 'Connect with Stripe'}
                            </button>
                        </div>
                    )}
                </motion.div>
                
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white p-6 rounded-2xl shadow-lg border flex flex-col justify-center items-center text-center"
                >
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-3">
                        <ChefHat className="text-emerald-500 h-8 w-8" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">Ready to Create?</h3>
                    <p className="text-gray-600 mb-4">Share your next culinary masterpiece.</p>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2"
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
// MAIN PAGE COMPONENT
// =========================================================================
export default function CreatorPage() {
    // State for the main app layout
    const [theme, setTheme] = useState<"light" | "dark">("light");
    const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
    const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
    const [userName, setUserName] = useState<string>('');
    
    // State for creator-specific data
    const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [session, setSession] = useState<any>(null);

    // This function now fetches all necessary data for the page
    const checkUserAndCreatorStatus = async () => {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        setSession(session);

        if (sessionError) {
            console.error("Error fetching session:", sessionError);
            setIsLoading(false);
            return;
        }

        if (session) {
            const userId = session.user.id;
            // Fetch user data for layout and creator status in parallel
            const [userRes, creatorRes] = await Promise.all([
                supabase.from('users').select('user_nickname, subscription_status, trial_ends_at').eq('user_id', userId).single(),
                supabase.from('creators').select('payout_account_id, is_verified').eq('user_id', userId).single()
            ]);

            if (userRes.data) {
                setUserName(userRes.data.user_nickname || session.user.email || 'User');
                setSubscriptionStatus(userRes.data.subscription_status);
                setTrialEndsAt(userRes.data.trial_ends_at);
            }

            // A creator profile exists if we get data back
            if (creatorRes.data) {
                // We only set the profile if they are verified. Otherwise, they'll see the application form.
                if(creatorRes.data.is_verified) {
                    setCreatorProfile(creatorRes.data);
                } else {
                    setCreatorProfile(null); // Not verified, show application
                }
            } else {
                 setCreatorProfile(null); // No record found, show application
            }
        }
        setIsLoading(false);
    };
    
    // Standard theme management from other pages
    useEffect(() => {
        const savedTheme = (localStorage.getItem("theme") as "light" | "dark") || "light";
        setTheme(savedTheme);
        checkUserAndCreatorStatus();
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        localStorage.setItem("theme", theme);
    }, [theme]);
  
    const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <Loader2 className="animate-spin text-emerald-500" size={48} />
            </div>
        );
    }

    // RENDER LOGIC:
    // If there is NO session, show the public-facing application form.
    if (!session) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="w-full max-w-lg">
                    <ApplicationForm session={null} />
                </div>
            </div>
        );
    }

    // If there IS a session, render the full app layout.
    // The content inside will be either the Dashboard or the Application Form.
    return (
        <div className={`min-h-screen ${theme === 'light' ? 'bg-gray-50' : 'bg-gray-900'}`}>
            <NavBar 
                theme={theme} 
                toggleTheme={toggleTheme}
                subscriptionStatus={subscriptionStatus}
                trialEndsAt={trialEndsAt}
            />
            <div className="flex h-screen pt-16">
                <div className="hidden lg:block">
                    <Sidebar theme={theme} userName={userName} />
                </div>
                <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
                    <div className="max-w-7xl mx-auto">
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5 }}
                          className="mb-8"
                        >
                            <h1 className="text-4xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                                <Crown className="text-emerald-500" />
                                {creatorProfile ? "Creator Hub" : "Become a Creator"}
                            </h1>
                            <p className="text-lg text-gray-600 dark:text-gray-400 mt-2">
                                {creatorProfile 
                                    ? "Manage your recipes, view your earnings, and connect with your audience."
                                    : "Join our community of elite chefs. Share your recipes and start earning today."
                                }
                            </p>
                        </motion.div>
                        
                        {creatorProfile ? (
                            <DashboardView
                                creator={creatorProfile}
                                session={session}
                                refreshDashboard={checkUserAndCreatorStatus}
                            />
                        ) : (
                           <div className="max-w-2xl">
                                <ApplicationForm session={session} />
                           </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}