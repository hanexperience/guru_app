"use client";

import React, { useEffect, useState, Suspense } from 'react';
import { CookbookCard, CommunityCookbookCard } from './components/CookbookCards';
import type { Meal } from './components/CookbookCards';
import CreateRecipeModal from '../components/CreateRecipeModal'; 
import CustomLoader from '../components/CustomLoader';
import { Plus, ChevronDown } from 'lucide-react'; 
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCookbookData } from './CookbookContext'; 


// 1. MOBILE ONLY: Scroll Container 
const MOBILE_SCROLL_CONTAINER = "flex md:hidden overflow-x-auto gap-4 pb-4 snap-x snap-mandatory scrollbar-hide -mx-2 px-4";

// 2. MOBILE ONLY: Card Wrapper
// 🟢 INCREASED: w-[55%] -> w-[70%] (Larger mobile cards)
const MOBILE_CARD_WRAPPER = "flex-none w-[70%] sm:w-[45%] snap-start h-full";

// 3. DESKTOP ONLY: Grid Container
// 🟢 INCREASED SIZE: Reduced columns to make cards wider
// lg:grid-cols-4 (was 5) | xl:grid-cols-5 (was 6)
const DESKTOP_GRID_CONTAINER = "hidden md:grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6";

// 4. DESKTOP ONLY: Card Wrapper
const DESKTOP_CARD_WRAPPER = "w-full h-full";

// 5. SHARED: Cookbooks (Always Scroll)
const SHARED_SCROLL_CONTAINER = "flex overflow-x-auto gap-4 pb-4 snap-x snap-mandatory scrollbar-hide -mx-2 sm:-mx-4 px-4 sm:px-6";

// 🟢 INCREASED SIZE: Matching the new grid sizes above
// lg:w-[23%] (Matches grid-cols-4) | xl:w-[19%] (Matches grid-cols-5)
const SHARED_CARD_WRAPPER = "flex-none w-[70%] sm:w-[45%] md:w-[30%] lg:w-[23%] xl:w-[19%] snap-start h-full";

function CookbookRootContent() {
    const router = useRouter(); 
    const { 
        myMeals, myCookbooks, savedCookbooks, isPersonalLoading,
        handleUnsaveCookbook, handleDeleteRecipe, session, 
        fetchAllCookbookData, fetchPersonalData
    } = useCookbookData();

    // State for Desktop Pagination
    const [visibleRecipeCount, setVisibleRecipeCount] = useState(12);
    const [recipeToEdit, setRecipeToEdit] = useState<any | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => { fetchPersonalData(); }, [fetchPersonalData]);

    const handleEditRecipe = (meal: Meal) => router.push(`/recipe/edit?id=${meal.id}`);
    const handleCloseModal = () => { setIsModalOpen(false); setRecipeToEdit(null); };
    
    useEffect(() => { setVisibleRecipeCount(12); }, []);

    if (isPersonalLoading) return <div className="flex justify-center py-10"><CustomLoader size={48} /></div>;

    return (
        <div className="space-y-10">
            {/* --- SECTION 1: MY CREATED COOKBOOKS --- */}
            <div>
                <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white pl-1">My Created Cookbooks</h3>
                {myCookbooks.length > 0 ? (
                    <div className={SHARED_SCROLL_CONTAINER}>
                        {myCookbooks.map(cookbook => (
                            <div key={cookbook.id} className={SHARED_CARD_WRAPPER}>
                                <CommunityCookbookCard 
                                    cookbook={cookbook} 
                                    showEditButton={true}
                                    onSelect={(cb: any) => router.push(`/cookbook/view?id=${cb.id}`)} 
                                />
                            </div>
                        ))}
                    </div>
                ) : ( <p className="text-gray-500 pl-1">You haven't created any cookbooks yet.</p> )}
            </div>
            
            {/* --- SECTION 2: SAVED COOKBOOKS --- */}
            {savedCookbooks.length > 0 && (
                <div>
                    <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white pl-1">Saved Cookbooks</h3>
                    <div className={SHARED_SCROLL_CONTAINER}>
                        {savedCookbooks.map(cookbook => (
                            <div key={cookbook.id} className={SHARED_CARD_WRAPPER}>
                                <CommunityCookbookCard 
                                    cookbook={cookbook} 
                                    isSaved={true}
                                    onUnsave={handleUnsaveCookbook}
                                    onSelect={(cb: any) => router.push(`/cookbook/view?id=${cb.id}`)} 
                                    onAuthorClick={(author: any) => router.push(`/user?id=${author.user_id || author.id}`)}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* --- SECTION 3: MY SAVED RECIPES (HYBRID LAYOUT) --- */}
            <div>
                <div className="flex justify-between items-center mb-4 pl-1">
                    <h3 className="text-2xl font-bold text-gray-800 dark:text-white">My Saved Recipes</h3>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => { setRecipeToEdit(null); setIsModalOpen(true); }} 
                        className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-lg hover:bg-green-700 transition-colors flex items-center gap-2 text-sm"
                    >
                        <Plus size={16} /> Create Recipe
                    </motion.button>
                </div>
                
                {myMeals.length > 0 ? (
                    <>
                        {/* VIEW A: MOBILE (Carousel / Scroll) */}
                        <div className={MOBILE_SCROLL_CONTAINER}>
                            {myMeals.map(meal => (
                                <div key={meal.id} className={MOBILE_CARD_WRAPPER}>
                                    <CookbookCard 
                                        meal={meal} 
                                        onSelectMeal={() => router.push(`/recipe?id=${meal.id}`)} 
                                        session={session} 
                                        onDelete={handleDeleteRecipe}
                                        onShareMeal={() => {}} 
                                        onAuthorClick={() => {}}
                                        onEditMeal={() => handleEditRecipe(meal)}
                                    />
                                </div>
                            ))}
                        </div>

                        {/* VIEW B: DESKTOP (Grid with Load More) */}
                        {/* 🟢 Uses the updated Grid Columns to match cookbook sizes */}
                        <div className={DESKTOP_GRID_CONTAINER}>
                            {myMeals.slice(0, visibleRecipeCount).map(meal => (
                                <div key={meal.id} className={DESKTOP_CARD_WRAPPER}>
                                    <CookbookCard 
                                        meal={meal} 
                                        onSelectMeal={() => router.push(`/recipe?id=${meal.id}`)} 
                                        session={session} 
                                        onDelete={handleDeleteRecipe}
                                        onShareMeal={() => {}} 
                                        onAuthorClick={() => {}}
                                        onEditMeal={() => handleEditRecipe(meal)}
                                    />
                                </div>
                            ))}
                        </div>

                        {/* LOAD MORE BUTTON (Desktop Only) */}
                        {visibleRecipeCount < myMeals.length && (
                            <div className="hidden md:flex justify-center mt-8">
                                <button 
                                    onClick={() => setVisibleRecipeCount(prev => prev + 12)}
                                    className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-sm hover:shadow-md text-gray-700 dark:text-gray-200 font-medium transition-all"
                                >
                                    Load More Recipes <ChevronDown size={16} />
                                </button>
                            </div>
                        )}
                    </>
                ) : ( <p className="text-gray-500 pl-1">No recipes saved yet.</p> )}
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