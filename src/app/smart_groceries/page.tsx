"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  User,
  CalendarIcon,
  Heart,
  Settings,
  Receipt,
  Minus,
  Plus,
  ShoppingCart,
  MessageCircle,
  Bell,
  Check,
  Sun,
  Moon,
  Tag,
} from "lucide-react";
import ChatWindow from "@/components/ChatWindow";
import AnimatedLogo from "@/components/AnimatedLogo2";

// Define your API endpoint
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

// Type definitions
export type GroceryItem = {
  id: number;
  item_name: string;
  price: string;
  predicted_quantity?: string;
  woolworths_product_id?: string;
  coles_product_id?: string;
};

export type GroceriesData = Record<string, GroceryItem[]>;
export type SelectedItem = { quantity: number; price: number };

// -----------------------
// 1. Deduplication Utility
// -----------------------
const deduplicateItems = (items: GroceryItem[]) => {
  const uniqueItems: { [id: number]: GroceryItem } = {};
  items.forEach((item) => {
    if (!uniqueItems[item.id]) {
      uniqueItems[item.id] = item;
    }
  });
  return Object.values(uniqueItems);
};

// -----------------------
// 2. Reusable Toggle Component
// -----------------------
type ToggleOption = {
  value: string;
  label: string;
};

type ToggleProps = {
  options: ToggleOption[];
  value: string;
  onChange: (value: string) => void;
  theme: "dark" | "light";
};

