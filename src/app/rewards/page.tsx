"use client";
import React, { useState, useEffect } from "react";

import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import RewardsTabs from "../components/rewards/RewardsTabs";
import { MapPin, Star, Loader, Users, TrendingUp, Award, Gift } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import WeAreExpanding from '../components/WeAreExpanding';
import { RewardExperience } from "../components/rewards/RewardsTabs";

export default function RewardsPage() {
  const { session, userId, loading: sessionLoading } = useSupabaseSession();
  const [userNickname, setUserNickname] = useState<string>("");
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [theme, setTheme] = useState("light");
  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [experiences, setExperiences] = useState<RewardExperience[]>([]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    if (savedTheme) {
      setTheme(savedTheme);
    } else {
      setTheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    }
  }, []);

  useEffect(() => {
    if (userId) {
      const fetchUserData = async () => {
        const { data, error } = await supabase
          .from("users")
          .select("user_nickname, subscription_status, trial_ends_at, location")
          .eq("user_id", userId)
          .single();

        if (error) {
          console.error("Error fetching user data:", error);
        } else if (data) {
          setUserNickname(data.user_nickname || "");
          setSubscriptionStatus(data.subscription_status);
          setTrialEndsAt(data.trial_ends_at);
          setUserLocation(data.location); 
        }
      };
      fetchUserData();
    }
  }, [userId]);

  useEffect(() => {
    const fetchExperiences = async () => {
      const { data, error } = await supabase
        .from('experiences')
        .select('*');

      if (error) {
        console.error("Error fetching experiences:", error);
      } else if (data) {
        setExperiences(data as RewardExperience[]);
      }
    };
    fetchExperiences();
  }, []);

  useEffect(() => {
    localStorage.setItem("theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  if (sessionLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === "dark" ? "bg-gray-900" : "bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50"}`}>
        <Loader size={48} className="animate-spin text-emerald-500" />
      </div>
    );
  }

  const userPoints = 285;
  const userStats = { totalRedeemed: 12, pointsEarned: 1540, rank: 5, streakDays: 14 };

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
            />
          </div>
        
          <main className="flex-1 p-4 md:p-6 pb-24 lg:pb-6">
            <div className="max-w-7xl mx-auto space-y-6">
              <WeAreExpanding />     
              {/* Hero Section */}
              <div className="relative overflow-hidden bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-2xl p-6 md:p-8 text-white shadow-xl">
                  <div className="relative z-10">
                      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                          <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                  <Gift className="w-7 h-7" />
                                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Local Rewards Hub</h1>
                                  <div className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full">BETA</div>
                              </div>
                              <p className="text-md md:text-lg text-emerald-50 max-w-2xl">
                                  Discover exclusive experiences and save. Your points are valuable and ready to use as we grow!
                              </p>
                              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-2">
                                  <div className="flex items-center gap-2">
                                      <MapPin className="w-5 h-5 text-emerald-200" />
                                      <span className="text-emerald-100">Now serving Carrum, Bonbeach, Aspendale & Edithvale</span>
                                  </div>
                              </div>
                          </div>
                          <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-5 w-full lg:w-auto lg:min-w-[220px]">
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
                  <div className="absolute -top-4 -right-4 w-24 h-24 bg-white bg-opacity-10 rounded-full"></div>
                  <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white bg-opacity-5 rounded-full"></div>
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

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="col-span-1 lg:col-span-3">
                  <RewardsTabs 
                    availableExperiences={experiences} 
                    userPoints={userPoints}
                    userLocation={userLocation}
                  />
                </div>
              </div>
                     
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                Community Spotlight
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center shrink-0">
                    <Gift className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">New Partner Alert!</div>
                    <div className="text-sm text-gray-600">Mountain View Yoga just joined</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">Double Points Weekend</div>
                    <div className="text-sm text-gray-600">Earn 2x points this Saturday</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </main>
      </div>
    </div>
  );
}