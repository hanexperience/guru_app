// app/cookbook/CookbookContext.tsx
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
import CookbookPaymentModal from '@/app/components/CookbookPaymentModal';
import { API_URL } from '@/lib/config'; // Ensure you have this config or replace with your API string

// --- INTERFACES ---
export interface CookbookType { 
    id: string; 
    name: string; 
    description: string; 
    cover_image_url?: string; 
    price: number; 
    recipe_count: number; 
    is_published?: boolean;
    author: { 
        id: string; 
        user_id: string; 
        nickname: string; 
        avatar_url: string; 
        isVerified?: boolean; 
    };  
}

export interface Meal { 
    id: string; 
    name: string; 
    image?: string; 
    calories: number; 
    protein: number; 
    author?: { 
        id: string; 
        user_nickname: string; 
        avatar_url: string; 
    }; 
    is_public?: boolean; 
}

export interface User { 
    id: string; 
    user_id: string; 
    user_nickname: string; 
    avatar_url: string; 
    bio?: string; 
    is_verified?: boolean; 
}

export type Rating = 'liked' | 'disliked' | null;

// --- CONTEXT TYPE ---
interface CookbookContextType {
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
    isLoading: boolean;
    isCreator: boolean;
    isFollowLoading: boolean;
    userId: string | null;
    session: Session | null;
    userBigIntId: number | null;
    fetchAllCookbookData: () => Promise<void>;
    handleRateMeal: (mealId: string, mealName: string, newRating: Rating) => Promise<void>;
    handleSaveCookbook: (cookbook: CookbookType) => Promise<void>;
    handleUnsaveCookbook: (cookbookId: string) => Promise<void>;
    handleRelationshipAction: (action: 'request' | 'accept' | 'reject' | 'remove', otherUser: any) => Promise<void>;
    handleDeleteRecipe: (mealId: string, mealName: string) => Promise<void>;
    isPurchasing: boolean;
    cookbookToBuy: any | null;
    handlePurchase: (cookbookId: string, cookbookName: string) => Promise<void>;
    handlePaymentSuccess: () => void;
    showCookbookTour: boolean;
    handleTourComplete: () => Promise<void>;
}

const CookbookContext = createContext<CookbookContextType | undefined>(undefined);

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export const useCookbookData = () => {
    const context = useContext(CookbookContext);
    if (context === undefined) {
        throw new Error('useCookbookData must be used within a CookbookDataProvider');
    }
    return context;
};