const Toggle: React.FC<ToggleProps> = ({ options, value, onChange, theme }) => {
  const toggleWidth = 100 / options.length;
  const activeIndex = options.findIndex((option) => option.value === value);

  return (
    <div
      className={`relative h-10 rounded-full cursor-pointer ${
        theme === "dark" ? "bg-gray-700" : "bg-gray-200"
      }`}
      style={{ width: `${options.length * 80}px` }}
    >
      <motion.div
        className={`absolute top-0.5 bottom-0.5 rounded-full transition-all duration-300 ${
          theme === "dark" ? "bg-blue-500" : "bg-blue-400"
        }`}
        style={{
          width: `${toggleWidth}%`,
          left: `${activeIndex * toggleWidth}%`,
        }}
        layout
      />
      <div className="flex justify-between items-center h-full relative z-10">
        {options.map((option) => (
          <div
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 text-center text-xs font-semibold ${
              value === option.value
                ? "text-white"
                : theme === "dark"
                ? "text-gray-300"
                : "text-gray-600"
            }`}
          >
            {option.label}
          </div>
        ))}
      </div>
    </div>
  );
};

// -----------------------
// 3. ProductCard Component
// -----------------------
type ProductCardProps = {
  item: GroceryItem;
  selectedQuantity: number;
  onQuantityChange: (id: number, change: number, price: number) => void;
  theme: "dark" | "light";
  category?: string;
};

const ProductCard: React.FC<ProductCardProps> = ({
  item,
  selectedQuantity,
  onQuantityChange,
  theme,
  category,
}) => {
  const itemCardClasses =
    theme === "dark"
      ? "bg-gray-800 rounded-lg overflow-hidden shadow-lg"
      : "bg-white rounded-lg overflow-hidden shadow-sm border border-gray-200";

  const quantityToggleClasses =
    theme === "dark"
      ? "w-8 h-8 flex items-center justify-center rounded-lg bg-gray-700 text-white hover:bg-gray-600 transition-colors"
      : "w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-gray-200 text-gray-900 hover:bg-gray-100 transition-colors";

  const categoryBadgeClasses =
    theme === "dark"
      ? "absolute top-2 left-2 px-2 py-1 bg-blue-500/70 text-white text-xs rounded-full backdrop-blur-sm"
      : "absolute top-2 left-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full";

  const woolworthsImageUrl = item.woolworths_product_id
    ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
    : null;
  const colesImageUrl = item.coles_product_id
    ? `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(
        0
      )}/${item.coles_product_id}.jpg`
    : null;
  const productImage =
    woolworthsImageUrl || colesImageUrl || "/api/placeholder/200/200";

  return (
    <motion.div
      className={itemCardClasses}
      whileHover={{ y: -5 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <div className="relative w-full pt-[70%] overflow-hidden">
        <Image
          src={productImage}
          alt={item.item_name}
          fill
          className="object-contain mx-auto"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent"></div>
        {category && (
          <div className={categoryBadgeClasses}>
            <div className="flex items-center space-x-1">
              <Tag size={12} />
              <span>{category}</span>
            </div>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className={`text-sm font-semibold mb-2 line-clamp-2 ${theme === "dark" ? "text-white" : "text-gray-800"}`}>
          {item.item_name}
        </h3>
        <div className="flex justify-between items-center mb-4">
          <span className={`text-lg font-medium ${theme === "dark" ? "text-green-400" : "text-green-600"}`}>
            ${item.price !== "N/A" ? parseFloat(item.price).toFixed(2) : "?"}
          </span>
          <div className="flex space-x-1">
            {item.woolworths_product_id && (
              <div className={`w-5 h-5 rounded-full ${theme === "dark" ? "bg-green-600/30" : "bg-green-100"} flex items-center justify-center`}>
                <span className={`text-xs font-bold ${theme === "dark" ? "text-green-400" : "text-green-700"}`}>W</span>
              </div>
            )}
            {item.coles_product_id && (
              <div className={`w-5 h-5 rounded-full ${theme === "dark" ? "bg-red-600/30" : "bg-red-100"} flex items-center justify-center`}>
                <span className={`text-xs font-bold ${theme === "dark" ? "text-red-400" : "text-red-700"}`}>C</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between bg-gray-800 backdrop-blur-sm rounded-lg p-2">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onQuantityChange(item.id, -1, parseFloat(item.price))}
            className={quantityToggleClasses}
            disabled={selectedQuantity <= 0}
          >
            <Minus size={16} />
          </motion.button>
          <span className="text-lg font-medium text-white">
            {selectedQuantity || 0}
          </span>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => onQuantityChange(item.id, 1, parseFloat(item.price))}
            className={quantityToggleClasses}
          >
            <Plus size={16} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

// -----------------------
// 4. GlobalPriceComparisonView Component
// -----------------------
type GlobalPriceComparisonViewProps = {
  items: GroceryItem[];
  onBack: () => void;
  selectedItems: { [id: number]: { woolworths: boolean; coles: boolean } };
  toggleItemSelection: (itemId: number, store: "woolworths" | "coles") => void;
  priceComparisons: {
    [id: number]: {
      woolworths?: { price: number; availability: boolean };
      coles?: { price: number; availability: boolean };
    };
  };
  theme: "dark" | "light";
};

const GlobalPriceComparisonView = ({
  items,
  onBack,
  selectedItems,
  toggleItemSelection,
  priceComparisons,
  theme,
}: GlobalPriceComparisonViewProps) => {
  const itemCardClasses =
    theme === "dark"
      ? "bg-gray-800 rounded-xl overflow-hidden shadow-lg"
      : "bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200";

      return (
        <div className="rounded-xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Price Comparison</h2>
            <button
              onClick={onBack}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
            >
              Back to List
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const comp = priceComparisons[item.id] || {};
              const woolPrice = comp.woolworths?.price;
              const colesPrice = comp.coles?.price;
    
              // Calculate saving based on which store is selected
              let saving = 0;
              if (selectedItems[item.id]?.woolworths && woolPrice && colesPrice) {
                saving = colesPrice > woolPrice ? colesPrice - woolPrice : 0;
              } else if (selectedItems[item.id]?.coles && woolPrice && colesPrice) {
                saving = woolPrice > colesPrice ? woolPrice - colesPrice : 0;
              }
    
              return (
                <motion.div key={item.id} className={itemCardClasses}>
                  <div className="relative w-full h-48 overflow-hidden">
                    <Image
                      src={
                        item.woolworths_product_id
                          ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
                          : item.coles_product_id
                          ? `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(0)}/${item.coles_product_id}.jpg`
                          : "/api/placeholder/200/200"
                      }
                      alt={item.item_name}
                      fill
                      className="object-contain mx-auto"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent"></div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-lg font-semibold mb-2 line-clamp-2">
                      {item.item_name}
                    </h3>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="rounded-lg p-3 text-center bg-gray-700">
                        <p className="text-sm text-gray-400 mb-1">Woolworths</p>
                        <p className="text-lg font-bold text-green-400">
                          {woolPrice ? `$${woolPrice.toFixed(2)}` : "N/A"}
                        </p>
                      </div>
                      <div className="rounded-lg p-3 text-center bg-gray-700">
                        <p className="text-sm text-gray-400 mb-1">Coles</p>
                        <p className="text-lg font-bold text-red-400">
                          {colesPrice ? `$${colesPrice.toFixed(2)}` : "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toggleItemSelection(item.id, "woolworths")}
                        className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                          selectedItems[item.id]?.woolworths
                            ? "bg-green-600 text-white"
                            : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                        }`}
                      >
                        {selectedItems[item.id]?.woolworths ? (
                          <Check size={20} />
                        ) : (
                          "Woolworths"
                        )}
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toggleItemSelection(item.id, "coles")}
                        className={`flex items-center justify-center py-2 rounded-lg transition-all ${
                          selectedItems[item.id]?.coles
                            ? "bg-red-600 text-white"
                            : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                        }`}
                      >
                        {selectedItems[item.id]?.coles ? (
                          <Check size={20} />
                        ) : (
                          "Coles"
                        )}
                      </motion.button>
                    </div>
                    {/* Show savings if item is selected and a valid saving exists */}
                    {((selectedItems[item.id]?.woolworths && woolPrice && colesPrice) ||
                      (selectedItems[item.id]?.coles && woolPrice && colesPrice)) &&
                      saving > 0 && (
                        <div className="mt-2 text-right">
                          <span className="text-lg font-bold text-green-500">
                            You saved: ${saving.toFixed(2)}
                          </span>
                        </div>
                      )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      );
    };
    

