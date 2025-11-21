"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react"; 
import { usePathname, useRouter } from "next/navigation"; 
import useSupabaseSession from '@/lib/useSupabaseSession';
import { useUserData } from "@/contexts/UserDataContext";
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";
import NavBar from '@/app/components/Header';
import CustomLoader from '../components/CustomLoader';
import { supabase } from '@/lib/supabaseClient';
import { AnimatePresence } from "framer-motion";
import CookbookTabs from "./components/CookbookTabs";
import CookbookManagerModal from "./components/CookbookManagerModal";
import GuidedTour, { type TourStep } from "../components/GuidedTour";
import CookbookDataProvider from "./CookbookContext";

// 1. KEEP DYNAMIC: Stops build errors.
export const dynamic = "force-dynamic";

export default function CookbookLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { theme, toggleTheme, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt } = useUserData();
  const pathname = usePathname(); 
  const router = useRouter();
  const [isCreator, setIsCreator] = useState(false); 
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const [isCookbookManagerOpen, setIsCookbookManagerOpen] = useState(false);
  const [showCookbookTour, setShowCookbookTour] = useState(false);

  const cookbookTourSteps: TourStep[] = useMemo(() => [
    { emoji: "👋", title: "Welcome!", description: "This is your central hub for all recipes, personal and social. Let's show you around." },
    { emoji: "📖", title: "My Cookbook", description: "This is your personal space. All your saved recipes and custom cookbooks live here.", targetId: "tour-target-personal" },
    { emoji: "🌍", title: "Discover", description: "Explore cookbooks published by other creators and users in the community.", targetId: "tour-target-community" },
    { emoji: "❤️", title: "Following", description: "Follow friends, family, and creators to see their recipes and share your own.", targetId: "tour-target-following" },
    { emoji: "➕", title: "Manage Cookbooks", description: "Click here to create a new cookbook or manage the ones you've already made.", targetId: "tour-target-create-cookbook" },
    { emoji: "🥗", title: "See it in Action", description: "Let's go to a real recipe to show you how to shop for ingredients instantly.", }
  ], []);

  const handleTourStepChange = useCallback((stepIndex: number) => {
    if (stepIndex === 1) router.push('/cookbook');
    else if (stepIndex === 2) router.push('/cookbook/community');
    else if (stepIndex === 3) router.push('/cookbook/following');
    else if (stepIndex === 4) router.push('/cookbook'); 
  }, [router]);

  const handleTourComplete = async () => {
      router.push('/recipe?id=314&tourMode=true'); 
      setShowCookbookTour(false);
  };

  useEffect(() => {
    const checkStatus = async () => {
      if (userId) {
        const { data: creatorData } = await supabase.from('creators').select('is_verified').eq('user_id', userId).single();
        setIsCreator(creatorData?.is_verified || false);
        const { data: userData } = await supabase.from('users').select('has_seen_cookbook_tour').eq('user_id', userId).single();
        if (userData && !userData.has_seen_cookbook_tour) {
            setShowCookbookTour(true);
        }
      }
    };
    checkStatus();
  }, [userId]);

  useEffect(() => {
    const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
    const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
    setPageTitle(currentPage ? currentPage.label : 'Cookbook');
  }, [pathname, isCreator]);
  
  if (sessionLoading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <GuidedTour 
        steps={cookbookTourSteps} 
        isOpen={showCookbookTour} 
        onClose={() => setShowCookbookTour(false)} 
        onComplete={handleTourComplete} 
        onStepChange={handleTourStepChange}
      />
      
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      
      <div className="flex h-screen">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        
        <main className="flex-1 overflow-y-auto bg-transparent">
           <CookbookDataProvider> 
              {/* Mobile header spacer */}
              <div className="w-full h-16 lg:h-12"></div> 
              
              <div className="px-4 max-w-7xl mx-auto main-content-padding pb-24">
                <CookbookTabs onOpenManager={() => setIsCookbookManagerOpen(true)} />
                
                {/* 2. NO SUSPENSE WRAPPER HERE: This stops the 'blank page' flash on navigation */}
                {children}

              </div>

              <AnimatePresence>
                  {isCookbookManagerOpen && (
                    <CookbookManagerModal
                        isOpen={isCookbookManagerOpen}
                        onClose={() => setIsCookbookManagerOpen(false)}
                        onDataRefresh={() => window.location.reload()} 
                    />
                  )}
                </AnimatePresence>
          </CookbookDataProvider>
        </main>
      </div>
    </div>
  );
}