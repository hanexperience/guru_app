"use client";
import React, { useState, useEffect } from "react";
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import RewardsTabs, { RewardExperience } from "../components/rewards/RewardsTabs";
import { MapPin, Star, Users, TrendingUp, Award, Gift } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import RewardsAndExpansionModule from '../components/WeAreExpanding';

import { useUserData } from "@/contexts/UserDataContext";
import CustomLoader from '../components/CustomLoader';

export default function RewardsPage() {
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  
  const {
    isLoading: isUserDataLoading,
    userNickname,
    subscriptionStatus,
    trialEndsAt,
    theme,
    toggleTheme,
    onboardingComplete
  } = useUserData();

  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [experiences, setExperiences] = useState<RewardExperience[]>([]);
  const [userPoints, setUserPoints] = useState(0);
  const [isLoadingPageData, setIsLoadingPageData] = useState(true);

  useEffect(() => {
    if (!userId) {
      setIsLoadingPageData(false);
      return;
    }

    const fetchRewardsData = async () => {
      try {
        const [locationRes, experiencesRes, pointsRes] = await Promise.all([
          supabase.from("users").select("location").eq("user_id", userId).single(),
          supabase.from('experiences').select('*'),
          supabase.from('rewards').select('points').eq('user_id', userId)
        ]);

        if (locationRes.data) { setUserLocation(locationRes.data.location); }
        if (experiencesRes.data) { setExperiences(experiencesRes.data as RewardExperience[]); }
        if (pointsRes.data) { setUserPoints(pointsRes.data.reduce((sum, r) => sum + r.points, 0)); }

      } catch (error) {
        console.error("Error fetching rewards page data:", error);
      } finally {
        setIsLoadingPageData(false);
      }
    };

    fetchRewardsData();
  }, [userId]);

  const userStats = { totalRedeemed: 12, pointsEarned: 1540, rank: 5, streakDays: 14 };

  if (sessionLoading || isUserDataLoading || isLoadingPageData) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50"}`}>
        <CustomLoader className="mr-3" size={48} speed="fast" />
      </div>
    );
  }

 return (
    <div className={`min-h-screen ${theme === "light" ? "bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50" : "bg-gray-900"} text-gray-900`}>
        <NavBar 
          theme={theme} 
          toggleTheme={toggleTheme} 
          subscriptionStatus={subscriptionStatus}
          trialEndsAt={trialEndsAt}
        />
        <div className="flex h-screen pt-16">
          <div className="hidden lg:block">
            <Sidebar
              theme={theme}
              userName={userNickname}
              stats={{ totalItems: 0, totalPrice: 0, predictedSavings: 0 }}
              subscriptionStatus={subscriptionStatus}
              trialEndsAt={trialEndsAt}
              onboardingComplete={onboardingComplete}
            />
          </div>
        
          <main className="flex-1 p-4 md:p-6 pb-24 lg:pb-6 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-6">
              <RewardsAndExpansionModule />     

              {/* --- CORRECTED LAYOUT SECTION --- */}
              <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
                
                {/* Main Content: Rewards Tabs */}
                <div className="lg:col-span-2">
                  <RewardsTabs 
                    availableExperiences={experiences} 
                    userPoints={userPoints}
                    userLocation={userLocation}
                  />
                </div>
              </div>
               {/* Stats Bar */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { icon: <TrendingUp className="w-6 h-6 text-blue-500" />, label: "Points Earned", value: userStats.pointsEarned.toLocaleString(), change: "+125 this week" },
                  { icon: <Award className="w-6 h-6 text-purple-500" />, label: "Experiences", value: experiences.length.toString(), change: "local partners" },
                  { icon: <Users className="w-6 h-6 text-green-500" />, label: "Community Rank", value: `#${userStats.rank}`, change: "+2 positions" },
                  { icon: <Star className="w-6 h-6 text-yellow-500" />, label: "Streak", value: `${userStats.streakDays} days`, change: "Keep it up!" },
                ].map((stat, index) => (
                  <div key={index} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      {stat.icon}
                      <span className="text-2xl font-bold text-gray-800">{stat.value}</span>
                    </div>
                    <div className="text-sm text-gray-600">{stat.label}</div>
                    <div className="text-xs text-green-600 mt-1">{stat.change}</div>
                  </div>
                ))}
              </div>
            </div>
          </main>
        </div>
    </div>
  );
}