export default function CookbookDataProvider({ children }: { children: React.ReactNode }) {
  const { session, userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { theme, onboardingComplete, subscriptionStatus, trialEndsAt } = useUserData();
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
  
  // Payment & Creator State
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [paymentClientSecret, setPaymentClientSecret] = useState<string | null>(null);
  const [cookbookToBuy, setCookbookToBuy] = useState<any | null>(null);
  const [userBigIntId, setUserBigIntId] = useState<number | null>(null);
  const [purchasedCookbookIds, setPurchasedCookbookIds] = useState<string[]>([]);
  const [isCreator, setIsCreator] = useState(false);
  const [featuredCreators, setFeaturedCreators] = useState<User[]>([]);
  
  // Tour State
  const [showCookbookTour, setShowCookbookTour] = useState(false);
  const [hasSeenTour, setHasSeenTour] = useState(false);
  
  // Subscription Logic
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;

  // --- DATA FETCHING ---
  const fetchAllCookbookData = useCallback(async () => {
    if (!userId) return;
    
    // We do NOT set isLoading(true) here to prevent full UI flashes on refresh.
    // We only set it true initially.
    
    let seenTour = false;
    try {
      // 1. Get User Profile Info First
      const { data: profileData } = await supabase
        .from('users')
        .select('id, has_seen_cookbook_tour')
        .eq('user_id', userId)
        .single();
        
      const bigIntId = profileData?.id;
      seenTour = profileData?.has_seen_cookbook_tour || false; 
      setHasSeenTour(seenTour); 
      if (bigIntId) { setUserBigIntId(bigIntId); }

      // 2. Parallel Fetching for Max Speed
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
        supabase.from('cookbooks').select('*, users!inner(user_nickname, avatar_url, user_id)').eq('author_id', bigIntId),
        supabase.rpc('get_foodie_recipes'),
        supabase.rpc('get_my_foodies'),
        supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId),
        supabase.from('cookbook_purchases').select('cookbook_id').eq('user_id', userId),
        supabase.from('creators').select('id').eq('user_id', userId).eq('is_verified', true).single(),
        supabase.rpc('get_pending_foodie_requests'),
        supabase.rpc('get_my_saved_cookbooks'),
      ]);

      // 3. Process Results
      if (myMealsResult.status === 'fulfilled' && !myMealsResult.value.error) {
          setMyMeals(myMealsResult.value.data || []);
      }
      
      if (communityCookbooksResult.status === 'fulfilled' && !communityCookbooksResult.value.error) {
          setCommunityCookbooks(communityCookbooksResult.value.data || []);
      }
      
      if (myCreatedCookbooksResult.status === 'fulfilled' && !myCreatedCookbooksResult.value.error) {
          setMyCookbooks(myCreatedCookbooksResult.value.data || []);
      }
      
      if (foodieRecipesResult.status === 'fulfilled' && !foodieRecipesResult.value.error) {
        const publicFoodieRecipes = (foodieRecipesResult.value.data || []).filter((m: Meal) => m.is_public !== false);
        setFollowingMeals(publicFoodieRecipes);
      }
      
      if (myFoodiesResult.status === 'fulfilled' && !myFoodiesResult.value.error) {
          setFollowingUsers(myFoodiesResult.value.data || []);
      }
      
      if (ratingsResult.status === 'fulfilled' && !ratingsResult.value.error) {
        const ratingsMap = ratingsResult.value.data.reduce((acc: any, rating: any) => { 
            acc[rating.meal_id] = rating.rating; 
            return acc; 
        }, {});
        setMealRatings(ratingsMap);
      }
      
      if (savedCookbooksResult.status === 'fulfilled' && !savedCookbooksResult.value.error) {
        const savedData = savedCookbooksResult.value.data || [];
        setSavedCookbooks(savedData);
        setSavedCookbookIds(new Set(savedData.map((cb: any) => cb.id)));
      }
      
      if (purchasesResult.status === 'fulfilled' && !purchasesResult.value.error) {
         if (Array.isArray(purchasesResult.value.data)) {
          const ids = purchasesResult.value.data.map((p: any) => String(p.cookbook_id));
          setPurchasedCookbookIds(ids);
        }
      }
      
      if (creatorStatusResult.status === 'fulfilled' && creatorStatusResult.value.data) {
          setIsCreator(true);
      }
      
      if (pendingRequestsResult.status === 'fulfilled' && !pendingRequestsResult.value.error) {
          setPendingRequests(pendingRequestsResult.value.data || []);
      }
      
      // 4. Fetch Featured Creators (Separate lightweight fetch)
      const { data: creatorsData } = await supabase.from('creators').select('user_id, bio').is('is_featured', true).limit(10);
      if (creatorsData && creatorsData.length > 0) {
        const userIds = creatorsData.map(c => c.user_id);
        const { data: usersData } = await supabase.from('users').select('user_id, user_nickname, avatar_url, is_verified').in('user_id', userIds);
        const usersMap = new Map(usersData?.map(u => [u.user_id, u]));
        const finalCreators = creatorsData.map(creator => ({
          ...(usersMap.get(creator.user_id) || {}),
          id: creator.user_id,
          user_id: creator.user_id,
          bio: creator.bio,
        }));
        setFeaturedCreators(finalCreators as any);
      }

    } catch (error: any) {
      console.error("Cookbook Data Error:", error);
      toast.error("Could not load cookbook data.");
    } finally {
      setIsLoading(false);
      if (!seenTour && !hasSeenTour) {
          setShowCookbookTour(true);
      }
    }
  }, [userId, hasSeenTour]);

  useEffect(() => {
    if (userId) { fetchAllCookbookData(); }
  }, [userId, fetchAllCookbookData]);


  // --- HANDLERS ---

  const handleTourComplete = useCallback(async () => {
      setShowCookbookTour(false);
      setHasSeenTour(true);
      if (userId) await supabase.from('users').update({ has_seen_cookbook_tour: true }).eq('user_id', userId);
  }, [userId]);

  const handleRateMeal = async (mealId: string, mealName: string, newRating: Rating) => {
    if (!userId) return;
    // Optimistic UI update
    setMealRatings(prev => ({ ...prev, [mealId]: newRating }));

    const { error } = await supabase
        .from('user_meal_feedback')
        .upsert({ user_id: userId, meal_id: mealId, rating: newRating });

    if (error) {
        toast.error("Failed to save rating");
        setMealRatings(prev => ({ ...prev, [mealId]: null })); // Revert on error
    } else {
        toast.success(newRating === 'liked' ? `Liked ${mealName}!` : `Disliked ${mealName}`);
    }
  };

  const handleSaveCookbook = async (cookbook: CookbookType) => {
      if (!userId) return;
      setSavedCookbookIds(prev => new Set(prev).add(cookbook.id));
      setSavedCookbooks(prev => [...prev, cookbook]);
      toast.success("Cookbook saved!");

      const { error } = await supabase.from('saved_cookbooks').insert({ user_id: userId, cookbook_id: cookbook.id });
      if (error) {
          toast.error("Failed to save.");
          setSavedCookbookIds(prev => { const next = new Set(prev); next.delete(cookbook.id); return next; });
          setSavedCookbooks(prev => prev.filter(cb => cb.id !== cookbook.id));
      }
  };

  const handleUnsaveCookbook = async (cookbookId: string) => {
      if (!userId) return;
      setSavedCookbookIds(prev => { const next = new Set(prev); next.delete(cookbookId); return next; });
      setSavedCookbooks(prev => prev.filter(cb => cb.id !== cookbookId));
      toast.success("Cookbook removed.");

      const { error } = await supabase.from('saved_cookbooks').delete().eq('user_id', userId).eq('cookbook_id', cookbookId);
      if (error) toast.error("Failed to remove.");
  };

  const handleDeleteRecipe = async (mealId: string, mealName: string) => {
    if(confirm(`Permanently delete "${mealName}"?`)) {
        const toastId = toast.loading("Deleting...");
        
        // Optimistic remove
        setMyMeals(prev => prev.filter(m => m.id !== mealId));

        // Try Edge Function first, fallback to RPC/Table if needed
        const { error } = await supabase.functions.invoke('delete-recipe', {
            body: { meal_id: mealId }
        });
        
        if(error) {
            toast.error("Failed to delete.", { id: toastId });
            fetchAllCookbookData(); // Revert data
        } else {
            toast.success("Deleted.", { id: toastId });
        }
    }
  };

  const handleRelationshipAction = async (action: 'request' | 'accept' | 'reject' | 'remove', otherUser: any) => {
      if (!userBigIntId) return;
      setIsFollowLoading(true);
      
      try {
          const { error } = await supabase.rpc('manage_follow_request', {
              p_requester_id: action === 'request' ? userBigIntId : otherUser.id,
              p_receiver_id: action === 'request' ? otherUser.id : userBigIntId,
              p_action: action
          });
          if (error) throw error;
          
          toast.success(action === 'request' ? "Request sent!" : "Updated!");
          fetchAllCookbookData(); // Refresh lists
      } catch (error: any) {
          toast.error(error.message);
      } finally {
          setIsFollowLoading(false);
      }
  };

  const handlePurchase = async (cookbookId: string, cookbookName: string) => {
      setIsPurchasing(true);
      try {
          const { data, error } = await supabase.functions.invoke('create-payment-intent', {
              body: { cookbookId, returnUrl: window.location.origin + '/cookbook' }
          });
          
          if (error || !data?.clientSecret) throw new Error(error?.message || "Payment initialization failed");
          
          setCookbookToBuy({ id: cookbookId, name: cookbookName });
          setPaymentClientSecret(data.clientSecret);
          // The Modal will open automatically when paymentClientSecret is set
      } catch (error: any) {
          console.error("Purchase error:", error);
          toast.error("Could not start purchase.");
      } finally {
          setIsPurchasing(false);
      }
  };

  const handlePaymentSuccess = () => {
      setPaymentClientSecret(null);
      setCookbookToBuy(null);
      toast.success("Purchase successful! Cookbook added.");
      fetchAllCookbookData();
  };

