// /app/cookbook/personal/page.tsx (NEW FILE)

"use client";

import React, { useState } from 'react';
import { useCookbookData } from '../CookbookContext'; 
import Cookbook, { CreateRecipeModal } from '../Cookbook'; // Assuming CreateRecipeModal is exported from Cookbook
import GuidedTour from "../../components/GuidedTour";
import { TourStep } from "../../components/GuidedTour"; // Assuming TourStep is exported
import { Plus } from 'lucide-react';
import { motion } from 'framer-motion';

// Tour steps (copied from CookbookClient.tsx)
const cookbookTourSteps: TourStep[] = [
  { emoji: "👋", title: "Share!", description: "This is your central hub for all recipes, personal and social." },
  { emoji: "📖", title: "My Cookbook", description: "This is your personal space. All your saved recipes and custom cookbooks live here.", targetId: "tour-target-personal" },
  { emoji: "🌍", title: "Community", description: "Explore cookbooks published by other creators and users in the community.", targetId: "tour-target-community" },
  { emoji: "❤️", title: "Following (Foodies)", description: "Follow friends, family, and creators to see their recipes and share your own.", targetId: "tour-target-following" },
  { emoji: "➕", title: "Manage Cookbooks", description: "Click here to create a new cookbook or manage the ones you've already made.", targetId: "tour-target-create-cookbook" },
  { emoji: "🎉", title: "Start Exploring!", description: "Enjoy exploring! We'll be adding more features and inviting your favorite creators soon." }
];

export default function PersonalCookbookPage() {
  const { 
    myMeals, myCookbooks, mealRatings, session, fetchAllCookbookData, isCreator, handleDeleteRecipe,
    handleRateMeal, userBigIntId, onAuthorClick, onShareMeal, handleSaveCookbook, handleUnsaveCookbook,
    showCookbookTour, handleTourComplete
  } = useCookbookData();
  
  const [isCreateRecipeModalOpen, setIsCreateRecipeModalOpen] = useState(false);

  // The personal view only needs a subset of the full Cookbook props
  return (
    <>
        <GuidedTour
            steps={cookbookTourSteps}
            isOpen={showCookbookTour}
            onClose={handleTourComplete}
            onComplete={handleTourComplete}
        />
        
        {/* Render the View Title and Navigation Tabs/Buttons */}
        <Cookbook.Header currentTitle="My Cookbook" activeView="personal" />

        <div className="space-y-10">
            <div>
                <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">My Created Cookbooks</h3>
                {/* My Cookbooks List (Pass relevant props) */}
                <Cookbook.CookbookList 
                    cookbooks={myCookbooks} 
                    onAuthorClick={onAuthorClick} 
                    onSaveCookbook={handleSaveCookbook} 
                    onUnsaveCookbook={handleUnsaveCookbook}
                    showEditButton={true} // Only show edit on personal view
                />
            </div>
            
            <div>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-2xl font-bold text-gray-800 dark:text-white">My Saved Recipes</h3>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIsCreateRecipeModalOpen(true)}
                        className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 transition-colors flex items-center gap-2"
                    >
                        <Plus size={16} />
                        Create Recipe
                    </motion.button>
                </div>
                {/* My Saved Recipes List (Pass relevant props) */}
                <Cookbook.RecipeList 
                    meals={myMeals} 
                    mealRatings={mealRatings} 
                    onRateMeal={handleRateMeal} 
                    onShareMeal={onShareMeal}
                    session={session}
                    onDeleteRecipe={handleDeleteRecipe}
                />
            </div>
        </div>
        
        <CreateRecipeModal 
            isOpen={isCreateRecipeModalOpen}
            onClose={() => setIsCreateRecipeModalOpen(false)}
            session={session}
            onRecipeCreated={fetchAllCookbookData}
            isCreator={isCreator}
        />
    </>
  );
}