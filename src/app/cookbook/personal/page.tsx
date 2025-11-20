"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { CookbookCard, CommunityCookbookCard } from '../components/CookbookCards';
import type { Meal, CookbookType } from '../components/CookbookCards';
import CreateRecipeModal from '../../components/CreateRecipeModal'; // Ensure path is correct
import CustomLoader from '../../components/CustomLoader';
import { Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function PersonalCookbookPage() {
    const { userId } = useSupabaseSession('/auth/login');
    const router = useRouter();
    
    const [myMeals, setMyMeals] = useState<Meal[]>([]);
    const [myCookbooks, setMyCookbooks] = useState<CookbookType[]>([]);
    const [savedCookbooks, setSavedCookbooks] = useState<CookbookType[]>([]);
    const [savedCookbookIds, setSavedCookbookIds] = useState(new Set<string>());
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateRecipeModalOpen, setIsCreateRecipeModalOpen] = useState(false);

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
            setSavedCookbookIds(new Set((savedRes.data || []).map((cb: any) => cb.id)));
        } catch (error) {
            console.error("Error fetching personal data", error);
            toast.error("Failed to load your cookbook.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, [userId]);

    const handleDeleteRecipe = async (mealId: string, mealName: string) => {
        if (confirm(`Delete "${mealName}" permanently?`)) {
            const { error } = await supabase.functions.invoke('delete-recipe', { body: { meal_id: mealId } });
            if (!error) {
                toast.success("Recipe deleted");
                setMyMeals(prev => prev.filter(m => m.id !== mealId));
            } else {
                toast.error("Failed to delete.");
            }
        }
    };

    // Handlers for Saved Cookbooks (Unsave only on this page essentially)
    const handleUnsaveCookbook = async (cookbookId: string) => {
        await supabase.from('saved_cookbooks').delete().eq('user_id', userId).eq('cookbook_id', cookbookId);
        fetchData(); 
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
                                onAuthorClick={() => {}}
                            />
                        ))}
                    </div>
                ) : ( <p className="text-gray-500">You haven't created any cookbooks yet.</p> )}
            </div>
            
            {/* Saved Cookbooks from others */}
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

            {/* My Saved Recipes */}
            <div>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-2xl font-bold text-gray-800 dark:text-white">My Saved Recipes</h3>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIsCreateRecipeModalOpen(true)}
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
                            session={{ user: { id: userId } }} // Mock session for card
                            onDelete={handleDeleteRecipe}
                            onShareMeal={() => {}} // Implement share if needed
                            onAuthorClick={() => {}}
                        />
                    ))}
                </div>
                {myMeals.length === 0 && <p className="text-center text-gray-500 py-8">No recipes found.</p>}
            </div>

            <AnimatePresence>
                {isCreateRecipeModalOpen && (
                    <CreateRecipeModal 
                        isOpen={isCreateRecipeModalOpen}
                        onClose={() => setIsCreateRecipeModalOpen(false)}
                        onRecipeCreated={fetchData}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}