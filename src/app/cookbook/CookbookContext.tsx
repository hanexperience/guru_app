// app/cookbook/CookbookContext.tsx
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import toast from 'react-hot-toast';
import { useUserData } from "@/contexts/UserDataContext";
import CustomLoader from '../components/CustomLoader';
import { Session } from '@supabase/supabase-js'; 
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import CookbookPaymentModal from '@/app/components/CookbookPaymentModal';
import moment from "moment";

// --- INTERFACES (Keep as they were) ---
export interface CookbookType { id: string; name: string; description: string; cover_image_url?: string; price: number; recipe_count: number; is_published?: boolean; author: { id: string; user_id: string; nickname: string; avatar_url: string; isVerified?: boolean; }; }
export interface Meal { id: string; name: string; image?: string; calories: number; protein: number; author?: { id: string; user_nickname: string; avatar_url: string; }; is_public?: boolean; }
export interface User { id: string; user_id: string; user_nickname: string; avatar_url: string; bio?: string; is_verified?: boolean; }
export type Rating = 'liked' | 'disliked' | null;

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
    isLoading: boolean; // This will now represent a true "initial loading" or "refetching all" state
    isCreator: boolean;
    isFollowLoading: boolean;
    userId: string | null;
    session: Session | null;
    userBigIntId: number | null;
    
    // 🟢 NEW: Granular Fetching Functions
    fetchPersonalData: (force?: boolean) => Promise<void>;
    fetchCommunityData: (force?: boolean) => Promise<void>;
    fetchFollowingData: (force?: boolean) => Promise<void>;
    fetchAllCookbookData: () => Promise<void>; // Legacy support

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
    
    // 🟢 NEW: Granular Loading states for pages
    isPersonalLoading: boolean;
    isCommunityLoading: boolean;
    isFollowingLoading: boolean;
}

const CookbookContext = createContext<CookbookContextType | undefined>(undefined);
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export const useCookbookData = () => {
    const context = useContext(CookbookContext);
    if (context === undefined) throw new Error('useCookbookData must be used within a CookbookDataProvider');
    return context;
};