// Helper for global selection toggle in price comparison view
const toggleItemSelectionHelper = (
  itemId: number,
  store: "woolworths" | "coles",
  globalSelection: { [id: number]: { woolworths: boolean; coles: boolean } },
  setGlobalSelection: React.Dispatch<
    React.SetStateAction<{ [id: number]: { woolworths: boolean; coles: boolean } }>
  >
) => {
  setGlobalSelection((prev) => ({
    ...prev,
    [itemId]: {
      ...prev[itemId],
      [store]: !prev[itemId][store],
    },
  }));
};




// -----------------------
// 6. Main SmartGroceries Component
// -----------------------
export default function SmartGroceries() {
  const router = useRouter();
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [groceries, setGroceries] = useState<GroceriesData | null>(null);
  const [orderedGroceries, setOrderedGroceries] = useState<GroceriesData | null>(null);
  const [selectedItems, setSelectedItems] = useState<{ [key: number]: SelectedItem }>({});
  const [filteredCategory, setFilteredCategory] = useState("all");
  const [totalPrice, setTotalPrice] = useState(0);
  const [activeTab, setActiveTab] = useState<"predicted" | "Past">("predicted");
  const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
  const [showInvoiceReminder, setShowInvoiceReminder] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatResponse, setChatResponse] = useState("");
  const [notificationCount, setNotificationCount] = useState(0);
  const [chatLoading, setChatLoading] = useState(false);
  const [showGlobalComparison, setShowGlobalComparison] = useState(false);
  const [selectAllToggle, setSelectAllToggle] = useState(false);
  const [priceComparisonToggle, setPriceComparisonToggle] = useState<"woolworths" | "none" | "coles">("none");
  const [globalSelection, setGlobalSelection] = useState<{ [id: number]: { woolworths: boolean; coles: boolean } }>({});
  const [priceComparisons, setPriceComparisons] = useState<{ [id: number]: { woolworths?: { price: number; availability: boolean }; coles?: { price: number; availability: boolean } } }>({});
  const [predictedSavings, setPredictedSavings] = useState(0);
  const [userName, setUserName] = useState("Your Username");
  const [categories, setCategories] = useState<string[]>([]);
  const [cart, setCart] = useState<{ [key: number]: SelectedItem }>({});
  const [showPriceComparison, setShowPriceComparison] = useState(false);
  // Add at the top with your other state hooks
const [showCart, setShowCart] = useState(false);
const toggleCart = () => setShowCart(prev => !prev);


