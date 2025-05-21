import React from "react";
import EnhancedControls from "../components/dashboard/EnhancedControls";
import ShopProductCard from "../components/ShopProductCard";
import { motion } from "framer-motion";

// Types
import { GroceryItem, GroceriesData, SelectedItem } from "./smart_groceries";

interface NextShopViewProps {
  groceries: GroceriesData | null;
  orderedGroceries: GroceriesData | null;
  listView: "predicted" | "saved";
  setListView: (view: "predicted" | "saved") => void;
  filteredCategory: string;
  setFilteredCategory: (cat: string) => void;
  selectedItems: { [key: number]: SelectedItem };
  setSelectedItems: React.Dispatch<React.SetStateAction<{ [key: number]: SelectedItem }>>;
  handleQuantityChange: (id: number, change: number, price?: number) => void;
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

    // 1) Flatten all items into a single deduped array,
      const allItems = (listView === "predicted" ? groceries : orderedGroceries) || {};
      const flatItems = Object.values(allItems).flat() as Array<GroceryItem>;
      const itemsToRender = deduplicateItems(
        flatItems.filter(item =>
          filteredCategory === "all" || item.category === filteredCategory
        )
      );
  
    const isDark = theme === 'dark';
  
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

  // Calculate total selected items and total cost
  const totalItems = Object.values(selectedItems).reduce((sum, item) => sum + item.quantity, 0);
  const totalCost = Object.values(selectedItems).reduce(
    (sum, item) => sum + item.quantity * item.price, 
    0
  );

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className={`${isDark ? 'bg-gray-900' : 'bg-gray-50'} p-4 rounded-lg`}>
      <EnhancedControls
        filteredCategory={filteredCategory}
        setFilteredCategory={setFilteredCategory}
        categories={[
           "all",
           ...Array.from(new Set(flatItems.map(i => i.category)))
         ]}
        listView={listView}
        setListView={setListView}
        handleSelectAll={handleSelectAll}
        handleSelectNone={handleSelectNone}
      />

      {/* Summary section */}
      {totalItems > 0 && (
        <motion.div 
          className={`mb-6 p-4 rounded-lg shadow-md ${isDark ? 'bg-gray-800 text-white' : 'bg-white'} flex justify-between items-center`}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h3 className="font-medium">Your selection</h3>
            <p className="text-sm text-gray-500">{totalItems} items</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Total</p>
            <p className="text-xl font-bold">${totalCost.toFixed(2)}</p>
          </div>
        </motion.div>
      )}

      {itemsToRender.length > 0 ? (
        <motion.div 
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          variants={container}
          initial="hidden"
          animate="show"
        >
          {itemsToRender.map((item) => (
            <motion.div key={item.id} variants={item}>
              <ShopProductCard
                id={item.id}
                image_url={item.image_url}
                product_name={item.product_name}
                price={parseFloat(item.price as string) || 0}
                was_price={item.was_price}
                save_amount={item.save_amount}
                category={item.category}
                selectedQuantity={selectedItems[item.id]?.quantity || 0}
                onQuantityChange={handleQuantityChange}
                theme={theme}
                woolworths={!!item.woolworths_product_id}
                coles={!!item.coles_product_id}
                estimated_next_purchase={item.estimated_next_purchase}
                predicted_quantity={Math.ceil(Number(item.predicted_quantity) || 0)}
              />
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <motion.div 
          className={`text-center ${isDark ? 'text-gray-300' : 'text-gray-500'} py-16 rounded-lg border-2 border-dashed ${isDark ? 'border-gray-700' : 'border-gray-200'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <p className="text-xl font-medium mb-2">No items found in this category</p>
          <p className="text-sm">Try selecting a different category or view</p>
        </motion.div>
      )}
    </div>
  );
};

export default NextShopView;