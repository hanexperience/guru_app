"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { Loader } from 'lucide-react';

// Import your existing components
import Sidebar from '../components/Sidebar';
import NavBar from '../components/Header';
import Cookbook from '../components/Cookbook';
import UserProfileModal from '../components/UserProfileModal';
import CookingModal from '../components/CookingModal';
import { toggleFollowUser } from '@/lib/userActions';
import { useUserData } from "@/contexts/UserDataContext";

// Define the Meal type, you can move this to a types.ts file later
interface Meal {
  id: string;
  name: string;
  image?: string;
  calories: number;
  protein: number;
  carbs?: number;
  fats?: number;
  instructions?: string[];
  ingredients: { name: string }[];
  author?: {
    id: string;
    nickname: string;
    avatar_url: string;
  };
}

export default function CookbookPage() {
  const { session, userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { theme, toggleTheme, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt } = useUserData();

  // State specifically for the cookbook page
  const [isLoading, setIsLoading] = useState(true);
  const [cookbookMeals, setCookbookMeals] = useState<Meal[]>([]);
  const [communityMeals, setCommunityMeals] = useState<Meal[]>([]);
  const [followingMeals, setFollowingMeals] = useState<Meal[]>([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [recommendedUsers, setRecommendedUsers] = useState([]);
  const [followingList, setFollowingList] = useState<string[]>([]);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});

  // State for modals
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [authorMeals, setAuthorMeals] = useState([]);
  const [isAuthorDetailsLoading, setIsAuthorDetailsLoading] = useState(false);


  // --- Stable Data Fetching Function ---
  const fetchAllCookbookData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);

    try {
      const [
        cookbookResult,
        communityMealsResult,
        followingMealsResult,
        followingUsersResult,
        recommendedUsersResult,
        ratingsResult,
        followingListResult,
      ] = await Promise.allSettled([
        // 1. Fetch user's created and liked meals
        supabase.rpc('get_user_cookbook_meals', { p_user_id: userId }),
        // 2. Fetch top-liked community meals
        supabase.rpc('get_top_liked_meals', { limit_count: 20 }),
        // 3. Fetch meals from users you follow
        supabase.rpc('get_following_meals', { follower_id_param: userId }),
        // 4. Fetch the profiles of users you follow
        supabase.rpc('get_following_list', { current_user_id: userId }),
        // 5. Fetch recommended users to follow
        supabase.rpc('get_recommended_users', { current_user_id: userId }),
        // 6. Fetch all meal ratings for the user
        supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId),
        // 7. Fetch just the IDs of users being followed
        supabase.from('user_follows').select('following_id').eq('follower_id', userId),
      ]);

      // Process results...
      if (cookbookResult.status === 'fulfilled' && !cookbookResult.value.error) {
        setCookbookMeals(cookbookResult.value.data || []);
      }
      if (communityMealsResult.status === 'fulfilled' && !communityMealsResult.value.error) {
        setCommunityMeals(communityMealsResult.value.data || []);
      }
      if (followingMealsResult.status === 'fulfilled' && !followingMealsResult.value.error) {
        setFollowingMeals(followingMealsResult.value.data || []);
      }
      if (followingUsersResult.status === 'fulfilled' && !followingUsersResult.value.error) {
        setFollowingUsers(followingUsersResult.value.data || []);
      }
      if (recommendedUsersResult.status === 'fulfilled' && !recommendedUsersResult.value.error) {
        setRecommendedUsers(recommendedUsersResult.value.data || []);
      }
      if (ratingsResult.status === 'fulfilled' && !ratingsResult.value.error) {
          const ratingsMap = ratingsResult.value.data.reduce((acc, rating) => {
              acc[rating.meal_id] = rating.rating;
              return acc;
          }, {});
          setMealRatings(ratingsMap);
      }
      if (followingListResult.status === 'fulfilled' && !followingListResult.value.error) {
          setFollowingList(followingListResult.value.data.map(f => f.following_id));
      }

    } catch (error) {
      toast.error("Could not load cookbook data.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // --- useEffect to fetch data on load ---
  useEffect(() => {
    if (userId) {
      fetchAllCookbookData();
    }
  }, [userId, fetchAllCookbookData]);

  // --- Handlers for Modals and Actions ---
  const handleOpenCookingModal = (meal: Meal) => {
    setSelectedMeal(meal);
    setIsCookingModalOpen(true);
  };
  
  const handleAuthorClick = async (author) => {
    if (!author) return;
    setIsProfileModalOpen(true);
    setIsAuthorDetailsLoading(true);
    setSelectedUser(author);
    setAuthorMeals([]);

    try {
        const [statsResult, mealsResult] = await Promise.all([
            supabase.rpc('get_user_profile_stats', { user_id_param: author.id }),
            supabase.rpc('get_meals_by_author', { author_id_param: author.id, limit_count: 4 })
        ]);

        if (statsResult.error) throw statsResult.error;
        if (mealsResult.error) throw mealsResult.error;

        setSelectedUser(prev => ({ ...prev, ...statsResult.data }));
        setAuthorMeals(mealsResult.data || []);
    } catch (error) {
        toast.error("Could not load this user's profile.");
    } finally {
        setIsAuthorDetailsLoading(false);
    }
  };
  
  const handleModalFollowToggle = async () => {
      if (!session?.user?.id || !selectedUser?.id) return;
      const wasFollowing = followingList.includes(selectedUser.id);
      const success = await toggleFollowUser(selectedUser.id, session.user.id, wasFollowing);
      if (success) {
          // Refresh the following list to be sure
          fetchAllCookbookData();
      }
  };

  if (sessionLoading || !userId) {
    return <div className="flex items-center justify-center h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
      <div className="flex h-screen pt-16">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        <main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-full"><Loader size={32} className="animate-spin" /></div>
          ) : (
            <Cookbook
              myMeals={cookbookMeals}
              communityMeals={communityMeals}
              followingMeals={followingMeals}
              followingUsers={followingUsers}
              recommendedUsers={recommendedUsers}
              onOpenCookingModal={handleOpenCookingModal}
              session={session}
              mealRatings={mealRatings}
              setMealRatings={setMealRatings}
              followingList={followingList}
              setFollowingList={setFollowingList}
              onDataRefresh={fetchAllCookbookData} // Pass the refresh function
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <CookingModal
        meal={selectedMeal}
        onClose={() => setIsCookingModalOpen(false)}
        session={session}
        onMealImageUpdate={() => fetchAllCookbookData()} // Refresh data on image update
      />
      <UserProfileModal
        author={selectedUser}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUserId={userId}
        isFollowing={selectedUser ? followingList.includes(selectedUser.id) : false}
        onFollowToggle={handleModalFollowToggle}
        isFollowLoading={isAuthorDetailsLoading}
        recentMeals={authorMeals}
        onGoToAuthorPage={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
}
