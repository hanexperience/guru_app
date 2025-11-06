"use client";

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import Cookbook from '../components/Cookbook';
import UserProfileModal from '../components/UserProfileModal';
import CookingModal from '../components/CookingModal';
import SharePreviewModal from '../components/SharePreviewModal';
import { useUserData } from "@/contexts/UserDataContext";
import CustomLoader from '../components/CustomLoader';
import { Session } from '@supabase/supabase-js'; 
import { useRouter, usePathname } from "next/navigation"; 
import moment from "moment";
import GuidedTour, { type TourStep } from "../components/GuidedTour";
// ✅ DEFINE YOUR TOUR STEPS
const cookbookTourSteps: TourStep[] = [
  { emoji: "👋", title: "Share!", description: "This is your central hub for all recipes, personal and social." },
  { emoji: "📖", title: "My Cookbook", description: "This is your personal space. All your saved recipes and custom cookbooks live here.", targetId: "tour-target-personal" },
  { emoji: "🌍", title: "Community", description: "Explore cookbooks published by other creators and users in the community.", targetId: "tour-target-community" },
  { emoji: "❤️", title: "Following (Foodies)", description: "Follow friends, family, and creators to see their recipes and share your own.", targetId: "tour-target-following" },
  { emoji: "➕", title: "Manage Cookbooks", description: "Click here to create a new cookbook or manage the ones you've already made.", targetId: "tour-target-create-cookbook" },
  { emoji: "🎉", title: "Start Exploring!", description: "Enjoy exploring! We'll be adding more features and inviting your favorite creators soon." }
];

// Interfaces
interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; author: { id: string; user_id: string; nickname: string; avatar_url: string; isVerified?: boolean; }; }
interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: { id: string; user_nickname: string; avatar_url: string; }; }

