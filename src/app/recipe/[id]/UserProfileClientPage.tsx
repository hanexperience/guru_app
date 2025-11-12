"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import CustomLoader from '@/app/components/CustomLoader';
// Removed unused imports for brevity in this snippet, keep yours if needed elsewhere
import { CheckCircle, Star, Send, Calendar, TrendingUp, ChefHat, Loader2, Clock, UserPlus, UserCheck, BookOpen, Flame, Heart } from 'lucide-react';
import { motion } from 'framer-motion';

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
    isVerified?: boolean;
}
interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: Author; }
interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; is_published?: boolean; author: { id: string; user_id: string; user_nickname: string; avatar_url: string; isVerified?: boolean; }; }


interface UserProfileClientPageProps {
  initialAuthor: Author;
  initialMeals: Meal[];
  initialCookbooks: CookbookType[];
}

export default function UserProfileClientPage({ initialAuthor, initialMeals, initialCookbooks }: UserProfileClientPageProps) {  
  const { userId, loading: sessionLoading } = useSupabaseSession();
  const router = useRouter(); // Use Next.js router
  const [author, setAuthor] = useState<Author>(initialAuthor);
  const [meals] = useState<Meal[]>(initialMeals);
  const [cookbooks] = useState<CookbookType[]>(initialCookbooks);
  
  const [relationshipStatus, setRelationshipStatus] = useState<'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null>(null);
  const [isFollowLoading, setIsFollowLoading] = useState(true);

  const isMyProfile = userId === author.user_id;

  const fetchRelationshipStatus = useCallback(async () => {
    if (!userId || isMyProfile) {
        setRelationshipStatus(null);
        setIsFollowLoading(false);
        return;
    }

    const authorId = author.user_id;
    try {
        const { data } = await supabase
            .from('foodie_requests')
            .select('status, requester_id')
            .or(`and(requester_id.eq.${userId},recipient_id.eq.${authorId}),and(requester_id.eq.${authorId},recipient_id.eq.${userId})`)
            .single();

        if (data?.status === 'accepted') {
            setRelationshipStatus('friends');
        } else if (data?.status === 'pending') {
            data.requester_id === userId ? setRelationshipStatus('pending_them') : setRelationshipStatus('pending_me');
        } else {
            setRelationshipStatus('not_friends');
        }
    } catch (error) {
        setRelationshipStatus('not_friends');
    } finally {
        setIsFollowLoading(false);
    }
  }, [userId, author.user_id, isMyProfile]);

  useEffect(() => {
    fetchRelationshipStatus();
  }, [fetchRelationshipStatus]);
  
  const handleRelationshipAction = async (action: 'request' | 'accept' | 'withdraw' | 'remove') => {
    if (!userId || isMyProfile) return;
    setIsFollowLoading(true);
    let success = false;
    try {
        if (action === 'request') {
            const { error } = await supabase.from('foodie_requests').insert({ requester_id: userId, recipient_id: author.user_id });
            if (error) throw error;
            setRelationshipStatus('pending_them');
            toast.success('Request sent!');
            success = true;
        } else if (action === 'accept') {
            const { error } = await supabase.rpc('accept_foodie_request', { 
                p_requester_id: author.user_id, 
                p_recipient_id: userId 
            });
            if (error) throw error;
            setRelationshipStatus('friends');
            toast.success('Request accepted! You are now Foodies.');
            success = true;
        } else if (action === 'remove') {
            const { error } = await supabase.rpc('remove_foodie', { 
                user_a: userId, 
                user_b: author.user_id 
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
            // Re-fetch stats to update follower count
            const { data: statsData } = await supabase.rpc('get_user_profile_stats', { user_id_param: author.user_id }).single();
            if (statsData) {
                 setAuthor(prev => ({ ...prev, ...statsData }));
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
              if (confirm(`Are you sure you want to remove ${author.nickname} as a Foodie?`)) {
                  handleRelationshipAction('remove');
              }
              break;
          default:
              break;
      }
  };

  if (sessionLoading) {
    return <div className="flex justify-center py-20"><CustomLoader size={48} speed="fast" /></div>;
  }
  
  return (
    <div className="max-w-4xl mx-auto pt-6 pb-12 px-4">
        {/* Header/Banner Section */}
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
                        {author.nickname}
                        {author.isVerified && <Star size={20} className="text-yellow-300" />}
                    </h1>
                    <p className="text-white/80 text-md mt-1">{author.bio || "Passionate home cook sharing delicious recipes"}</p>
                    {author.joinedDate && (
                    <div className="flex items-center justify-center sm:justify-start gap-1.5 mt-2 text-white/70 text-sm">
                        <Calendar size={14} />
                        <span>Joined {new Date(author.joinedDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                    </div>
                    )}
                </div>
            </div>

            {/* Actions & Stats */}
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

        {/* Recipes Section */}
        <div className="mb-10">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <ChefHat size={20} className="text-orange-500" />
                {isMyProfile ? 'My Recipes' : `${author.nickname}'s Recipes`}
            </h2>
            {meals.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {meals.map(meal => (
                        <motion.div 
                            key={meal.id} 
                            whileHover={{ y: -4 }} 
                            // UPDATED LINK FORMAT HERE:
                            onClick={() => router.push(`/recipe?id=${meal.id}`)}
                            className="bg-white rounded-xl shadow-md overflow-hidden cursor-pointer"
                        >
                            <img src={meal.image || "https://placehold.co/400x200/cccccc/ffffff?text=Recipe"} alt={meal.name} className="h-40 w-full object-cover" />
                            <div className="p-4">
                                <h3 className="font-semibold text-lg text-gray-800 truncate">{meal.name}</h3>
                                <div className="flex justify-between items-center text-sm text-gray-500 mt-2">
                                    <div className="flex items-center gap-1.5"><Flame size={14} className="text-orange-400" /> <span>{meal.calories} kcal</span></div>
                                    <div className="flex items-center gap-1.5"><Heart size={14} className="text-red-400" /> <span>{meal.protein}g protein</span></div>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            ) : (
                <p className="text-gray-500 py-6 text-center">{isMyProfile ? "You haven't shared any public recipes yet." : "This user hasn't shared any public recipes yet."}</p>
            )}
        </div>

        {/* Cookbooks Section */}
        <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <BookOpen size={20} className="text-purple-500" />
                {isMyProfile ? 'My Cookbooks' : `${author.nickname}'s Cookbooks`}
            </h2>
            {cookbooks.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                    {cookbooks.map(cb => (
                         <motion.div 
                            key={cb.id} 
                            whileHover={{ y: -4 }} 
                            // Updated link format here too (assuming you might need it for cookbooks eventually)
                            // If you have app/cookbook/[id]/page.tsx, CHANGE IT to app/cookbook/page.tsx as well!
                            onClick={() => router.push(`/cookbook?id=${cb.id}`)}
                            className="relative group cursor-pointer"
                        >
                            <div className="aspect-[3/4] rounded-lg overflow-hidden bg-gray-100 shadow-md">
                                <img src={cb.cover_image_url || 'https://placehold.co/300x400/cccccc/ffffff?text=C'} alt={cb.name} className="w-full h-full object-cover" />
                            </div>
                            <p className="text-sm font-semibold text-gray-700 mt-2 truncate">{cb.name}</p>
                            <span className="text-xs text-gray-500">{cb.recipe_count} Recipes</span>
                        </motion.div>
                    ))}
                </div>
            ) : (
                <p className="text-gray-500 py-6 text-center">{isMyProfile ? "You haven't published any cookbooks yet." : "This user hasn't published any cookbooks yet."}</p>
            )}
        </div>
    </div>
  );
}