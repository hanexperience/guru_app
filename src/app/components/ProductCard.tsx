"use client";

import React from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Minus, Plus, Tag } from "lucide-react";
import { GroceryItem } from "@/app/smart_groceries/page";

export type ProductCardProps = {
  item: GroceryItem & { image_url?: string };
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
  const cardBg =
    theme === "dark"
      ? "bg-gray-800 rounded-lg shadow-lg"
      : "bg-white rounded-lg shadow-sm border border-gray-200";

  const qtyBtn =
    theme === "dark"
      ? "w-8 h-8 flex items-center justify-center rounded-lg bg-gray-700 text-white hover:bg-gray-600"
      : "w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-gray-200 text-gray-900 hover:bg-gray-100";

  const badgeBg =
    theme === "dark"
      ? "absolute top-2 left-2 px-2 py-1 bg-blue-500/70 text-white text-xs rounded-full"
      : "absolute top-2 left-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full";

  // 🔑 Use the item's image_url; fall back to placeholder only if undefined/null/empty
  const src =
    item.image_url && item.image_url.trim().length > 0
      ? item.image_url
      : "/api/placeholder/200/200";

      return (
        <motion.div
          className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex flex-col"
          whileHover={{ y: -4 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          {/* 1) Larger image pane */}
          <div className="h-40 bg-white flex items-center justify-center relative">
            {/* Woolworths/Coles badge */}
            {item.woolworths_product_id && (
              <div className="absolute top-2 right-2 bg-green-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                W
              </div>
            )}
            {item.coles_product_id && (
              <div className="absolute top-2 right-2 bg-red-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                C
              </div>
            )}
            <Image
              src={item.image_url || "/api/placeholder/200/200"}
              alt={item.item_name}
              width={120}
              height={120}
              className="object-contain"
              unoptimized
              loader={({ src }) => src}
            />
          </div>
    
          {/* 2) badge */}
          {category && (
            <div className="absolute top-2 left-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
              <div className="flex items-center space-x-1">
                <Tag size={12} />
                <span>{category}</span>
              </div>
            </div>
          )}
    
          <div className="p-4 flex-1 flex flex-col justify-between">
            {/* title */}
            <h3 className="text-sm font-semibold text-gray-800 mb-2 line-clamp-2">
              {item.item_name}
            </h3>
    
            {/* price + original */}
            <div className="flex items-baseline space-x-2 mb-1">
              <span className="text-lg font-medium text-green-600">
                ${parseFloat(item.price).toFixed(2)}
              </span>
              {item.old_price && (
                <span className="text-sm text-gray-400 line-through">
                  ${parseFloat(item.old_price).toFixed(2)}
                </span>
              )}
            </div>
    
            {/* save amount */}
            {item.old_price && (
              <div className="text-xs text-green-500 mb-3">
                Save ${ (parseFloat(item.old_price) - parseFloat(item.price)).toFixed(2) }
              </div>
            )}
    
            {/* qty controls */}
            <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-100">
              <button
                onClick={() =>
                  onQuantityChange(
                    item.id,
                    -1,
                    parseFloat(item.price) || 0
                  )
                }
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
                disabled={selectedQuantity <= 0}
              >
                <Minus size={16} />
              </button>

              <span className="text-lg font-bold text-gray-800">
                {selectedQuantity}
              </span>

              <button
                onClick={() =>
                  onQuantityChange(
                    item.id,
                    +1,
                    parseFloat(item.price) || 0
                  )
                }
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
              >
                <Plus size={16} />
              </button>
            </div>

          </div>
        </motion.div>
      );
    };

export default ProductCard;
