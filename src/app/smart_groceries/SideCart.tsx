import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { GroceryItem, SelectedItem } from "./page"; // or wherever your types are defined

type SideCartProps = {
  isOpen: boolean;
  onClose: () => void;
  selectedItems: { [key: number]: SelectedItem };
  groceryItems: GroceryItem[];
  onQuantityChange: (id: number, change: number, price: number) => void;
  onClearAll: () => void;
  onSendWoolworths: () => void;
};


const SideCart: React.FC<SideCartProps> = ({
  isOpen,
  onClose,
  selectedItems,
  groceryItems,
  onQuantityChange,
  onClearAll,
  onSendWoolworths,
}) => {
  // Filter out items that have quantity > 0
  const cartItems = Object.entries(selectedItems).filter(([, item]) => item.quantity > 0);
  const totalPrice = cartItems.reduce((sum, [id, item]) => sum + (item.price * item.quantity), 0);

  const getItemData = (id: number) =>
    groceryItems.find((g) => g.id === id);
    
// in SideCart.tsx
const getProductImage = (item: any) => {
  // 1) shop products all have `image_url`
  if (item.image_url) {
    return item.image_url;
  }
  // 2) old Woolies / Coles logic
  if (item.woolworths_product_id) {
    return `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`;
  }
  if (item.coles_product_id) {
    return `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(0)}/${item.coles_product_id}.jpg`;
  }
  // 3) finally fallback
  return "/api/placeholder/200/200";
};

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Overlay */}
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {/* Side Drawer */}
          <motion.div
            className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-white z-50 shadow-lg flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Your Cart</h3>
              <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>

            {/* Cart Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {cartItems.length === 0 ? (
                <p className="text-gray-500">Your cart is empty.</p>
              ) : (
                <ul className="space-y-4">
                  {cartItems.map(([id, item]) => {
                    const itemData = getItemData(Number(id));
                    if (!itemData) return null;

                    const productImage = getProductImage(itemData);
                    const itemTotal = (item.price * item.quantity).toFixed(2);

                    return (
                      <li key={id} className="flex items-center">
                        {/* Item image */}
                        <div className="relative w-16 h-16 mr-4">
                          <Image
                            src={productImage}
                            alt={itemData.item_name}
                            fill
                            className="object-contain"
                          />
                        </div>
                        {/* Item info */}
                        <div className="flex-1">
                          <p className="font-semibold">{itemData.item_name}</p>
   
                          {(() => {
                            // find the original data row
                            const pd = itemData;
                            // 1) if selectedItems.price is a number, use it
                            // 2) otherwise try to parse the one from the original item row
                            const priceVal =
                              typeof item.price === "number"
                                ? item.price
                                : pd && typeof pd.price === "string"
                                  ? parseFloat(pd.price) || 0
                                  : 0;

                            return (
                              <p className="text-sm text-gray-500">
                                ${priceVal.toFixed(2)} each
                              </p>
                            );
                          })()}
                          {/* Quantity Controls */}
                          <div className="flex items-center mt-2">
                            <button
                              onClick={() => onQuantityChange(Number(id), -1, item.price)}
                              className="px-2 py-1 bg-gray-200 text-sm mr-2"
                              disabled={item.quantity <= 0}
                            >
                              -
                            </button>
                            <span className="w-8 text-center">{item.quantity}</span>
                            <button
                              onClick={() => onQuantityChange(Number(id), 1, item.price)}
                              className="px-2 py-1 bg-gray-200 text-sm ml-2"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        {/* Item Subtotal */}
                        <div className="ml-4 text-right">
                          <p className="font-semibold">${itemTotal}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer / Summary */}
            <div className="p-4 border-t">
              <div className="flex justify-between mb-4">
                <span className="font-semibold">Subtotal:</span>
                <span className="font-bold">${totalPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-4">
                <button
                  onClick={onClearAll}
                  className="bg-red-500 text-white px-4 py-2 rounded"
                >
                  Clear List
                </button>
                <button
                  onClick={onSendWoolworths}
                  className="bg-blue-500 text-white px-4 py-2 rounded"
                >
                  Send to Woolworths
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SideCart;
