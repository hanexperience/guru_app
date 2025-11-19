"use client";

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import Cookbook from '../components/Cookbook';
import UserProfileModal from '../components/UserProfileModal';
import CookingModal from '../components/CookingModal';
import CookbookPaymentModal from '@/app/components/CookbookPaymentModal';
import SharePreviewModal from '../components/sharePreviewModal';
import { useUserData } from "@/contexts/UserDataContext";
import CustomLoader from '../components/CustomLoader';
import { Session } from '@supabase/supabase-js'; 
import { useRouter, usePathname } from "next/navigation"; 
import moment from "moment";
import GuidedTour, { type TourStep } from "../components/GuidedTour";
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);
// Tour steps
const cookbookTourSteps: TourStep[] = [
  { emoji: "👋", title: "Share!", description: "This is your central hub for all recipes, personal and social." },
  { emoji: "📖", title: "My Cookbook", description: "This is your personal space. All your saved recipes and custom cookbooks live here.", targetId: "tour-target-personal" },
  { emoji: "🌍", title: "Community", description: "Explore cookbooks published by other creators and users in the community.", targetId: "tour-target-community" },
  { emoji: "❤️", title: "Following (Foodies)", description: "Follow friends, family, and creators to see their recipes and share your own.", targetId: "tour-target-following" },
  { emoji: "➕", title: "Manage Cookbooks", description: "Click here to create a new cookbook or manage the ones you've already made.", targetId: "tour-target-create-cookbook" },
  { emoji: "🎉", title: "Start Exploring!", description: "Enjoy exploring! We'll be adding more features and inviting your favorite creators soon." }
];

// Interfaces
interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; author: { id: string; user_id: string; nickname: string; avatar_url: string; isVerified?: boolean; };  }
interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: { id: string; user_nickname: string; avatar_url: string; }; is_public?: boolean; }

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
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [paymentClientSecret, setPaymentClientSecret] = useState<string | null>(null);
  const [cookbookToBuy, setCookbookToBuy] = useState<any | null>(null);

  // --- SESSIONSTORAGE STATE FOR NAVIGATION ---
  const [activeView, setActiveView] = useState(() => {
    if (typeof window !== 'undefined') {
        return (sessionStorage.getItem('cookbookView') as any) || 'personal';
    }
    return 'personal';
  });
  
  const [previousView, setPreviousView] = useState(() => {
    if (typeof window !== 'undefined') {
        return (sessionStorage.getItem('cookbookPrevView') as any) || 'community';
    }
    return 'community';
  });

  // State wrappers to save to sessionStorage
  const handleSetView = (view: 'personal' | 'community' | 'following' | 'author' | 'cookbookDetail') => {
      setActiveView(view);
      sessionStorage.setItem('cookbookView', view);
  };

  const handleSetPreviousView = (view: 'personal' | 'community' | 'following') => {
      setPreviousView(view);
      sessionStorage.setItem('cookbookPrevView', view);
  };
  // --- END SESSIONSTORAGE STATE ---

  const [selectedCookbook, setSelectedCookbook] = useState<CookbookType | null>(null);
  const [selectedCookbookRecipes, setSelectedCookbookRecipes] = useState<Meal[]>([]);
  const [isCookbookDetailLoading, setIsCookbookDetailLoading] = useState(false);
  const [userBigIntId, setUserBigIntId] = useState<number | null>(null);
  const [purchasedCookbookIds, setPurchasedCookbookIds] = useState<string[]>([]);
  const [isCreator, setIsCreator] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [mealToShare, setMealToShare] = useState<Meal | null>(null);
  const [showCookbookTour, setShowCookbookTour] = useState(false);
  const [hasSeenTour, setHasSeenTour] = useState(false);
  
  // --- NEW STATE FOR FEATURED CREATORS ---
  const [featuredCreators, setFeaturedCreators] = useState([]);

  // State for Profile Modal & Author Page
  const [selectedUser, setSelectedUser] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [authorMeals, setAuthorMeals] = useState([]);
  const [authorCookbooks, setAuthorCookbooks] = useState([]);
  const [isAuthorDetailsLoading, setIsAuthorDetailsLoading] = useState(false);
  const [relationshipStatus, setRelationshipStatus] = useState<'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null>(null);
  const [authorPageMeals, setAuthorPageMeals] = useState([]);
  const [viewingAuthor, setViewingAuthor] = useState(null);

  // State for Global Search
  const [globalUserSearchTerm, setGlobalUserSearchTerm] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // State for Cooking Modal
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

  const { subscriptionStatus, trialEndsAt, onboardingComplete, isLoading: isUserDataLoading } = useUserData();

  // Subscription Status
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;

