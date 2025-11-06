// /app/creator/page.tsx

"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from "framer-motion";

import { Loader2, CheckCircle, ArrowRight, ChefHat, Plus, BookCopy, Book, Star, DollarSign, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// Recommended: Import these from their own files
import CreateRecipeModal from '../components/CreateRecipeModal'; 
import BulkRecipeUpload from '../components/BulkRecipeUpload';
import ApplicationForm from '../components/ApplicationForm'; 
import RecipeCard from '../components/RecipeCard';
import CommunityCookbookCard from '../components/CommunityCookbookCard'; // ADD THIS IMPORT
import ProfileEditor from '../components/ProfileEditor'; // ADD THIS IMPORT

// --- Interfaces ---
interface CreatorProfile { payout_account_id: string | null; is_verified: boolean; }
interface CookbookType { id: string; name: string; is_published: boolean; created_at: string; recipe_count?: number; }
interface Meal { id: string; name: string; image?: string; }

    const ProfileTab = () => {
    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {/* The Stripe section can live here on the profile page */}
            <OverviewTab creator={{ payout_account_id: 'dummy' }} /> 
            <ProfileEditor />
        </motion.div>
    );
};
    
// =========================================================================
// TAB CONTENT COMPONENTS
// =========================================================================

const OverviewTab = ({ creator }) => {
    const [isConnecting, setIsConnecting] = useState(false);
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
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white p-6 rounded-2xl shadow-lg border"
                >
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Monetization</h2>
                    {creator.payouts_enabled ? (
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
                              {creator.payout_account_id 
                                  ? "Your Stripe account is almost ready. Complete the onboarding process to activate payouts."
                                  : "Connect with Stripe to start earning from your premium recipes."
                              }
                          </p>
                            <button 
                                onClick={handleConnectStripe} 
                                disabled={isConnecting}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {creator.payout_account_id ? 'Continue Onboarding' : 'Connect with Stripe'}

                            </button>
                        </div>
                    )}
                </motion.div>
    );
};


