// app/cookbook/view/page.tsx
"use client";

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import Cookbook from '../Cookbook'; // Adjust path to your Cookbook.tsx
import CustomLoader from '@/app/components/CustomLoader';
import { useCookbookData } from '../CookbookContext'; // Adjust path
import toast from 'react-hot-toast';
import { Bookmark, ArrowLeft } from 'lucide-react';

function CookbookViewContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const cookbookId = searchParams.get('id'); // <--- GET ID FROM URL QUERY
  
  const { userId } = useSupabaseSession();
  const { 
    handleSaveCookbook, 
    handleUnsaveCookbook, 
    savedCookbookIds, 
    mealRatings, 
    handleRateMeal 
  } = useCookbookData();

  const [cookbook, setCookbook] = useState<any>(null);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchCookbookDetails = async () => {
      if (!cookbookId) return;
      
      setIsLoading(true);
      try {
        // 1. Fetch Cookbook Metadata
        const { data: bookData, error: bookError } = await supabase
          .from('cookbooks')
          .select('*, author:users!author_id(id, user_id, user_nickname, avatar_url)')
          .eq('id', cookbookId)
          .single();

        if (bookError) throw bookError;
        setCookbook(bookData);

        // 2. Fetch Recipes
        const { data: recipeData, error: recipeError } = await supabase
          .from('cookbook_recipes')
          .select(`
            recipe:meals (
              id, name, image, calories, protein,
              author:users (id, user_id, user_nickname, avatar_url)
            )
          `)
          .eq('cookbook_id', cookbookId);

        if (recipeError) throw recipeError;

        // Flatten data
        const formattedRecipes = recipeData.map((item: any) => item.recipe);
        setRecipes(formattedRecipes);

      } catch (error: any) {
        console.error("Error loading cookbook:", error);
        toast.error("Could not load cookbook details.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchCookbookDetails();
  }, [cookbookId]);

  if (!cookbookId) return <div className="text-center py-20">No Cookbook ID provided.</div>;
  if (isLoading) return <div className="flex justify-center py-20"><CustomLoader size={48} /></div>;
  if (!cookbook) return <div className="text-center py-20">Cookbook not found.</div>;

  const isSaved = savedCookbookIds.has(cookbook.id);

  return (
    <div className="space-y-8 pb-20">
      {/* Back Button */}
      <button 
        onClick={() => router.back()} 
        className="flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-4"
      >
        <ArrowLeft size={16} /> Back
      </button>

      {/* Header Section */}
      <div className="relative rounded-3xl overflow-hidden shadow-xl bg-gray-900 h-64 md:h-80">
         {/* Background Image */}
         {cookbook.cover_image_url ? (
            <img src={cookbook.cover_image_url} alt={cookbook.name} className="w-full h-full object-cover opacity-60" />
         ) : (
            <div className="w-full h-full bg-gradient-to-r from-purple-500 to-pink-600 opacity-80" />
         )}
         
         {/* Content Overlay */}
         <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent flex flex-col justify-end p-6 md:p-10">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl md:text-5xl font-bold text-white mb-2">{cookbook.name}</h1>
                    <div className="flex items-center gap-3 text-gray-300 mb-4">
                        {cookbook.author && (
                            <div 
                                className="flex items-center gap-2 cursor-pointer hover:text-white transition-colors"
                                onClick={() => router.push(`/user?id=${cookbook.author.user_id}`)}
                            >
                                <img src={cookbook.author.avatar_url || "https://placehold.co/40x40"} className="w-8 h-8 rounded-full border border-white/50" />
                                <span className="font-medium">{cookbook.author.user_nickname}</span>
                            </div>
                        )}
                        <span>•</span>
                        <span>{recipes.length} Recipes</span>
                    </div>
                    <p className="text-gray-300 max-w-2xl line-clamp-2">{cookbook.description}</p>
                </div>

                {/* Save Button */}
                <button 
                    onClick={() => isSaved ? handleUnsaveCookbook(cookbook.id) : handleSaveCookbook(cookbook)}
                    className="bg-white/20 backdrop-blur-md hover:bg-white/30 text-white p-3 rounded-full transition-all"
                >
                    <Bookmark size={24} fill={isSaved ? "currentColor" : "none"} />
                </button>
            </div>
         </div>
      </div>

      {/* Recipe List */}
      <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Recipes in this Collection</h2>
          <Cookbook.RecipeList 
              meals={recipes}
              mealRatings={mealRatings}
              onRateMeal={handleRateMeal}
              onShareMeal={() => {}}
              session={{ user: { id: userId }}}
          />
      </div>
    </div>
  );
}

// Wrap in Suspense for SearchParams
export default function CookbookViewPage() {
  return (
    <Suspense fallback={<CustomLoader />}>
      <CookbookViewContent />
    </Suspense>
  );
}