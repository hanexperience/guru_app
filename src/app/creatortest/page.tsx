"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from "framer-motion";

import { Loader2, CheckCircle, ArrowRight, ChefHat, Plus, BookCopy, Book, Star, DollarSign, Pencil, Trash2, Zap, Instagram, LayoutGrid } from 'lucide-react'; // Added LayoutGrid
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// Recommended: Import these from their own files
import CreateRecipeModal from '../components/CreateRecipeModal'; 
import BulkRecipeUpload from '../components/BulkRecipeUpload';
import ApplicationForm from '../components/ApplicationForm'; 
import RecipeCard from '../components/RecipeCard';
import CommunityCookbookCard from '../components/CommunityCookbookCard'; 
import ProfileEditor from '../components/ProfileEditor'; 
import { CreatorFeedTab } from '../components/CreatorFeedTab'; // Make sure this path is correct
import { LayoutGrid } from 'lucide-react'; // NEW: Import the feed component

interface CreatorProfile { payout_account_id: string | null; is_verified: boolean; instagram_connected: boolean; webhooks_active: boolean; }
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

// Placeholder components (replace with actual implementations)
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
    // ... (omitted for brevity)
    return (<motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>...Cookbooks UI...</motion.div>);
};
const RecipesTab = ({ session, refreshData }) => {
    // ... (omitted for brevity)
    return(<motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">...Recipes UI...</motion.div>);
};

// --- NEW: SyncTab Component for Instagram Integration ---
const SyncTab = ({ creator, checkUserAndCreatorStatus }) => {
    // NOTE: isConnecting state is now obsolete since we use a direct link, but kept simple here.
    const [isConnecting, setIsConnecting] = useState(false); 
    
    // FIX 1: Standardize variable names (FACEBOOK_APP_ID)
    // FIX 2: Correct the REDIRECT_URI path format
    const FACEBOOK_APP_ID = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || 'YOUR_APP_ID';    
    const REDIRECT_URI = process.env.NEXT_PUBLIC_FACEBOOK_REDIRECT_URI || 'http://127.0.0.1:3000/auth/callback'; 
    const scopes = 'instagram_basic,pages_show_list,instagram_manage_insights,instagram_content_publish,pages_manage_metadata,pages_read_engagement,business_management'; 
    const oauthUrl = `https://www.facebook.com/v20.0/dialog/oauth?` +
                     `client_id=${FACEBOOK_APP_ID}&` + // CORRECT: Uses the defined variable FACEBOOK_APP_ID
                     `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
                     `scope=${scopes}&` +
                    `response_type=code&` + // <-- Add an & here
                     `auth_type=reauthenticate`;

    // This action is now simplified since the browser handles the redirect
    const handleActivateWebhooks = async () => {
        // ... (existing handleActivateWebhooks logic remains for re-activation) ...
        toast.promise(
            supabase.functions.invoke('activate-instagram-webhooks'),
            {
                loading: 'Activating Webhooks...',
                success: 'Webhooks activated! Your feed will now sync automatically.',
                error: 'Failed to activate webhooks. Please reconnect your account.',
            }
        ).then(checkUserAndCreatorStatus);
    };


    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-800">Sync & Automation</h2>

            {/* Status Card */}
            <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-3">
                    <Instagram size={24} className="text-pink-500"/> Instagram Connection Status
                </h3>
                
                {creator.instagram_connected ? (
                    <div className="space-y-4">
                        <div className="flex items-start gap-3 text-emerald-700 bg-emerald-50 p-4 rounded-lg border border-emerald-200">
                            <CheckCircle size={24} className="text-emerald-500 flex-shrink-0 mt-1" />
                            <div>
                                <h3 className="font-bold">Account Connected!</h3>
                                <p className="text-sm">We have the necessary permissions to read your content.</p>
                            </div>
                        </div>
                         {/* Webhook Status */}
                        <div className="flex items-start gap-3 p-4 rounded-lg border">
                            {creator.webhooks_active ? (
                                <Zap size={24} className="text-blue-500 flex-shrink-0 mt-1" />
                            ) : (
                                <Loader2 size={24} className="text-yellow-500 flex-shrink-0 mt-1 animate-spin"/>
                            )}
                            <div>
                                <h3 className="font-bold text-gray-800">
                                    {creator.webhooks_active ? 'Real-Time Sync ACTIVE' : 'Pending Activation'}
                                </h3>
                                <p className="text-sm text-gray-600">
                                    {creator.webhooks_active 
                                        ? "Your new posts are analyzed and added to your creator page automatically."
                                        : "We are waiting for webhook confirmation. If sync fails, click 'Reactivate Webhooks'."
                                    }
                                </p>
                                {!creator.webhooks_active && (
                                    <button 
                                        onClick={handleActivateWebhooks} 
                                        className="mt-3 text-blue-600 text-sm font-semibold hover:text-blue-800"
                                    >
                                        Reactivate Webhooks
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <p className="text-gray-600">
                            Connect your Instagram Business Account using the official flow to enable real-time post synchronization and automatic recipe extraction.
                        </p>
                        {/* NEW: Use Link/a tag directly with the generated URL */}
                        <Link 
                            href={oauthUrl} // Direct URL generated above
                            target="_blank" // Open in new tab/window for OAuth
                            className="w-full bg-pink-600 hover:bg-pink-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2"
                            onClick={() => setIsConnecting(true)} // Simulate connection state for user feedback
                        >
                            {'Connect Instagram via Facebook'}
                        </Link>
                        {isConnecting && (
                            <p className="text-center text-sm text-gray-500 mt-2">
                                Please complete the login in the new window.
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* Manual Import Section */}
             <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-3">
                    Manual Import
                </h3>
                <p className="text-gray-600 mb-4">
                    Use this tool to import old posts or quickly analyze a single recipe.
                </p>
                 <Link href="/creator/import" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2">
                    <ArrowRight size={20} /> Go to Import Tool
                 </Link>
            </div>

        </motion.div>
    );
};
// --- END NEW SyncTab Component ---

// =========================================================================
// MAIN PAGE COMPONENT
// =========================================================================
export default function CreatorPage() {
    const [theme, setTheme] = useState<"light" | "dark">("light");
    // Interface check: The old interface was { payout_account_id: string | null; is_verified: boolean; }
    // The new state uses the extended interface:
    const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>({ 
        payout_account_id: null, 
        is_verified: false, 
        instagram_connected: false,
        webhooks_active: false
    }); 
    const [isLoading, setIsLoading] = useState(true);
    const [session, setSession] = useState<any>(null);
    const [activeTab, setActiveTab] = useState('sync'); // Default to the new Sync tab
    
    const checkUserAndCreatorStatus = useCallback(async () => {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (currentSession) {
            setSession(currentSession);
            
            // 1. Check the creators table for the running hub status
            const { data: creatorData } = await supabase.from('creators')
                .select('payout_account_id, is_verified, instagram_connected, webhooks_active')
                .eq('user_id', currentSession.user.id)
                .maybeSingle();
            
            // 2. If the creator record doesn't exist or is not verified, check the application status
            if (!creatorData || !creatorData.is_verified) {
                const { data: appData } = await supabase.from('creator_applications')
                    .select('status')
                    .eq('user_id', currentSession.user.id)
                    .eq('status', 'approved') 
                    .maybeSingle();

                if (appData) {
                    setCreatorProfile({
                        payout_account_id: null,
                        is_verified: true, 
                        instagram_connected: false,
                        webhooks_active: false
                    });

                    if (!creatorData) {
                         toast.success("Welcome! Your application was approved. Please connect your accounts.");
                    }
                    
                } else {
                    setCreatorProfile(null);
                }
            } else {
                setCreatorProfile(creatorData);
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
            case 'profile':
                return <ProfileTab />;
            case 'cookbooks':
                return <CookbooksTab />;
            case 'recipes':
                return <RecipesTab session={session} refreshData={checkUserAndCreatorStatus} />;

          {/* --- THIS IS THE CHANGE --- */}
            case 'sync': 
                return (
                <div className="space-y-8">
                    {/* This is your existing settings component */}
                    <SyncTab creator={creatorProfile} checkUserAndCreatorStatus={checkUserAndCreatorStatus} />
                    
                    {/* This adds the feed component below the settings */}
                    <CreatorFeedTab userId={session?.user?.id} />
                </div>
            );
          {/* --- END OF CHANGE --- */}

            case 'stripe':
            default:
                return <OverviewTab creator={creatorProfile} />;
        }
    };

    if (isLoading) { return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" size={48} /></div>; }

    return (
        <div className="min-h-screen bg-gray-50">
            <main className="max-w-7xl mx-auto p-6 lg:p-10">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                    <h1 className="4xl font-bold text-emerald-600">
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
                            <button onClick={() => setActiveTab('feed')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'feed' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>My Synced Feed</button>
                            <button onClick={() => setActiveTab('sync')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'sync' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Sync & Automation</button>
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