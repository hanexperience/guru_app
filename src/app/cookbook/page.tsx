// app/cookbook/page.tsx
"use client";

import React, { useEffect, useState, Suspense } from 'react';
import { CookbookCard, CommunityCookbookCard } from './components/CookbookCards';
import type { Meal } from './components/CookbookCards';
import CreateRecipeModal from '../components/CreateRecipeModal'; 
import CustomLoader from '../components/CustomLoader';
import { Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useCookbookData } from './CookbookContext'; 

function CookbookRootContent() {
    const router = useRouter(); 
    const { 
        myMeals, myCookbooks, savedCookbooks, isPersonalLoading, // 🟢 USE DEDICATED LOADING STATE
        handleUnsaveCookbook, handleDeleteRecipe, session, 
        fetchAllCookbookData, fetchPersonalData
    } = useCookbookData();

    // 🟢 Keep this effect
    useEffect(() => {
        fetchPersonalData(); 
    }, [fetchPersonalData]);

    const [recipeToEdit, setRecipeToEdit] = useState<any | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const handleEditRecipe = (meal: Meal) => {
        router.push(`/recipe/edit?id=${meal.id}`);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setRecipeToEdit(null);
    };
    
    // 🟢 USE DEDICATED LOADING STATE
    if (isPersonalLoading) return <div className="flex justify-center py-10"><CustomLoader size={48} /></div>;

    return (
        <div className="space-y-10">
            <div>
                <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">My Created Cookbooks</h3>
                {myCookbooks.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                        {myCookbooks.map(cookbook => (
                            <CommunityCookbookCard 
                                key={cookbook.id} 
                                cookbook={cookbook} 
                                showEditButton={true}
                                onSelect={(cb: any) => router.push(`/cookbook/view?id=${cb.id}`)} 
                            />
                        ))}
                    </div>
                ) : ( <p className="text-gray-500">You haven't created any cookbooks yet.</p> )}
            </div>
            
            {savedCookbooks.length > 0 && (
                <div>
                    <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Saved Cookbooks</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                        {savedCookbooks.map(cookbook => (
                            <CommunityCookbookCard 
                                key={cookbook.id} 
                                cookbook={cookbook} 
                                isSaved={true}
                                onUnsave={handleUnsaveCookbook}
                                onSelect={(cb: any) => router.push(`/cookbook/view?id=${cb.id}`)} 
                                onAuthorClick={(author: any) => router.push(`/user?id=${author.user_id || author.id}`)}
                            />
                        ))}
                    </div>
                </div>
            )}

            <div>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-2xl font-bold text-gray-800 dark:text-white">My Saved Recipes</h3>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => { setRecipeToEdit(null); setIsModalOpen(true); }} 
                        className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 transition-colors flex items-center gap-2"
                    >
                        <Plus size={16} /> Create Recipe
                    </motion.button>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {myMeals.map(meal => (
                        <CookbookCard 
                            key={meal.id} 
                            meal={meal} 
                            onSelectMeal={() => router.push(`/recipe?id=${meal.id}`)} 
                            session={session} 
                            onDelete={handleDeleteRecipe}
                            onShareMeal={() => {}} 
                            onAuthorClick={() => {}}
                            onEditMeal={() => handleEditRecipe(meal)}
                        />
                    ))}
                </div>
            </div>

            <AnimatePresence>
                {isModalOpen && (
                    <CreateRecipeModal 
                        isOpen={isModalOpen}
                        onClose={handleCloseModal}
                        onRecipeCreated={fetchAllCookbookData}
                        session={session}
                        recipeToEdit={recipeToEdit}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}

export default function CookbookRootPage() {
    return (
         <Suspense fallback={<div className="flex justify-center py-10"><CustomLoader size={48} /></div>}>
            <CookbookRootContent />
        </Suspense>
    );
}