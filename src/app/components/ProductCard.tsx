"use client";

import React from "react";
import { motion } from "framer-motion";
import Image from "next/image";

export interface ProductCardProps {
  item: {
    id: number;
    item_name: string;
    price: string;
    woolworths_product_id?: string;
    coles_product_id?: string;
    predicted_quantity?: string;
    // if you need shop products too, union in their fields here
  };
  selectedQuantity: number;
  onQuantityChange: (id: number, change: number, price: number) => void;
  theme: "dark" | "light";
  category?: string;
}

const ProductCard: React.FC<ProductCardProps> = ({
  item,
  selectedQuantity,
  onQuantityChange,
  theme,
  category = "all",
}) => {
  const priceNum = parseFloat(item.price) || 0;
  const wrapperClass =
    theme === "dark"
      ? "bg-gray-800 rounded-xl overflow-hidden shadow-lg"
      : "bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200";

  // choose image URL
  const imageUrl = item.woolworths_product_id
    ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg?impolicy=wowsmkqiema&w=200&h=200`
    : item.coles_product_id
    ? `https://cdn.productimages.coles.com.au/productimages/${item.coles_product_id.charAt(0)}/${item.coles_product_id}.jpg`
    : "/api/placeholder/200/200";

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`${wrapperClass} relative`}
    >
      {/* category badge */}
      <span
        className="absolute top-2 left-2 z-10 px-2 py-1 rounded-full text-xs font-medium bg-black/50 text-white"
      >
        {category === "all"
          ? "All"
          : category.charAt(0).toUpperCase() + category.slice(1)}
      </span>

      {/* image */}
      <div className="relative w-full h-40 overflow-hidden">
        <Image
          src={imageUrl}
          alt={item.item_name}
          fill
          className="object-contain mx-auto"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
      </div>

      {/* content */}
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-2 line-clamp-2">
          {item.item_name}
        </h3>
        <p
          className={`text-xl font-bold mb-4 ${
            theme === "dark" ? "text-green-400" : "text-green-600"
          }`}
        >
          ${priceNum.toFixed(2)}
        </p>

        {/* quantity controls */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onQuantityChange(item.id, -1, priceNum)}
            disabled={selectedQuantity <= 0}
            className="p-2 bg-gray-700 text-white rounded disabled:opacity-50"
          >
            −
          </button>
          <span className="w-8 text-center">{selectedQuantity}</span>
          <button
            onClick={() => onQuantityChange(item.id, 1, priceNum)}
            className="p-2 bg-gray-700 text-white rounded"
          >
            +
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
