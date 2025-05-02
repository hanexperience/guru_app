"use client";

import React from "react";
import Image from "next/image";

interface Reward {
  id: number;
  title: string;
  description: string;
  image: string;
  savings: string;
  expires: string;
  points: number;
}

interface RewardsSectionProps {
  availableExperiences: Reward[];
}

export function RewardsSection({ availableExperiences = [] }: RewardsSectionProps) {
  if (!availableExperiences.length) {
    return (
      <div className="p-6 text-center text-gray-400">
        No rewards available at the moment.
      </div>
    );
  }

  return (
    <section className="p-6">
      <h2 className="text-2xl font-bold mb-4">Let us reward you</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {availableExperiences.map((exp) => (
          <div key={exp.id} className="bg-white rounded-lg overflow-hidden shadow">
            <Image
              src={exp.image}
              alt={exp.title}
              width={400}
              height={300}
              className="w-full h-40 object-cover"
            />
            <div className="p-4">
              <h3 className="font-semibold text-lg mb-2">{exp.title}</h3>
              <p className="text-gray-600 mb-2">{exp.description}</p>
              <div className="text-sm text-gray-500 mb-2">Savings: {exp.savings}</div>
              <div className="text-sm text-gray-500 mb-4">Expires: {exp.expires}</div>
              <button className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600">
                Redeem for {exp.points} Points
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
