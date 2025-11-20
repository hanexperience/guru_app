// /app/recipe/layout.tsx
"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation"; 
import useSupabaseSession from '@/lib/useSupabaseSession';
import { useUserData } from "@/contexts/UserDataContext";
import Sidebar, { navItems, creatorNavItem } from "@/app/components/Sidebar";
import NavBar from '@/app/components/Header';
import CustomLoader from '@/app/components/CustomLoader';
import { supabase } from "@/lib/supabaseClient";
import moment from "moment";
import toast from 'react-hot-toast';
// IMPORT GUIDED TOUR
import GuidedTour, { type TourStep } from "@/app/components/GuidedTour";

// --- Wrapper Component to use SearchParams safely ---
function RecipeLayoutContent({ children, theme, toggleTheme, subscriptionStatus, trialEndsAt, pageTitle, userNickname, onboardingComplete }: any) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { userId } = useSupabaseSession();

  const [showRecipeTour, setShowRecipeTour] = useState(false);

  // 1. DEFINE PART 2 STEPS
  const recipeTourSteps: TourStep[] = [
    {
      emoji: "🛒",
      title: "Shop Ingredients",
      description: "See a recipe you like? You can instantly add ingredients to your Woolworths or Coles cart right from here.",
      targetId: "tour-recipe-cart-button" // Ensure this ID exists in your RecipeViewer!
    },
    {
      emoji: "🎉",
      title: "All Done!",
      description: "That's the basics! We're taking you back to the Community page now so you can start exploring.",
    }
  ];

  // 2. CHECK FOR TOUR MODE
  useEffect(() => {
    const isTourMode = searchParams.get('tourMode') === 'true';
    if (isTourMode) {
      // Small delay to ensure page loads
      setTimeout(() => setShowRecipeTour(true), 500);
    }
  }, [searchParams]);

  // 3. FINISH TOUR & REDIRECT
  const handleRecipeTourComplete = async () => {
    setShowRecipeTour(false);
    
    // Mark tour as seen in DB now that they finished BOTH parts
    if (userId) {
       await supabase.from('users').update({ has_seen_cookbook_tour: true }).eq('user_id', userId);
    }

    // Redirect to Discover as requested
    router.push('/cookbook/community');
  };

  return (
    <>
       <GuidedTour 
          steps={recipeTourSteps} 
          isOpen={showRecipeTour} 
          onClose={handleRecipeTourComplete} 
          onComplete={handleRecipeTourComplete} 
       />
       {children}
    </>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { 
    theme, 
    toggleTheme, 
    userNickname, 
    onboardingComplete, 
    subscriptionStatus, 
    trialEndsAt,
    isLoading: isUserDataLoading
  } = useUserData();
  
  const pathname = usePathname(); 
  const router = useRouter();
  const [isCreator, setIsCreator] = useState(false); 
  const [pageTitle, setPageTitle] = useState('Recipe');

  useEffect(() => {
    const checkCreatorStatus = async () => {
      if (userId) {
        const { data } = await supabase.from('creators').select('is_verified').eq('user_id', userId).single();
        setIsCreator(data?.is_verified || false);
      }
    };
    if (userId) checkCreatorStatus();
  }, [userId]);

  useEffect(() => {
    if (pathname.startsWith('/recipe')) {
        setPageTitle('Recipe Details');
    } else {
        const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
        const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
        setPageTitle(currentPage ? currentPage.label : 'Recipe');
    }
  }, [pathname, isCreator]);
  
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;

  useEffect(() => {
    if (sessionLoading || isUserDataLoading) return; 
    if (!userId) { router.replace('/auth/login'); return; }
    if (!onboardingComplete) { router.replace('/grocery-onboarding'); return; }
    if (onboardingComplete && !isSubscriptionActive) {
      toast.error("Your subscription is inactive.", { id: "sub-toast" });
      router.replace('/dashboard');
    }
  }, [sessionLoading, isUserDataLoading, userId, onboardingComplete, isSubscriptionActive, router]);
  
  if (sessionLoading || isUserDataLoading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }
  
  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      <div className="flex h-screen">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        <main className="flex-1 overflow-y-auto px-4 max-w-7xl mx-auto main-content-padding">
          {/* Wrap content in Suspense because we use SearchParams in the child */}
          <Suspense fallback={<CustomLoader />}>
            <RecipeLayoutContent 
                theme={theme} 
                toggleTheme={toggleTheme} 
                subscriptionStatus={subscriptionStatus} 
                trialEndsAt={trialEndsAt} 
                pageTitle={pageTitle}
                userNickname={userNickname}
                onboardingComplete={onboardingComplete}
            >
              {children}
            </RecipeLayoutContent>
          </Suspense>
        </main>
      </div>
    </div>
  );
}