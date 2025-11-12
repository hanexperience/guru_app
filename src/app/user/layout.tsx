// /app/user/layout.tsx

"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation"; 
import useSupabaseSession from '@/lib/useSupabaseSession';
import { useUserData } from "@/contexts/UserDataContext";
import Sidebar, { navItems, creatorNavItem } from "@/app/components/Sidebar"; // <-- Path updated
import NavBar from '@/app/components/Header';
import CustomLoader from '@/app/components/CustomLoader'; // <-- Path updated
import { supabase } from "@/lib/supabaseClient";
import moment from "moment";
import toast from 'react-hot-toast';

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
  const [pageTitle, setPageTitle] = useState('Profile'); // <-- Updated default

  useEffect(() => {
    // This effect determines if the user is a creator
    const checkCreatorStatus = async () => {
      if (userId) {
        const { data } = await supabase
          .from('creators')
          .select('is_verified')
          .eq('user_id', userId)
          .single();
        setIsCreator(data?.is_verified || false);
      }
    };
    if (userId) checkCreatorStatus();
  }, [userId]);

  useEffect(() => {
    // This effect finds the current page title
    if (pathname.startsWith('/user')) {
        setPageTitle('User Profile');
    } else {
        const allNavItems = isCreator ? [...navItems, creatorNavItem] : navItems;
        const currentPage = allNavItems.find(item => pathname.startsWith(item.href));
        setPageTitle(currentPage ? currentPage.label : 'Profile');
    }
  }, [pathname, isCreator]);
  
  // --- Auth & Subscription Redirects ---
  const trialActive = subscriptionStatus === 'trialing' && trialEndsAt && moment(trialEndsAt).isAfter(moment());
  const isSubscriptionActive = subscriptionStatus === 'active' || trialActive;

  useEffect(() => {
    if (sessionLoading || isUserDataLoading) return; // Wait for both
  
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
  
  // --- Loading Screen ---
  if (sessionLoading || isUserDataLoading) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }
  
  // --- The Layout JSX ---
  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <NavBar 
        theme={theme} 
        toggleTheme={toggleTheme} 
        subscriptionStatus={subscriptionStatus} 
        trialEndsAt={trialEndsAt} 
        title={pageTitle} 
      />
      <div className="flex h-screen">
        <div className="hidden lg:block">
          <Sidebar 
            theme={theme} 
            userName={userNickname} 
            onboardingComplete={onboardingComplete}
            stats={{}} // Pass empty stats or remove
            subscriptionStatus={subscriptionStatus}
            trialEndsAt={trialEndsAt}
          />
        </div>
        <main className="flex-1 overflow-y-auto px-4 max-w-7xl mx-auto main-content-padding">
            
          {children}
        </main>
      </div>
    </div>
  );
}