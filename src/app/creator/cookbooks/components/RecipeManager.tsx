// /app/creator/components/RecipeManager.tsx

"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Loader2, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

// Basic type for a recipe, adjust as needed
interface Recipe {
  id: string; // Or number, depending on your 'meals' table
  name: string;
  image?: string;
}

interface RecipeManagerProps {
  cookbookId: string;
}

// A small, reusable card for displaying a recipe in the list
const RecipeCard = ({ recipe, onAction, actionIcon, isMoving }: { recipe: Recipe, onAction: () => void, actionIcon: React.ReactNode, isMoving: boolean }) => (
  <motion.div
    layout
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    className="flex items-center justify-between p-2 bg-white rounded-md shadow-sm border border-gray-200"
  >
    <div className="flex items-center gap-3 truncate">
      <img
        src={recipe.image || 'https://placehold.co/40x40/cccccc/ffffff?text=R'}
        alt={recipe.name}
        className="w-10 h-10 rounded object-cover flex-shrink-0"
      />
      <span className="text-sm font-medium text-gray-700 truncate">{recipe.name}</span>
    </div>
    <button
      type="button"
      onClick={onAction}
      disabled={isMoving}
      className="p-2 rounded-full hover:bg-gray-100 text-gray-500 disabled:opacity-50"
    >
      {isMoving ? <Loader2 size={16} className="animate-spin" /> : actionIcon}
    </button>
  </motion.div>
);

export default function RecipeManager({ cookbookId }: RecipeManagerProps) {
  const [allMyRecipes, setAllMyRecipes] = useState<Recipe[]>([]);
  const [recipesInCookbook, setRecipesInCookbook] = useState<Recipe[]>([]);
  const [availableRecipes, setAvailableRecipes] = useState<Recipe[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [movingRecipeId, setMovingRecipeId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    const { data: allRecipesData, error: allRecipesError } = await supabase.rpc('get_my_created_recipes');
    const { data: inCookbookIdsData, error: inCookbookIdsError } = await supabase.rpc('get_cookbook_recipe_ids', { p_cookbook_id: cookbookId });

    if (allRecipesError || inCookbookIdsError) {
      console.error(allRecipesError || inCookbookIdsError);
    } else {
      const inCookbookIds = new Set(inCookbookIdsData.map(item => item.recipe_id));
      
      const inCookbookList: Recipe[] = [];
      const availableList: Recipe[] = [];

      allRecipesData.forEach((recipe: Recipe) => {
        if (inCookbookIds.has(recipe.id)) {
          inCookbookList.push(recipe);
        } else {
          availableList.push(recipe);
        }
      });
      
      setAllMyRecipes(allRecipesData);
      setRecipesInCookbook(inCookbookList);
      setAvailableRecipes(availableList);
    }
    setIsLoading(false);
  }, [cookbookId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  const handleAddRecipe = async (recipe: Recipe) => {
    setMovingRecipeId(recipe.id);
    const { error } = await supabase.from('cookbook_recipes').insert({
      cookbook_id: cookbookId,
      recipe_id: recipe.id,
    });
    if (!error) {
       setAvailableRecipes(prev => prev.filter(r => r.id !== recipe.id));
       setRecipesInCookbook(prev => [...prev, recipe]);
    }
    setMovingRecipeId(null);
  };

  const handleRemoveRecipe = async (recipe: Recipe) => {
    setMovingRecipeId(recipe.id);
    const { error } = await supabase.from('cookbook_recipes').delete()
      .eq('cookbook_id', cookbookId)
      .eq('recipe_id', recipe.id);
    if (!error) {
       setRecipesInCookbook(prev => prev.filter(r => r.id !== recipe.id));
       setAvailableRecipes(prev => [recipe, ...prev]);
    }
    setMovingRecipeId(null);
  };

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className="pt-8 border-t">
       <h3 className="text-lg font-medium text-gray-900">Manage Recipes</h3>
       <p className="text-sm text-gray-500 mt-1">Add or remove recipes from this cookbook.</p>
       <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* ## Left Panel: Available Recipes ## */}
          <div className="bg-gray-50 p-4 rounded-lg border">
              <h4 className="font-semibold text-gray-800 mb-3">Your Available Recipes</h4>
              <div className="space-y-2 h-96 overflow-y-auto pr-2">
                <AnimatePresence>
                  {availableRecipes.length > 0 ? (
                    availableRecipes.map(recipe => (
                      <RecipeCard key={recipe.id} recipe={recipe} onAction={() => handleAddRecipe(recipe)} actionIcon={<Plus size={16} className="text-green-600" />} isMoving={movingRecipeId === recipe.id} />
                    ))
                  ) : (
                    <p className="text-center text-sm text-gray-500 pt-10">No more recipes to add.</p>
                  )}
                </AnimatePresence>
              </div>
          </div>
          {/* ## Right Panel: Recipes in Cookbook ## */}
          <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200">
              <h4 className="font-semibold text-emerald-800 mb-3">Recipes in this Cookbook ({recipesInCookbook.length})</h4>
              <div className="space-y-2 h-96 overflow-y-auto pr-2">
                <AnimatePresence>
                  {recipesInCookbook.length > 0 ? (
                    recipesInCookbook.map(recipe => (
                      <RecipeCard key={recipe.id} recipe={recipe} onAction={() => handleRemoveRecipe(recipe)} actionIcon={<X size={16} className="text-red-600" />} isMoving={movingRecipeId === recipe.id} />
                    ))
                  ) : (
                    <p className="text-center text-sm text-gray-500 pt-10">Add recipes from the left.</p>
                  )}
                  </AnimatePresence>
              </div>
          </div>
       </div>
    </div>
  );
}