export default function CookbookDataProvider({ children }: { children: React.ReactNode }) {
  const { session, userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { subscriptionStatus, trialEndsAt } = useUserData();
  
  // State
  const [isLoading, setIsLoading] = useState(false); // Global loader (for initial or all data fetch)
  const [isPersonalLoading, setIsPersonalLoading] = useState(false); // 🟢 NEW
  const [isCommunityLoading, setIsCommunityLoading] = useState(false); // 🟢 NEW
  const [isFollowingLoading, setIsFollowingLoading] = useState(false); // 🟢 NEW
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
  const [purchasedCookbookIds, setPurchasedCookbookIds] = useState<string[]>([]);
  const [isCreator, setIsCreator] = useState(false);
  const [featuredCreators, setFeaturedCreators] = useState<User[]>([]);
  
  // Payment & Tour State
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [paymentClientSecret, setPaymentClientSecret] = useState<string | null>(null);
  const [cookbookToBuy, setCookbookToBuy] = useState<any | null>(null);
  const [userBigIntId, setUserBigIntId] = useState<number | null>(null);
  const [showCookbookTour, setShowCookbookTour] = useState(false);
  const [hasSeenTour, setHasSeenTour] = useState(false);

  // 🟢 NEW: Flags to track if data is loaded
  const loadedRef = useRef({ personal: false, community: false, following: false });

  // --- 1. FETCH PERSONAL DATA (My Meals, Saved, Purchases) ---
  const fetchPersonalData = useCallback(async (force = false) => {
    if (!userId) return;
    if (loadedRef.current.personal && !force) return; // Cache Hit!

    // 🟢 CHANGE: Use dedicated loading state
    setIsPersonalLoading(true);

    try {
      const { data: profileData } = await supabase.from('users').select('id, has_seen_cookbook_tour').eq('user_id', userId).single();
      if (profileData) {
          setUserBigIntId(profileData.id);
          if (!hasSeenTour) {
            setHasSeenTour(profileData.has_seen_cookbook_tour || false);
            if (!profileData.has_seen_cookbook_tour) setShowCookbookTour(true);
          }
      }
      const bigIntId = profileData?.id;

      const [myMealsRes, myCookbooksRes, savedRes, ratingsRes, purchasesRes, creatorRes] = await Promise.all([
        supabase.rpc('get_my_cookbook', { p_user_id: userId }),
        supabase.from('cookbooks')
            .select('*, users!inner(user_nickname, avatar_url, user_id), recipes:cookbook_recipes(count)') // 🟢 Add recipe count join
            .eq('author_id', bigIntId),
        supabase.rpc('get_my_saved_cookbooks'),+
        supabase.rpc('get_my_cookbook', { p_user_id: userId }),
        supabase.from('user_meal_feedback').select('meal_id, rating').eq('user_id', userId),
        supabase.from('cookbook_purchases').select('cookbook_id').eq('user_id', userId),
        supabase.from('creators').select('id').eq('user_id', userId).eq('is_verified', true).single()
      ]);

        if (myMealsRes.data) {
            // 🟢 FILTER HERE: Only show meals that are NOT system generated
            // (You may need to add is_system_generated to your Meal interface if Typescript complains)
            const filteredMeals = myMealsRes.data.filter((m: any) => m.is_system_generated !== true);
            setMyMeals(filteredMeals);
        }
      if (myMealsRes.data) setMyMeals(myMealsRes.data);
      if (myCookbooksRes.data) setMyCookbooks(myCookbooksRes.data as any);
      if (savedRes.data) {
        setSavedCookbooks(savedRes.data);
        setSavedCookbookIds(new Set(savedRes.data.map((cb: any) => cb.id)));
      }
      if (ratingsRes.data) {
         setMealRatings(ratingsRes.data.reduce((acc: any, r: any) => ({ ...acc, [r.meal_id]: r.rating }), {}));
      }
      if (purchasesRes.data) setPurchasedCookbookIds(purchasesRes.data.map((p:any) => String(p.cookbook_id)));
      if (creatorRes.data) setIsCreator(true);

      loadedRef.current.personal = true;
    } catch (e) { console.error(e); } 
    finally { 
        // 🟢 CHANGE: Use dedicated loading state
        setIsPersonalLoading(false);
    }
  }, [userId, hasSeenTour]);


  // --- 2. FETCH COMMUNITY DATA (Discover) ---
  const fetchCommunityData = useCallback(async (force = false) => {
      if (!userId) return;
      if (loadedRef.current.community && !force) return; 

      // 🟢 CHANGE: Use dedicated loading state
      setIsCommunityLoading(true);
      
      try {
        const [communityRes, creatorsRes] = await Promise.all([
            supabase.rpc('get_community_cookbooks'),
            supabase.from('creators').select('user_id, bio').is('is_featured', true).limit(10)
        ]);

        if (communityRes.data) setCommunityCookbooks(communityRes.data);
        
        // Fetch creator details
        if (creatorsRes.data && creatorsRes.data.length > 0) {
            const userIds = creatorsRes.data.map(c => c.user_id);
            const { data: usersData } = await supabase.from('users').select('user_id, user_nickname, avatar_url, is_verified').in('user_id', userIds);
            const usersMap = new Map(usersData?.map(u => [u.user_id, u]));
            // 🟢 IMPORTANT: Ensure the user object contains user_id for navigation
            setFeaturedCreators(creatorsRes.data.map(c => ({ ...(usersMap.get(c.user_id) || {}), ...c })) as any);
        }
        loadedRef.current.community = true;
      } catch(e) { console.error(e); }
      finally { 
        // 🟢 CHANGE: Use dedicated loading state
        setIsCommunityLoading(false);
      }
  }, [userId]);


  // --- 3. FETCH FOLLOWING DATA ---
  const fetchFollowingData = useCallback(async (force = false) => {
      if (!userId) return;
      if (loadedRef.current.following && !force) return;

      // 🟢 CHANGE: Use dedicated loading state
      setIsFollowingLoading(true);

      try {
        const [recipesRes, foodiesRes, requestsRes] = await Promise.all([
             supabase.rpc('get_foodie_recipes'),
             supabase.rpc('get_my_foodies'),
             supabase.rpc('get_pending_foodie_requests')
        ]);
        
        if (recipesRes.data) setFollowingMeals(recipesRes.data.filter((m: any) => m.is_public !== false));
        if (foodiesRes.data) setFollowingUsers(foodiesRes.data);
        if (requestsRes.data) setPendingRequests(requestsRes.data);
        
        loadedRef.current.following = true;
      } catch(e) { console.error(e); }
      finally { 
        // 🟢 CHANGE: Use dedicated loading state
        setIsFollowingLoading(false);
      }
  }, [userId]);


  // Legacy support
  const fetchAllCookbookData = useCallback(async () => {
      // 🟢 CHANGE: Set global loading flag for legacy
      setIsLoading(true);
      await Promise.all([fetchPersonalData(true), fetchCommunityData(true), fetchFollowingData(true)]);
      setIsLoading(false);
  }, [fetchPersonalData, fetchCommunityData, fetchFollowingData]);

  // Handlers (Keep exactly as they were)
  const handleTourComplete = useCallback(async () => { setShowCookbookTour(false); setHasSeenTour(true); if (userId) await supabase.from('users').update({ has_seen_cookbook_tour: true }).eq('user_id', userId); }, [userId]);
  const handleRateMeal = async (mealId: string, mealName: string, newRating: Rating) => { if (!userId) return; setMealRatings(p => ({ ...p, [mealId]: newRating })); supabase.from('user_meal_feedback').upsert({ user_id: userId, meal_id: mealId, rating: newRating }); toast.success(`Rated ${mealName}`); };
  const handleSaveCookbook = async (cb: CookbookType) => { if (!userId) return; setSavedCookbookIds(p => new Set(p).add(cb.id)); setSavedCookbooks(p => [...p, cb]); toast.success("Saved!"); supabase.from('saved_cookbooks').insert({ user_id: userId, cookbook_id: cb.id }); };
  const handleUnsaveCookbook = async (cbId: string) => { if (!userId) return; setSavedCookbookIds(p => { const n = new Set(p); n.delete(cbId); return n; }); setSavedCookbooks(p => p.filter(c => c.id !== cbId)); toast.success("Removed."); supabase.from('saved_cookbooks').delete().eq('user_id', userId).eq('cookbook_id', cbId); };
  const handleDeleteRecipe = async (id: string, name: string) => { if(confirm(`Delete ${name}?`)) { setMyMeals(p => p.filter(m => m.id !== id)); await supabase.functions.invoke('delete-recipe', { body: { meal_id: id } }); toast.success("Deleted"); }};
  const handleRelationshipAction = async (action: any, otherUser: any) => { setIsFollowLoading(true); try { await supabase.rpc('manage_follow_request', { p_requester_id: action === 'request' ? userBigIntId : otherUser.id, p_receiver_id: action === 'request' ? otherUser.id : userBigIntId, p_action: action }); toast.success("Success"); fetchFollowingData(true); } catch(e) { toast.error("Error"); } finally { setIsFollowLoading(false); }};
  const handlePurchase = async (id: string, name: string) => { setIsPurchasing(true); try { const { data } = await supabase.functions.invoke('create-payment-intent', { body: { cookbookId: id, returnUrl: window.location.origin } }); setCookbookToBuy({ id, name }); setPaymentClientSecret(data.clientSecret); } catch(e) { toast.error("Purchase failed"); } finally { setIsPurchasing(false); }};
  const handlePaymentSuccess = () => { setPaymentClientSecret(null); setCookbookToBuy(null); toast.success("Success!"); fetchPersonalData(true); };

  if (sessionLoading || !userId) return <div className="flex w-full h-64 items-center justify-center"><CustomLoader className="mr-3" size={48} speed="fast" /></div>;

  return (
    <CookbookContext.Provider value={{ 
        myMeals, myCookbooks, communityCookbooks, followingMeals, followingUsers, pendingRequests, savedCookbooks, savedCookbookIds, purchasedCookbookIds, mealRatings, featuredCreators, 
        isLoading, isPersonalLoading, isCommunityLoading, isFollowingLoading, // 🟢 EXPORT NEW LOADING STATES
        isCreator, isFollowLoading, userId, session, userBigIntId, 
        fetchPersonalData, fetchCommunityData, fetchFollowingData, fetchAllCookbookData, 
        handleRateMeal, handleSaveCookbook, handleUnsaveCookbook, handleRelationshipAction, handleDeleteRecipe, isPurchasing, cookbookToBuy, handlePurchase, handlePaymentSuccess, showCookbookTour, handleTourComplete 
    }}>
      {children}
      {paymentClientSecret && (<Elements options={{ clientSecret: paymentClientSecret, appearance: { theme: 'stripe' } }} stripe={stripePromise}><CookbookPaymentModal isOpen={!!paymentClientSecret} onClose={() => { setPaymentClientSecret(null); setCookbookToBuy(null); }} cookbookName={cookbookToBuy?.name || ''} onPaymentSuccess={handlePaymentSuccess} /></Elements>)}
    </CookbookContext.Provider>
  );
}