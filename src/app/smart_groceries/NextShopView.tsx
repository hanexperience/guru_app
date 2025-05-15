"use client";

import React from "react";
import ProductCard from "../components/ProductCard";
import EnhancedControls from "../components/dashboard/EnhancedControls";
import ShopProductCard from "../components/ShopProductCard";

// Types
import { GroceryItem, GroceriesData, SelectedItem } from "./SmartGroceries";

interface NextShopViewProps {
  groceries: GroceriesData | null;
  orderedGroceries: GroceriesData | null;
  listView: "predicted" | "saved";
  setListView: (view: "predicted" | "saved") => void;
  filteredCategory: string;
  setFilteredCategory: (cat: string) => void;
  selectedItems: { [key: number]: SelectedItem };
  setSelectedItems: React.Dispatch<React.SetStateAction<{ [key: number]: SelectedItem }>>;
  handleQuantityChange: (id: number, change: number, price: number) => void;
  theme: "light" | "dark";
}


const deduplicateItems = (items: any[]): any[] => {
    const uniqueItems: { [id: number]: any } = {};
    items.forEach((item) => {
      if (!uniqueItems[item.id]) {
        uniqueItems[item.id] = item;
      }
    });
    return Object.values(uniqueItems);
  };
const NextShopView: React.FC<NextShopViewProps> = ({
  groceries,
  orderedGroceries,
  listView,
  setListView,
  filteredCategory,
  setFilteredCategory,
  selectedItems,
  setSelectedItems,
  handleQuantityChange,
  theme,
}) => {
  const source = listView === "predicted" ? groceries ?? {} : orderedGroceries ?? {};

  const itemsToRender = deduplicateItems(
    Object.entries(source)
      .filter(([cat]) => filteredCategory === "all" || cat === filteredCategory)
      .flatMap(([cat, items]) =>
        items.map((item) => ({ ...item, category: cat.trim() }))
      )
  );



  
  const handleSelectAll = () => {
    if (!groceries) return;
    const updated = { ...selectedItems };
    Object.values(groceries).flat().forEach((item) => {
      const price = parseFloat(item.price) || 0;
      const qty = item.predicted_quantity
        ? Math.ceil(Number(item.predicted_quantity))
        : 0;
      updated[item.id] = { quantity: qty, price };
    });
    setSelectedItems(updated);
  };

  const handleSelectNone = () => {
    if (!groceries) return;
    const updated = { ...selectedItems };
    Object.values(groceries).flat().forEach((item) => {
      const prev = updated[item.id] || { price: parseFloat(item.price) || 0, quantity: 0 };
      updated[item.id] = { quantity: 0, price: prev.price };
    });
    setSelectedItems(updated);
  };

  return (
    <div>
      <EnhancedControls
        filteredCategory={filteredCategory}
        setFilteredCategory={setFilteredCategory}
        categories={Object.keys(source)}
        listView={listView}
        setListView={setListView}
        handleSelectAll={handleSelectAll}
        handleSelectNone={handleSelectNone}
      />

      {itemsToRender.length > 0 ? (
        <div className="grid …">
          
          {itemsToRender.map(item => (
            
          <ShopProductCard
          
            key={item.id}
            id={item.id}
            image_url={item.image_url}
            product_name={item.product_name}
            price={parseFloat(item.price as string) || 0}
            category={item.category}
            selectedQuantity={selectedItems[item.id]?.quantity || 0}
            onQuantityChange={(id, delta) =>
              handleQuantityChange(id, delta)
            }
            theme={theme}
            woolworths={!!item.woolworths_product_id}
            coles={!!item.coles_product_id}
            estimated_next_purchase={item.estimated_next_purchase}
            predicted_quantity={Math.ceil(Number(item.predicted_quantity) || 0)}
          />
        ))}
        </div>      ) : (
        <div className="text-center text-gray-400 mt-10">
          No items found in this category.
        </div>
      )}
    </div>
  );
};

export default NextShopView;
