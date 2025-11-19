"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, Suspense } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { useRouter } from "next/navigation"; 
import moment from "moment";
import { useUserData } from "@/contexts/UserDataContext";
import CustomLoader from '../components/CustomLoader';
import { Session } from '@supabase/supabase-js'; 
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import CookbookPaymentModal from '@/app/components/CookbookPaymentModal'; // Assuming this is imported

// --- INTERFACES ---
interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; author: { id: string; user_id: string; nickname: string; avatar_url: string; isVerified?: boolean; };  }
interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: { id: string; user_nickname: string; avatar_url: string; }; is_public?: boolean; }
interface User { id: string; user_id: string; user_nickname: string; avatar_url: string; bio?: string; is_verified?: boolean; }
type Rating = 'liked' | 'disliked' | null;

// --- CONTEXT TYPE ---
interface CookbookContextType {
    // Data
    myMeals: Meal[];
    myCookbooks: CookbookType[];
    communityCookbooks: CookbookType[];
    followingMeals: Meal[];
    followingUsers: User[];
    pendingRequests: any[];
    savedCookbooks: CookbookType[];
    savedCookbookIds: Set<string>;
    purchasedCookbookIds: string[];
    mealRatings: Record<string, Rating>;
    featuredCreators: User[];
    
    // Status
    isLoading: boolean;
    isCreator: boolean;
    isFollowLoading: boolean;
    userId: string | null;
    session: Session | null;
    userBigIntId: number | null;
    
    // Actions/Handlers
    fetchAllCookbookData: () => Promise<void>;
    handleRateMeal: (mealId: string, mealName: string, newRating: Rating) => Promise<void>;
    handleSaveCookbook: (cookbook: CookbookType) => Promise<void>;
    handleUnsaveCookbook: (cookbookId: string) => Promise<void>;
    handleRelationshipAction: (action: 'request' | 'accept' | 'reject' | 'remove', otherUser: any) => Promise<void>;
    handleDeleteRecipe: (mealId: string, mealName: string) => Promise<void>;
    
    // Modals/Purchase 
    isPurchasing: boolean;
    cookbookToBuy: any | null;
    handlePurchase: (cookbookId: string, cookbookName: string) => Promise<void>;
    handlePaymentSuccess: () => void;
    
    // Guided Tour 
    showCookbookTour: boolean;
    handleTourComplete: () => Promise<void>;
}

const CookbookContext = createContext<CookbookContextType | undefined>(undefined);

// Load Stripe once outside the component
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
);

export const useCookbookData = () => {
    const context = useContext(CookbookContext);
    if (context === undefined) {
        throw new Error('useCookbookData must be used within a CookbookDataProvider');
    }
    return context;
};

