"use client";
import React from "react";
import Image from "next/image";

const availableExperiences = [
  { id: 1, title: "Spa Day Retreat", description: "Relax with a full day of pampering at Serenity Spa", points: 350, savings: "$75", expires: "May 30, 2025", image: "/images/spa.jpg" },
  { id: 2, title: "Wine Tasting Tour", description: "Sample premium wines at three local vineyards", points: 275, savings: "$60", expires: "June 15, 2025", image: "/images/winetasting.jpg" },
  { id: 3, title: "Cooking Class", description: "Learn gourmet techniques from a professional chef", points: 200, savings: "$45", expires: "July 10, 2025", image: "/images/cooking.jpg" },
];

export default function AvailableRewards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {availableExperiences.map((exp) => (
        <div key={exp.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
          <Image
            src={exp.image}
            alt={exp.title}
            width={400}
            height={300}
            className="w-full h-40 object-cover"
          />
          <div className="p-4">
            <h3 className="font-bold text-gray-800">{exp.title}</h3>
            <p className="text-gray-600 text-sm mb-3">{exp.description}</p>
            <div className="flex items-center text-sm text-gray-500 mb-4">
              <span>Savings equivalent: {exp.savings}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center text-sm text-gray-500">
                <span>Expires: {exp.expires}</span>
              </div>
              <button className="px-3 py-1 rounded-lg bg-green-500 hover:bg-green-600 text-white text-sm">
                Redeem
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
