"use client";
import React, { useState, useEffect } from "react";

interface PriceAlert {
  woolworths_product_id: string;
  product_name: string;
  was_price: string;
  price: string;
  save_amount: string;
}

interface PriceAlertsProps {
  theme: "light" | "dark";
  apiUrl?: string;
}

export default function PriceAlerts({
  theme,
  apiUrl = process.env.NEXT_PUBLIC_API_URL || "",
}: PriceAlertsProps) {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPriceAlerts() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${apiUrl}/price_alerts`, {
          credentials: "include",
        });
        const text = await res.text();
        let data: any;
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(`HTTP ${res.status}: ${text}`);
        }
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        setAlerts(data.alerts || []);
      } catch (e: any) {
        console.error("PriceAlerts fetch error", e);
        setError(e.message || "Failed to load price alerts");
      } finally {
        setLoading(false);
      }
    }
    fetchPriceAlerts();
  }, [apiUrl]);

  if (loading)
    return (
      <div className="py-4 text-center text-gray-500">
        Loading price alerts...
      </div>
    );
  if (error)
    return (
      <div className="py-4 text-center text-red-500">{error}</div>
    );

  return (
    <div
      className={
        theme === "dark"
          ? "bg-gradient-to-br from-emerald-500/30  border border-gray-700 shadow-sm backdrop-blur-md rounded-xl p-4"
          : "bg-gradient-to-br from-emerald-500/30  border border-gray-200 shadow-sm backdrop-blur-md rounded-xl p-4"
      }
    >
      <h3
        className={
          theme === "dark"
            ? "text-lg font-medium mb-4 text-gray-200"
            : "text-lg font-medium mb-4 text-slate-800"
        }
      >
        Price Alerts
      </h3>

      <div className="space-y-3">
        {alerts.length === 0 && (
          <p className={theme === "dark" ? "text-gray-400" : "text-gray-500"}>
            No current specials for your items.
          </p>
        )}
        {alerts.map((alert, i) => (
          <div
            key={i}
            className={
              theme === "dark"
                ? "bg-gray-700 rounded-lg p-3"
                : "bg-slate-50 rounded-lg p-3"
            }
          >
            <div className="flex justify-between items-center">
              <p
                className={
                  theme === "dark"
                    ? "font-medium text-gray-300"
                    : "font-medium text-slate-800"
                }
              >
                {alert.product_name}
              </p>
              <div className="flex items-center">
                <span
                  className={
                    theme === "dark"
                      ? "line-through text-gray-500 text-xs mr-2"
                      : "line-through text-slate-400 text-xs mr-2"
                  }
                >
                  {alert.was_price}
                </span>
                <span
                  className={
                    theme === "dark"
                      ? "text-teal-400 text-sm"
                      : "text-emerald-600 text-sm"
                  }
                >
                  {alert.price}
                </span>
              </div>
            </div>
            <p
              className={
                theme === "dark"
                  ? "text-xs text-gray-500"
                  : "text-xs text-slate-500"
              }
            >
              You save {alert.save_amount}
            </p>
          </div>
        ))}
      </div>

      <button
        onClick={() => window.location.reload()}
        className={
          theme === "dark"
            ? "w-full mt-4 bg-gray-700 hover:bg-gray-600 text-teal-400 text-sm py-2 rounded-lg transition-colors"
            : "w-full mt-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm py-2 rounded-lg transition-colors"
        }
      >
        Refresh Alerts
      </button>
    </div>
  );
}