// Renamed from CookbookClient
export default function CookbookDataProvider({ children }: { children: React.ReactNode }) {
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
  const [followingUsers, setFollowingUsers] = useState<User[]>([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [mealRatings, setMealRatings] = useState<Record<string, Rating>>({});
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [paymentClientSecret, setPaymentClientSecret] = useState<string | null>(null);
  const [cookbookToBuy, setCookbookToBuy] = useState<any | null>(null);
  const [userBigIntId, setUserBigIntId] = useState<number | null>(null);
  const [purchasedCookbookIds, setPurchasedCookbookIds] = useState<string[]>([]);
  const [isCreator, setIsCreator] = useState(false);
  const [featuredCreators, setFeaturedCreators] = useState<User[]>([]);
  
  // Guided Tour State
  const [showCookbookTour, setShowCookbookTour] = useState(false);
  const [hasSeenTour, setHasSeenTour] = useState(false);
  
  // User Data Context
  const { subscriptionStatus, trialEndsAt, onboardingComplete, isLoading: isUserDataLoading } = useUserData();
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;

  // --- DATA FETCHING ---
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
      if (myFoodiesResult.status === 'fulfilled' && !myFoodiesResult.value.error) {
        const foodiesData = myFoodiesResult.value.data || [];
        setFollowingUsers(foodiesData);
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
      

      // --- 3. FETCH FEATURED CREATORS ---
      const { data: creatorsData, error: creatorsError } = await supabase
        .from('creators')
        .select('user_id, bio')
        .is('is_featured', true)
        .limit(10);

      if (creatorsError) { throw new Error(`Failed to fetch creators: ${creatorsError.message}`); }

      if (creatorsData && creatorsData.length > 0) {
        const userIds = creatorsData.map(c => c.user_id);
        const { data: usersData, error: usersError } = await supabase
          .from('users')
          .select('user_id, user_nickname, avatar_url, is_verified')
          .in('user_id', userIds);

        if (usersError) { throw new Error(`Failed to fetch users for creators: ${usersError.message}`); }

        const usersMap = new Map(usersData.map(u => [u.user_id, u]));

        const finalCreators = creatorsData.map(creator => ({
          ...(usersMap.get(creator.user_id) || {}),
          id: creator.user_id,
          user_id: creator.user_id,
          bio: creator.bio,
        }));

        setFeaturedCreators(finalCreators as User[]);
      } else {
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

  // --- EFFECT HOOKS ---
  useEffect(() => {
    if (userId) { fetchAllCookbookData(); }
  }, [userId, fetchAllCookbookData]);

  useEffect(() => {
    if (sessionLoading || isUserDataLoading) { return; }
    if (!userId) { router.replace('/auth/login'); return; }
    if (!onboardingComplete) { router.replace('/grocery-onboarding'); return; }
    if (onboardingComplete && !isSubscriptionActive) {
      toast.error("Your subscription is inactive.", { id: "sub-toast" });
      router.replace('/dashboard');
    }
  }, [sessionLoading, isUserDataLoading, userId, onboardingComplete, isSubscriptionActive, router]);


  // --- HANDLERS ---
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

  const handleRateMeal = async (mealId: string, mealName: string, newRating: Rating) => {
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

  const handleRelationshipAction = async (action: 'request' | 'accept' | 'reject' | 'remove', otherUser: any) => {
    if (!otherUser) return;
    setIsFollowLoading(true);
    let success = false;
    try {
      if (action === 'request') {
          const { error } = await supabase.from('foodie_requests').insert({ requester_id: userId, recipient_id: otherUser.user_id });
          if (error) throw error;
          toast.success('Request sent!');
          success = true;
      } else if (action === 'accept') {
          const { error } = await supabase.rpc('accept_foodie_request', { 
              p_requester_id: otherUser.user_id,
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
          success = true;
      }
    } catch (error: any) {
        toast.error(error.message);
    }
    if (success) { fetchAllCookbookData(); }
    setIsFollowLoading(false);
  };
  
  const handlePurchase = async (cookbookId: string, cookbookName: string) => {
    setIsPurchasing(true); 
    setCookbookToBuy({ id: cookbookId, name: cookbookName });

    try {
      const { data, error } = await supabase.functions.invoke(
        'create-cookbook-payment-intent',
        { body: { cookbook_id: cookbookId } }
      );

      if (error) throw error;

      setPaymentClientSecret(data.clientSecret);

    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      toast.error(error.message || "Could not start purchase. Please try again.");
      setCookbookToBuy(null);
    } finally {
      setIsPurchasing(false);
    }
  };

  const handlePaymentSuccess = () => {
    if (cookbookToBuy) {
      setPurchasedCookbookIds(prevIds => [...prevIds, cookbookToBuy.id]);
    }
    setPaymentClientSecret(null);
    setCookbookToBuy(null);
    fetchAllCookbookData(); 
  };
  
  if (sessionLoading || !userId || !onboardingComplete || !isSubscriptionActive || isLoading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }

  const contextValue: CookbookContextType = {
    myMeals, myCookbooks, communityCookbooks, followingMeals, followingUsers, pendingRequests, savedCookbooks, savedCookbookIds,
    purchasedCookbookIds, mealRatings, featuredCreators, isLoading, isCreator, isFollowLoading, userId, session, userBigIntId,
    fetchAllCookbookData, handleRateMeal, handleSaveCookbook, handleUnsaveCookbook, handleRelationshipAction, handleDeleteRecipe,
    isPurchasing, cookbookToBuy, handlePurchase, handlePaymentSuccess, showCookbookTour, handleTourComplete
  };
  
  const stripeOptions = {
    clientSecret: paymentClientSecret || undefined,
    appearance: { theme: 'stripe' as const },
  };

  return (
    <CookbookContext.Provider value={contextValue}>
      {children}
      
      {/* Payment Modal Logic */}
      {paymentClientSecret && (
        <Elements options={stripeOptions} stripe={stripePromise}>
          <CookbookPaymentModal
            isOpen={!!paymentClientSecret}
            onClose={() => {
              setPaymentClientSecret(null);
              setCookbookToBuy(null);
            }}
            cookbookName={cookbookToBuy?.name || 'Cookbook'}
            onPaymentSuccess={handlePaymentSuccess}
          />
        </Elements>
      )}
    </CookbookContext.Provider>
  );
}