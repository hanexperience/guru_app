"use client";
import { useEffect, useState } from "react";

export default function SmartGroceryList() {
  const [groceries, setGroceries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGroceries = async () => {
      const response = await fetch("http://127.0.0.1:5000/predicted_groceries?user_id=123"); // Replace with real user ID
      const data = await response.json();
      setGroceries(data.predicted_groceries);
      setLoading(false);
    };

    fetchGroceries();
  }, []);

  if (loading) return <p className="text-white">Loading...</p>;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white">
      <h1 className="text-3xl font-bold">Your Smart Grocery List</h1>
      <ul className="mt-6 w-96">
        {Object.entries(groceries).map(([category, items]) => (
          <div key={category} className="mt-4">
            <h2 className="text-xl font-semibold">{category}</h2>
            <ul>
              {items.map((item, index) => (
                <li key={index} className="text-gray-300">{item.item_name} - ${item.price}</li>
              ))}
            </ul>
          </div>
        ))}
      </ul>
    </div>
  );
}
