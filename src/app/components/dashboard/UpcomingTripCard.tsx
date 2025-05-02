"use client";

import React from "react";
import { Calendar } from "lucide-react";

export function UpcomingTripCard({ groceries, theme }) {
  const upcomingCardClasses = theme === "dark"
    ? "lg:col-span-2 bg-gray-800 border border-gray-700 shadow-sm backdrop-blur-md rounded-xl p-4"
    : "lg:col-span-2 bg-white border border-gray-200 shadow-sm backdrop-blur-md rounded-xl p-4";

  const upcomingDetailText = theme === "dark"
    ? "text-sm text-gray-400"
    : "text-sm text-slate-500";

  const upcomingHeaderText = theme === "dark"
    ? "text-lg font-medium mb-4 text-gray-200"
    : "text-lg font-medium mb-4 text-slate-800";

  if (!groceries) {
    return (
      <div className={upcomingCardClasses}>
        <p className={upcomingDetailText}>No upcoming shopping trip data available.</p>
      </div>
    );
  }

  const predictedGroceriesList = Object.values(groceries).flat();
  const today = new Date();
  const upcomingItems = predictedGroceriesList.filter(item => new Date(item.estimated_next_purchase) >= today);

  if (upcomingItems.length === 0) {
    return (
      <div className={upcomingCardClasses}>
        <h3 className={upcomingHeaderText}>Upcoming Shopping Trip</h3>
        <p className={upcomingDetailText}>No upcoming shopping trip scheduled.</p>
      </div>
    );
  }

  upcomingItems.sort((a, b) => new Date(a.estimated_next_purchase) - new Date(b.estimated_next_purchase));
  const upcomingDate = upcomingItems[0].estimated_next_purchase;
  const itemsForTrip = upcomingItems.slice(0, 6);

  return (
    <div className={upcomingCardClasses}>
      <h3 className={upcomingHeaderText}>Upcoming Shopping Trip</h3>
      <div className="flex items-center mb-4">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center mr-4 bg-gray-700">
          <Calendar size={20} className="text-gray-300" />
        </div>
        <div>
          <p className="font-medium">{new Date(upcomingDate).toLocaleDateString(undefined, {
            weekday: "long",
            month: "short",
            day: "numeric",
          })}</p>
          <p className={upcomingDetailText}>
            Upcoming Trip • {upcomingItems.length} items
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
        {itemsForTrip.map((item, i) => (
          <div key={i} className="bg-green-50 rounded-lg px-3 py-2 text-sm flex items-center">
            <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
            {item.item_name}
          </div>
        ))}
        {upcomingItems.length > 6 && (
          <div className="bg-green-50 rounded-lg px-3 py-2 text-sm flex items-center">
            <span className="text-slate-500">+{upcomingItems.length - 6} more</span>
          </div>
        )}
      </div>
    </div>
  );
}
