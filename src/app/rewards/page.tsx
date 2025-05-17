"use client";
import { useState } from "react";
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import RewardsTabs from "../components/rewards/RewardsTabs";
import Leaderboard from '../components/LeaderBoard';

export default function RewardsPage() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const availableExperiences = [
    { id: 1, title: "Spa Day Retreat", description: "Relax with a full day of pampering at Serenity Spa", points: 350, savings: "$75", expires: "May 30, 2025", image: "/images/spa.jpg" },
    { id: 2, title: "Wine Tasting Tour", description: "Sample premium wines at three local vineyards", points: 275, savings: "$60", expires: "June 15, 2025", image: "/images/winetasting.jpg" },
    { id: 3, title: "Cooking Class", description: "Learn gourmet techniques from a professional chef", points: 200, savings: "$45", expires: "July 10, 2025", image: "/images/cooking.jpg" },
  ];

  const userPoints = 100;

  return (
    <div className={`min-h-screen ${theme === "light" ? "bg-gray-100" : "bg-gray-900"} text-gray-900`}>
      <NavBar theme={theme} toggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))} />
      <div className="flex pt-16">
        <Sidebar theme={theme} userName="Guest" />
        <main className="flex-1 p-6 space-y-32">
          <RewardsTabs availableExperiences={availableExperiences} userPoints={userPoints} />
          <Leaderboard limit={5} />
        </main>
      </div>
    </div>
  );
}
