// /app/cookbook/layout.tsx

"use client";


import React, { useState, useEffect, useCallback } from 'react';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { useUserData } from "@/contexts/UserDataContext";
import Sidebar from '@/app/components/Sidebar';
import NavBar from '@/app/components/Header';
import CustomLoader from '../components/CustomLoader';
import { useRouter } from "next/navigation";

// This component will wrap all pages inside the /cookbook directory
export default function CookbookLayout({
  children,
}: {
  children: React.ReactNode
}) {

  const { userId, loading: sessionLoading } = useSupabaseSession('/auth/login');
  const { theme, toggleTheme, userNickname, onboardingComplete, subscriptionStatus, trialEndsAt } = useUserData();
  const router = useRouter();
    const {
      isLoading: isUserDataLoading,
    } = useUserData();


  useEffect(() => {
  if (sessionLoading || isUserDataLoading) {
    return;
  }

  if (!userId) {
    router.replace('/auth/login');
    return;
  }
  
  // Add onboarding/sub checks if this page needs them
  // ...

}, [sessionLoading, isUserDataLoading, userId, router]);

  if (sessionLoading || isUserDataLoading) {
    return <div className="flex items-center justify-center h-screen"><CustomLoader className="mr-3" size={48} speed="fast" /></div>;
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
      <div className="flex h-screen pt-12">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        <main className="flex-1 overflow-y-auto px-4 pb-12 max-w-7xl mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}