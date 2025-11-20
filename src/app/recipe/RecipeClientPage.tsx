// /app/recipe/RecipeClientPage.tsx (FULL SCRIPT)

"use client";

// 1. IMPORT 'Suspense' from react
import { useEffect, useState, useCallback, Suspense } from 'react'; 
// 2. COMBINE and FIX duplicate imports
import { useRouter, useSearchParams } from 'next/navigation';
import RecipeViewer from '@/app/components/RecipeViewer';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';
import toast from 'react-hot-toast';
import CustomLoader from '@/app/components/CustomLoader';

// --- INTERFACES ---
interface Author { id: string; user_id: string; user_nickname: string; avatar_url: string; }
interface Meal { 
    id: string; 
    name: string; 
    ingredients: {
      name: string;
      amount: string;
      woolworths_product_id: number;
      coles_product_id: number;
      woolworths_product_name: string;
      coles_product_name: string;
      woolworths_image_url: string;
      coles_image_url: string;
    }[];
    instructions: any[]; 
    author: Author; 
    image?: string; 
    video?: string;
    cookingTime?: number;
    servings?: number;
    difficulty?: 'Easy' | 'Medium' | 'Hard';
    calories?: number;
    protein?: number;
}

// 3. REMOVED unused 'RecipeClientPageProps' interface

function RecipeClientPageContent() {
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  
  // Get the recipe ID from the URL query
  const searchParams = useSearchParams();
  const recipeId = searchParams.get('id');
  const cookbookId = searchParams.get('cookbookId');
  const [mealData, setMealData] = useState<Meal | null>(null);
  const [relationshipStatus, setRelationshipStatus] = useState<'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null>(null);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // Manages data loading

  const fetchMealData = useCallback(async () => {
    // Add a check to ensure recipeId exists
    if (!recipeId) {
        toast.error("No recipe ID found.");
        setIsLoading(false);
        return;
    }

    setIsLoading(true);
    const { data, error } = await supabase
        .from('meals')
        .select(`
            *, 
            author:users!inner(user_id, user_nickname, avatar_url)
        `)
        .eq('id', recipeId)
        .single();
    if (error || !data) {
        toast.error("Could not load recipe details.");
        setMealData(null);
        setIsLoading(false);
        return;
    }
    
    setMealData(data as Meal);
    setIsLoading(false);
  }, [recipeId]);


  // RELATIONSHIP STATUS FETCHING
  const fetchRelationshipStatus = useCallback(async () => {
    if (!userId || !mealData?.author || userId === mealData.author.user_id) {
        setRelationshipStatus(null);
        return;
    }

    const authorId = mealData.author.user_id;
    try {
        const { data, error } = await supabase
            .from('foodie_requests')
            .select('status, requester_id')
            .or(`and(requester_id.eq.${userId},recipient_id.eq.${authorId}),and(requester_id.eq.${authorId},recipient_id.eq.${userId})`)
            .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 is 'No rows found'
            throw error;
        }

        if (data?.status === 'accepted') {
            setRelationshipStatus('friends');
        } else if (data?.status === 'pending') {
            data.requester_id === userId ? setRelationshipStatus('pending_them') : setRelationshipStatus('pending_me');
        } else {
            setRelationshipStatus('not_friends');
        }
    } catch (error) {
        console.error("Failed to fetch relationship status:", error);
        setRelationshipStatus('not_friends');
    }
  }, [userId, mealData?.author]);

  // Effects
  useEffect(() => {
    fetchMealData();
  }, [fetchMealData]);


  useEffect(() => {
    if (mealData) {
        fetchRelationshipStatus();
    }
  }, [mealData, fetchRelationshipStatus]);


  // ACTION HANDLER
  const handleRelationshipAction = async (action: 'request' | 'accept' | 'withdraw' | 'remove', author: Author) => {
    if (!userId || !author) return;
    setIsFollowLoading(true);
    let success = false;
    try {
        if (action === 'request') {
            const { error } = await supabase.from('foodie_requests').insert({ requester_id: userId, recipient_id: author.user_id });
            if (error) throw error;
            toast.success('Request sent!');
            success = true;
        } else if (action === 'accept') {
            const { error } = await supabase.rpc('accept_foodie_request', { p_requester_id: author.user_id, p_recipient_id: userId });
            if (error) throw error;
            toast.success('Request accepted! You are now Foodies.');
            success = true;
        } else if (action === 'remove') {
            const { error } = await supabase.rpc('remove_foodie', { user_a: userId, user_b: author.user_id });
            if (error) throw error;
            toast.success('Foodie removed.');
            success = true;
        }
    } catch (error: any) {
        toast.error(error.message || "Could not perform action.");
    } finally {
        if (success) await fetchRelationshipStatus(); // Update status after successful action
        setIsFollowLoading(false);
    }
  };


  // IMAGE UPDATE HANDLER
  const handleMealImageUpdate = (mealId: string, newImageUrl: string) => {
    setMealData(prev => prev ? { ...prev, image: newImageUrl } : null);
  };


  // RENDER
  if (sessionLoading || isLoading || !mealData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <CustomLoader size={48} speed="fast" />
      </div>
    );
  }

  return (
    <RecipeViewer
        meal={mealData}
        session={session}
        userId={userId}
        onMealImageUpdate={handleMealImageUpdate}
        isDedicatedPage={true}
        relationshipStatus={relationshipStatus}
        onRelationshipAction={handleRelationshipAction}
        isFollowLoading={isFollowLoading}
        cookbookId={cookbookId}
    />
  );
}

// This wrapper is correct
export default function RecipeClientPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><CustomLoader size={48} speed="fast" /></div>}>
      <RecipeClientPageContent />
    </Suspense>
  );
}