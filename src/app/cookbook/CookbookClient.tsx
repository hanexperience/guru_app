"use client";

import React, { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { Loader } from 'lucide-react';
import Cookbook from '../components/Cookbook';
import UserProfileModal from '../components/UserProfileModal';
import CookingModal from '../components/CookingModal';
import { useUserData } from "@/contexts/UserDataContext";
import { useSearchParams } from 'next/navigation';
import SharePreviewModal from '../components/sharePreviewModal';
import { toggleFollowUser } from '@/lib/userActions';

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
  const { theme } = useUserData();

  const [isLoading, setIsLoading] = useState(true);
  const [communityCookbooks, setCommunityCookbooks] = useState<CookbookType[]>([]);
  const [myCookbooks, setMyCookbooks] = useState<CookbookType[]>([]);
  const [followingMeals, setFollowingMeals] = useState<Meal[]>([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [isFollowLoading, setIsFollowLoading] = useState(false); 
  const [followingList, setFollowingList] = useState<string[]>([]);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [activeView, setActiveView] = useState<'personal' | 'community' | 'following' | 'cookbookDetail'>('personal');
  const [selectedCookbook, setSelectedCookbook] = useState<CookbookType | null>(null);
  const [myMeals, setMyMeals] = useState<Meal[]>([]);
  const [selectedCookbookRecipes, setSelectedCookbookRecipes] = useState<Meal[]>([]);
  const [isCookbookDetailLoading, setIsCookbookDetailLoading] = useState(false);
  const [userBigIntId, setUserBigIntId] = useState<number | null>(null);
  const [purchasedCookbookIds, setPurchasedCookbookIds] = useState<string[]>([]);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const searchParams = useSearchParams();
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [mealToShare, setMealToShare] = useState<Meal | null>(null);
  const [globalUserSearchTerm, setGlobalUserSearchTerm] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  // State for Profile Modal
  const [savedCookbooks, setSavedCookbooks] = useState<CookbookType[]>([]);
  const [savedCookbookIds, setSavedCookbookIds] = useState(new Set<string>());
  const [selectedUser, setSelectedUser] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [authorMeals, setAuthorMeals] = useState([]);
  const [authorCookbooks, setAuthorCookbooks] = useState([]);
  const [isAuthorDetailsLoading, setIsAuthorDetailsLoading] = useState(false);
  const [relationshipStatus, setRelationshipStatus] = useState<'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null>(null);
  
  // State for "Foodie Requests"
  const [pendingRequests, setPendingRequests] = useState([]);

  // State for Cooking Modal
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

const fetchAllCookbookData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const { data: profileData } = await supabase.from('users').select('id').eq('user_id', userId).single();
      const bigIntId = profileData?.id;
      if (bigIntId) { setUserBigIntId(bigIntId); }

      // This block is now clean and fetches everything correctly.
      const [
        myMealsResult,
        communityCookbooksResult,
        myCreatedCookbooksResult,
        foodieRecipesResult,
        myFoodiesResult,
        ratingsResult,
        purchasesResult,
        creatorStatusResult,
        pendingRequestsResult,
        savedCookbooksResult
      ] = await Promise.allSettled([
        supabase.rpc('get_my_cookbook', { p_user_id: userId }),
        supabase.rpc('get_community_cookbooks'),
        // This is the direct query for the cookbooks you created
        supabase.from('cookbooks').select('*, users (user_nickname, avatar_url, user_id)').eq('author_id', bigIntId),
        supabase.rpc('get_foodie_recipes'),
        supabase.rpc('get_my_foodies'),
        supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId),
        supabase.from('cookbook_purchases').select('cookbook_id').eq('user_id', bigIntId),
        supabase.from('creators').select('id').eq('user_id', userId).eq('is_verified', true).single(),
        supabase.rpc('get_pending_foodie_requests'),
        supabase.rpc('get_my_saved_cookbooks')
      ]);

      // This block now correctly handles all the results.
      if (myMealsResult.status === 'fulfilled' && !myMealsResult.value.error) setMyMeals(myMealsResult.value.data || []);
      if (communityCookbooksResult.status === 'fulfilled' && !communityCookbooksResult.value.error) setCommunityCookbooks(communityCookbooksResult.value.data || []);
      if (myCreatedCookbooksResult.status === 'fulfilled' && !myCreatedCookbooksResult.value.error) setMyCookbooks(myCreatedCookbooksResult.value.data || []);
      if (foodieRecipesResult.status === 'fulfilled' && !foodieRecipesResult.value.error) setFollowingMeals(foodieRecipesResult.value.data || []);
      if (myFoodiesResult.status === 'fulfilled' && !myFoodiesResult.value.error) {
        const foodiesData = myFoodiesResult.value.data || [];
        setFollowingUsers(foodiesData);
        setFollowingList(foodiesData.map(user => user.user_id));
      }
      if (ratingsResult.status === 'fulfilled' && !ratingsResult.value.error) {
        const ratingsMap = ratingsResult.value.data.reduce((acc, rating) => { acc[rating.meal_id] = rating.rating; return acc; }, {});
        setMealRatings(ratingsMap);
      }
      if (savedCookbooksResult.status === 'fulfilled' && !savedCookbooksResult.value.error) {
        const savedData = savedCookbooksResult.value.data || [];
        setSavedCookbooks(savedData);
        setSavedCookbookIds(new Set(savedData.map(cb => cb.id)));
      }
      if (purchasesResult.status === 'fulfilled' && !purchasesResult.value.error) {
        if (Array.isArray(purchasesResult.value.data)) {
          const ids = purchasesResult.value.data.map(p => String(p.cookbook_id));
          setPurchasedCookbookIds(ids);
        } else {
          setPurchasedCookbookIds([]);
        }
      }
      if (creatorStatusResult.status === 'fulfilled' && creatorStatusResult.value.data) setIsCreator(true);
      if (pendingRequestsResult.status === 'fulfilled' && !pendingRequestsResult.value.error) setPendingRequests(pendingRequestsResult.value.data || []);

    } catch (error) {
      toast.error("Could not load cookbook data.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
}, [userId]);

useEffect(() => {
    if (userId) { fetchAllCookbookData(); }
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
    if (!author || !author.user_id) {
      toast.error("Author information is not available.");
      return;
    }

    setIsAuthorDetailsLoading(true);
    setSelectedUser(author);
    setAuthorMeals([]);
    setAuthorCookbooks([]);
    setRelationshipStatus(null);

    try {
      // Fetch all data in parallel
      const [statsResult, mealsResult, cookbooksResult, relationshipResult] = await Promise.all([
        supabase.rpc('get_user_profile_stats', { user_id_param: author.user_id }), 
        supabase.rpc('get_meals_by_author', { author_id_param: author.user_id, limit_count: 2 }), // Fetches 2 meals to make space for cookbooks
        supabase.rpc('get_user_cookbooks', { p_user_id: author.user_id }),
        supabase.from('foodie_requests')
          .select('status, requester_id')
          .or(`and(requester_id.eq.${userId},recipient_id.eq.${author.user_id}),and(requester_id.eq.${author.user_id},recipient_id.eq.${userId})`)
          .single()
      ]);

      // THIS IS THE FIX: The variables now correctly match the order of the calls above.

      if (statsResult.error) throw statsResult.error;
      if (mealsResult.error) throw mealsResult.error;
      if (cookbooksResult.error) throw cookbooksResult.error;
      
      // Process relationship status
      if (relationshipResult.error || !relationshipResult.data) {
        setRelationshipStatus('not_friends');
      } else if (relationshipResult.data.status === 'accepted') {
        setRelationshipStatus('friends');
      } else if (relationshipResult.data.status === 'pending') {
        if (relationshipResult.data.requester_id === userId) {
          setRelationshipStatus('pending_them');
        } else {
          setRelationshipStatus('pending_me');
        }
      }

      // Combine and set all the final data
      const completeUser = { ...author, ...statsResult.data };
      setSelectedUser(completeUser);
      setAuthorMeals(mealsResult.data || []);
      setAuthorCookbooks(cookbooksResult.data || []);

      setIsProfileModalOpen(true);
    } catch (error) {
      console.error("Error loading profile:", error);
      toast.error("Could not load this user's profile.");
      setIsProfileModalOpen(false);
    } finally {
      setIsAuthorDetailsLoading(false);
    }
  };

    useEffect(() => {
        // This is a "debounce" to prevent searching on every keystroke
        const searchTimeout = setTimeout(async () => {
            if (globalUserSearchTerm.trim().length > 1) {
                setIsSearching(true);
                const { data, error } = await supabase.rpc('search_users', { p_search_term: globalUserSearchTerm });
                if (data) {
                    setUserSearchResults(data);
                }
                setIsSearching(false);
            } else {
                setUserSearchResults([]);
            }
        }, 300); // Wait 300ms after user stops typing

        return () => clearTimeout(searchTimeout);
    }, [globalUserSearchTerm]);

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
      const { data, error } = await supabase.functions.invoke('create-cookbook', {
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

const handleSaveCookbook = async (cookbook: CookbookType) => {
    const { error } = await supabase.from('saved_cookbooks').insert({
      user_id: userId,
      cookbook_id: cookbook.id
    });

    if (error) {
      // The error is likely 'duplicate key', so we just refresh to sync the state
      toast.error("Could not save cookbook. Please try again.");
      console.error(error.message);
    }
    
    // Re-fetch all data to get the latest state from the database
    await fetchAllCookbookData();
};

// REPLACE your existing handleUnsaveCookbook function with this one
const handleUnsaveCookbook = async (cookbookId: string) => {
    const { error } = await supabase.from('saved_cookbooks')
      .delete()
      .eq('user_id', userId)
      .eq('cookbook_id', cookbookId);

    if (error) {
      toast.error("Failed to unsave cookbook.");
      console.error(error.message);
    }

    // Re-fetch all data to get the latest state from the database
    await fetchAllCookbookData();
};

const handleRelationshipAction = async (action: 'request' | 'accept' | 'reject' | 'remove', otherUser: any) => {
    if (!otherUser) return;
    
    setIsFollowLoading(true);
    let success = false;
    
    if (action === 'request') {
      const { error } = await supabase.from('foodie_requests').insert({ requester_id: userId, recipient_id: otherUser.user_id });
      if (!error) { setRelationshipStatus('pending_them'); toast.success('Request sent!'); success = true; }
    } 
    else if (action === 'accept') {
      const { error } = await supabase.from('foodie_requests').update({ status: 'accepted' }).eq('id', otherUser.request_id);
      if (!error) { toast.success('Request accepted!'); success = true; }
    }
    else if (action === 'reject' || action === 'remove') { // 'remove' and 'reject' both just delete the row
        const requestId = otherUser.request_id || (await supabase.from('foodie_requests').select('id').or(`and(requester_id.eq.${userId},recipient_id.eq.${otherUser.user_id}),and(requester_id.eq.${otherUser.user_id},recipient_id.eq.${userId})`).single()).data?.id;
        if (requestId) {
            const { error } = await supabase.from('foodie_requests').delete().eq('id', requestId);
            if (!error) { 
                toast.success(action === 'reject' ? 'Request declined.' : 'Foodie removed.'); 
                setRelationshipStatus('not_friends');
                success = true;
            }
        }
    }

    if (success) {
        fetchAllCookbookData(); // Refresh all data to update lists
    }
    setIsFollowLoading(false);
};
  
  if (sessionLoading || !userId) {
    return <div className="flex items-center justify-center h-screen"><Loader size={48} className="animate-spin text-emerald-500" /></div>;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto pt-8">
        <Suspense fallback={<div className="flex items-center justify-center h-full"><Loader size={32} className="animate-spin" /></div>}>
          {isLoading ? (
            <div className="flex items-center justify-center h-full"><Loader size={32} className="animate-spin" /></div>
          ) : (
              <Cookbook
                myMeals={myMeals}
                myCookbooks={myCookbooks}
                communityCookbooks={communityCookbooks}
                followingMeals={followingMeals}
                followingUsers={followingUsers}
                pendingRequests={pendingRequests} // Pass requests
                session={session}
                activeView={activeView}
                setActiveView={setActiveView}
                selectedCookbook={selectedCookbook}
                selectedCookbookRecipes={selectedCookbookRecipes}
                isCookbookDetailLoading={isCookbookDetailLoading}
                onSelectCookbook={handleSelectCookbook}
                onBackToCommunity={handleBackToCommunity}
                purchasedCookbookIds={purchasedCookbookIds}
                onPurchase={handlePurchase}
                isPurchasing={isPurchasing}
                onOpenCookingModal={ (meal) => { setSelectedMeal(meal); setIsCookingModalOpen(true); } }
                mealRatings={mealRatings}
                followingList={followingList}
                onRateMeal={handleRateMeal}
                onFollowToggle={handleFollowToggle}
                isFollowLoading={isFollowLoading}
                onAuthorClick={handleAuthorClick}
                onShareMeal={() => {}} // Placeholder
                onDataRefresh={fetchAllCookbookData} 
                isCreator={isCreator} 
                userBigIntId={userBigIntId}
                onRelationshipAction={handleRelationshipAction}
                globalUserSearchTerm={globalUserSearchTerm}
                setGlobalUserSearchTerm={setGlobalUserSearchTerm}
                userSearchResults={userSearchResults}
                isSearching={isSearching}
                savedCookbooks={savedCookbooks}
                savedCookbookIds={savedCookbookIds}
                onSaveCookbook={handleSaveCookbook}
                onUnsaveCookbook={handleUnsaveCookbook}
            />
          )}
        </Suspense>
      </main>
      
      <CookingModal
        meal={selectedMeal}
        // THIS IS THE FIX: The 'isOpen' prop should be explicitly controlled
        isOpen={isCookingModalOpen}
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
        authorCookbooks={authorCookbooks}
        onGoToAuthorPage={() => setIsProfileModalOpen(false)}
        relationshipStatus={relationshipStatus}
        onRelationshipAction={(action) => handleRelationshipAction(action, selectedUser)}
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