const fetchAllCookbookData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    let seenTour = false;
    try {
      const { data: profileData } = await supabase.from('users').select('id, has_seen_cookbook_tour').eq('user_id', userId).single();
      const bigIntId = profileData?.id;
      seenTour = profileData?.has_seen_cookbook_tour || false; 
      setHasSeenTour(seenTour); 

      if (bigIntId) { setUserBigIntId(bigIntId); }

      // --- 1. RUN ALL THE OTHER PROMISES ---
      // Note: The featuredCreators query is REMOVED from this list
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
        supabase.from('cookbook_purchases').select('cookbook_id').eq('user_id', userId),
        supabase.from('creators').select('id').eq('user_id', userId).eq('is_verified', true).single(),
        supabase.rpc('get_pending_foodie_requests'),
        supabase.rpc('get_my_saved_cookbooks'),
      ]);

      // --- 2. SET ALL STATE FOR OTHER PROMISES ---
      if (myMealsResult.status === 'fulfilled' && !myMealsResult.value.error) setMyMeals(myMealsResult.value.data || []);
      if (communityCookbooksResult.status === 'fulfilled' && !communityCookbooksResult.value.error) setCommunityCookbooks(communityCookbooksResult.value.data || []);
      if (myCreatedCookbooksResult.status === 'fulfilled' && !myCreatedCookbooksResult.value.error) setMyCookbooks(myCreatedCookbooksResult.value.data || []);
      if (foodieRecipesResult.status === 'fulfilled' && !foodieRecipesResult.value.error) {
        const publicFoodieRecipes = (foodieRecipesResult.value.data || []).filter(
          (m: Meal) => m.is_public !== false // Default to public
        );
        setFollowingMeals(publicFoodieRecipes);
      }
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
      

      // --- 3. FETCH FEATURED CREATORS IN A SEPARATE, ROBUST WAY ---
      // First, get the featured creators
      const { data: creatorsData, error: creatorsError } = await supabase
        .from('creators')
        .select('user_id, bio')
        .is('is_featured', true)
        .limit(10);

      if (creatorsError) {
        // This will be caught by the main catch block
        throw new Error(`Failed to fetch creators: ${creatorsError.message}`);
      }

      if (creatorsData && creatorsData.length > 0) {
        // Get the user_ids from the creators
        const userIds = creatorsData.map(c => c.user_id);

        // Now, get the user details for those creators
        const { data: usersData, error: usersError } = await supabase
          .from('users')
          .select('user_id, user_nickname, avatar_url, is_verified')
          .in('user_id', userIds);

        if (usersError) {
          throw new Error(`Failed to fetch users for creators: ${usersError.message}`);
        }

        // --- 4. MERGE THE DATA AND SET THE STATE ---
        // Create a map of user_id -> user_details for easy lookup
        const usersMap = new Map(usersData.map(u => [u.user_id, u]));

        // Merge the creator data with the user data
        const finalCreators = creatorsData.map(creator => ({
          ...(usersMap.get(creator.user_id) || {}), // Get user details
          id: creator.user_id,                      // Ensure 'id' is set to user_id
          bio: creator.bio,                         // Get bio from creators table
        }));

        setFeaturedCreators(finalCreators);
      } else {
        // No featured creators found, set to empty
        setFeaturedCreators([]);
      }

    } catch (error: any) {
      console.error("Error in fetchAllCookbookData:", error);
      toast.error(error.message || "Could not load cookbook data.");
    } finally {
      setIsLoading(false);
      if (!seenTour) {
          setShowCookbookTour(true);
      }
    }
  }, [userId]);

  // --- USE EFFECT HOOKS ---
  useEffect(() => {
    if (userId) { fetchAllCookbookData(); }
  }, [userId, fetchAllCookbookData]);

  useEffect(() => {
    if (sessionLoading || isUserDataLoading) {
      return;
    }
    if (!userId) {
      router.replace('/auth/login');
      return;
    }
    if (!onboardingComplete) {
      router.replace('/grocery-onboarding'); 
      return;
    }
    if (onboardingComplete && !isSubscriptionActive) {
      toast.error("Your subscription is inactive.", { id: "sub-toast" });
      router.replace('/dashboard');
    }
  }, [sessionLoading, isUserDataLoading, userId, onboardingComplete, isSubscriptionActive, router]);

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

  // --- HANDLER FUNCTIONS ---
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
    handleSetPreviousView(activeView as any); // Use wrapper
    setSelectedCookbook(cookbook);
    handleSetView('cookbookDetail'); // Use wrapper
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
      handleSetView(previousView); // Use wrapper (and go to previous)
      setSelectedCookbook(null);
      setSelectedCookbookRecipes([]);
  };


  