export default function CookbookPage() {
  const { session, userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { theme } = useUserData();
  const router = useRouter();
  // State Management
  const [isLoading, setIsLoading] = useState(true);
  const [myMeals, setMyMeals] = useState<Meal[]>([]);
  const [myCookbooks, setMyCookbooks] = useState<CookbookType[]>([]);
  const [communityCookbooks, setCommunityCookbooks] = useState<CookbookType[]>([]);
  const [savedCookbooks, setSavedCookbooks] = useState<CookbookType[]>([]);
  const [savedCookbookIds, setSavedCookbookIds] = useState(new Set<string>());
  const [followingMeals, setFollowingMeals] = useState<Meal[]>([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [followingList, setFollowingList] = useState<string[]>([]);
  const [mealRatings, setMealRatings] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [activeView, setActiveView] = useState<'personal' | 'community' | 'following' | 'author' | 'cookbookDetail'>('personal');
  const [selectedCookbook, setSelectedCookbook] = useState<CookbookType | null>(null);
  const [selectedCookbookRecipes, setSelectedCookbookRecipes] = useState<Meal[]>([]);
  const [isCookbookDetailLoading, setIsCookbookDetailLoading] = useState(false);
  const [userBigIntId, setUserBigIntId] = useState<number | null>(null);
  const [purchasedCookbookIds, setPurchasedCookbookIds] = useState<string[]>([]);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [mealToShare, setMealToShare] = useState<Meal | null>(null);
  const [showCookbookTour, setShowCookbookTour] = useState(false);
  const [hasSeenTour, setHasSeenTour] = useState(false);

  // State for Profile Modal & Author Page
  const [selectedUser, setSelectedUser] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [authorMeals, setAuthorMeals] = useState([]);
  const [authorCookbooks, setAuthorCookbooks] = useState([]);
  const [isAuthorDetailsLoading, setIsAuthorDetailsLoading] = useState(false);
  const [relationshipStatus, setRelationshipStatus] = useState<'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null>(null);
  const [authorPageMeals, setAuthorPageMeals] = useState([]);
  const [previousView, setPreviousView] = useState<'personal' | 'community' | 'following'>('community');
  const [viewingAuthor, setViewingAuthor] = useState(null);

  // State for Global Search
  const [globalUserSearchTerm, setGlobalUserSearchTerm] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // State for Cooking Modal
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

  const { subscriptionStatus, trialEndsAt, onboardingComplete } = useUserData();

  // ✅ --- CALCULATE SUBSCRIPTION STATUS ---
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;
    const {
      isLoading: isUserDataLoading,
    } = useUserData();

  const fetchAllCookbookData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    let seenTour = false;
    try {
      const { data: profileData } = await supabase.from('users').select('id, has_seen_cookbook_tour').eq('user_id', userId).single();      const bigIntId = profileData?.id;
      seenTour = profileData?.has_seen_cookbook_tour || false; 
      setHasSeenTour(seenTour); 

      if (bigIntId) { setUserBigIntId(bigIntId); }

      const [
        myMealsResult, communityCookbooksResult, myCreatedCookbooksResult, foodieRecipesResult, myFoodiesResult,
        ratingsResult, purchasesResult, creatorStatusResult, pendingRequestsResult, savedCookbooksResult
      ] = await Promise.allSettled([
        supabase.rpc('get_my_cookbook', { p_user_id: userId }),
        supabase.rpc('get_community_cookbooks'),
        supabase.from('cookbooks').select('*, users!inner(user_nickname, avatar_url, user_id)').eq('author_id', bigIntId),
        supabase.rpc('get_foodie_recipes'),
        supabase.rpc('get_my_foodies'),
        supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId),
        supabase.from('cookbook_purchases').select('cookbook_id').eq('user_id', bigIntId),
        supabase.from('creators').select('id').eq('user_id', userId).eq('is_verified', true).single(),
        supabase.rpc('get_pending_foodie_requests'),
        supabase.rpc('get_my_saved_cookbooks')
      ]);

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
    } finally {
      setIsLoading(false);
      if (!seenTour) { // ✅ Use the local variable to show tour
          setShowCookbookTour(true);
      }
    }
  }, [userId]);

  useEffect(() => {
    if (userId) { fetchAllCookbookData(); }
  }, [userId, fetchAllCookbookData]);

useEffect(() => {
  // Assume you have `isUserDataLoading` and `userId` from your hooks
  if (sessionLoading || isUserDataLoading) { // Also check isUserDataLoading
    return; // Wait for data
  }

  // --- ADD THIS BLOCK ---
  if (!userId) {
    router.replace('/auth/login');
    return;
  }
  // --- END FIX ---

  if (!onboardingComplete) {
    router.replace('/grocery-onboarding'); 
    return;
  }
  
  if (onboardingComplete && !isSubscriptionActive) {
    toast.error("Your subscription is inactive.", { id: "sub-toast" });
    router.replace('/dashboard');
  }
}, [
  sessionLoading, 
  isUserDataLoading, // Add this
  userId, // Add this
  onboardingComplete, 
  isSubscriptionActive, 
  router
]);

  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (globalUserSearchTerm.trim().length > 1) {
        setIsSearching(true);
        const { data } = await supabase.rpc('search_users', { p_search_term: globalUserSearchTerm });
        setUserSearchResults(data || []);
        setIsSearching(false);
      } else {
        setUserSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(searchTimeout);
  }, [globalUserSearchTerm]);

const handleTourComplete = useCallback(async () => {
    setShowCookbookTour(false);
    setHasSeenTour(true);
    if (userId) {
      try {
        await supabase.from('users').update({ has_seen_cookbook_tour: true }).eq('user_id', userId);
      } catch (error) {
        console.error('Failed to save cookbook tour completion:', error);
      }
    }
  }, [userId]);

  const handleSelectCookbook = async (cookbook: CookbookType) => {
    setSelectedCookbook(cookbook);
    setActiveView('cookbookDetail');
    setIsCookbookDetailLoading(true);
    const { data, error } = await supabase.rpc('get_recipes_for_cookbook', { p_cookbook_id: cookbook.id });
    if (error) {
      toast.error(`Could not load recipes for ${cookbook.name}.`);
      setSelectedCookbookRecipes([]);
    } else {
      setSelectedCookbookRecipes(data || []);
    }
    setIsCookbookDetailLoading(false);
  };
  
  const handleBackToCommunity = () => {
      setActiveView('community');
      setSelectedCookbook(null);
      setSelectedCookbookRecipes([]);
  };

  const handlePurchase = async (cookbookId: string, cookbookName: string) => {
    if (!session) return toast.error("You must be logged in to make a purchase.");
    setIsPurchasing(true);
    const toastId = toast.loading(`Proceeding to checkout...`);
    try {
      const { data, error } = await supabase.functions.invoke('create-cookbook', { body: { cookbook_id: cookbookId } });
      if (error) throw error;
      if (data.url) { window.location.href = data.url; } 
      else { throw new Error("Could not retrieve checkout session."); }
    } catch (error) {
      toast.error(error.message || "Could not start checkout.", { id: toastId });
    } finally {
      setIsPurchasing(false);
    }
  };
  
