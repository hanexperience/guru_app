import React, { useState, useMemo, useTransition } from "react";
import EnhancedControls from "../components/EnhancedControls";
import ShopProductCard from "../components/ShopProductCard";
import ShopProductsSection, { Vendor, ShopProduct } from "./ShopProductsSection";
import { GroceriesData, SelectedItem } from "./smart_groceries";

export type ViewMode = "predicted" | "saved" | "shop";

export interface CombinedShopViewProps {
  groceries: GroceriesData;
  orderedGroceries: GroceriesData;
  shopProductsByVendor: Record<Vendor, ShopProduct[]>;
  handleShopProductsUpdate: (
    items: (ShopProduct & { vendor: Vendor })[],
    vendor: Vendor
  ) => void;
  selectedItems: Record<number, SelectedItem>;
  handleQuantityChange: (id: number, delta: number, price?: number) => void;
  filteredCategory: string;
  setFilteredCategory: (cat: string) => void;
  handleSelectAll: () => void;
  handleSelectNone: () => void;
  categories: string[];
  theme: "light" | "dark";
}

export default function CombinedShopView({
  groceries,
  orderedGroceries,
  shopProductsByVendor,
  handleShopProductsUpdate,
  selectedItems,
  handleQuantityChange,
  filteredCategory,
  setFilteredCategory,
  handleSelectAll,
  handleSelectNone,
  categories,
  theme,
}: CombinedShopViewProps) {
  const [selectedTab, setSelectedTab] = useState<ViewMode>("predicted");
  const [viewMode, setViewMode] = useState<ViewMode>("predicted");
  const [isPending, startTransition] = useTransition();
  const [vendor, setVendor] = useState<Vendor>("woolworths");

  const handleTabClick = (tab: ViewMode) => {
    setSelectedTab(tab);
    startTransition(() => setViewMode(tab));
  };

  // Exclude "all" from category sections when in predicted/saved views
  const visibleCategories = useMemo(
    () =>
      categories
        .filter(cat => cat !== "all")
        .filter(cat => filteredCategory === "all" || cat === filteredCategory),
    [categories, filteredCategory]
  );

  const predictedItemsByCat = useMemo(() => {
    const m: Record<string, ShopProduct[]> = {};
    for (const cat of visibleCategories) {
      const raw = groceries[cat] ?? [];
      m[cat] = Array.isArray(raw) ? raw : Object.values(raw);
    }
    return m;
  }, [groceries, visibleCategories]);

  const savedItemsByCat = useMemo(() => {
    const m: Record<string, ShopProduct[]> = {};
    for (const cat of visibleCategories) {
      const raw = orderedGroceries[cat] ?? [];
      m[cat] = Array.isArray(raw) ? raw : Object.values(raw);
    }
    return m;
  }, [orderedGroceries, visibleCategories]);

  const itemsByCat = viewMode === "predicted" ? predictedItemsByCat : savedItemsByCat;

  return (
    <div className={`p-4 ${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>
      <EnhancedControls
        filteredCategory={filteredCategory}
        setFilteredCategory={setFilteredCategory}
        categories={categories}
        listView={selectedTab}
        setListView={handleTabClick}
        handleSelectAll={handleSelectAll}
        handleSelectNone={handleSelectNone}
        vendor={vendor}
        setVendor={setVendor}
      />

      {(selectedTab !== viewMode || isPending) ? (
        <div className="py-8 text-center">Loading…</div>
      ) : viewMode !== "shop" ? (
        visibleCategories.map(cat => {
          // 1) grab the raw array (or empty)
          const items = itemsByCat[cat] || [];
          // 2) early-skip empty
          if (!items.length) return null;
        
          return (
            <section key={cat} className="mb-8">
              <h2 className="text-lg font-semibold mb-4 capitalize">
                {cat.replace(/_/g, " ")}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                {/*
                  3) FILTER OUT ANY null/undefined
                     then safely map
                */}
                {items
                  .filter((i): i is NonNullable<typeof i> => i != null)
                  .map(item => {
                    const priceNum = parseFloat(item.price as string) || 0;
                    const imageUrl =
                      item.image_url ||
                      /* …fallback logic… */ "/api/placeholder/200/200";
        
                    return (
                      <ShopProductCard
                        key={item.id} 
                        id={item.id} 
                        image_url={imageUrl}
                        product_name={item.item_name}
                        price={priceNum}
                        category={item.category}
                        selectedQuantity={selectedItems[item.id]?.quantity || 0} // item.id must be db_id
                        onQuantityChange={(id, delta) => // id from ShopProductCard is db_id
                          handleQuantityChange(id, delta, priceNum)
                        }
                        theme={theme}
                        woolworths={Boolean(item.woolworths_product_id)}
                        coles={Boolean(item.coles_product_id)}
                        estimated_next_purchase={item.estimated_next_purchase}
                        predicted_quantity={Math.ceil(
                          Number(item.predicted_quantity) || 0
                        )}
                      />
                    );
                  })}
              </div>
            </section>
          );
        })
        
      ) : (
        <ShopProductsSection
          initialVendor={vendor}
          onShopProductsUpdate={items =>
            handleShopProductsUpdate(
              items.map(p => ({ ...p, vendor })),
              vendor
            )
          }
          theme={theme}
          selectedItems={selectedItems}
          onQuantityChange={handleQuantityChange}
        />
      )}
    </div>
  );
}
