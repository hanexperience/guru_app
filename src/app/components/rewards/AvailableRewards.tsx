"use client";
import React, { useState } from "react";
import Image from "next/image";
import { MapPin, Star, Clock, Heart, Share2, Tag, Filter, Search } from 'lucide-react';

interface RewardExperience {
  id: number;
  title: string;
  description: string;
  points: number;
  savings: string;
  expires: string;
  image: string;
  business: string;
  category: string;
  rating: number;
  distance: string;
}

interface AvailableRewardsProps {
  availableExperiences: RewardExperience[];
  userPoints: number;
}

export default function AvailableRewards({ availableExperiences, userPoints }: AvailableRewardsProps) {
  const [favorites, setFavorites] = useState<number[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState("");
  
  const categories = ["All", ...new Set(availableExperiences.map(exp => exp.category))];
  
  const filteredExperiences = availableExperiences.filter(exp => {
    const matchesCategory = selectedCategory === "All" || exp.category === selectedCategory;
    const matchesSearch = exp.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         exp.business.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const toggleFavorite = (id: number) => {
    setFavorites(prev => 
      prev.includes(id) 
        ? prev.filter(fav => fav !== id)
        : [...prev, id]
    );
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      "Wellness": "bg-green-100 text-green-700",
      "Food & Drink": "bg-orange-100 text-orange-700",
      "Education": "bg-blue-100 text-blue-700",
      "Adventure": "bg-purple-100 text-purple-700",
      "Arts & Crafts": "bg-pink-100 text-pink-700"
    };
    return colors[category] || "bg-gray-100 text-gray-700";
  };

  const canRedeem = (points: number) => userPoints >= points;

  return (
    <div className="space-y-6">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Local Experiences</h2>
          <p className="text-gray-600">Discover amazing rewards from businesses in your community</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search experiences..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <Filter className="w-4 h-4 text-gray-500 flex-shrink-0" />
        {categories.map(category => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex-shrink-0 ${
              selectedCategory === category
                ? "bg-emerald-500 text-white shadow-md"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Experience Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredExperiences.map((exp) => (
          <div key={exp.id} className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100">
            
            {/* Image Section */}
            <div className="relative overflow-hidden">
              <div className="aspect-w-16 aspect-h-10 bg-gray-200">
                <div className="w-full h-48 bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center">
                  <div className="text-center">
                    <Tag className="w-12 h-12 text-emerald-400 mx-auto mb-2" />
                    <div className="text-sm text-emerald-600">{exp.title}</div>
                  </div>
                </div>
              </div>
              
              {/* Overlay buttons */}
              <div className="absolute top-4 right-4 flex gap-2">
                <button
                  onClick={() => toggleFavorite(exp.id)}
                  className={`p-2 rounded-full backdrop-blur-sm transition-all ${
                    favorites.includes(exp.id)
                      ? "bg-red-500 text-white"
                      : "bg-white bg-opacity-80 text-gray-600 hover:bg-opacity-100"
                  }`}
                >
                  <Heart className="w-4 h-4" fill={favorites.includes(exp.id) ? "currentColor" : "none"} />
                </button>
                <button className="p-2 rounded-full bg-white bg-opacity-80 text-gray-600 hover:bg-opacity-100 backdrop-blur-sm transition-all">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

              {/* Category Badge */}
              <div className="absolute top-4 left-4">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(exp.category)}`}>
                  {exp.category}
                </span>
              </div>

              {/* Points Badge */}
              <div className="absolute bottom-4 left-4">
                <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-full px-3 py-1 flex items-center gap-1">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                  <span className="text-sm font-bold text-gray-800">{exp.points} pts</span>
                </div>
              </div>
            </div>

            {/* Content Section */}
            <div className="p-6 space-y-4">
              
              {/* Business Info */}
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <h3 className="font-bold text-lg text-gray-800 group-hover:text-emerald-600 transition-colors">
                    {exp.title}
                  </h3>
                  <div className="flex items-center gap-1 text-sm">
                    <Star className="w-4 h-4 text-yellow-400 fill-current" />
                    <span className="font-medium text-gray-700">{exp.rating}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin className="w-4 h-4" />
                  <span className="font-medium">{exp.business}</span>
                  <span>·</span>
                  <span>{exp.distance}</span>
                </div>
              </div>

              {/* Description */}
              <p className="text-gray-600 text-sm leading-relaxed">{exp.description}</p>

              {/* Savings & Expiry */}
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="bg-green-50 text-green-700 px-2 py-1 rounded-lg font-medium">
                    Save {exp.savings}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-gray-500">
                  <Clock className="w-4 h-4" />
                  <span>Expires {exp.expires}</span>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-2">
                {canRedeem(exp.points) ? (
                  <button className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-medium py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-[1.02] shadow-sm hover:shadow-md">
                    Redeem Experience
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button className="w-full bg-gray-100 text-gray-400 font-medium py-3 px-4 rounded-xl cursor-not-allowed">
                      Need {exp.points - userPoints} more points
                    </button>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div 
                        className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min((userPoints / exp.points) * 100, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredExperiences.length === 0 && (
        <div className="text-center py-12">
          <Tag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-800 mb-2">No experiences found</h3>
          <p className="text-gray-600 mb-4">Try adjusting your search or filter criteria</p>
          <button 
            onClick={() => {
              setSearchTerm("");
              setSelectedCategory("All");
            }}
            className="text-emerald-600 hover:text-emerald-700 font-medium"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}