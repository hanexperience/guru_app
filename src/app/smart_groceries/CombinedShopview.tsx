import React, { useState } from "react";
import EnhancedControls from "../components/EnhancedControls";
import ShopProductCard from "../components/ShopProductCard";
import ShopProductsSection, { Vendor, ShopProduct } from "./ShopProductsSection";
import { GroceriesData, SelectedItem } from "./smart_groceries";

export type ViewMode = "predicted" | "saved" | "shop";

export interface CombinedShopViewProps {
  groceries: GroceriesData;
  orderedGroceries: GroceriesData;
  shopProductsByVendor: Record<Vendor, ShopProduct[]>;
  handleShopProductsUpdate: (items: (ShopProduct & { vendor: Vendor })[], vendor: Vendor) => void;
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
  const [viewMode, setViewMode] = useState<ViewMode>("predicted");
  const [vendor, setVendor]     = useState<Vendor>("woolworths");

  return (
    <div className={`p-4 ${theme === "dark" ? "bg-gray-900" : "bg-gray-50"}`}>
      <EnhancedControls
        filteredCategory={filteredCategory}
        setFilteredCategory={setFilteredCategory}
        categories={categories}
        listView={viewMode}
        setListView={setViewMode}
        handleSelectAll={handleSelectAll}
        handleSelectNone={handleSelectNone}
        vendor={vendor}
        setVendor={setVendor}
      />

      {viewMode !== "shop" ? (
        categories
          .filter(cat => filteredCategory === "all" || cat === filteredCategory)
          .map(cat => {
            // Flatten for the "all" bucket
            const sourceData = viewMode === "predicted" ? groceries : orderedGroceries;
            const allItems = Object.values(sourceData ?? {}).flat();

            // Grab the raw slice
            let raw = cat === "all"
              ? allItems
              : viewMode === "predicted"
                ? groceries[cat]
                : orderedGroceries[cat];

            // Normalize to an array
            let items: typeof allItems;
            if (Array.isArray(raw)) {
              items = raw;
            } else if (raw && typeof raw === "object") {
              items = Object.values(raw);
            } else {
              items = [];
            }

            if (!items.length) return null;

            return (
              <section key={cat} className="mb-8">
                <h2 className="text-lg font-semibold mb-4 capitalize">
                  {cat.replace(/_/g, " ")}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                  {items.map(item => {
                    const priceNum = parseFloat(item.price as string) || 0;

                     // 🔍 DEBUG: dump every potentially relevant field
                  console.log("🏷️ item:", {
                    id: item.id,
                    item_image_url: item.image_url,
                    wool_id: item.woolworths_product_id,
                    coles_id: item.coles_product_id,
                    shopW_count: shopProductsByVendor.woolworths.length,
                    shopC_count: shopProductsByVendor.coles.length,
                  });

                    // derive the best image URL
                    const imageUrl =
                      item.image_url
                        ? item.image_url
                        : item.woolworths_product_id
                          ? shopProductsByVendor.woolworths
                              .find(p => p.woolworths_product_id === item.woolworths_product_id)
                              ?.image_url
                          : item.coles_product_id
                            ? shopProductsByVendor.coles
                                .find(p => p.coles_product_id === item.coles_product_id)
                                ?.image_url
                            : "/api/placeholder/200/200";

                    return (
                      <ShopProductCard
                        key={item.id}
                        id={item.id}
                        image_url={imageUrl}
                        product_name={item.item_name}
                        price={priceNum}
                        category={item.category}
                        selectedQuantity={selectedItems[item.id]?.quantity || 0}
                        onQuantityChange={(id, delta) =>
                          handleQuantityChange(id, delta, priceNum)
                        }
                        theme={theme}
                        woolworths={!!item.woolworths_product_id}
                        coles={!!item.coles_product_id}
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
