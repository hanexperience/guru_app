// /app/creator/components/CookbookEditorForm.tsx

"use client";

import React, { useState, useEffect, FormEvent } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Loader2, UploadCloud, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import RecipeManager from './RecipeManager';
import useSupabaseSession from '@/lib/useSupabaseSession';

// Define the props for our form component
interface CookbookEditorFormProps {
  cookbookId?: string;
  onDelete?: (cookbookId: string) => void; // ADD THIS LINE
}
// Reusable custom toggle switch component
const ToggleSwitch = ({ enabled, setEnabled }: { enabled: boolean, setEnabled: (enabled: boolean) => void }) => (
  <button
    type="button"
    onClick={() => setEnabled(!enabled)}
    className={`${enabled ? 'bg-emerald-600' : 'bg-gray-200'} relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2`}
  >
    <span className={`${enabled ? 'translate-x-5' : 'translate-x-0'} pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`} />
  </button>
);

export default function CookbookEditorForm({ cookbookId, onDelete }: CookbookEditorFormProps) {
  const router = useRouter();
  const { userId } = useSupabaseSession();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('0.00');
  const [is_published, setIsPublished] = useState(false);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [isLoading, setIsLoading] = useState(!!cookbookId); // Load if in edit mode
  const [isSaving, setIsSaving] = useState(false);
  const [recipeCount, setRecipeCount] = useState(0);

  useEffect(() => {
    const checkCreatorStatus = async () => {
      if (!userId) return;
      const { data } = await supabase
        .from('creators')
        .select('id')
        .eq('user_id', userId)
        .eq('is_verified', true)
        .single();
      setIsCreator(!!data);
    };
    checkCreatorStatus();
  }, [userId]);

  
  // If in "edit" mode, fetch the cookbook data
  useEffect(() => {
    if (cookbookId) {
      const fetchCookbook = async () => {
        // This query now also counts the recipes in the 'cookbook_recipes' table
        const { data, error } = await supabase
          .from('cookbooks')
          .select('*, cookbook_recipes(count)')
          .eq('id', cookbookId)
          .single();

        if (error) {
          toast.error("Could not fetch cookbook details.");
          router.push('/creator');
        } else if (data) {
          setName(data.name);
          setDescription(data.description || '');
          setPrice(data.price ? data.price.toFixed(2) : '0.00');
          setIsPublished(data.is_published);
          setCoverImageUrl(data.cover_image_url);
          // Set the recipe count state from the query result
          setRecipeCount(data.cookbook_recipes[0]?.count || 0);
        }
        setIsLoading(false);
      };
      fetchCookbook();
    } else {
      setIsLoading(false); // Ensure loading is false if not in edit mode
    }
  }, [cookbookId, router]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCoverImageFile(file);
      setCoverImageUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    let finalImageUrl = coverImageUrl;

    // 1. Handle Image Upload (if a new file was selected)
    if (coverImageFile) {
      const fileName = `${uuidv4()}-${coverImageFile.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('cookbook-covers') // IMPORTANT: Create this bucket in Supabase Storage
        .upload(fileName, coverImageFile, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        toast.error(`Image upload failed: ${uploadError.message}`);
        setIsSaving(false);
        return;
      }

      // Get the public URL for the uploaded image
      const { data: urlData } = supabase.storage
        .from('cookbook-covers')
        .getPublicUrl(uploadData.path);
      finalImageUrl = urlData.publicUrl;
    }

    // 2. Prepare data for upsert
    const cookbookData = {
      name,
      description,
      price: isCreator ? parseFloat(price) : 0,
      is_published,
      cover_image_url: finalImageUrl,
    };
    
    // 3. Upsert (Update or Insert) data
    if (cookbookId) {
    // Update existing cookbook
    const { error } = await supabase
        .from('cookbooks')
        .update(cookbookData)
        .eq('id', cookbookId);
        
    if (error) {
        toast.error(`Failed to update: ${error.message}`);
    } else {
        toast.success("Cookbook updated successfully!");
        // THIS IS THE FIX: Navigate back to the main page after saving
        router.push('/creator'); 
    }
    } else {
      // Create new cookbook
      const { data, error } = await supabase
        .from('cookbooks')
        .insert(cookbookData)
        .select('id')
        .single();
      if (error) {
        toast.error(`Failed to create: ${error.message}`);
      } else {
        toast.success("Cookbook created! Now add some recipes.");
        // Redirect to the editor for the new cookbook to add recipes
        router.push(`/creator/cookbooks/edit?id=${data.id}`);
      }
    }
    setIsSaving(false);
  };

  if (isLoading) {
    return <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 p-4 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ## Left Column: Image Uploader ## */}
        <div className="lg:col-span-1">
          <h3 className="text-lg font-medium text-gray-900">Cover Image</h3>
          <p className="text-sm text-gray-500 mt-1">Upload a cover image for your cookbook.</p>
          <div className="mt-4 aspect-square w-full border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center relative group">
            <input type="file" id="cover-image" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleImageChange} accept="image/*" />
            {coverImageUrl ? (
              <>
                <img src={coverImageUrl} alt="Cover preview" className="object-cover w-full h-full rounded-lg" />
                <button type="button" onClick={() => { setCoverImageFile(null); setCoverImageUrl(null); }} className="absolute top-2 right-2 bg-white/70 rounded-full p-1 text-gray-800 hover:bg-white transition-opacity opacity-0 group-hover:opacity-100">
                  <X size={16} />
                </button>
              </>
            ) : (
              <label htmlFor="cover-image" className="text-center cursor-pointer">
                <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                <span className="mt-2 block text-sm font-medium text-gray-900">Click to upload</span>
                <span className="block text-xs text-gray-500">PNG, JPG, GIF up to 5MB</span>
              </label>
            )}
          </div>
        </div>

        {/* ## Right Column: Form Fields ## */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">Name</label>
            <input type="text" id="name" value={name} onChange={e => setName(e.target.value)} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" />
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
            <textarea id="description" value={description} onChange={e => setDescription(e.target.value)} rows={4} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"></textarea>
          </div>
                    <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Recipes</p>
                  <p className="text-2xl font-bold text-gray-800">{recipeCount}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Price</p>
                  <p className="text-2xl font-bold text-gray-800">${price}</p>
              </div>
          </div>
          
           {isCreator && (
            <div>
              <label htmlFor="price" className="block text-sm font-medium text-gray-700">Price ($)</label>
              <input type="number" id="price" value={price} onChange={e => setPrice(e.target.value)} step="0.01" min="0" required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500" />
            </div>
          )}
          
          <div className="flex items-center justify-between bg-gray-50 p-4 rounded-lg">
            <div>
              <h4 className="font-medium text-gray-900">Publish Cookbook</h4>
              <p className="text-sm text-gray-500">Make this cookbook visible in the Community section.</p>
            </div>
            <ToggleSwitch enabled={is_published} setEnabled={setIsPublished} />
          </div>
        </div>
      </div>
    
        {cookbookId && <RecipeManager cookbookId={cookbookId} />}

      {/* ## Form Actions ## */}
            <div className="pt-5 border-t border-gray-200 flex justify-between items-center">
                {/* THIS IS THE NEW DELETE BUTTON */}
                {cookbookId && onDelete && (
                    <button
                        type="button"
                        onClick={() => onDelete(cookbookId)}
                        className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md"
                    >
                        Delete Cookbook
                    </button>
                )}

                <div className="flex justify-end gap-3 flex-grow">
                    <button type="button" onClick={() => router.back()} className="...">
                        Cancel
                    </button>
                    <button type="submit" disabled={isSaving} className="...">
                        {isSaving ? 'Saving...' : 'Save Cookbook'}
                    </button>
                </div>
            </div>
        </form>
    );
}