"use client";
import React, { useState, useEffect } from "react"; // Added useEffect
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar"; // Ensure correct import path
import RewardsTabs from "../components/rewards/RewardsTabs";
import Leaderboard from '../components/LeaderBoard';
import { MapPin, Star, Loader, Users, TrendingUp, Award, Gift } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient'; // Import supabase
import useSupabaseSession from '@/lib/useSupabaseSession'; // Import useSupabaseSession
import moment from "moment"; // Import moment


export default function RewardsPage() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const { session, userId, loading: sessionLoading } = useSupabaseSession(); // Get session and userId
  const [userNickname, setUserNickname] = useState<string>(""); // State for username
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null); 

 useEffect(() => {
    if (!userId) return;

    async function fetchUserDataForSidebar() {
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("user_nickname, subscription_status, trial_ends_at")
        .eq("user_id", userId)
        .maybeSingle();

      if (userError) {
        console.error("[ERROR] fetching user data for rewards sidebar:", userError.message);
      } else if (userData) {
        setUserNickname(userData.user_nickname || "");
      }
    }
    fetchUserDataForSidebar();
  }, [userId]);

  // Loading state if session is not ready
  if (sessionLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50"}`}>
        <Loader size={48} className="animate-spin text-emerald-500" />
      </div>
    );
  }

  const availableExperiences = [
    { 
      id: 1, 
      title: "Spa Day Retreat", 
      description: "Relax with a full day of pampering at Serenity Spa", 
      points: 350, 
      savings: "$75", 
      expires: "May 30, 2025", 
      image: "/images/spa.jpg",
      business: "Serenity Spa & Wellness",
      category: "Wellness",
      rating: 4.8,
      distance: "0.3 miles"
    },
    { 
      id: 2, 
      title: "Wine Tasting Tour", 
      description: "Sample premium wines at three local vineyards", 
      points: 275, 
      savings: "$60", 
      expires: "June 15, 2025", 
      image: "/images/winetasting.jpg",
      business: "Valley View Vineyards",
      category: "Food & Drink",
      rating: 4.9,
      distance: "2.1 miles"
    },
    { 
      id: 3, 
      title: "Cooking Class", 
      description: "Learn gourmet techniques from a professional chef", 
      points: 200, 
      savings: "$45", 
      expires: "July 10, 2025", 
      image: "/images/cooking.jpg",
      business: "Chef's Table Academy",
      category: "Education",
      rating: 4.7,
      distance: "1.5 miles"
    },
    { 
      id: 4, 
      title: "Rock Climbing Adventure", 
      description: "Indoor climbing session with equipment included", 
      points: 180, 
      savings: "$35", 
      expires: "June 20, 2025", 
      image: "/images/climbing.jpg",
      business: "Summit Indoor Climbing",
      category: "Adventure",
      rating: 4.6,
      distance: "0.8 miles"
    },
    { 
      id: 5, 
      title: "Artisan Coffee Workshop", 
      description: "Learn latte art and brewing techniques", 
      points: 150, 
      savings: "$30", 
      expires: "July 5, 2025", 
      image: "/images/coffee.jpg",
      business: "Local Grounds Coffee Co.",
      category: "Food & Drink",
      rating: 4.5,
      distance: "0.5 miles"
    },
    { 
      id: 6, 
      title: "Pottery Studio Session", 
      description: "Create your own ceramic masterpiece", 
      points: 225, 
      savings: "$50", 
      expires: "August 1, 2025", 
      image: "/images/pottery.jpg",
      business: "Clay & Craft Studio",
      category: "Arts & Crafts",
      rating: 4.8,
      distance: "1.2 miles"
    }
  ];

  const userPoints = 285;
  const userStats = {
    totalRedeemed: 12,
    pointsEarned: 1540,
    rank: 5,
    streakDays: 14
  };

  return (
    <div className={`min-h-screen ${theme === "light" ? "bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50" : "bg-gray-900"} text-gray-900`}>
      <NavBar theme={theme} toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))} />
      <div className="flex pt-16">
                <Sidebar
          theme={theme}
          userName={userNickname || "Guest"} // Use fetched nickname or "Guest"
          stats={{
            totalItems: 0, // Dummy stats if not fetched
            totalPrice: 0,
            predictedSavings: 0,
          }}

        />
        <main className="flex-1 p-6 space-y-8">
          
          {/* Hero Section */}
          <div className="relative overflow-hidden bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-2xl p-8 text-white shadow-xl">
            <div className="absolute inset-0 bg-black bg-opacity-10"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Gift className="w-8 h-8" />
                    <h1 className="text-3xl font-bold tracking-tight">Local Rewards Hub</h1>
                  </div>
                  <p className="text-lg text-emerald-50 max-w-2xl">
                    Discover amazing experiences from local businesses in your community. 
                    Earn points, unlock rewards, and support your neighborhood gems.
                  </p>
                  <div className="flex items-center gap-6 pt-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-emerald-200" />
                      <span className="text-emerald-100">Downtown Area</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-emerald-200" />
                      <span className="text-emerald-100">2,847 Active Members</span>
                    </div>
                  </div>
                </div>
                
                {/* User Points Card */}
                <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-6 min-w-[200px]">
                  <div className="text-center">
                    <div className="text-3xl font-bold mb-1">{userPoints}</div>
                    <div className="text-emerald-100 text-sm mb-3">Available Points</div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-white bg-opacity-20 rounded-lg p-2">
                        <div className="font-semibold">{userStats.totalRedeemed}</div>
                        <div className="text-emerald-200">Redeemed</div>
                      </div>
                      <div className="bg-white bg-opacity-20 rounded-lg p-2">
                        <div className="font-semibold">#{userStats.rank}</div>
                        <div className="text-emerald-200">Rank</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Decorative Elements */}
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-white bg-opacity-10 rounded-full"></div>
            <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white bg-opacity-5 rounded-full"></div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { icon: <TrendingUp className="w-6 h-6 text-blue-500" />, label: "Points Earned", value: userStats.pointsEarned.toLocaleString(), change: "+125 this week" },
              { icon: <Award className="w-6 h-6 text-purple-500" />, label: "Experiences", value: availableExperiences.length.toString(), change: "6 local partners" },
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

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Rewards Section - Full Width */}
            <div className="col-span-1 lg:col-span-3">
              <RewardsTabs availableExperiences={availableExperiences} userPoints={userPoints} />
            </div>
            <div className="space-y-6">
            </div>
          </div>
           
                        
            {/* Community Spotlight */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                Community Spotlight
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                    <Gift className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">New Partner Alert!</div>
                    <div className="text-sm text-gray-600">Mountain View Yoga just joined</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">Double Points Weekend</div>
                    <div className="text-sm text-gray-600">Earn 2x points this Saturday</div>
                  </div>
                </div>
              </div>
            </div>
        </main>
        
      </div>
    </div>
  );
}