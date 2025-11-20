// /app/cookbook/personal/page.tsx

"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { CookbookCard, CommunityCookbookCard } from '../components/CookbookCards';
import type { Meal, CookbookType } from '../components/CookbookCards';
import CreateRecipeModal from '../../components/CreateRecipeModal'; 
import CustomLoader from '../../components/CustomLoader';
import { Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function PersonalCookbookPage() {
    const { userId, session } = useSupabaseSession('/auth/login');
    const router = useRouter();
    
    const [myMeals, setMyMeals] = useState<Meal[]>([]);
    const [myCookbooks, setMyCookbooks] = useState<CookbookType[]>([]);
    const [savedCookbooks, setSavedCookbooks] = useState<CookbookType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Track edit state
    const [recipeToEdit, setRecipeToEdit] = useState<any | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchData = async () => {
        if (!userId) return;
        setIsLoading(true);
        try {
            const [mealsRes, booksRes, savedRes] = await Promise.all([
                supabase.rpc('get_my_cookbook', { p_user_id: userId }),
                supabase.rpc('get_my_created_cookbooks'),
                supabase.rpc('get_my_saved_cookbooks')
            ]);

            setMyMeals(mealsRes.data || []);
            setMyCookbooks(booksRes.data || []);
            setSavedCookbooks(savedRes.data || []);
        } catch (error) {
            console.error("Error fetching personal data", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, [userId]);

    // --- ACTIONS ---
    
    const handleUnsaveCookbook = async (cookbookId: string) => {
        const { error } = await supabase
            .from('saved_cookbooks')
            .delete()
            .eq('user_id', userId)
            .eq('cookbook_id', cookbookId);
            
        if (error) {
            toast.error("Could not remove cookbook.");
        } else {
            toast.success("Cookbook removed.");
            fetchData(); // Refresh lists
        }
    };

const handleEditRecipe = (meal: Meal) => {
        // CHANGED: Points to /recipe/edit instead of /cookbook/edit
        router.push(`/recipe/edit?id=${meal.id}`);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setRecipeToEdit(null);
    };
    
    const handleDeleteRecipe = async (id: string, name: string) => {
        if(confirm(`Permanently delete "${name}"?`)) {
            const { error } = await supabase.functions.invoke('delete-recipe', {
                body: { meal_id: id }
            });
            if(error) toast.error("Failed to delete.");
            else {
                toast.success("Deleted.");
                fetchData();
            }
        }
    };

    if (isLoading) return <div className="flex justify-center py-10"><CustomLoader size={48} /></div>;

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
                        onRecipeCreated={fetchData}
                        session={session}
                        recipeToEdit={recipeToEdit}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}