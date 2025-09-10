"use client";

import React, { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { Loader } from 'lucide-react';
import { API_URL } from '@/lib/config';
import ShareableMealCard from '../components/ShareableMealCard';
import { toPng } from 'html-to-image';
// FIX 1: Change the imported name to PascalCase
import SharePreviewModal from '../components/sharePreviewModal';
import { useSearchParams } from 'next/navigation';
// Import your existing components
import Sidebar from '../components/Sidebar';
import NavBar from '../components/Header';
import Cookbook from '../components/Cookbook';
import UserProfileModal from '../components/UserProfileModal';
import CookingModal from '../components/CookingModal';
import { toggleFollowUser } from '@/lib/userActions';
import { useUserData } from "@/contexts/UserDataContext";
import { useChat } from "@/contexts/ChatContext";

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
  const searchParams = useSearchParams();
  const [selectedUser, setSelectedUser] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [authorMeals, setAuthorMeals] = useState([]);
  const [isAuthorDetailsLoading, setIsAuthorDetailsLoading] = useState(false);
  const { setRefreshCookbook } = useChat(); 
  const [purchasedRecipeIds, setPurchasedRecipeIds] = useState<string[]>([]);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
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
        purchasesResult,
        creatorStatusResult
      ] = await Promise.allSettled([ 
        supabase.rpc('get_my_cookbook', { p_user_id: userId }),
        supabase.rpc('get_top_liked_meals', { limit_count: 20 }),
        supabase.rpc('get_following_meals', { follower_id_param: userId }),
        supabase.rpc('get_following_list', { current_user_id: userId }),
        supabase.rpc('get_recommended_users', { current_user_id: userId }),
        supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId),
        supabase.from('user_follows').select('following_id').eq('follower_id', userId),
        supabase.from('recipe_purchases').select('recipe_id').eq('user_id', userId),
        // FIX: This query was missing
        supabase.from('creators').select('id').eq('user_id', userId).eq('is_verified', true).single(),
      ]);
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
        if (purchasesResult.status === 'fulfilled' && !purchasesResult.value.error) {
            // FIX 2: Ensure the IDs are mapped to strings
            const ids = purchasesResult.value.data.map(p => String(p.recipe_id));
            setPurchasedRecipeIds(ids);
            console.log("✅ Fetched purchased recipe IDs:", ids); 

        }
      if (creatorStatusResult.status === 'fulfilled' && creatorStatusResult.value.data) {
        setIsCreator(true);
      }

    } catch (error) {
      toast.error("Could not load cookbook data.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

    useEffect(() => {
    setRefreshCookbook(() => fetchAllCookbookData);
  }, [fetchAllCookbookData, setRefreshCookbook]);

  
  useEffect(() => {
    if (userId) {
      fetchAllCookbookData();
    }
  }, [userId, fetchAllCookbookData]);

    const handleOpenCookingModal = (meal: Meal) => {
    setSelectedMeal(meal);
    setIsCookingModalOpen(true);
    };

    const handleCloseCookingModal = () => {
    setIsCookingModalOpen(false);
    setSelectedMeal(null);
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

    useEffect(() => {
    const purchaseStatus = searchParams.get('purchase');

    if (purchaseStatus) { // This block only runs if a 'purchase' param exists in the URL
      if (purchaseStatus === 'success') {
        toast.success('Purchase successful! Your recipe should now be unlocked.');
        // This re-fetches all your data to get the new purchase record
        fetchAllCookbookData();
      }
      if (purchaseStatus === 'cancelled') {
        toast.error('Purchase cancelled. You can try again anytime.');
      }
      // This cleans the URL so the message doesn't appear on every refresh
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [searchParams, fetchAllCookbookData]); 

const handlePurchase = async (recipeId: number | string, recipeName: string) => {
  if (!session) {
    toast.error("You must be logged in to make a purchase.");
    return;
  }
  setIsPurchasing(true);
  const toastId = toast.loading(`Proceeding to checkout for ${recipeName}...`);

  try {
    const { data, error } = await supabase.functions.invoke('create-recipe-checkout', {
      body: { recipe_id: recipeId },
    });

    if (error) throw error;

    // Redirect the user to the Stripe Checkout page
    if (data.url) {
      window.location.href = data.url;
    } else {
      throw new Error("Could not retrieve checkout session.");
    }

  } catch (error) {
    toast.error(error.message || "Could not start checkout.", { id: toastId });
    console.error("Purchase error:", error);
  } finally {
    // This might not be reached if redirect is successful, which is fine
    setIsPurchasing(false);
  }
};


async function getFontEmbedCss() {
  try {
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
        const errorBody = await res.json();
        console.error("API Error when rating meal:", errorBody);
        throw new Error(errorBody.message || `Server responded with status ${res.status}`);
      }

      fetchAllCookbookData();

    } catch (error) {
      setMealRatings(prev => ({ ...prev, [mealId]: currentRating }));
      toast.error('Could not save feedback.');
      console.error(error);
    }
};
  
  const handleFollowToggle = async (userIdToToggle: string) => {
    if (!userId || isFollowLoading) return;

    setIsFollowLoading(true);
    const wasFollowing = followingList.includes(userIdToToggle);

    setFollowingList(prev => wasFollowing ? prev.filter(id => id !== userIdToToggle) : [...prev, userIdToToggle]);

    const success = await toggleFollowUser(userIdToToggle, userId, wasFollowing);

    if (success) {
        await fetchAllCookbookData();
    } else {
        setFollowingList(prev => wasFollowing ? [...prev, userIdToToggle] : prev.filter(id => id !== userIdToToggle));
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
           <Suspense fallback={<div className="flex items-center justify-center h-full"><Loader size={32} className="animate-spin" /></div>}>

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
              purchasedRecipeIds={purchasedRecipeIds}
              onPurchase={handlePurchase}
              isPurchasing={isPurchasing}
              isCreator={isCreator} 
            />
          )}
          </Suspense>
        </main>
         <div className="fixed -left-[9999px] top-0">
        {mealToShare && <ShareableMealCard ref={shareCardRef} meal={mealToShare} />}
      </div>
      </div>

      <CookingModal
        meal={selectedMeal}
        onClose={handleCloseCookingModal}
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
      {/* FIX 2: Change the component tag to PascalCase */}
      <SharePreviewModal
          isOpen={isPreviewModalOpen}
          onClose={() => setIsPreviewModalOpen(false)}
          meal={mealToShare}
      />
    </div>
  );
}
