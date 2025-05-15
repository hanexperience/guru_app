"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { GroceryItem } from "./page"; // adjust path if needed

type Vendor = "all" | "woolworths" | "coles";

interface SideCartProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItems: Record<number, { quantity: number; price: number }>;
  groceryItems: GroceryItem[];
  onQuantityChange: (id: number, change: number, price: number) => void;
  onClearAll: () => void;
  vendorFilter: Vendor;
  setVendorFilter: (v: Vendor) => void;
  sendToStore: (
    store: Exclude<Vendor, "all">,
    items: { vendor_product_code: string; quantity: number }[]
  ) => void;
}

export default function SideCart({
  isOpen,
  onClose,
  selectedItems,
  groceryItems,
  onQuantityChange,
  onClearAll,
  vendorFilter,
  setVendorFilter,
  sendToStore,
}: SideCartProps) {


  // debug logging
  useEffect(() => {
    console.group("🔍 SideCart Debug");
    console.log("vendorFilter:", vendorFilter);
    console.log("selectedItems:", selectedItems);
    console.log("groceryItems (all):", groceryItems);
    const cartEntries = Object.entries(selectedItems).filter(([, s]) => s.quantity > 0);
    console.log("  cartEntries:", cartEntries);
    const visibleEntries = cartEntries.filter(([id]) => {
      const item = groceryItems.find(g => g.id === +id);
      if (!item) return false;
      if (vendorFilter === "all") return true;
      if (vendorFilter === "woolworths") return !!item.woolworths_product_id;
      return !!item.coles_product_id;
    });
    console.log("  visibleEntries:", visibleEntries);
    console.groupEnd();
  }, [vendorFilter, selectedItems, groceryItems]);

  if (!isOpen) return null;
  const cartEntries = Object.entries(selectedItems).filter(([, { quantity }]) => quantity > 0);

  const getItemData = (id: number) => groceryItems.find(item => item.id === id);

  const getProductImage = (item: GroceryItem) =>
    item.image_url
      ? item.image_url
      : item.woolworths_product_id
      ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg`
      : "/api/placeholder/200/200";

  const visibleEntries = cartEntries.filter(([id]) => {
    const item = groceryItems.find(g => g.id === +id);
    if (!item) return false;
    if (vendorFilter === "all") return true;
    if (vendorFilter === "woolworths") return !!item.woolworths_product_id;
    return !!item.coles_product_id;
  });

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Side panel */}
          <motion.div
            className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-white z-50 shadow-lg flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {/* Header */}
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Your Cart</h3>
              <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>

            {/* Vendor Tabs */}
            <div className="flex p-4 space-x-2 border-b">
              {(["all", "woolworths", "coles"] as Vendor[]).map(v => (
                <button
                  key={v}
                  onClick={() => setVendorFilter(v)}
                  className={`px-3 py-1 rounded ${
                    vendorFilter === v ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {v === "all" ? "All Products" : capitalize(v)}
                </button>
              ))}
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4">
              {visibleEntries.length === 0 ? (
                <p className="text-gray-500">No items in this view.</p>
              ) : (
                <ul className="space-y-4">
                  {visibleEntries.map(([id, sel]) => {
                    const numericId = Number(id);
                    const item = getItemData(numericId);
                    if (!item) return null;
                    const imageUrl = getProductImage(item);
                    const lineTotal = (sel.price * sel.quantity).toFixed(2);

                    return (
                      <li key={id} className="flex items-center">
                        <div className="relative w-16 h-16 mr-4">
                          <Image src={imageUrl} alt={item.item_name} fill className="object-contain" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold">{item.item_name}</p>
                          <p className="text-sm text-gray-500">${(sel.price ?? 0).toFixed(2)} each</p>
                          <div className="flex items-center mt-2">
                            <button
                              onClick={() => onQuantityChange(numericId, -1, sel.price)}
                              className="px-2 py-1 bg-gray-200 text-sm mr-2"
                              disabled={sel.quantity <= 0}
                            >
                              -
                            </button>
                            <span className="w-8 text-center">{sel.quantity}</span>
                            <button
                              onClick={() => onQuantityChange(numericId, 1, sel.price)}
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

            {/* Footer */}
            <div className="p-4 border-t flex items-center justify-between">
              <button onClick={onClearAll} className="bg-red-500 text-white px-4 py-2 rounded">
                Clear List
              </button>

              {vendorFilter === "all" ? (
                <button
                  onClick={() => {
                    // Only include items that actually have a code for each store:
                    const payloadW = visibleEntries
                      .map(([id, sel]) => {
                        const item = getItemData(+id)!;
                        return {
                          vendor_product_code: item.woolworths_product_id,
                          quantity: sel.quantity,
                        };
                      })
                      .filter(p => !!p.vendor_product_code);

                    const payloadC = visibleEntries
                      .map(([id, sel]) => {
                        const item = getItemData(+id)!;
                        return {
                          vendor_product_code: item.coles_product_id,
                          quantity: sel.quantity,
                        };
                      })
                      .filter(p => !!p.vendor_product_code);

                    console.log("[SideCart] sendToBoth woolworths payload:", payloadW);
                    console.log("[SideCart] sendToBoth   coles payload:", payloadC);

                    if (payloadW.length) sendToStore("woolworths", payloadW);
                    if (payloadC.length) sendToStore("coles", payloadC);
                  }}
                  className="bg-green-600 text-white px-4 py-2 rounded"
                >
                  Send to Both
                </button>
              ) : (
                <button
                  onClick={() => {
                    const payload = visibleEntries
                      .map(([id, sel]) => {
                        const item = getItemData(+id)!;
                        const codeKey =
                          vendorFilter === "woolworths"
                            ? "woolworths_product_id"
                            : "coles_product_id";
                        return {
                          vendor_product_code: (item as any)[codeKey],
                          quantity: sel.quantity,
                        };
                      })
                      .filter(p => !!p.vendor_product_code);

                    console.log(
                      `[SideCart] sendToStore("${vendorFilter}") payload:`,
                      payload
                    );
                    sendToStore(vendorFilter, payload);
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded"
                >
                  Send to {capitalize(vendorFilter)}
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