if (sessionLoading || !userId) {
      return (
        <div className="flex w-full h-64 items-center justify-center">
           <CustomLoader className="mr-3" size={48} speed="fast" />
        </div>
      );
  }

  const contextValue: CookbookContextType = {
    myMeals, 
    myCookbooks, 
    communityCookbooks, 
    followingMeals, 
    followingUsers, 
    pendingRequests, 
    savedCookbooks, 
    savedCookbookIds,
    purchasedCookbookIds, 
    mealRatings, 
    featuredCreators, 
    isLoading, 
    isCreator, 
    isFollowLoading, 
    userId, 
    session, 
    userBigIntId,
    fetchAllCookbookData, 
    handleRateMeal, 
    handleSaveCookbook, 
    handleUnsaveCookbook, 
    handleRelationshipAction, 
    handleDeleteRecipe,
    isPurchasing, 
    cookbookToBuy, 
    handlePurchase, 
    handlePaymentSuccess, 
    showCookbookTour, 
    handleTourComplete
  };
  
  const stripeOptions = {
    clientSecret: paymentClientSecret || undefined,
    appearance: { theme: 'stripe' as const },
  };

return (
    <CookbookContext.Provider value={contextValue}>
      {children}
      
      {paymentClientSecret && (
        <Elements options={stripeOptions} stripe={stripePromise}>
          <CookbookPaymentModal
            isOpen={!!paymentClientSecret}
            onClose={() => { setPaymentClientSecret(null); setCookbookToBuy(null); }}
            cookbookName={cookbookToBuy?.name || 'Cookbook'}
            onPaymentSuccess={handlePaymentSuccess}
          />
        </Elements>
      )}
    </CookbookContext.Provider>
  );
}