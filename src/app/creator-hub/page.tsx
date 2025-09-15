// app/creator-hub/page.tsx

"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2, CheckCircle, ArrowRight, Send, ChefHat, Plus,
  UploadCloud, X, Clock, Users, Trash2, Upload, FileText, Star,
  TrendingUp, DollarSign, Sparkles, Crown, Camera, Mail
} from 'lucide-react';

// --- Component & Hook Imports ---
import useSupabaseSession from "@/lib/useSupabaseSession";
import Sidebar from "@/app/components/Sidebar";
import NavBar from "@/app/components/Header";

// --- PASTE THE CREATOR-SPECIFIC COMPONENTS HERE ---
// (For brevity, I've omitted the unchanged components like CreateRecipeModal, 
// BulkRecipeUpload, ApplicationForm, and DashboardView that you provided. 
// Paste their full code here.)
// --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- --- ---

// =========================================================================
// MAIN PAGE COMPONENT
// =========================================================================
export default function CreatorHubPage() {
    const { session, loading: sessionLoading } = useSupabaseSession();
    const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [theme, setTheme] = useState<"light" | "dark">("light");
    const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
    const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
    const [userName, setUserName] = useState<string>('');

    // Theme management
    useEffect(() => {
        const savedTheme = (localStorage.getItem("theme") as "light" | "dark") || "light";
        setTheme(savedTheme);
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        localStorage.setItem("theme", theme);
    }, [theme]);
    
    const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

    // Data fetching logic
    const checkCreatorStatus = useCallback(async () => {
        if (!session) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        const { user } = session;

        // Fetch user info and creator status in parallel
        const [userRes, creatorRes] = await Promise.all([
            supabase.from('users').select('user_nickname, subscription_status, trial_ends_at').eq('user_id', user.id).single(),
            supabase.from('creators').select('payout_account_id').eq('user_id', user.id).eq('is_verified', true).single()
        ]);

        if (userRes.data) {
            setUserName(userRes.data.user_nickname || user.email || 'User');
            setSubscriptionStatus(userRes.data.subscription_status);
            setTrialEndsAt(userRes.data.trial_ends_at);
        }
        
        if (creatorRes.data) {
            setCreatorProfile(creatorRes.data);
        }
        
        setIsLoading(false);
    }, [session]);

    useEffect(() => {
        if (!sessionLoading) {
            checkCreatorStatus();
        }
    }, [sessionLoading, checkCreatorStatus]);

    if (sessionLoading || isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 flex justify-center items-center">
                <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Loader2 className="animate-spin text-white" size={32} />
                    </div>
                    <p className="text-emerald-700 font-semibold">Loading your creator dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen ${theme === 'light' ? 'bg-gradient-to-br from-gray-50 to-gray-100' : 'bg-gradient-to-br from-gray-900 to-gray-800'}`}>
             <NavBar 
                theme={theme} 
                toggleTheme={toggleTheme}
                subscriptionStatus={subscriptionStatus}
                trialEndsAt={trialEndsAt}
            />
            <div className="flex h-screen pt-16">
                <div className="hidden lg:block">
                  <Sidebar theme={theme} userName={userName} />
                </div>
                <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
                    <div className="relative z-10 max-w-6xl mx-auto">
                        <motion.div 
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center mb-12"
                        >
                            <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-green-600 bg-clip-text text-transparent mb-4 flex items-center justify-center gap-4">
                                <Crown className="text-emerald-500" size={48} />
                                {creatorProfile ? "Creator Hub" : "Become a Creator"}
                            </h1>
                            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
                                {creatorProfile 
                                    ? "Where culinary artists build their empire. Share your passion, inspire others, and earn from your creativity."
                                    : "Join our community of elite chefs and food lovers. Share your recipes and start earning today."
                                }
                            </p>
                        </motion.div>
                        
                        {creatorProfile ? (
                            <DashboardView
                                creator={creatorProfile}
                                session={session}
                                refreshDashboard={checkCreatorStatus}
                            />
                        ) : (
                            <div className="max-w-2xl mx-auto">
                                <ApplicationForm session={session} />
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}

// --- PLACEHOLDER INTERFACES (Add these before the main component) ---
interface CreatorProfile {
  payout_account_id: string | null;
}
// Remember to paste your actual components (CreateRecipeModal, etc.) here
const CreateRecipeModal = ({...}) => { return null; };
const BulkRecipeUpload = ({...}) => { return null; };
const ApplicationForm = ({...}) => { return null; };
const DashboardView = ({...}) => { return null; };