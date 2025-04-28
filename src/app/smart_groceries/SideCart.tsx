"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { GroceryItem } from "./page";
import { useCart } from "@/contexts/CartContext";

type SideCartProps = {
  groceryItems: GroceryItem[];
  onQuantityChange: (id: number, change: number, price: number) => void;
  onSendWoolworths: () => void;
};

const SideCart: React.FC<SideCartProps> = ({
  groceryItems,
  onQuantityChange,
  onSendWoolworths,
}) => {
  const { selectedItems, cartOpen, toggleCart, setSelectedItems } = useCart();

  const cartEntries = Object.entries(selectedItems).filter(([, s]) => s.quantity > 0);
  const totalPrice = cartEntries.reduce((sum, [, s]) => sum + s.price * s.quantity, 0);

  const getItemData = (id: number) =>
    groceryItems.find((g) => g.id === id);

  const getProductImage = (item: any) =>
    item.image_url ||
    (item.woolworths_product_id
      ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg`
      : "/api/placeholder/200/200");

  const handleClearAll = () => {
    const cleared: { [key: number]: { quantity: number; price: number } } = {};
    Object.keys(selectedItems).forEach(k => {
      const id = Number(k);
      cleared[id] = { quantity: 0, price: selectedItems[id].price };
    });
    setSelectedItems(cleared);
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={toggleCart}
          />
          <motion.div
            className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-white z-50 shadow-lg flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Your Cart</h3>
              <button onClick={toggleCart} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {cartEntries.length === 0 ? (
                <p className="text-gray-500">Your cart is empty.</p>
              ) : (
                <ul className="space-y-4">
                  {cartEntries.map(([id, sel]) => {
                    const itemData = getItemData(Number(id));
                    if (!itemData) return null;

                    const imageUrl = getProductImage(itemData);
                    const lineTotal = (sel.price * sel.quantity).toFixed(2);

                    return (
                      <li key={id} className="flex items-center">
                        <div className="relative w-16 h-16 mr-4">
                          <Image
                            src={imageUrl}
                            alt={itemData.item_name}
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold">{itemData.item_name}</p>
                          <p className="text-sm text-gray-500">
                            ${sel.price.toFixed(2)} each
                          </p>
                          <div className="flex items-center mt-2">
                            <button
                              onClick={() => onQuantityChange(Number(id), -1, sel.price)}
                              className="px-2 py-1 bg-gray-200 text-sm mr-2"
                              disabled={sel.quantity <= 0}
                            >
                              -
                            </button>
                            <span className="w-8 text-center">{sel.quantity}</span>
                            <button
                              onClick={() => onQuantityChange(Number(id), 1, sel.price)}
                              className="px-2 py-1 bg-gray-200 text-sm ml-2"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div className="ml-4 text-right">
                          <p className="font-semibold">${lineTotal}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="p-4 border-t">
              <div className="flex justify-between mb-4">
                <span className="font-semibold">Subtotal:</span>
                <span className="font-bold">${totalPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-4">
                <button
                  onClick={handleClearAll}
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
