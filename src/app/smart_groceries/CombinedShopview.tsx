import React, { useMemo } from "react";
import EnhancedControls, { AppViewMode } from "../components/EnhancedControls"; // Import AppViewMode
import ShopProductCard from "../components/ShopProductCard";
import ShopProductsSection, { Vendor, ShopProduct } from "./ShopProductsSection";
import GlobalPriceComparisonView, { CatalogEntry } from "./GlobalPriceComparisonView"; // Import GlobalPriceComparisonView and CatalogEntry
import { GroceryItem, GroceriesData, SelectedItem } from "./smart_groceries"; // Make sure GroceryItem is exported and imported

// Update ViewMode to use AppViewMode from EnhancedControls
export type ViewMode = AppViewMode;

export interface CombinedShopViewProps {
  // Data
  groceries: GroceriesData;
  orderedGroceries: GroceriesData;
  selectedItems: Record<number, SelectedItem>;
  
  // Handlers from parent
  handleQuantityChange: (id: number, delta: number, price?: number) => void;
  handleShopProductsUpdate: (items: (ShopProduct & { vendor: Vendor })[], vendor: Vendor) => void;

  // State for controls
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  filteredCategory: string;
  setFilteredCategory: (cat: string) => void;
  predictedVendorFilter: "all" | "woolworths" | "coles";
  setPredictedVendorFilter: (val: "all" | "woolworths" | "coles") => void;
  
  // Selection handlers
  handleSelectAll: () => void;
  handleSelectNone: () => void;
  
  // Other props
  categories: string[]; // This refers to predicted categories (e.g., 'dairy', 'meat')
  theme: "light" | "dark";
  userId: string | null;

  // Props specifically for GlobalPriceComparisonView
  catalog: CatalogEntry[];
  comparisons: Record<number, { woolworths?: number | string; coles?: number | string }>;
  onComparisonToggle: (id: number, store: "woolworths" | "coles") => void;
  // onBack is handled by setViewMode, so not explicitly passed here
}

