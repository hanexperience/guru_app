"use client";

import React, { useState } from 'react';
// Assuming supabase client is at @/lib/supabaseClient
import { supabase } from '@/lib/supabaseClient'; 
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
// Assuming CustomLoader is at @/app/components/CustomLoader
import CustomLoader from '@/app/components/CustomLoader'; 
import { ArrowRight, Save } from 'lucide-react';

// This interface should match the recipe structure from your AI
interface AiRecipeResponse {
  name: string;
  ingredients: { name: string; amount: string }[];
  instructions: string[];
  cookingTime?: number;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
}

// Interface for the details of the original Instagram post
interface PostDetails {
  imageUrl: string;
  caption: string;
  authorUsername: string;
}

// Interface for the combined result from the analysis function
interface AnalysisResult {
  // UPDATED: The recipe key can be null if the AI doesn't find one
  recipe: AiRecipeResponse | null; 
  postDetails: PostDetails;
}

export default function CreatorImportPage() {
  const router = useRouter();
  const [postUrl, setPostUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  /**
   * Step 1: Call the 'analyze-insta-post' Edge Function
   */
  const handleFetchAndAnalyze = async () => {
    if (!postUrl.includes('instagram.com/p/')) {
      toast.error('Please enter a valid Instagram post URL.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setAnalysisResult(null); // Reset previous results

    try {
      const { data, error } = await supabase.functions.invoke('analyze-insta-post', {
        body: { postUrl },
      });

      if (error) throw error;
      
      setAnalysisResult(data); 
      if (data.recipe) {
        toast.success('Post analyzed! Please review the details below.');
      } else {
        toast.error('Post analyzed, but no recipe was found. You can add one manually.');
      }

    } catch (err: any) {
      setError(err.message || 'Failed to analyze post.');
      toast.error(err.message || 'Failed to analyze post.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Step 2: Send the reviewed data and post details to the backend
   */
  const handleSaveRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!analysisResult) return;
    
    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData(e.target as HTMLFormElement);
      
      // NEW: Check for the license consent checkbox
      const licenseConsent = formData.get('licenseConsent') === 'on';

      if (!licenseConsent) {
          toast.error('You must grant content license to save and display the post.');
          setIsLoading(false);
          return;
      }

      // We still build the recipeData object, even if it was null.
      // The form fields will provide the (potentially new) data.
      const recipeData: AiRecipeResponse = {
        name: formData.get('name') as string,
        ingredients: JSON.parse(formData.get('ingredients') as string || '[]'),
        instructions: ((formData.get('instructions') as string) || '').split('\n').filter(line => line.trim() !== ''),
        cookingTime: Number(formData.get('cookingTime')) || undefined,
        servings: Number(formData.get('servings')) || undefined,
        difficulty: (formData.get('difficulty') as 'Easy' | 'Medium' | 'Hard') || undefined,
      };

      // Ensure a recipe name exists before saving
      if (!recipeData.name) {
          toast.error('Please add a Recipe Name before saving.');
          setIsLoading(false);
          return;
      }

      const { error } = await supabase.functions.invoke('create-recipe-from-import', {
        body: { 
          recipeData, 
          postDetails: analysisResult.postDetails, // Send post details
          originalUrl: postUrl, // Also send the original URL
          // NEW: Flag to inform the backend that legal permission was granted
          hasLicenseGrant: licenseConsent, 
        },
      });

      if (error) throw error;

      toast.success('Recipe saved and linked to post!');
      router.push('/cookbook'); 

    } catch (err: any) {
      setError(err.message || 'Failed to save recipe.');
      toast.error(err.message || 'Failed to save recipe.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <h1 className="text-3xl font-bold mb-2">Import from Instagram</h1>
      <p className="text-gray-600 mb-6">
        Paste a link to an Instagram post. Our AI will extract the recipe for you to review and save.
      </p>

      {/* --- Step 1: Input Form --- */}
      <div className="flex items-center gap-2 mb-8">
        <input
          type="url"
          value={postUrl}
          onChange={(e) => setPostUrl(e.target.value)}
          placeholder="https://www.instagram.com/p/..."
          className="flex-grow p-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-emerald-500"
          disabled={isLoading}
        />
        <button
          onClick={handleFetchAndAnalyze}
          disabled={isLoading || !postUrl}
          className="px-4 py-3 bg-emerald-600 text-white font-semibold rounded-lg shadow-md hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {isLoading ? <CustomLoader size={20} /> : 'Analyze'}
          <ArrowRight size={16} />
        </button>
      </div>

      {error && <div className="text-red-500 text-center p-4 bg-red-50 rounded-lg">{error}</div>}

      {/* --- Step 2: Review Form --- */}
      {analysisResult && (
        <form onSubmit={handleSaveRecipe} className="space-y-6 bg-white p-6 rounded-lg shadow-xl border animate-in fade-in-50">
          <h2 className="text-2xl font-semibold border-b pb-3">Review Your Imported Recipe</h2>
          
          {/* Post Preview (This part was correct) */}
          <div className="p-4 border rounded-lg bg-gray-50">
             <h3 className="text-lg font-semibold text-gray-800 mb-3">Original Post Preview</h3>
             <div className="flex flex-col md:flex-row gap-4">
                <img 
                    src={analysisResult.postDetails.imageUrl} 
                    alt="Instagram Post Preview" 
                    className="w-full md:w-1/3 h-auto object-cover rounded-md shadow-md"
                />
                <div className="flex-1">
                    <p className="text-sm font-medium text-gray-600">@{analysisResult.postDetails.authorUsername}</p>
                    <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">{analysisResult.postDetails.caption}</p>
                </div>
             </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">Recipe Name</label>
              {/* UPDATED: Use optional chaining and a fallback */}
              <input type="text" name="name" defaultValue={analysisResult.recipe?.name || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
            </div>
            <div>
              <label htmlFor="cookingTime" className="block text-sm font-medium text-gray-700">Cooking Time (min)</label>
              {/* UPDATED: Use optional chaining and a fallback */}
              <input type="number" name="cookingTime" defaultValue={analysisResult.recipe?.cookingTime || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
            </div>
            <div>
              <label htmlFor="servings" className="block text-sm font-medium text-gray-700">Servings</label>
              {/* UPDATED: Use optional chaining and a fallback */}
              <input type="number" name="servings" defaultValue={analysisResult.recipe?.servings || ''} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
            </div>
          </div>
          
          {/* Ingredients */}
          <div>
            <label htmlFor="ingredients" className="block text-sm font-medium text-gray-700">Ingredients (JSON)</label>
            <p className="text-xs text-gray-500 mb-1">Edit the JSON directly if needed. Must be valid.</p>
            <textarea
              name="ingredients"
              rows={8}
              // UPDATED: Use optional chaining
              defaultValue={JSON.stringify(analysisResult.recipe?.ingredients || [], null, 2)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm font-mono text-sm"
            />
          </div>

          {/* Instructions */}
          <div>
            <label htmlFor="instructions" className="block text-sm font-medium text-gray-700">Instructions (one per line)</label>
            <textarea
              name="instructions"
              rows={10}
              // UPDATED: Use optional chaining
              defaultValue={(analysisResult.recipe?.instructions || []).join('\n')}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
            />
          </div>

          {/* --- UPDATED: Legal Consent Checkpoint (Refined Text) --- */}
          <div className="space-y-4 pt-4 border-t">
              <label className="flex items-start space-x-3">
                  <input 
                      type="checkbox" 
                      id="licenseConsent" 
                      name="licenseConsent" 
                      required 
                      class="mt-1 h-5 w-5 rounded text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span class="text-sm text-gray-700 leading-relaxed">
                      I confirm that I own the rights to this content and grant [Your App Name] a 
                      <a href="/terms#ugc" target="_blank" class="text-blue-600 font-medium hover:underline">non-exclusive license</a> 
                      to **automatically display all future posts** synchronized from my connected 
                      <span class="font-semibold">@{analysisResult.postDetails.authorUsername}</span> 
                      account on the public feed of this platform, with full attribution.
                  </span>
              </label>
          </div>
          {/* --- END UPDATED --- */}

          <div className="text-right">
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2 ml-auto"
            >
              {isLoading ? <CustomLoader size={20} /> : 'Save Recipe'}
              <Save size={16} />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}