const handlePurchase = async (cookbookId: string, cookbookName: string) => {
    setIsPurchasing(true); // This will show the loader on the "Unlock" button
    setCookbookToBuy({ id: cookbookId, name: cookbookName });

    try {
      const { data, error } = await supabase.functions.invoke(
        'create-cookbook-payment-intent',
        {
          body: { cookbook_id: cookbookId },
        }
      );

      if (error) throw error;

      setPaymentClientSecret(data.clientSecret);
      // The modal will open automatically because clientSecret is set

    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      toast.error(error.message || "Could not start purchase. Please try again.");
      setCookbookToBuy(null); // Clear on error
    } finally {
      setIsPurchasing(false); // Hide loader on button
    }
  };

  // --- NEW FUNCTION FOR AFTER PAYMENT ---
  const handlePaymentSuccess = () => {
    // Payment was successful, refresh the data to show the new cookbook
    fetchData();
  };

  const handleRateMeal = async (mealId: string, mealName: string, newRating: 'liked' | 'disliked' | null) => {
    if (!userId) {
        toast.error("You must be logged in to rate meals.");
        return;
    }
    const oldRating = mealRatings[mealId];
    setMealRatings(prevRatings => {
        const newRatings = { ...prevRatings };
        if (newRating) {
            newRatings[mealId] = newRating;
        } else {
            delete newRatings[mealId];
        }
        return newRatings;
    });
    try {
        if (newRating) {
            const { error } = await supabase
                .from('user_meal_feedback')
                .upsert(
                    { meal_id: mealId, user_id: userId, rating: newRating },
                    { onConflict: 'user_id, meal_id' }
                );
            if (error) throw error;
        } else {
            const { error } = await supabase
                .from('user_meal_feedback')
                .delete()
                .eq('user_id', userId)
                .eq('meal_id', mealId);
            if (error) throw error;
        }
    } catch (error: any) {
        toast.error(`Could not save your rating: ${error.message}`);
        setMealRatings(prevRatings => {
            const newRatings = { ...prevRatings };
            if (oldRating) {
                newRatings[mealId] = oldRating;
            } else {
                delete newRatings[mealId];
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
      const { error } = await supabase.functions.invoke('delete-recipe', {
        body: { meal_id: mealId },
      });
      if (error) {
        toast.error(`Failed to delete: ${error.message}`, { id: toastId });
      } else {
        toast.success(`"${mealName}" was deleted permanently.`, { id: toastId });
        setMyMeals(prevMeals => prevMeals.filter(meal => meal.id !== mealId));
      }
    }
  };

  const handleCookbookMealImageUpdate = async (mealId: string, newImageUrl: string, session: Session | null) => {
    if (!session || !session.access_token) {
        toast.error("User not authenticated. Please log in again.");
        return;
    }
    const toastId = toast.loading("Saving image to recipe...");
    try {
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
      setMyMeals(prevMeals => prevMeals.map(meal => 
        meal.id === mealId ? { ...meal, image: newImageUrl } : meal
      ));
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
      // Using RPCs for all actions as established
      if (action === 'request') {
          const { error } = await supabase.from('foodie_requests').insert({ requester_id: userId, recipient_id: otherUser.user_id });
          if (error) throw error;
          setRelationshipStatus('pending_them');
          toast.success('Request sent!');
          success = true;
      } else if (action === 'accept') {
          const { error } = await supabase.rpc('accept_foodie_request', { 
              p_requester_id: otherUser.user_id, // This needs the requester's ID
              p_recipient_id: userId 
          });
          if (error) throw error;
          toast.success('Request accepted!');
          success = true;
      } else if (action === 'reject' || action === 'remove') {
          const { error } = await supabase.rpc('remove_foodie', { 
              user_a: userId, 
              user_b: otherUser.user_id
          });
          if (error) throw error;
          toast.success(action === 'reject' ? 'Request declined.' : 'Foodie removed.');
          setRelationshipStatus('not_friends');
          success = true;
      }
    } catch (error: any) {
        toast.error(error.message);
    }
    if (success) { fetchAllCookbookData(); }
    setIsFollowLoading(false);
  };
  
  const handleAuthorClick = async (author) => {
    handleSetPreviousView(activeView as any); // Use wrapper
    if (!author) return;
    const authorUserId = author.user_id || author.id;
    if (!authorUserId) {
        console.error("Author object is missing a valid ID (user_id or id).", author);
        return; 
    }
    setIsAuthorDetailsLoading(true);
    setSelectedUser(author); 
    setAuthorMeals([]);
    setAuthorCookbooks([]);
    setRelationshipStatus(null);
    try {
            // --- UPDATED THIS PROMISE ---
            const [statsResult, mealsResult, cookbooksResult, relationshipResult, socialLinksResult] = await Promise.all([
                supabase.rpc('get_user_profile_stats', { user_id_param: authorUserId }).single(),
                supabase.rpc('get_meals_by_author', { author_id_param: authorUserId, limit_count: 2 }),
                supabase.rpc('get_user_cookbooks', { p_user_id: authorUserId }),
                supabase.rpc('get_friendship_status', { p_other_user_id: authorUserId }),
                // Query creators table, NOT users, and DO NOT use .single()
                supabase.from('creators').select('social_links').eq('user_id', authorUserId)
            ]);

            if (statsResult.error) throw statsResult.error;
            if (mealsResult.error) throw mealsResult.error;
            if (cookbooksResult.error) throw cookbooksResult.error;
            if (relationshipResult.error) throw relationshipResult.error;
            // socialLinksResult.error is ok

            // Handle the 'text' type and array result
            const rawInstagramUrl = socialLinksResult.data?.[0]?.social_links || null;
            const publicAuthorMeals = (mealsResult.data || []).filter(
              (m: Meal) => m.is_public !== false // Default to public
            );    
            const completeUser = { 
                ...author, 
                ...statsResult.data,
                social_links: { instagram: rawInstagramUrl }, // Wrap in object
                id: authorUserId, 
                user_id: authorUserId 
            };
            // --- END UPDATE ---
            setAuthorMeals(publicAuthorMeals);
            setSelectedUser(completeUser);
            setAuthorMeals(mealsResult.data || []);
            setAuthorCookbooks(cookbooksResult.data || []);
            setRelationshipStatus(relationshipResult.data as any);
            setIsProfileModalOpen(true); 

        } catch (error: any) {
            toast.error("Could not load this user's profile.");
            console.error(error);
        } finally {
            setIsAuthorDetailsLoading(false);
        }
    };

  const handleViewAuthorPage = (author) => {
    if (!author || !author.id) {
        console.error("Cannot navigate to author page, author ID is missing.", author);
        return;
    }
    setIsProfileModalOpen(false);

        router.push(`/user?id=${author.id}`);
    // }
  };

  const handleBackToPreviousView = () => {
    setViewingAuthor(null);
    setAuthorPageMeals([]);
    handleSetView(previousView); // Use wrapper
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

  const stripeOptions = {
    clientSecret: paymentClientSecret || undefined,
    appearance: { theme: 'stripe' as const },
  };
return (
    <>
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
              <Cookbook
                myMeals={myMeals}
                myCookbooks={myCookbooks}
                communityCookbooks={communityCookbooks}
                followingMeals={followingMeals}
                followingUsers={followingUsers}
                pendingRequests={pendingRequests}
                session={session}
                activeView={activeView}
                setActiveView={handleSetView}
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
                featuredCreators={featuredCreators}
              />
          )}
        </Suspense> 
      </main>
      
      <CookingModal 
        isOpen={isCookingModalOpen} 
        meal={selectedMeal} 
        onClose={handleCloseCookingModal} 
        session={session}   
        onMealImageUpdate={(mealId, newImageUrl) => handleCookbookMealImageUpdate(mealId, newImageUrl, session)} 
      />
      <SharePreviewModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        meal={mealToShare}
      />
      <UserProfileModal 
        isOpen={isProfileModalOpen} 
        author={selectedUser} 
        onClose={() => setIsProfileModalOpen(false)} 
        currentUserId={userId}
        recentMeals={authorMeals} 
        authorCookbooks={authorCookbooks} 
        onGoToAuthorPage={() => handleViewAuthorPage(selectedUser)}
        relationshipStatus={relationshipStatus} 
        onRelationshipAction={(action) => handleRelationshipAction(action, selectedUser)}
        isFollowLoading={isAuthorDetailsLoading || isFollowLoading} 
      />

      {/* --- THIS IS THE CORRECTED PAYMENT MODAL LOGIC --- */}
      {paymentClientSecret && (
        <Elements options={stripeOptions} stripe={stripePromise}>
          <CookbookPaymentModal
            isOpen={!!paymentClientSecret}
            onClose={() => {
              setPaymentClientSecret(null);
              setCookbookToBuy(null);
            }}
            cookbookName={cookbookToBuy?.name || 'Cookbook'}
            onPaymentSuccess={() => {
              
              // --- THIS IS THE FIX ---
              // We know the purchase succeeded, so update the UI
              // immediately without waiting for the database.
              if (cookbookToBuy) {
                setPurchasedCookbookIds(prevIds => [
                  ...prevIds, 
                  cookbookToBuy.id
                ]);
              }
              
              // Now, close the modal and clear the item
              setPaymentClientSecret(null);
              setCookbookToBuy(null);

              // We can still re-fetch in the background to be sure,
              // but the UI is already updated.
              fetchAllCookbookData(); 
            }}
          />
        </Elements>
      )}

    </>
  );
}