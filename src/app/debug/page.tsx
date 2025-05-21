// app/debug-groceries/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import ShopProductCard from "../components/ShopProductCard";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:5000";

interface GroceryItem {
  id: number;
  item_name: string;
  price: string;
  image_url: string | null;
  woolworths_product_id: string | null;
  coles_product_id: string | null;
  category: string;
  estimated_next_purchase?: string;
  predicted_quantity?: string;
}

export default function DebugGroceries() {
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [pJson, oJson] = await Promise.all([
          fetch(`${API_BASE}/get_predicted_groceries`, {
            credentials: "include",
          }).then(r => r.json()),
          fetch(`${API_BASE}/get_ordered_groceries`, {
            credentials: "include",
          }).then(r => r.json()),
        ]);

        console.log("🔍 /get_predicted_groceries:", pJson);
        console.log("🔍 /get_ordered_groceries:",   oJson);

        const pg = pJson.predicted_groceries || {};
        const og = oJson.ordered_groceries   || {};

        const flat = [
          ...Object.values(pg).flat(),
          ...Object.values(og).flat(),
        ];

        console.log("🔍 debug flat items:", flat);
        setItems(flat);
      } catch (e: any) {
        console.error(e);
        setError(e.message);
      }
    }
    load();
  }, []);

  if (error) return <div className="p-8 text-red-500">Error: {error}</div>;
  if (!items.length) return <div className="p-8">No items loaded</div>;

  return (
    <div className="p-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {items.map(item => (
        <ShopProductCard
          key={item.id}
          id={item.id}
          image_url={item.image_url}
          product_name={item.item_name}
          price={parseFloat(item.price as string) || 0}
          was_price={undefined}
          save_amount={undefined}
          category={item.category}
          selectedQuantity={0}
          onQuantityChange={() => {}}
          theme="light"
          woolworths={!!item.woolworths_product_id}
          coles={!!item.coles_product_id}
          estimated_next_purchase={item.estimated_next_purchase}
          predicted_quantity={
            item.predicted_quantity
              ? Math.ceil(Number(item.predicted_quantity))
              : 0
          }
        />
      ))}
    </div>
  );
}
