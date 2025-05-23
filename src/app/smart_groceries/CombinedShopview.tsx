import React, { useState } from "react";
import EnhancedControls from "../components/EnhancedControls";
import ShopProductCard from "../components/ShopProductCard";
import ShopProductsSection, {
  Vendor,
  ShopProduct
} from "./ShopProductsSection";  // <-- ShopProduct now includes `vendor`

// Types imported from your data definitions
import { GroceriesData, SelectedItem } from "./smart_groceries";

export type ViewMode = "predicted" | "saved" | "shop";

export interface CombinedShopViewProps {
  /** Predicted grocery items, keyed by category */
  groceries: GroceriesData | null;
  /** Historical (ordered) grocery items, keyed by category */
  orderedGroceries: GroceriesData | null;
  /** Shop products, separated by vendor */
  shopProductsByVendor: Record<Vendor, ShopProduct[]>;
  /** Handler invoked when shop products change (e.g. cart updates) */
  handleShopProductsUpdate: (
    items: (ShopProduct & { vendor: Vendor })[],  // <-- vendor appended
    vendor: Vendor
  ) => void;
  /** Currently selected quantities/prices */
  selectedItems: Record<number, SelectedItem>;
  /** Adjust quantity for any item (grocery or shop) */
  handleQuantityChange: (
    id: number,
    delta: number,
    price?: number
  ) => void;
  /** Category filter state */
  filteredCategory: string;
  setFilteredCategory: (cat: string) => void;
  /** Bulk selection helpers for predicted mode */
  handleSelectAll: () => void;
  handleSelectNone: () => void;
  /** Available category list, in display order */
  categories: string[];
  /** UI theme */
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
      {/* Controls: Predicted/Saved/Shop + (when Shop) vendor toggle */}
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
        // … your predicted/saved rendering remains unchanged …
        categories
          .filter(cat => filteredCategory === "all" || cat === filteredCategory)
          .map(cat => {
            const items =
              viewMode === "predicted"
                ? groceries?.[cat] || []
                : orderedGroceries?.[cat] || [];
            if (items.length === 0) return null;
            return (
              <section key={cat} className="mb-8">
                <h2 className="text-lg font-semibold mb-4 capitalize">
                  {cat.replace(/_/g, ' ')}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                  {items.map(item => {
                    const priceNum = parseFloat(item.price as string) || 0;
                    return (
                      <ShopProductCard
                        key={item.id}
                        id={item.id}
                        image_url={item.image_url}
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
                        predicted_quantity={
                          Math.ceil(Number(item.predicted_quantity) || 0)
                        }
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
          // 💡 Here's the key: stamp each ShopProduct with its vendor
          onShopProductsUpdate={(items) =>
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
