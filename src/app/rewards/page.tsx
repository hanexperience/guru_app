"use client";
import { useState } from "react";
import {
  Gift,
  Target,
  TrendingUp,
  Clock,
  ChevronRight,
  Award,
} from "lucide-react";
import NavBar from "../components/Header";
import Sidebar from "../components/Sidebar";
import Image from 'next/image';


export default function Page() {
  // Tab state for rewards
  const [activeTab, setActiveTab] = useState<"available" | "progress" | "history">("available");
  // Light/dark theme state
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  // TODO: replace with real user from your auth/session
  const userName = "Guest";

  const availableExperiences = [
    { id: 1, title: "Spa Day Retreat", description: "Relax with a full day of pampering at Serenity Spa", points: 350, savings: "$75", expires: "May 30, 2025", image: "/images/spa.jpg" },
    { id: 2, title: "Wine Tasting Tour", description: "Sample premium wines at three local vineyards", points: 275, savings: "$60", expires: "June 15, 2025", image: "/images/winetasting.jpg" },
    { id: 3, title: "Cooking Class", description: "Learn gourmet techniques from a professional chef", points: 200, savings: "$45", expires: "July 10, 2025", image: "/images/cooking.jpg", },
  ];

  const redeemHistory = [
    { id: 101, title: "Movie Night Tickets", description: "Two premium tickets to any showing", redeemedDate: "March 15, 2025", points: 150 }
  ];

  return (
    <div className={`min-h-screen ${theme === "light" ? "bg-gray-100" : "bg-gray-900"} text-gray-900`}>
      {/* Top Nav */}
      <NavBar theme={theme} toggleTheme={toggleTheme} />

      <div className="flex h-screen pt-16">
        {/* Sidebar */}
        <Sidebar theme={theme} userName={userName} />

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="p-6 bg-white rounded-lg shadow">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Reward Experiences</h2>
              <div className="flex items-center">
                <div className="flex items-center mr-4 bg-green-100 px-3 py-2 rounded-lg">
                  <Award className="text-green-600 mr-2" size={20} />
                  <span className="font-medium text-green-600">100 Points Available</span>
                </div>
                <button className="bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg flex items-center">
                  <TrendingUp size={18} className="mr-2" />
                  <span>Boost Savings</span>
                </button>
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-lg mb-6">
              <div className="flex items-start">
                <Gift className="text-green-600 mr-3 mt-1" size={24} />
                <div>
                  <h3 className="text-lg font-medium text-gray-800">
                    Unlock Unforgettable Experiences with Your Savings
                  </h3>
                  <p className="text-gray-600">
                    Every dollar you save earns points towards exclusive local experiences. Partner with us to turn grocery savings into memorable moments!
                  </p>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex border-b border-gray-200">
                <button
                  className={`py-2 px-4 font-medium ${activeTab === 'available' ? 'text-green-600 border-b-2 border-green-500' : 'text-gray-500'}`}
                  onClick={() => setActiveTab('available')}
                >
                  Available Experiences
                </button>
                <button
                  className={`py-2 px-4 font-medium ${activeTab === 'progress' ? 'text-green-600 border-b-2 border-green-500' : 'text-gray-500'}`}
                  onClick={() => setActiveTab('progress')}
                >
                  Points Progress
                </button>
                <button
                  className={`py-2 px-4 font-medium ${activeTab === 'history' ? 'text-green-600 border-b-2 border-green-500' : 'text-gray-500'}`}
                  onClick={() => setActiveTab('history')}
                >
                  Redemption History
                </button>
              </div>
            </div>

            {activeTab === 'available' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableExperiences.map(exp => (
                  <div key={exp.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                    <Image
                        src={exp.image}
                        alt={exp.title}
                        width={400}
                        height={300}
                        className="w-full h-40 object-cover"
                        />

                    <div className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-gray-800">{exp.title}</h3>
                        <div className="bg-green-100 text-green-700 px-2 py-1 rounded text-sm font-medium">
                          {exp.points} points
                        </div>
                      </div>
                      <p className="text-gray-600 text-sm mb-3">{exp.description}</p>
                      <div className="flex items-center text-sm text-gray-500 mb-4">
                        <Target size={16} className="mr-1" />
                        <span>Savings equivalent: {exp.savings}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock size={16} className="mr-1" />
                          <span>Expires: {exp.expires}</span>
                        </div>
                        <button className={`px-3 py-1 rounded-lg flex items-center text-sm ${exp.points <= 100 ? 'bg-green-500 hover:bg-green-600 text-white' : 'bg-gray-200 text-gray-500 cursor-not-allowed'}`}>
                          <span>{exp.points <= 100 ? 'Redeem' : 'Need More Points'}</span>
                          <ChevronRight size={16} className="ml-1" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'progress' && (
              <div className="bg-white p-6 rounded-lg">
                {/* …progress markup… */}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="bg-white rounded-lg">
                {/* …history markup… */}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