// -----------------------
// 5. sendToStore Function
// -----------------------
const sendToStore = (store: "woolworths" | "coles") => {
  const selectedData = Object.entries(selectedItems)
    .filter(([id, item]) => item.quantity > 0)
    .map(([id, item]) => ({
      item_name: `Item ${id}`, // Replace with actual item name if available
      vendor_product_code: id, // Replace with actual product code if available
      quantity: item.quantity,
    }));

  if (selectedData.length === 0) {
    alert(`No valid items selected for ${store}!`);
    return;
  }

  window.postMessage(
    {
      action: `sendTo${store.charAt(0).toUpperCase() + store.slice(1)}`,
      items: selectedData,
    },
    "*"
  );
};

  // Load theme
  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "dark";
    setTheme(storedTheme as "dark" | "light");
  }, []);
  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);
  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // Fetch session info
  useEffect(() => {
    async function checkProfileAndInvoices() {
      try {
        const sessionResponse = await fetch(`${API_URL}/check_session`, {
          method: "GET",
          credentials: "include",
        });
        if (sessionResponse.ok) {
          const userData = await sessionResponse.json();
          setUserName(userData.user_id);
          setShowOnboardingReminder(!userData.onboarding_complete);
          const invoiceResponse = await fetch(`${API_URL}/get_user_invoices`, {
            method: "GET",
            credentials: "include",
          });
          if (invoiceResponse.ok) {
            const invoiceData = await invoiceResponse.json();
            setShowInvoiceReminder(invoiceData.invoices?.length === 0);
          } else {
            setShowInvoiceReminder(true);
          }
        }
      } catch (error) {
        console.error("[ERROR] Failed to check profile or invoices:", error);
      }
    }
    checkProfileAndInvoices();
  }, []);

  // Fetch groceries data
  useEffect(() => {
    async function fetchGroceries() {
      try {
        const [predictedRes, orderedRes] = await Promise.all([
          fetch(`${API_URL}/get_predicted_groceries`, { credentials: "include" }),
          fetch(`${API_URL}/get_ordered_groceries`, { credentials: "include" }),
        ]);
        if (!predictedRes.ok || !orderedRes.ok)
          throw new Error("Failed to fetch groceries");
        const predictedData = await predictedRes.json();
        const orderedData = await orderedRes.json();
        setGroceries(predictedData.predicted_groceries);
        setOrderedGroceries(orderedData.ordered_groceries);
      } catch (error) {
        console.error("[ERROR] Fetching groceries failed:", error);
      }
    }
    fetchGroceries();
  }, []);

  // Initialize selectedItems when groceries change
  useEffect(() => {
    if (!selectAllToggle) {
      const initialPredicted = groceries
        ? Object.values(groceries)
            .flatMap((items) =>
              items.map((item) => ({
                [item.id]: {
                  quantity: item.predicted_quantity ? Math.ceil(parseFloat(item.predicted_quantity)) : 0,
                  price: parseFloat(item.price) || 0,
                },
              }))
            )
            .reduce((acc, curr) => ({ ...acc, ...curr }), {})
        : {};
      const initialOrdered = orderedGroceries
        ? Object.values(orderedGroceries)
            .flatMap((items) =>
              items.map((item) => ({
                [item.id]: { quantity: 0, price: parseFloat(item.price) || 0 },
              }))
            )
            .reduce((acc, curr) => ({ ...acc, ...curr }), {})
        : {};
      setSelectedItems({ ...initialOrdered, ...initialPredicted });
    }
  }, [groceries, orderedGroceries, selectAllToggle]);

  // Update selectedItems when selectAllToggle changes
  useEffect(() => {
    const sourceData = activeTab === "predicted" ? groceries : orderedGroceries;
    if (!sourceData) return;
    const newSelectedItems: { [key: number]: SelectedItem } = {};
    Object.values(sourceData).flat().forEach((item) => {
      newSelectedItems[item.id] = {
        quantity: selectAllToggle ? 1 : 0,
        price: parseFloat(item.price) || 0,
      };
    });
    setSelectedItems(newSelectedItems);
  }, [selectAllToggle, groceries, orderedGroceries, activeTab]);

  // Compute total price
  useEffect(() => {
    const total = Object.values(selectedItems).reduce(
      (sum, { quantity, price }) => sum + quantity * price,
      0
    );
    setTotalPrice(total);
  }, [selectedItems]);

  
  useEffect(() => {
    const mergedSelection = showGlobalComparison
      ? Object.keys(selectedItems).reduce((acc, id) => {
          const numericId = Number(id);
          acc[numericId] = { ...selectedItems[numericId], ...globalSelection[numericId] };
          return acc;
        }, {})
      : selectedItems;
  
    const total = Object.keys(mergedSelection).reduce((sum, id) => {
      const itemId = Number(id);
      const selection = mergedSelection[itemId];
      const comp = priceComparisons[itemId];
      if (comp && comp.woolworths && comp.coles) {
        let saving = 0;
        if (selection.woolworths) {
          saving = comp.coles.price > comp.woolworths.price
            ? comp.coles.price - comp.woolworths.price
            : 0;
        } else if (selection.coles) {
          saving = comp.woolworths.price > comp.coles.price
            ? comp.woolworths.price - comp.coles.price
            : 0;
        }
        return sum + saving * selection.quantity;
      }
      return sum;
    }, 0);
  
    setPredictedSavings(total);
  }, [selectedItems, globalSelection, priceComparisons, showGlobalComparison]);
  
  useEffect(() => {
    if (showCart) {
      const cartItemIds = Object.entries(selectedItems)
        .filter(([id, item]) => item.quantity > 0)
        .map(([id]) => id)
        .join(",");
      if (cartItemIds) {
        fetch(`${API_URL}/compare_prices?ids=${cartItemIds}`, { credentials: "include" })
          .then(res => res.json())
          .then(data => setPriceComparisons(data))
          .catch(err => console.error("Error fetching price comparisons", err));
      }
    }
  }, [showCart, selectedItems]);

  const handlePriceComparisonToggleChange = (value: "woolworths" | "none" | "coles") => {
    setPriceComparisonToggle(value);
    setGlobalSelection((prev) => {
      const newSelection = { ...prev };
      Object.keys(newSelection).forEach((id) => {
        newSelection[Number(id)] = {
          woolworths: value === "woolworths",
          coles: value === "coles",
        };
      });
      return newSelection;
    });
  };

  // Fetch price comparisons when global comparison is active
  useEffect(() => {
    if (showGlobalComparison) {
      const sourceData = activeTab === "predicted" ? groceries : orderedGroceries;
      if (!sourceData) return;
      const allItems = Object.values(sourceData).flat();
      const ids = allItems.map((item) => item.id).join(",");
      if (!ids) return;
      fetch(`${API_URL}/compare_prices?ids=${ids}`, { credentials: "include" })
        .then((res) => res.json())
        .then((data) => {
          setPriceComparisons(data);
          const initial = allItems.reduce(
            (acc, item) => ({ ...acc, [item.id]: { woolworths: false, coles: false } }),
            {}
          );
          setGlobalSelection(initial);
        })
        .catch((err) => console.error("Error fetching price comparisons", err));
    }
  }, [showGlobalComparison, groceries, orderedGroceries, activeTab]);

  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    setChatLoading(true);
    try {
      const response = await fetch(`${API_URL}/ai_assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: chatInput }),
        credentials: "include",
      });
      const data = await response.json();
      if (response.ok) {
        setChatResponse(data.reply);
      } else {
        setChatResponse("⚠️ Failed to get a response. Please try again.");
      }
    } catch (error) {
      setChatResponse("⚠️ Network error. Please try again.");
    } finally {
      setChatLoading(false);
      setChatInput("");
    }
  };

  const handleQuantityChange = (id: number, change: number, price: number) => {
    setSelectedItems((prev) => {
      const existing = prev[id] || { quantity: 0, price };
      const newQuantity = Math.max(0, existing.quantity + change);
      return { ...prev, [id]: { quantity: newQuantity, price } };
    });
  };
  
  

  const Cart = ({ cart, theme }: { cart: { [key: number]: SelectedItem }; theme: "dark" | "light" }) => {
    const totalPrice = Object.values(cart).reduce((sum, { quantity, price }) => sum + quantity * price, 0);
  
    return (
      <div className={`p-4 rounded-lg ${theme === "dark" ? "bg-gray-800" : "bg-gray-100"}`}>
        <h3 className="text-lg font-semibold mb-4">Cart</h3>
        <div className="space-y-2">
          {Object.entries(cart).map(([id, item]) => (
            <div key={id} className="flex justify-between items-center">
              <span>{item.quantity} x Item {id}</span>
              <span>${(item.quantity * item.price).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t">
          <span className="font-semibold">Total: ${totalPrice.toFixed(2)}</span>
        </div>
      </div>
    );
  };
  // Extract categories from groceries data
  useEffect(() => {
    if (groceries) {
      const categoryList = Object.keys(groceries);
      setCategories(["all", ...categoryList]);
      if (!filteredCategory) setFilteredCategory("all");
    }
  }, [groceries]);

  const itemsToRender = deduplicateItems(
    Object.entries(groceries ?? {})
      .filter(([cat]) => filteredCategory === "all" || cat === filteredCategory)
      .flatMap(([cat, items]) =>
        items.map((item) => ({ ...item, category: cat.trim(), type: "predicted" }))
      )
      .concat(
        Object.entries(orderedGroceries ?? {})
          .filter(([cat]) => filteredCategory === "all" || cat === filteredCategory)
          .flatMap(([cat, items]) =>
            items.map((item) => ({ ...item, category: cat.trim(), type: "past" }))
          )
      )
  );

  return (
    <div className={`${theme === "dark" ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"} relative min-h-screen overflow-hidden`}>
      {/* Background Effects */}
      <motion.div
        animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.2, 1], rotate: [0, 45, 0] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute top-20 left-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{
          background: theme === "dark"
            ? "linear-gradient(to right, #7dd3fc, #a78bfa)"
            : "linear-gradient(to right, #d1fae5, #cffafe)",
        }}
      />
      <motion.div
        animate={{ opacity: [0.2, 0.5, 0.2], scale: [1.2, 1, 1.2], rotate: [0, -45, 0] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-40 right-1/4 w-96 h-96 rounded-full blur-3xl"
        style={{
          background: theme === "dark"
            ? "linear-gradient(to right, #60a5fa, #8b5cf6)"
            : "linear-gradient(to right, #e0f2fe, #c7d2fe)",
        }}
      />
      {/* Navigation */}
      <nav className="fixed top-0 w-full backdrop-blur-lg border-b z-50"
        style={{
          backgroundColor: theme === "dark" ? "rgba(17, 24, 39, 0.7)" : "rgba(255,255,255,0.7)",
          borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
        }}>
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10">
              <AnimatedLogo />
            </div>
            <div className="text-xl font-bold">Smart Groceries</div>
          </div>
          <div className="flex items-center space-x-4">
            <button onClick={toggleTheme} className={`p-2 rounded-full transition-colors ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}>
              {theme === "dark" ? <Sun size={20} className="text-yellow-500" /> : <Moon size={20} className="text-gray-700" />}
            </button>
            <motion.button whileHover={{ scale: 1.05 }} className={`relative p-2 rounded-full transition-colors ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}>
              <Bell size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
              {notificationCount > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-xs text-white rounded-full px-1.5">
                  {notificationCount}
                </span>
              )}
            </motion.button>
            <motion.button whileHover={{ scale: 1.05 }} className={`p-2 rounded-full transition-colors ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}
              onClick={() => router.push("/profile")}>
              <User size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
            </motion.button>
            <motion.button whileHover={{ scale: 1.05 }} className={`p-2 rounded-full transition-colors ${theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-200"}`}
              onClick={() => router.push("/settings")}>
              <Settings size={20} className={theme === "dark" ? "text-gray-300" : "text-gray-700"} />
            </motion.button>
            {/* Insert this button alongside your other action buttons */}
<motion.button
  whileHover={{ scale: 1.05 }}
  onClick={toggleCart}
  className="bg-gray-700 text-white px-4 py-2 rounded-lg"
>
  Cart ({Object.values(selectedItems).reduce((acc, item) => acc + item.quantity, 0)})
</motion.button>

          </div>
        </div>
      </nav>
      {/* Main layout with sidebar */}
      <div className="flex h-screen pt-16">
        {/* Sidebar */}
        <motion.div initial={{ x: -100, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          className="hidden lg:block w-64 h-full backdrop-blur-md border-r"
          style={{
            backgroundColor: theme === "dark" ? "rgba(17, 24, 39, 0.7)" : "rgba(255,255,255,0.7)",
            borderColor: theme === "dark" ? "#374151" : "#e5e7eb",
          }}>
          <div className="p-4">
            <div className="flex items-center space-x-3 mb-8 p-2">
              <div className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{
                  background: theme === "dark"
                    ? "linear-gradient(to right, #3b82f6, #8b5cf6)"
                    : "linear-gradient(to right, #86efac, #6ee7b7)",
                }}>
                <User className={theme === "dark" ? "text-white" : "text-gray-900"} size={24} />
              </div>
              <div>
                <p className="font-medium">{userName}</p>
                <p className="text-xs">{theme === "dark" ? "Premium Member" : "Member"}</p>
              </div>
            </div>
            <nav className="space-y-1">
              {[
                { icon: <LayoutDashboard size={18} />, label: "Dashboard", active: false, href: "/dashboard" },
                { icon: <ShoppingCart size={18} />, label: "Groceries", active: true, href: "/smart_groceries" },
                { icon: <Receipt size={18} />, label: "Invoices", active: false, href: "/invoices" },
                { icon: <CalendarIcon size={18} />, label: "Calendar", active: false, href: "/calendar" },
                { icon: <Heart size={18} />, label: "Meals", active: false, href: "/nutrition_dashboard" },
              ].map((item, index) => (
                <motion.a key={index} whileHover={{ x: 5 }}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    item.active
                      ? theme === "dark"
                        ? "bg-gray-700 text-white"
                        : "bg-gray-200"
                      : theme === "dark"
                      ? "text-gray-300 hover:bg-gray-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                  href={item.href}>
                  {item.icon}
                  <span>{item.label}</span>
                  {item.active && (
                    <motion.div
                      layoutId="activeTab"
                      className="w-1 h-6 bg-gradient-to-b from-blue-400 to-purple-400 rounded-full ml-auto"
                    />
                  )}
                </motion.a>
              ))}
            </nav>
            <div className="mt-8 p-3">
              <h3 className="text-lg font-semibold mb-4">Shopping Stats</h3>
              <div className="space-y-3">
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-sm text-gray-400">Total Items</p>
                  <p className="text-xl font-bold">
                    {Object.values(selectedItems).reduce((acc, item) => acc + (item.quantity || 0), 0)}

                  </p>
                </div>
                <div className="bg-black/30 rounded-lg p-3">
                  <p className="text-sm text-gray-400">Total Price</p>
                  <p className="text-xl font-bold text-green-400">${totalPrice.toFixed(2)}</p>
                </div>
                <div className="bg-black/30 rounded-lg p-3">
                <p className="text-sm text-gray-400">Predicted Savings</p>
                <p className="text-xl font-bold text-blue-400">${predictedSavings.toFixed(2)}</p>
              </div>

              </div>
            </div>
          </div>
        </motion.div>
        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-6xl mx-auto">
            <div className="mb-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
                <div>
                  <h1 className="text-3xl font-bold mb-2">Your Grocery List</h1>
                  <p className="text-gray-400">
                    Plan your shopping with AI-powered recommendations
                  </p>
                </div>
                <div className="flex gap-3 mt-4 md:mt-0">
                  {(["predicted", "Past"] as const).map((tab) => (
                    <motion.button key={tab} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab(tab)}
                      className={`px-5 py-2.5 rounded-xl backdrop-blur-md transition-all ${
                        activeTab === tab ? "bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white" : "bg-gray-800 text-gray-300 border border-gray-700"
                      }`}>
                      {tab.charAt(0).toUpperCase() + tab.slice(1)} Groceries
                    </motion.button>
                  ))}
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    onClick={() => setShowGlobalComparison(!showGlobalComparison)}
                    className="px-5 py-2.5 rounded-xl backdrop-blur-md transition-all bg-gray-800 text-gray-300 border border-gray-700">
                    {showGlobalComparison ? "Hide" : "Compare Prices"}
                  </motion.button>
                </div>
              </div>
              <div className="flex gap-3 mt-4 md:mt-0">
                {showGlobalComparison ? (
                  <div className="relative w-64 h-10">
                    <Toggle
                      options={[
                        { value: "woolworths", label: "Woolworths" },
                        { value: "none", label: "None" },
                        { value: "coles", label: "Coles" },
                      ]}
                      value={priceComparisonToggle}
                      onChange={(value) =>
                        handlePriceComparisonToggleChange(value as "woolworths" | "none" | "coles")
                      }
                      theme={theme}
                    />
                  </div>
                ) : (
                  <div className="relative w-20 h-10">
                    <Toggle
                      options={[
                        { value: "none", label: "None" },
                        { value: "all", label: "All" },
                      ]}
                      value={selectAllToggle ? "all" : "none"}
                      onChange={(value) => setSelectAllToggle(value === "all")}
                      theme={theme}
                    />
                  </div>
                )}
              </div>
              {/* Category Filter */}
              <div className="mb-8">
                <label htmlFor="categorySelect" className="block text-sm font-medium text-gray-400 mb-2">
                  Filter by Category:
                </label>
                <div className="relative">
                  <select
                    id="categorySelect"
                    value={filteredCategory}
                    onChange={(e) => setFilteredCategory(e.target.value)}
                    className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white appearance-none pr-10 backdrop-blur-md w-full"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === "all" ? "All Categories" : cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2">
                    <svg className="fill-current h-4 w-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                      <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                    </svg>
                  </div>
                </div>
              </div>
              {showGlobalComparison ? (
                <GlobalPriceComparisonView
                items={
                  Object.entries((activeTab === "predicted" ? groceries : orderedGroceries) ?? {})
                    .filter(([cat]) => filteredCategory === "all" || cat === filteredCategory)
                    .flatMap(([cat, items]) =>
                      items.map((item) => ({ ...item, category: cat.trim() }))
                    )
                }
                
                  onBack={() => setShowGlobalComparison(false)}
                  selectedItems={globalSelection}
                  toggleItemSelection={(itemId, store) =>
                    toggleItemSelectionHelper(itemId, store, globalSelection, setGlobalSelection)
                  }
                  priceComparisons={priceComparisons}
                  theme={theme}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 mb-8">
                  {itemsToRender.map((item) => (
                    <ProductCard
                      key={item.id}
                      item={item}
                      selectedQuantity={selectedItems[item.id]?.quantity || 0}
                      onQuantityChange={handleQuantityChange}
                      theme={theme}
                      category={item.category}
                    />
                  ))}
                </div>
              )}
            </div>
            
{showCart && (
  <div className="fixed bottom-20 right-4 bg-gray-800 p-4 rounded-lg z-50 shadow-lg">
    <h3 className="text-lg font-bold mb-2">Your Cart</h3>
    <ul className="max-h-60 overflow-y-auto">
      {Object.entries(selectedItems)
        .filter(([id, item]) => item.quantity > 0)
        .map(([id, item]) => (
          <li key={id} className="mb-1 text-sm">
            {item.quantity} x Item {id} – ${(item.quantity * item.price).toFixed(2)}
            {priceComparisons[Number(id)] && (
              <div className="text-xs text-gray-400">
                Woolworths: ${priceComparisons[Number(id)].woolworths?.price.toFixed(2) || "N/A"}, 
                Coles: ${priceComparisons[Number(id)].coles?.price.toFixed(2) || "N/A"}
              </div>
            )}
          </li>
        ))}
    </ul>
    <div className="flex space-x-4 mt-4">
      <button
        onClick={() => sendToStore("woolworths")}
        className="bg-blue-500 text-white px-4 py-2 rounded"
      >
        Send to Woolworths
      </button>
      <button
        onClick={() => sendToStore("coles")}
        className="bg-red-500 text-white px-4 py-2 rounded"
      >
        Send to Coles
      </button>
      <button
        onClick={toggleCart}
        className="bg-gray-500 text-white px-4 py-2 rounded"
      >
        Close Cart
      </button>
    </div>
  </div>
)}

          </div>
        </main>
      </div>
      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-gray-800 backdrop-blur-md border-t border-gray-700 py-4 z-40">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="hidden lg:block">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-gray-400 text-sm">Total Items</p>
                  <p className="text-lg font-bold">
                    {Object.values(selectedItems).reduce((acc, item) => acc + (item.quantity || 0), 0)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Total Price</p>
                  <p className="text-lg font-bold text-green-400">${totalPrice.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Predicted Savings</p>
                  <p className="text-xl font-bold text-blue-400">${predictedSavings.toFixed(2)}</p>
                </div>
              </div>
            </div>
            <div className="flex gap-4 w-full sm:w-auto">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => sendToStore("woolworths", groceries, selectedItems)}
                className="flex-1 sm:flex-initial px-8 py-3 rounded-xl backdrop-blur-md bg-gradient-to-r from-green-500/80 to-green-600/80 text-white font-medium shadow-lg flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingCart size={18} />
                Send to Woolworths
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => sendToStore("coles", groceries, selectedItems)}
                className="flex-1 sm:flex-initial px-8 py-3 rounded-xl backdrop-blur-md bg-gradient-to-r from-red-500/80 to-red-600/80 text-white font-medium shadow-lg flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingCart size={18} />
                Send to Coles
              </motion.button>
            </div>
          </div>
        </div>
      </div>
      {/* Chat Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-20 right-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-4 shadow-lg z-50"
      >
        <MessageCircle size={24} />
      </motion.button>
      {/* Chat Window */}
      <ChatWindow
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        chatInput={chatInput}
        setChatInput={setChatInput}
        chatResponse={chatResponse}
        chatLoading={chatLoading}
        handleChatSubmit={handleChatSubmit}
      />
    </div>
  );
}