const handleRateMeal = async (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => {
    if (!userId) {
        toast.error("You must be logged in to rate meals.");
        return;
    }

    const oldRating = mealRatings[mealId];
    
    // 1. Optimistic UI Update: Update the state immediately
    setMealRatings(prevRatings => {
        const newRatings = { ...prevRatings };
        if (newRating) {
            newRatings[mealId] = newRating;
        } else {
            delete newRatings[mealId]; // Remove the rating if newRating is null
        }
        return newRatings;
    });

    try {
        if (newRating) {
            // 2a. Upsert (insert or update) the rating in Supabase
            const { error } = await supabase
                .from('user_meal_feedback')
                .upsert(
                    { meal_id: mealId, user_id: userId, rating: newRating },
                    { onConflict: 'user_id, meal_id' } // This is the key for upsert
                );
            if (error) throw error;
        
        } else {
            // 2b. Delete the rating if the user un-clicked it
            const { error } = await supabase
                .from('user_meal_feedback')
                .delete()
                .eq('user_id', userId)
                .eq('meal_id', mealId);
            if (error) throw error;
        }
    } catch (error: any) {
        // 3. Rollback on error: Revert the UI if the database call fails
        toast.error(`Could not save your rating: ${error.message}`);
        setMealRatings(prevRatings => {
            const newRatings = { ...prevRatings };
            if (oldRating) {
                newRatings[mealId] = oldRating; // Revert to old rating
            } else {
                delete newRatings[mealId]; // Remove if it was a new entry
            }
            return newRatings;
        });
    }
  };
  const handleSaveCookbook = async (cookbook: CookbookType) => {
    const { error } = await supabase.from('saved_cookbooks').insert({ user_id: userId, cookbook_id: cookbook.id });
    if (error) { toast.error("Could not save cookbook."); }
    await fetchAllCookbookData();
  };

  const handleUnsaveCookbook = async (cookbookId: string) => {
    const { error } = await supabase.from('saved_cookbooks').delete().eq('user_id', userId).eq('cookbook_id', cookbookId);
    if (error) { toast.error("Failed to unsave cookbook."); }
    await fetchAllCookbookData();
  };

const handleDeleteRecipe = async (mealId: string, mealName: string) => {
  if (confirm(`Are you sure you want to permanently delete "${mealName}"? This cannot be undone.`)) {
    const toastId = toast.loading(`Deleting ${mealName}...`);

    // We now call the Edge Function instead
    const { error } = await supabase.functions.invoke('delete-recipe', {
      body: { meal_id: mealId },
    });

    if (error) {
      toast.error(`Failed to delete: ${error.message}`, { id: toastId });
    } else {
      toast.success(`"${mealName}" was deleted permanently.`, { id: toastId });
      // The optimistic UI update remains the same
      setMyMeals(prevMeals => prevMeals.filter(meal => meal.id !== mealId));
    }
  }
};

const handleCookbookMealImageUpdate = async (mealId: string, newImageUrl: string, session: Session | null) => { // <--- ADD session HERE
    if (!session || !session.access_token) {
        toast.error("User not authenticated. Please log in again.");
        return;
    }
    
    const toastId = toast.loading("Saving image to recipe...");

    try {
        // ... (rest of the logic remains the same)
        const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/update-meal-image`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // Use the passed-in session argument
                'Authorization': `Bearer ${session.access_token}` 
            },
            body: JSON.stringify({ mealId, newImageUrl }),
        });

      const result = await response.json();
      if (!response.ok) {
          throw new Error(result.error || "Failed to save image.");
      }

      // 2. Optimistic UI update for the Cookbook view (My Saved Recipes)
      setMyMeals(prevMeals => prevMeals.map(meal => 
        meal.id === mealId ? { ...meal, image: newImageUrl } : meal
      ));
      
      // 3. Update the currently selected meal in the modal
      setSelectedMeal(prevMeal => {
          if (prevMeal && prevMeal.id === mealId) {
              return { ...prevMeal, image: newImageUrl };
          }
          return prevMeal;
      });

      toast.success("Image saved!", { id: toastId });

  } catch (error: any) {
      console.error('Save failed:', error);
      toast.error(`Save failed: ${error.message}`, { id: toastId });
  }
};
  const handleRelationshipAction = async (action: 'request' | 'accept' | 'reject' | 'remove', otherUser: any) => {
    if (!otherUser) return;
    setIsFollowLoading(true);
    let success = false;
    try {
        if (action === 'request') {
            const { error } = await supabase.from('foodie_requests').insert({ requester_id: userId, recipient_id: otherUser.user_id });
            if (error) throw error;
            setRelationshipStatus('pending_them');
            toast.success('Request sent!');
            success = true;
        } else if (action === 'accept') {
            const { error } = await supabase.from('foodie_requests').update({ status: 'accepted' }).eq('id', otherUser.request_id);
            if (error) throw error;
            toast.success('Request accepted!');
            success = true;
        } else if (action === 'reject' || action === 'remove') {
            const requestId = otherUser.request_id || (await supabase.from('foodie_requests').select('id').or(`and(requester_id.eq.${userId},recipient_id.eq.${otherUser.user_id}),and(requester_id.eq.${otherUser.user_id},recipient_id.eq.${userId})`).single()).data?.id;
            if (requestId) {
                const { error } = await supabase.from('foodie_requests').delete().eq('id', requestId);
                if (error) throw error;
                toast.success(action === 'reject' ? 'Request declined.' : 'Foodie removed.');
                setRelationshipStatus('not_friends');
                success = true;
            }
        }
    } catch (error) {
        toast.error(error.message);
    }
    if (success) { fetchAllCookbookData(); }
    setIsFollowLoading(false);
  };
  
  const handleAuthorClick = async (author) => {
    if (!author || !author.user_id) return;
    setIsAuthorDetailsLoading(true);
    setSelectedUser(author);
    setAuthorMeals([]);
    setAuthorCookbooks([]);
    setRelationshipStatus(null);
    try {
      const [statsResult, mealsResult, cookbooksResult, relationshipResult] = await Promise.all([
        supabase.rpc('get_user_profile_stats', { user_id_param: author.user_id }),
        supabase.rpc('get_meals_by_author', { author_id_param: author.user_id, limit_count: 2 }),
        supabase.rpc('get_user_cookbooks', { p_user_id: author.user_id }),
        supabase.from('foodie_requests').select('status, requester_id').or(`and(requester_id.eq.${userId},recipient_id.eq.${author.user_id}),and(requester_id.eq.${author.user_id},recipient_id.eq.${userId})`).single(),
      ]);
      if (statsResult.error) throw statsResult.error;
      if (mealsResult.error) throw mealsResult.error;
      if (cookbooksResult.error) throw cookbooksResult.error;
      if (relationshipResult.error || !relationshipResult.data) setRelationshipStatus('not_friends');
      else if (relationshipResult.data.status === 'accepted') setRelationshipStatus('friends');
      else if (relationshipResult.data.status === 'pending') relationshipResult.data.requester_id === userId ? setRelationshipStatus('pending_them') : setRelationshipStatus('pending_me');
      const completeUser = { ...author, ...statsResult.data };
      setSelectedUser(completeUser);
      setAuthorMeals(mealsResult.data || []);
      setAuthorCookbooks(cookbooksResult.data || []);
      setIsProfileModalOpen(true);
    } catch (error) {
      toast.error("Could not load this user's profile.");
    } finally {
      setIsAuthorDetailsLoading(false);
    }
  };

  const handleViewAuthorPage = async (author) => {
    setIsProfileModalOpen(false);
    setPreviousView(activeView);
    setViewingAuthor(author);
    setIsLoading(true);
    const { data } = await supabase.rpc('get_meals_by_author', { author_id_param: author.user_id });
    setAuthorPageMeals(data || []);
    setActiveView('author');
    setIsLoading(false);
  };

  const handleBackToPreviousView = () => {
    setViewingAuthor(null);
    setAuthorPageMeals([]);
    setActiveView(previousView);
  };

  const handleOpenCookingModal = (meal: Meal) => { setSelectedMeal(meal); setIsCookingModalOpen(true); };
  const handleCloseCookingModal = () => { setIsCookingModalOpen(false); setSelectedMeal(null); };
const handleOpenShareModal = (meal: Meal) => {
    setMealToShare(meal);
    setIsShareModalOpen(true);
  };

if (sessionLoading || !userId || !onboardingComplete || !isSubscriptionActive) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900" : "bg-gray-50"} min-h-screen`}>
      <GuidedTour
        steps={cookbookTourSteps}
        isOpen={showCookbookTour}
        onClose={handleTourComplete}
        onComplete={handleTourComplete}
      />
<main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto pt-8">
        <Suspense fallback={<div className="flex items-center justify-center h-full"><CustomLoader className="mr-3" size={48} speed="fast" /></div>}>
          {isLoading ? (
            <div className="flex items-center justify-center h-full"><CustomLoader className="mr-3" size={48} speed="fast" /></div>
          ) : (
              // ✅ ADDED CHECK: Don't render UI if tour is active

              <Cookbook
                myMeals={myMeals}
                myCookbooks={myCookbooks}
                communityCookbooks={communityCookbooks}
                followingMeals={followingMeals}
                followingUsers={followingUsers}
                pendingRequests={pendingRequests}
                session={session}
                activeView={activeView}
                setActiveView={setActiveView}
                selectedCookbook={selectedCookbook}
                selectedCookbookRecipes={selectedCookbookRecipes}
                isCookbookDetailLoading={isCookbookDetailLoading}
                onSelectCookbook={handleSelectCookbook}
                onBackToCommunity={handleBackToCommunity}
                onShareMeal={handleOpenShareModal}
                purchasedCookbookIds={purchasedCookbookIds}
                onPurchase={handlePurchase}
                isPurchasing={isPurchasing}
                onOpenCookingModal={handleOpenCookingModal}
                mealRatings={mealRatings}
                followingList={followingList}
                onRateMeal={handleRateMeal}
                isFollowLoading={isFollowLoading}
                onAuthorClick={handleAuthorClick}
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
                authorPageMeals={authorPageMeals}
                viewingAuthor={viewingAuthor}
                handleBackToPreviousView={handleBackToPreviousView}
                onDeleteRecipe={handleDeleteRecipe}
            />
          )}
        </Suspense>
      </main>
      
      <CookingModal isOpen={isCookingModalOpen} meal={selectedMeal} onClose={handleCloseCookingModal} session={session}   onMealImageUpdate={(mealId, newImageUrl) => handleCookbookMealImageUpdate(mealId, newImageUrl, session)} 
 />
      <SharePreviewModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        meal={mealToShare}
      />
      <UserProfileModal isOpen={isProfileModalOpen} author={selectedUser} onClose={() => setIsProfileModalOpen(false)} currentUserId={userId}
        recentMeals={authorMeals} authorCookbooks={authorCookbooks} onGoToAuthorPage={() => handleViewAuthorPage(selectedUser)}
        relationshipStatus={relationshipStatus} onRelationshipAction={(action) => handleRelationshipAction(action, selectedUser)}
        isFollowLoading={isAuthorDetailsLoading || isFollowLoading} />
    </div>
  );
}