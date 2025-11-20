"use client";

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import CustomLoader from '@/app/components/CustomLoader';
import { ArrowLeft, CheckCircle, Star, Send, Calendar, ChefHat, Loader2, Clock, UserPlus, UserCheck, BookOpen, Flame, Heart, Instagram, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';

// --- INTERFACES ---
interface Author {
    id: string; 
    user_id: string; 
    nickname: string;
    avatar_url: string;
    bio?: string;
    totalMeals?: number;
    followers?: number;
    following?: number;
    joinedDate?: string;
    social_links?: { instagram?: string | null } | null;
    isVerified?: boolean;
}
interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: Author; }
interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; is_published?: boolean; author: { id: string; user_id: string; user_nickname: string; avatar_url: string; isVerified?: boolean; }; }

const ITEMS_PER_PAGE = 12;

function UserProfilePageContent() {
    const { userId, loading: sessionLoading } = useSupabaseSession();
    const router = useRouter();
    
    const searchParams = useSearchParams();
    const authorId = searchParams.get('id');

    // --- STATE ---
    const [author, setAuthor] = useState<Author | null>(null);
    const [cookbooks, setCookbooks] = useState<CookbookType[]>([]);
    const [isProfileLoading, setIsProfileLoading] = useState(true); // Renamed for clarity
    
    // Meal Pagination State
    const [meals, setMeals] = useState<Meal[]>([]);
    const [mealsPage, setMealsPage] = useState(1);
    const [hasMoreMeals, setHasMoreMeals] = useState(true);
    const [isMealsLoading, setIsMealsLoading] = useState(false);

    // Relationship State
    const [relationshipStatus, setRelationshipStatus] = useState<'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null>(null);
    const [isFollowLoading, setIsFollowLoading] = useState(true);

    const isMyProfile = userId === authorId;

    // --- 1. FETCH PROFILE HEADER & COOKBOOKS ---
    const fetchProfileData = useCallback(async () => {
        if (!authorId) {
            toast.error("User not found.");
            setIsProfileLoading(false);
            return;
        }
        
        setIsProfileLoading(true);
        try {
            // Removed mealsRes from here to handle it separately
            const [profileRes, statsRes, cookbooksRes, creatorRes] = await Promise.all([
                supabase.from('users').select('user_id, user_nickname, avatar_url, bio, is_verified').eq('user_id', authorId).single(),                
                supabase.rpc('get_user_profile_stats', { user_id_param: authorId }).single(),
                supabase.rpc('get_user_cookbooks', { p_user_id: authorId }),
                supabase.from('creators').select('social_links').eq('user_id', authorId)
            ]);

            if (profileRes.error) throw profileRes.error;
            if (statsRes.error) throw statsRes.error;
            if (cookbooksRes.error) throw cookbooksRes.error;

            const rawInstagramUrl = creatorRes.data?.[0]?.social_links || null;

            const combinedAuthor: Author = {
                id: profileRes.data.user_id,
                user_id: profileRes.data.user_id,
                nickname: profileRes.data.user_nickname,
                avatar_url: profileRes.data.avatar_url,
                bio: profileRes.data.bio,
                isVerified: profileRes.data.is_verified,
                social_links: { instagram: rawInstagramUrl },
                ...statsRes.data
            };

            setAuthor(combinedAuthor);
            setCookbooks(cookbooksRes.data || []);
            
        } catch (error: any) {
            toast.error("Could not load user profile.");
            console.error(error);
        } finally {
            setIsProfileLoading(false);
        }
    }, [authorId]);

    // --- 2. FETCH MEALS WITH PAGINATION ---
    const fetchMeals = useCallback(async (page: number) => {
        if (!authorId) return;
        
        setIsMealsLoading(true);
        
        // Calculate range for Supabase
        const from = (page - 1) * ITEMS_PER_PAGE;
        const to = from + ITEMS_PER_PAGE - 1;

        try {
            // We use a standard select on the 'meals' table instead of the RPC to allow flexible pagination
            // Note: Ensure your RLS policies allow public access to 'meals' if isMyProfile is false
            const { data, error } = await supabase
                .from('meals')
                .select('id, name, image, calories, protein') 
                .eq('user_id', authorId) // Assuming the column linking meal to user is 'user_id'
                .order('created_at', { ascending: false })
                .range(from, to);

            if (error) throw error;

            if (data) {
                if (page === 1) {
                    setMeals(data);
                } else {
                    setMeals(prev => [...prev, ...data]);
                }
                
                // If we got fewer items than requested, we've reached the end
                if (data.length < ITEMS_PER_PAGE) {
                    setHasMoreMeals(false);
                }
            }
        } catch (err: any) {
            console.error("Error fetching meals:", err);
            // Optional: toast.error("Failed to load recipes");
        } finally {
            setIsMealsLoading(false);
        }
    }, [authorId]);

    const handleLoadMore = () => {
        const nextPage = mealsPage + 1;
        setMealsPage(nextPage);
        fetchMeals(nextPage);
    };

    // --- 3. FETCH RELATIONSHIP ---
    const fetchRelationshipStatus = useCallback(async () => {
        if (!userId || isMyProfile || !authorId) {
            setRelationshipStatus(null);
            setIsFollowLoading(false);
            return;
        }

        setIsFollowLoading(true);
        try {
            const { data, error } = await supabase.rpc('get_friendship_status', {
                p_other_user_id: authorId
            });
            if (error) throw error;
            setRelationshipStatus(data as any); 
        } catch (error: any) {
            toast.error(`Could not check friendship: ${error.message}`);
            setRelationshipStatus('not_friends');
        } finally {
            setIsFollowLoading(false);
        }
    }, [userId, authorId, isMyProfile]);

    // Effects
    useEffect(() => {
        fetchProfileData();
        // Reset meals state when ID changes
        setMeals([]);
        setMealsPage(1);
        setHasMoreMeals(true);
        fetchMeals(1);
    }, [fetchProfileData, fetchMeals]); // Included fetchMeals here as it depends on authorId

    useEffect(() => {
        if(author) {
            fetchRelationshipStatus();
        }
    }, [fetchRelationshipStatus, author]);

    const handleRelationshipAction = async (action: 'request' | 'accept' | 'withdraw' | 'remove') => {
        if (!userId || isMyProfile || !authorId) return;
        setIsFollowLoading(true);
        let success = false;
        try {
            if (action === 'request') {
                const { error } = await supabase.from('foodie_requests').insert({ requester_id: userId, recipient_id: authorId });
                if (error) throw error;
                setRelationshipStatus('pending_them');
                toast.success('Request sent!');
                success = true;
            } else if (action === 'accept') {
                const { error } = await supabase.rpc('accept_foodie_request', { 
                    p_requester_id: authorId, 
                    p_recipient_id: userId 
                });
                if (error) throw error;
                setRelationshipStatus('friends');
                toast.success('Request accepted! You are now Foodies.');
                success = true;
            } else if (action === 'remove') {
                const { error } = await supabase.rpc('remove_foodie', { 
                    user_a: userId, 
                    user_b: authorId
                });
                if (error) throw error;
                setRelationshipStatus('not_friends');
                toast.success('Foodie removed.');
                success = true;
            }
        } catch (error: any) {
            toast.error(error.message || "Could not perform action.");
        } finally {
            if (success) {
                const { data: statsData } = await supabase.rpc('get_user_profile_stats', { user_id_param: authorId }).single();
                if (statsData) {
                    setAuthor(prev => prev ? ({ ...prev, ...statsData }) : null);
                }
            }
            setIsFollowLoading(false);
        }
    };

    const renderActionButton = () => {
        if (isFollowLoading || !relationshipStatus) {
            return <Loader2 size={18} className="animate-spin" />;
        }
        switch (relationshipStatus) {
            case 'friends':
                return <><UserCheck size={18} /> Foodies (Remove)</>;
            case 'pending_them':
                return <><Clock size={18} /> Request Sent</>;
            case 'pending_me':
                return <><UserPlus size={18} /> Accept Request</>;
            case 'not_friends':
            default:
                return <><Send size={18} /> Add Foodie</>;
        }
    };

    const handleActionClick = () => {
        switch (relationshipStatus) {
            case 'pending_me':
                handleRelationshipAction('accept');
                break;
            case 'not_friends':
                handleRelationshipAction('request');
                break;
            case 'friends':
                if (author && confirm(`Are you sure you want to remove ${author.nickname} as a Foodie?`)) {
                    handleRelationshipAction('remove');
                }
                break;
            default:
                break;
        }
    };

    if (sessionLoading || isProfileLoading || !author) {
        return <div className="flex justify-center py-20"><CustomLoader size={48} speed="fast" /></div>;
    }
    
    return (
        <div className="p-6 lg:p-10">
            <div className="max-w-4xl mx-auto">
                
                <button 
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white transition-colors mb-4"
                >
                    <ArrowLeft size={16} /> Back
                </button>

                {/* Header Section */}
                <div className="relative bg-gradient-to-br from-purple-500 via-pink-500 to-red-500 p-6 md:p-8 text-white rounded-3xl shadow-xl mb-8">
                    <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                        <div className="relative flex-shrink-0">
                            <img
                                src={author.avatar_url || "https://placehold.co/100x100/cccccc/ffffff?text=U"}
                                alt={author.nickname}
                                className="w-24 h-24 rounded-full object-cover border-4 border-white/50 shadow-lg"
                            />
                            {author.isVerified && (
                                <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1">
                                    <CheckCircle size={20} className="text-white" />
                                </div>
                            )}
                        </div>
                        
                        <div className="flex-1">
                            <h1 className="text-3xl font-bold flex items-center justify-center sm:justify-start gap-2">
                                <span>{author.nickname}</span>
                                {author.isVerified && <Star size={20} className="text-yellow-300" />}
                                {author.social_links?.instagram && (
                                    <a 
                                        href={author.social_links.instagram}
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-white/80 hover:text-white transition-colors"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <Instagram size={20} />
                                    </a>
                                )}
                            </h1>
                            <p className="text-white/80 text-md mt-1 line-clamp-2">{author.bio || "Passionate home cook sharing delicious recipes"}</p>
                        </div>
                    </div>

                    <div className="mt-6 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-white/20 pt-4">
                        <div className="grid grid-cols-3 gap-6 text-center text-white">
                            <div>
                                <div className="text-xl font-bold">{author.totalMeals || 0}</div>
                                <div className="text-xs uppercase tracking-wide">Recipes</div>
                            </div>
                            <div>
                                <div className="text-xl font-bold">
                                    {author.followers ? (author.followers > 1000 ? `${(author.followers/1000).toFixed(1)}k` : author.followers) : 0}
                                </div>
                                <div className="text-xs uppercase tracking-wide">Followers</div>
                            </div>
                            <div>
                                <div className="text-xl font-bold">{author.following || 0}</div>
                                <div className="text-xs uppercase tracking-wide">Following</div>
                            </div>
                        </div>

                        {!isMyProfile && (
                            <motion.button
                                whileTap={{ scale: 0.95 }}
                                onClick={handleActionClick}
                                disabled={isFollowLoading || relationshipStatus === 'pending_them'}
                                className={`py-3 px-6 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 w-full md:w-auto
                                    ${relationshipStatus === 'not_friends' ? 'bg-white text-purple-600 hover:bg-gray-100 shadow-lg' : ''}
                                    ${relationshipStatus === 'pending_me' ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg' : ''}
                                    ${relationshipStatus === 'pending_them' ? 'bg-white/20 text-white/70 cursor-not-allowed' : ''}
                                    ${relationshipStatus === 'friends' ? 'bg-green-100 text-green-700 hover:bg-green-200' : ''}
                                `}
                            >
                                {renderActionButton()}
                            </motion.button>
                        )}
                    </div>
                </div>

                {/* Cookbooks Section */}
                <div className="mb-10">
                    <h2 className="text-2xl font-bold text-black dark:text-gray-100 mb-4 flex items-center gap-2">
                        <BookOpen size={20} className="text-purple-500" />
                        {isMyProfile ? 'My Cookbooks' : `${author.nickname}'s Cookbooks`}
                    </h2>
                    {cookbooks.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                            {cookbooks.map(cb => (
                                <motion.div 
                                    key={cb.id} 
                                    whileHover={{ y: -4 }} 
                                    onClick={() => router.push(`/cookbook?id=${cb.id}`)}
                                    className="relative group cursor-pointer"
                                >
                                    <div className="aspect-[3/4] rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 shadow-md">
                                        <img src={cb.cover_image_url || 'https://placehold.co/300x400/cccccc/ffffff?text=C'} alt={cb.name} className="w-full h-full object-cover" />
                                    </div>
                                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mt-2 truncate">{cb.name}</p>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">{cb.recipe_count} Recipes</span>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-gray-500 dark:text-gray-400 py-6 text-center">{isMyProfile ? "You haven't published any cookbooks yet." : "This user hasn't published any cookbooks yet."}</p>
                    )}
                </div>

                {/* Recipes Section */}
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
                        <ChefHat size={20} className="text-orange-500" />
                        {isMyProfile ? 'My Recipes' : `${author.nickname}'s Recipes`}
                    </h2>
                    
                    {/* Meal Grid */}
                    {meals.length > 0 ? (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {meals.map(meal => (
                                    <motion.div 
                                        key={meal.id} 
                                        whileHover={{ y: -4 }} 
                                        onClick={() => router.push(`/recipe?id=${meal.id}`)} 
                                        className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden cursor-pointer"
                                    >
                                        <img src={meal.image || "https://placehold.co/400x200/cccccc/ffffff?text=Recipe"} alt={meal.name} className="h-40 w-full object-cover" />
                                        <div className="p-4">
                                            <h3 className="font-semibold text-lg text-gray-800 dark:text-gray-100 truncate">{meal.name}</h3>
                                            <div className="flex justify-between items-center text-sm text-gray-500 dark:text-gray-400 mt-2">
                                                <div className="flex items-center gap-1.5"><Flame size={14} className="text-orange-400" /> <span>{meal.calories} kcal</span></div>
                                                <div className="flex items-center gap-1.5"><Heart size={14} className="text-red-400" /> <span>{meal.protein}g protein</span></div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>

                            {/* Load More Button */}
                            {hasMoreMeals && (
                                <div className="mt-8 flex justify-center">
                                    <button
                                        onClick={handleLoadMore}
                                        disabled={isMealsLoading}
                                        className="flex items-center gap-2 px-6 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-full font-medium transition-colors disabled:opacity-50"
                                    >
                                        {isMealsLoading ? (
                                            <Loader2 size={20} className="animate-spin" />
                                        ) : (
                                            <ChevronDown size={20} />
                                        )}
                                        {isMealsLoading ? 'Loading...' : 'Load More Recipes'}
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        <p className="text-gray-500 dark:text-gray-400 py-6 text-center">
                            {isMealsLoading ? <Loader2 className="mx-auto animate-spin" /> : (isMyProfile ? "You haven't shared any public recipes yet." : "This user hasn't shared any public recipes yet.")}
                        </p>
                    )}
                </div>
                
            </div> 
        </div> 
    );
}

export default function UserProfileClientPage() {
    return (
        <Suspense fallback={<div className="flex justify-center py-20"><CustomLoader size={48} speed="fast" /></div>}>
            <UserProfilePageContent />
        </Suspense>
    );
}