const CookbooksTab = () => {
    const [cookbooks, setCookbooks] = useState<CookbookType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const router = useRouter();
    
    // State for the create modal
    const [newCookbookName, setNewCookbookName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    const fetchCookbooks = useCallback(async () => {
        setIsLoading(true);
        const { data, error } = await supabase.rpc('get_my_created_cookbooks');
        if (error) { toast.error("Could not load your cookbooks."); } 
        else { setCookbooks(data || []); }
        setIsLoading(false);
    }, []);

    useEffect(() => { fetchCookbooks(); }, [fetchCookbooks]);

    // THIS IS THE MISSING FUNCTION
    const handleCreateCookbook = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCookbookName.trim()) return;
        setIsSaving(true);

        const { data, error } = await supabase.functions.invoke('create-cookbook', {
            body: { newCookbookName },
        });

        if (error) {
            toast.error(error.message);
        } else {
            toast.success(`Cookbook "${data.cookbook.name}" created!`);
            fetchCookbooks();
            setIsModalOpen(false);
            setNewCookbookName('');
            router.push(`/creator/cookbooks/edit?id=${data.cookbook.id}`);
        }
        setIsSaving(false);
    };

    const handleSelectCookbook = (cookbook: CookbookType) => {
        router.push(`/creator/cookbooks/edit?id=${cookbook.id}`);
    };

    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">My Cookbooks</h2>
                <button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2">
                    <Plus size={20} /> New Cookbook
                </button>
            </div>

            {isLoading ? <div className="flex justify-center"><Loader2 className="animate-spin" /></div> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {cookbooks.map(cb => (
                        <CommunityCookbookCard
                            key={cb.id}
                            cookbook={cb}
                            onSelect={handleSelectCookbook}
                            showEditButton={true}
                            isSaved={false} 
                            onSave={()=>{}} 
                            onUnsave={()=>{}}
                        />
                    ))}
                </div>
            )}

            <AnimatePresence>
                {isModalOpen && (
                    <motion.div className="fixed inset-0 bg-black/50 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)}></motion.div>
                )}
                {isModalOpen && (
                    <motion.div initial={{y: 50, opacity: 0}} animate={{y: 0, opacity: 1}} exit={{y: 50, opacity: 0}}
                    className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white p-6 rounded-lg shadow-xl z-50 w-full max-w-md">
                        <h3 className="font-bold text-lg mb-2">Create New Cookbook</h3>
                        <form onSubmit={handleCreateCookbook} className="flex gap-2">
                           <input type="text" value={newCookbookName} onChange={(e) => setNewCookbookName(e.target.value)} placeholder="My Awesome Cookbook..." className="flex-grow rounded-md border-gray-300" />
                           <button type="submit" disabled={isSaving || !newCookbookName} className="bg-emerald-600 text-white py-2 px-4 rounded-lg font-semibold disabled:opacity-50">
                               {isSaving ? <Loader2 className="animate-spin" /> : "Create"}
                           </button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

const RecipesTab = ({ session, refreshData }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [recipes, setRecipes] = useState<Meal[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchRecipes = useCallback(async () => {
        setIsLoading(true);
        const { data, error } = await supabase.rpc('get_my_created_recipes');
        if (error) { toast.error("Could not load your recipes."); }
        else { setRecipes(data || []); }
        setIsLoading(false);
    }, []);

    useEffect(() => { fetchRecipes(); }, [fetchRecipes]);

    return(
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">My Recipes</h2>
                <button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2">
                    <Plus size={20} /> Create Recipe
                </button>
            </div>
            
            {isLoading ? <Loader2 className="animate-spin" /> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {recipes.map(meal => (
                        <RecipeCard key={meal.id} meal={meal} onSelectMeal={() => { /* Open edit modal? */}} />
                    ))}
                </div>
            )}
            
            {recipes.length === 0 && !isLoading && (
                <p className="text-gray-500 text-center py-8">You haven't created any recipes yet.</p>
            )}

            <BulkRecipeUpload session={session} onUploadComplete={fetchRecipes} />
            <CreateRecipeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} session={session} onRecipeCreated={fetchRecipes} isCreator={true}/>
        </motion.div>
    );
};

// =========================================================================
// MAIN PAGE COMPONENT
// =========================================================================
export default function CreatorPage() {
    const [theme, setTheme] = useState<"light" | "dark">("light");
    const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [session, setSession] = useState<any>(null);
    const [activeTab, setActiveTab] = useState('cookbooks');

    const checkUserAndCreatorStatus = useCallback(async () => {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (currentSession) {
            setSession(currentSession);
            const { data } = await supabase.from('creators').select('payout_account_id, is_verified').eq('user_id', currentSession.user.id).single();
            if (data?.is_verified) {
                setCreatorProfile(data);
            } else {
                setCreatorProfile(null);
            }
        }
        setIsLoading(false);
    }, []);
    
    useEffect(() => { checkUserAndCreatorStatus(); }, [checkUserAndCreatorStatus]);
    
    const renderContent = () => {
        if (isLoading) {
            return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>;
        }

        if (!creatorProfile) {
            return <div className="max-w-2xl"><ApplicationForm session={session} /></div>;
        }

        switch(activeTab) {
            case 'profile': // 4. ADD THIS CASE
                return <ProfileTab />;
            case 'cookbooks':
                return <CookbooksTab />;
            case 'recipes':
                return <RecipesTab session={session} refreshData={checkUserAndCreatorStatus} />;
            case 'stripe':
            default:
                return <OverviewTab creator={creatorProfile} />;
        }
    };

    if (isLoading) { return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" size={48} /></div>; }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* The NavBar and Sidebar can be part of your main layout.tsx if you prefer */}
            <main className="max-w-7xl mx-auto p-6 lg:p-10">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                    <h1 className="text-4xl font-bold text-emerald-600">
                        {creatorProfile ? "Creator Hub" : "Become a Creator"}
                    </h1>
                    <p className="text-lg text-gray-600 mt-2">
                        {creatorProfile 
                            ? "Manage your recipes, cookbooks, and earnings."
                            : "Join our community of elite chefs and start earning today."
                        }
                    </p>
                </motion.div>
                
                {creatorProfile && (
                    <div className="mb-8 border-b border-gray-200">
                        <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                            <button onClick={() => setActiveTab('profile')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'profile' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Profile</button>
                            <button onClick={() => setActiveTab('cookbooks')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'cookbooks' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>My Cookbooks</button>
                            <button onClick={() => setActiveTab('recipes')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'recipes' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>My Recipes</button>

                        </nav>
                    </div>
                )}
                
                
                {renderContent()}
            </main>
        </div>
    );
}