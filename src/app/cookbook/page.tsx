"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { Loader } from 'lucide-react';
import { API_URL } from '@/lib/config';
import ShareableMealCard from '../components/ShareableMealCard'; // Adjust path if needed
import { toPng } from 'html-to-image';
import SharePreviewModal from '../components/SharePreviewModal';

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
  const [isFollowLoading, setIsFollowLoading] = useState(false); 
  const [followingList, setFollowingList] = useState<string[]>([]);
  const shareCardRef = useRef<HTMLDivElement>(null);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [mealToShare, setMealToShare] = useState<Meal | null>(null);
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
      console.log("Attempting to call RPC: get_my_cookbook");
      console.log("With arguments:", { p_user_id: userId });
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
        supabase.rpc('get_my_cookbook', { p_user_id: userId }),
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

    const handleCloseCookingModal = () => {
    setIsCookingModalOpen(false);
    setSelectedMeal(null); // This is the crucial missing line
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

async function getFontEmbedCss() {
  try {
    // Replace this URL with the one for your specific Google Font
    const response = await fetch('https://fonts.googleapis.com/css2?family=Roboto:wght@400;700;900&display=swap');
    if (!response.ok) return '';
    return await response.text();
  } catch (error) {
    console.error('Failed to fetch font CSS:', error);
    return '';
  }
}

  const handleOpenSharePreview = (meal: Meal) => {
    setMealToShare(meal);
    setIsPreviewModalOpen(true);
  };

const handleRateMeal = async (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => {
    if (!session) {
      toast.error("You need to be signed in to rate meals.");
      return;
    }

    const currentRating = mealRatings[mealId];
    setMealRatings(prev => ({ ...prev, [mealId]: newRating }));

    try {
      const res = await fetch(`${API_URL}/rate_meal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ meal_id: mealId, meal_name: mealName, rating: newRating })
      });

      if (!res.ok) {
        // This new code logs the real error message from the server
        const errorBody = await res.json();
        console.error("API Error when rating meal:", errorBody);
        throw new Error(errorBody.message || `Server responded with status ${res.status}`);
      }

      fetchAllCookbookData();

    } catch (error) {
      setMealRatings(prev => ({ ...prev, [mealId]: currentRating }));
      toast.error('Could not save feedback.');
      console.error(error); // Also log the error here
    }
};
  
  const handleFollowToggle = async (userIdToToggle: string) => {
    if (!userId || isFollowLoading) return;

    setIsFollowLoading(true);
    const wasFollowing = followingList.includes(userIdToToggle);

    setFollowingList(prev => wasFollowing ? prev.filter(id => id !== userIdToToggle) : [...prev, userIdToToggle]); // Optimistic update

    const success = await toggleFollowUser(userIdToToggle, userId, wasFollowing);

    if (success) {
        await fetchAllCookbookData(); // Refresh all data on success
    } else {
        setFollowingList(prev => wasFollowing ? [...prev, userIdToToggle] : prev.filter(id => id !== userIdToToggle)); // Revert on failure
    }
    setIsFollowLoading(false);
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
              onRateMeal={handleRateMeal}
              onDataRefresh={fetchAllCookbookData}
              onFollowToggle={handleFollowToggle} 
              isFollowLoading={isFollowLoading} 
              onAuthorClick={handleAuthorClick}
              onShareMeal={handleOpenSharePreview}
            />
          )}
        </main>
         <div className="fixed -left-[9999px] top-0">
        {mealToShare && <ShareableMealCard ref={shareCardRef} meal={mealToShare} />}
      </div>
      </div>

      {/* Modals */}
        <CookingModal
        meal={selectedMeal}
        onClose={handleCloseCookingModal} // Pass the new function here
        session={session}
        onMealImageUpdate={() => fetchAllCookbookData()}
        />
      <UserProfileModal
        author={selectedUser}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUserId={userId}
        recentMeals={authorMeals}
        onGoToAuthorPage={() => setIsProfileModalOpen(false)}
        isFollowing={selectedUser ? followingList.includes(selectedUser.id) : false}
        onFollowToggle={() => selectedUser && handleFollowToggle(selectedUser.id)}
        isFollowLoading={isAuthorDetailsLoading || isFollowLoading}        
      />
        <SharePreviewModal
            isOpen={isPreviewModalOpen}
            onClose={() => setIsPreviewModalOpen(false)}
            meal={mealToShare}
        />
    </div>
  );
}