export default function CombinedShopView({
  groceries,
  orderedGroceries,
  selectedItems,
  handleQuantityChange,
  handleShopProductsUpdate,
  viewMode, // Updated prop name
  setViewMode, // Updated prop name
  filteredCategory,
  setFilteredCategory,
  predictedVendorFilter,
  setPredictedVendorFilter,
  handleSelectAll,
  handleSelectNone,
  categories,
  theme,
  userId,
  catalog, // New prop
  comparisons, // New prop
  onComparisonToggle, // New prop
}: CombinedShopViewProps) {
  
  const isPastOrdersView = viewMode === 'predicted' && filteredCategory === "All Past Orders";
  const sourceData = isPastOrdersView ? orderedGroceries : groceries;

  const listItemsByCat = useMemo(() => {
    // Only process for 'predicted' view, not for 'shop' or 'compare'
    if (viewMode !== 'predicted') return {}; 

    const allItemsFromSource = Object.values(sourceData).flat().filter(Boolean);
    
    // De-duplication Logic remains the same
    const uniqueItems = new Map<string, GroceryItem>();
    for (const item of allItemsFromSource) {
      const normalizedName = item.item_name.toLowerCase().trim();
      
      if (uniqueItems.has(normalizedName)) {
        const existingItem = uniqueItems.get(normalizedName)!;
        existingItem.woolworths_product_id = existingItem.woolworths_product_id || item.woolworths_product_id;
        existingItem.coles_product_id = existingItem.coles_product_id || item.coles_product_id;
        // Also merge the prices field to ensure it's populated
        existingItem.prices.woolworths = existingItem.prices.woolworths.length ? existingItem.prices.woolworths : item.prices.woolworths;
        existingItem.prices.coles = existingItem.prices.coles.length ? existingItem.prices.coles : item.prices.coles;
      } else {
        uniqueItems.set(normalizedName, { ...item });
      }
    }
    let allItems = Array.from(uniqueItems.values());

    // Filtering logic remains the same
    if (filteredCategory !== "All Categories" && !isPastOrdersView) {
      allItems = allItems.filter(item => item.category === filteredCategory);
    }
    
    if (predictedVendorFilter !== "all" && !isPastOrdersView) {
        allItems = allItems.filter(item => {
            if (predictedVendorFilter === 'woolworths') return !!item.woolworths_product_id;
            if (predictedVendorFilter === 'coles') return !!item.coles_product_id;
            return false;
        });
    }

    const grouped: Record<string, any[]> = {};
    for (const item of allItems) {
        const cat = item.category || 'uncategorized';
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(item);
    }
    return grouped;
  }, [sourceData, filteredCategory, predictedVendorFilter, isPastOrdersView, viewMode]); // Added viewMode to dependencies
  
  const visibleCategories = Object.keys(listItemsByCat).sort();

  return (
    <div className={`p-4 ${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"}`}>
      <EnhancedControls
        filteredCategory={filteredCategory}
        setFilteredCategory={setFilteredCategory}
        predictedCategories={categories} // Use predictedCategories prop for clarity
        viewMode={viewMode} // Pass updated prop name
        setViewMode={setViewMode} // Pass updated prop name
        handleSelectAll={handleSelectAll}
        handleSelectNone={handleSelectNone}
        predictedVendorFilter={predictedVendorFilter}
        setPredictedVendorFilter={setPredictedVendorFilter}
        // These props are specifically for "Shop Online" view, will be passed but used conditionally
        shopVendor={"woolworths"} // Placeholder, will be managed in page.tsx if needed
        setShopVendor={() => {}} // Placeholder
        departments={[]} // Placeholder
        categories={[]} // Placeholder
        subCategories={[]} // Placeholder
        selectedDepartmentId={null} // Placeholder
        selectedCategoryId={null} // Placeholder
        selectedSubCategoryId={null} // Placeholder
        onShopCategoryChange={() => {}} // Placeholder
        specialsSubFilter={""} // Placeholder
        onSpecialsSubFilterChange={() => {}} // Placeholder
        onSearchSubmit={() => {}} // Placeholder
        pastOrderProductIds={new Set()} // Placeholder
        loadingPastOrders={false} // Placeholder
        userId={userId} // Pass userId
        isPastOrdersView={isPastOrdersView} // Pass isPastOrdersView
      />

      {viewMode === 'predicted' ? (
         Object.keys(listItemsByCat).length === 0 ? (
          <div className="py-16 text-center text-gray-500 dark:text-gray-400">
            <h3 className="text-xl font-semibold">No Items Found</h3>
            <p className="mt-2">Try adjusting your filters or upload an invoice to get started.</p>
          </div>
         ) : (
            visibleCategories.map(cat => {
              const items = listItemsByCat[cat] || [];
              if (!items.length) return null;
            
              return (
                <section key={cat} className="mb-8">
                  <h2 className="text-xl font-semibold mb-4 capitalize">
                    {cat.replace(/_/g, " ")}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                     {items.map(item => {
                      const woolworthsPrice = item.prices?.woolworths?.[0]?.price;
                      const colesPrice = item.prices?.coles?.[0]?.price;

                      return (
                        <ShopProductCard
                          key={item.id} 
                          id={item.id} 
                          image_url={item.image_url}
                          product_name={item.item_name}
                          // The main price is already the correct one from the backend
                          price={Number(item.price) || 0} 
                          // Pass down the specific vendor prices
                          woolworthsPrice={woolworthsPrice}
                          colesPrice={colesPrice}
                          category={item.category}
                          selectedQuantity={selectedItems[item.id]?.quantity || 0}
                          onQuantityChange={handleQuantityChange}
                          theme={theme}
                          woolworths={!!item.woolworths_product_id}
                          coles={!!item.coles_product_id}
                          estimated_next_purchase={item.estimated_next_purchase}
                          predicted_quantity={isPastOrdersView ? undefined : Math.ceil(Number(item.predicted_quantity) || 0)}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })
         )
      ) : viewMode === 'shop' ? ( // Conditional render for 'shop' view
        <ShopProductsSection
          initialVendor={"woolworths"}
          onShopProductsUpdate={items => handleShopProductsUpdate(items.map(p => ({...p, vendor: "woolworths"})), "woolworths")}
          theme={theme}
          selectedItems={selectedItems}
          onQuantityChange={handleQuantityChange}
          userId={userId}
        />
      ) : ( // Render GlobalPriceComparisonView for 'compare' view
        <GlobalPriceComparisonView
          items={Object.values(groceries).flat().filter(Boolean)} // Use all groceries for comparison
          catalog={catalog}
          selectedItems={comparisons} // Renamed for clarity in price comparison context
          comparisons={comparisons}
          onToggle={onComparisonToggle}
          onBack={() => setViewMode("predicted")} // Go back to predicted view when "Back to List" is clicked
          theme={theme}
        />
      )}
    </div>
  );
}
