// /app/cookbook/layout.tsx

"use client";


import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation"; 
import useSupabaseSession from '@/lib/useSupabaseSession';
import { useUserData } from "@/contexts/UserDataContext";
import Sidebar, { navItems, creatorNavItem } from "../components/Sidebar";
import NavBar from '@/app/components/Header';
import CustomLoader from '../components/CustomLoader';
import { supabase } from '@/lib/supabaseClient';

export default function CookbookLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { theme, toggleTheme, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt } = useUserData();
  const pathname = usePathname(); 
  const [isCreator, setIsCreator] = useState(false); 
  const [pageTitle, setPageTitle] = useState('Dashboard');

useEffect(() => {
    // This effect determines if the user is a creator to show the correct nav items
    const checkCreatorStatus = async () => {
      if (userId) {
        // This logic will now work because 'supabase' is imported
        const { data } = await supabase
          .from('creators')
          .select('is_verified')
          .eq('user_id', userId)
          .single();
        setIsCreator(data?.is_verified || false);
      }
    };
    checkCreatorStatus();
  }, [userId, supabase]);

  useEffect(() => {
    // This effect finds the current page title from the nav items
    const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
    const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
    setPageTitle(currentPage ? currentPage.label : 'Dashboard');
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
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} title={pageTitle} />
      <div className="flex h-screen">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        <main className="flex-1 overflow-y-auto px-4 max-w-7xl mx-auto main-content-padding">
          {children}
        </main>
      </div>
    </div>
  );
}