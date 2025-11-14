// /app/creator/layout.tsx

"use client";

import React from 'react';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { useUserData } from "@/contexts/UserDataContext";
import Sidebar from '@/app/components/Sidebar';
import NavBar from '@/app/components/Header';
import CustomLoader from '../components/CustomLoader';
import { useSupabase } from '../supabase-provider'; // Import useSupabase

// This component will wrap all pages inside the /creator directory
export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Use the session from the hook, not the one from context yet
  const { session, isLoading: sessionLoading } = useSupabase();
  const { 
    theme, 
    toggleTheme, 
    userNickname, 
    onboardingComplete, 
    subscriptionStatus, 
    trialEndsAt,
    isLoading: isUserDataLoading 
  } = useUserData();

  // Show a full-page loader while checking session
  if (sessionLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <CustomLoader size={48} />
      </div>
    );
  }

  // === NO SESSION: Show Auth Page (Fixes Black Bars) ===
  // If there is no session, show a clean, centered layout for the auth form.
  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        {children}
      </div>
    );
  }

  // === SESSION EXISTS: Show Creator Hub ===
  // If a session exists, show the full app layout.
  
  // Show loader while user data is loading
  if (isUserDataLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
  
      </div>
    );
  }

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} min-h-screen`}>
      <NavBar theme={theme} toggleTheme={toggleTheme} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
      <div className="flex h-screen pt-12">
        <div className="hidden lg:block">
          <Sidebar theme={theme} userName={userNickname} onboardingComplete={onboardingComplete} stats={{}} subscriptionStatus={subscriptionStatus} trialEndsAt={trialEndsAt} />
        </div>
        <main className="flex-1 overflow-y-auto p-6 lg:p-10">
          {/* The max-w-7xl was in your cookbook layout, 
            but the creator page itself has it. Removing from here 
            to avoid double-width constraints. The page itself will handle it.
          */}
          {children}
        </main>
      </div>
    </div>
  );
}