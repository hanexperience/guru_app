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

interface CookbookType {
  id: string;
  name: string;
  description: string;
  cover_image_url?: string;
  price: number;
  recipe_count: number;
  author: {
    id: string;
    nickname: string;
    avatar_url: string;
    isVerified?: boolean;
  };
}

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
  const [followingMeals, setFollowingMeals] = useState<Meal[]>([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [recommendedUsers, setRecommendedUsers] = useState([]);
  const [isFollowLoading, setIsFollowLoading] = useState(false); 
  const [followingList, setFollowingList] = useState<string[]>([]);
  const shareCardRef = useRef<HTMLDivElement>(null);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
    // NEW: State for the "Cookbook Detail" view
  const [activeView, setActiveView] = useState<'personal' | 'community' | 'following' | 'cookbookDetail'>('personal');
  const [selectedCookbook, setSelectedCookbook] = useState<CookbookType | null>(null);
  const [selectedCookbookRecipes, setSelectedCookbookRecipes] = useState<Meal[]>([]);
  const [isCookbookDetailLoading, setIsCookbookDetailLoading] = useState(false);
  const [communityCookbooks, setCommunityCookbooks] = useState<CookbookType[]>([]);
  const [userBigIntId, setUserBigIntId] = useState<number | null>(null); // ADD THIS NEW STATE

  // CHANGED: We now track purchased *cookbooks*
  const [purchasedCookbookIds, setPurchasedCookbookIds] = useState<string[]>([]);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  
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

const fetchAllCookbookData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    
    try {
      const { data: profileData } = await supabase.from('users').select('id').eq('user_id', userId).single();
      
      // --- ADD THIS LOG ---
      console.log("DEBUG #1 (Client Fetch): Got numerical Profile ID:", profileData?.id);

      if (profileData) {
        setUserBigIntId(profileData.id);
      }
      const [
        cookbookResult,
        // CHANGED: Call a new RPC to get community cookbooks
        communityCookbooksResult, 
        followingMealsResult,
        followingUsersResult,
        recommendedUsersResult,
        ratingsResult,
        // CHANGED: Fetch from a new `cookbook_purchases` table
        purchasesResult,
        creatorStatusResult
      ] = await Promise.allSettled([ 
        supabase.rpc('get_my_cookbook', { p_user_id: userId }),
        // ASSUMPTION: You will create a new RPC 'get_community_cookbooks'
        supabase.rpc('get_community_cookbooks'), 
        supabase.rpc('get_following_meals', { follower_id_param: userId }),
        supabase.rpc('get_following_list', { current_user_id: userId }),
        supabase.rpc('get_recommended_users', { current_user_id: userId }),
        supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId),
        // ASSUMPTION: You will have a new table 'cookbook_purchases'
        supabase.from('cookbook_purchases').select('cookbook_id').eq('user_id', userId),
        supabase.from('creators').select('id').eq('user_id', userId).eq('is_verified', true).single(),
      ]);

      if (cookbookResult.status === 'fulfilled' && !cookbookResult.value.error) {
        setCookbookMeals(cookbookResult.value.data || []);
      }
      // UPDATED: Set the community cookbooks state
      if (communityCookbooksResult.status === 'fulfilled' && !communityCookbooksResult.value.error) {
        setCommunityCookbooks(communityCookbooksResult.value.data || []);
      }
      if (followingMealsResult.status === 'fulfilled' && !followingMealsResult.value.error) {
        setFollowingMeals(followingMealsResult.value.data || []);
      }
      // ... (rest of the data handling is mostly the same)
      if (followingUsersResult.status === 'fulfilled' && !followingUsersResult.value.error) {
        const followingUsersData = followingUsersResult.value.data || [];
        setFollowingUsers(followingUsersData);
        setFollowingList(followingUsersData.map(user => user.id));
      }
      if (ratingsResult.status === 'fulfilled' && !ratingsResult.value.error) {
          const ratingsMap = ratingsResult.value.data.reduce((acc, rating) => {
              acc[rating.meal_id] = rating.rating;
              return acc;
          }, {});
          setMealRatings(ratingsMap);
      }
      // UPDATED: Set the purchased cookbook IDs
      if (purchasesResult.status === 'fulfilled' && !purchasesResult.value.error) {
          const ids = purchasesResult.value.data.map(p => String(p.cookbook_id));
          setPurchasedCookbookIds(ids);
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
    if (userId) {
      fetchAllCookbookData();
    }
  }, [userId, fetchAllCookbookData]);

  
  const handleSelectCookbook = async (cookbook: CookbookType) => {
    setSelectedCookbook(cookbook);
    setActiveView('cookbookDetail');
    setIsCookbookDetailLoading(true);

    // ASSUMPTION: You'll create an RPC to get recipes for a cookbook
    const { data, error } = await supabase.rpc('get_recipes_for_cookbook', {
      p_cookbook_id: cookbook.id
    });

    if (error) {
      toast.error(`Could not load recipes for ${cookbook.name}.`);
      setSelectedCookbookRecipes([]);
    } else {
      setSelectedCookbookRecipes(data || []);
    }
    setIsCookbookDetailLoading(false);
  };
  
  // --- NEW: Handler to go back to the main community view ---
  const handleBackToCommunity = () => {
      setActiveView('community');
      setSelectedCookbook(null);
      setSelectedCookbookRecipes([]);
  };

    const handleOpenCookingModal = (meal: Meal) => {
    setSelectedMeal(meal);
    setIsCookingModalOpen(true);
    };

    const handleCloseCookingModal = () => {
    setIsCookingModalOpen(false);
    setSelectedMeal(null);
    };
const handleAuthorClick = async (author) => {
    // Guard against clicks on meals with no author
    if (!author || !author.id) {
        toast.error("Author information is not available for this meal.");
        return;
    }

    // 1. Open the modal and set the initial, partial data so the user sees something immediately.
    setIsProfileModalOpen(true);
    setIsAuthorDetailsLoading(true);
    setSelectedUser(author);
    setAuthorMeals([]); // Clear out previous user's meals

    try {
        // 2. Fetch all the missing details in parallel.
        const [statsResult, mealsResult] = await Promise.all([
            supabase.rpc('get_user_profile_stats', { user_id_param: author.id }),
            supabase.rpc('get_meals_by_author', { author_id_param: author.id, limit_count: 4 })
        ]);

        if (statsResult.error) throw statsResult.error;
        if (mealsResult.error) throw mealsResult.error;

        // 3. THIS IS THE FIX: Create a new, complete object by merging the initial
        //    'author' data with the freshly fetched 'stats' data.
        const completeUser = {
            ...author,
            ...statsResult.data
        };
        
        // 4. Update the state once with the complete, final data.
        setSelectedUser(completeUser);
        setAuthorMeals(mealsResult.data || []);

    } catch (error) {
        toast.error("Could not load this user's profile.");
        // Close the modal on error to prevent showing an empty/broken state
        setIsProfileModalOpen(false);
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

  const handlePurchase = async (cookbookId: string, cookbookName: string) => {
    if (!session) {
      toast.error("You must be logged in to make a purchase.");
      return;
    }
    setIsPurchasing(true);
    const toastId = toast.loading(`Proceeding to checkout for ${cookbookName}...`);

    try {
      // ASSUMPTION: Your edge function is updated to handle 'cookbook_id'
      const { data, error } = await supabase.functions.invoke('create-cookbook-checkout', {
        body: { cookbook_id: cookbookId },
      });
      if (error) throw error;
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("Could not retrieve checkout session.");
      }
    } catch (error) {
      toast.error(error.message || "Could not start checkout.", { id: toastId });
    } finally {
      setIsPurchasing(false);
    }
  };

const handleMealImageUpdate = async (mealId: string, newImageUrl: string) => {
    // --- Step 1: OPTIMISTIC UI UPDATE ---
    // This provides the instant visual feedback for the open modal and the lists.

    // Update the meal inside the currently open modal
    setSelectedMeal(prevMeal => 
        prevMeal && prevMeal.id === mealId ? { ...prevMeal, image: newImageUrl } : prevMeal
    );

    // Update the meal in your main data lists
    const updateMealInList = (list: Meal[]) => 
        list.map(meal => 
            meal.id === mealId ? { ...meal, image: newImageUrl } : meal
        );

    setCookbookMeals(updateMealInList);
    setCommunityMeals(updateMealInList);
    setFollowingMeals(updateMealInList);

    // --- Step 2: SAVE TO DATABASE ---
    // We use the same secure update flow we built before.
    const toastId = toast.loading("Saving image...");
    try {
        // NOTE: This assumes you have an edge function for updating a meal's image.
        // We can reuse the one from the meal planner if it's generic enough,
        // or you might have a specific one for cookbook meals.
        const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/update-meal-image`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json', 
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({ mealId, newImageUrl }),
        });
        
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "Failed to save image.");
        }
        
        toast.success("Image saved!", { id: toastId });
        
    } catch (error) {
        toast.error(`Save failed: ${error.message}`, { id: toastId });
        // If the save fails, you might want to revert the optimistic update
        // by calling fetchAllCookbookData() here.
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
    // --- THIS IS THE FIX ---
    // Add this check at the very top of the function.
    if (!userIdToToggle) {
      console.error("Follow failed: No user ID was provided to the handler.");
      toast.error("Could not follow user: User ID is missing.");
      return; // Stop the function here if the ID is null or undefined
    }
    // --- END OF FIX ---

    if (!userId || isFollowLoading) return;

    setIsFollowLoading(true);
    const wasFollowing = followingList.includes(userIdToToggle);

    // This is the optimistic UI update
    setFollowingList(prev => wasFollowing ? prev.filter(id => id !== userIdToToggle) : [...prev, userIdToToggle]);

    const success = await toggleFollowUser(userIdToToggle, userId, wasFollowing);

    if (success) {
        // On success, refetch all data to confirm the change
        await fetchAllCookbookData();
    } else {
        // On failure, revert the optimistic UI update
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
              // --- PASSING UPDATED AND NEW PROPS ---
              myMeals={cookbookMeals}
              communityCookbooks={communityCookbooks} // Pass cookbooks
              followingMeals={followingMeals}
              followingUsers={followingUsers}
              session={session}
              // Pass view management state and handlers
              activeView={activeView}
              setActiveView={setActiveView}
              selectedCookbook={selectedCookbook}
              selectedCookbookRecipes={selectedCookbookRecipes}
              isCookbookDetailLoading={isCookbookDetailLoading}
              onSelectCookbook={handleSelectCookbook}
              onBackToCommunity={handleBackToCommunity}
              // Pass updated purchase logic state
              purchasedCookbookIds={purchasedCookbookIds}
              isPurchasing={isPurchasing}
              // Other props remain the same
              onOpenCookingModal={handleOpenCookingModal}
              mealRatings={mealRatings}
              followingList={followingList}
              onRateMeal={handleRateMeal}
              onFollowToggle={handleFollowToggle}
              isFollowLoading={isFollowLoading}
              onAuthorClick={handleAuthorClick}
              onShareMeal={handleOpenSharePreview}
              onPurchase={handlePurchase}
              isCreator={isCreator} 
              userBigIntId={userBigIntId}
              onAuthorClick={handleAuthorClick}
              onDataRefresh={fetchAllCookbookData} 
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
        onMealImageUpdate={handleMealImageUpdate}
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
