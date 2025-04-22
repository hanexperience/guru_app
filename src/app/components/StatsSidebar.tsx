"use client";
import React from "react";

type StatsSidebarProps = {
  totalItems: number;
  totalPrice: number;
  predictedSavings: number;
};

export default function StatsSidebar({
  totalItems, totalPrice, predictedSavings
}: StatsSidebarProps) {
  const stats = [
    { label: "Total Items", value: totalItems },
    { label: "Total Price", value: `$${totalPrice.toFixed(2)}` },
    { label: "Predicted Savings", value: `$${predictedSavings.toFixed(2)}` }
  ];

  return (
    <div className="mt-8 px-3">
      <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
      <div className="space-y-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-black/30 rounded-lg p-3">
            <p className="text-sm text-gray-400">{s.label}</p>
            <p className="text-xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
