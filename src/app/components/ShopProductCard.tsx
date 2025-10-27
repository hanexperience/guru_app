// ShopProductCard.tsx
import React from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { Minus, Plus, Zap, BarChart2 } from 'lucide-react';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

export interface ShopProductCardProps {
  id: number;
  image_url?: string;
  product_name: string;
  price: number;
  woolworthsPrice?: number;
  colesPrice?: number;
  was_price?: number | string;
  save_amount?: number | string;
  category: string;
  selectedQuantity: number;
  onQuantityChange: (id: number, delta: number, price: number, wasPrice?: number, itemName?: string) => void; // <-- Add itemName  onShowHistory: (id: number, name: string) => void;
  theme: 'light' | 'dark';
  woolworths?: boolean;
  coles?: boolean;
  estimated_next_purchase?: string;
  predicted_quantity?: number;
  special_tier?: 'half_price' | 'big_discount' | 'none';
  size?: string; // <-- ADD THIS PROP
}

const Badge: React.FC<{ store: 'woolworths' | 'coles'; className?: string }> = ({ store, className }) => {
  // ... (This component remains unchanged)
  const src = store === "woolworths" ? WoolLogo : ColesLogo;
  return (
    <motion.div
      className={`${className} w-6 h-6 rounded-full bg-white shadow p-1 flex items-center justify-center border border-gray-200`}
      whileHover={{ scale: 1.1 }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.2 }}
    >
      <Image src={src} alt={`${store} logo`} width={14} height={14} />
    </motion.div>
  );
};

const StorePrice: React.FC<{ store: 'woolworths' | 'coles'; price?: number }> = ({ store, price }) => {
  // ... (This component remains unchanged)
  if (price === undefined) return null;
  return (
    <div className="flex items-center gap-1">
      <Image src={store === 'woolworths' ? WoolLogo : ColesLogo} alt={store} width={14} height={14} />
      <span className="text-xs font-medium text-gray-600 dark:text-gray-300">${price.toFixed(2)}</span>
    </div>
  );
};


function ShopProductCard({
  id,
  image_url,
  product_name,
  price,
  woolworthsPrice,
  colesPrice,
  was_price,
  save_amount,
  category,
  selectedQuantity,
  onQuantityChange,
  onShowHistory,
  theme,
  woolworths,
  coles,
  estimated_next_purchase,
  predicted_quantity,
  special_tier,
  size, // <-- DESTRUCTURE THE PROP
}: ShopProductCardProps) {

  const isDark = theme === 'dark';
  const cardBg = isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900';
  const cardHoverEffect = isDark ? 'hover:bg-gray-750' : 'hover:bg-gray-50';

  const parsedWasPrice = was_price != null ? Number(was_price) : undefined;
  const isOnSale = parsedWasPrice != null && parsedWasPrice > price;
  const isRecommended = predicted_quantity && predicted_quantity > 0;

  const renderSpecialBadge = () => {
    // ... (This function remains unchanged)
    if (special_tier === 'half_price') {
      return (
        <div className="absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 z-10">
          <Zap size={14} /> HALF PRICE
        </div>
      );
    }
    if (special_tier === 'big_discount') {
      return (
        <div className="absolute top-2 left-2 bg-emerald-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 z-10">
          <Zap size={14} /> BIG SAVE
        </div>
      );
    }
    return null;
  };
  
  return (
    <motion.div
      className={`${cardBg} ${cardHoverEffect} relative rounded-xl shadow-md border border-gray-200 p-3 flex flex-col transition-all duration-300 w-full`}
      whileHover={{
        y: -6,
        boxShadow: isDark ? '0 10px 20px rgba(0,0,0,0.25)' : '0 10px 20px rgba(0,0,0,0.1)',
        scale: 1.03
      }}
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <button
        onClick={() => onShowHistory(id, product_name)}
        className="absolute top-2 right-2 z-10 p-1.5 bg-gray-500/30 backdrop-blur-sm rounded-full text-white hover:bg-emerald-500/80 transition-colors"
        aria-label="Show price history"
      >
        <BarChart2 size={16} />
      </button>

      {renderSpecialBadge()}
      
      {!special_tier || special_tier === 'none' ? (
          <div className="absolute top-2 left-2 flex space-x-1.5 z-10">
            {woolworths && <Badge store="woolworths" />}
            {coles && <Badge store="coles" />}
          </div>
      ) : null}
      
      {/* Product Image */}
      <div className="relative mb-2 flex items-center justify-center h-24 w-full">
        {image_url ? (
          <Image
            src={image_url}
            alt={product_name}
            fill
            sizes="20vw"
            style={{ objectFit: 'contain' }}
            className="transition-all duration-300 drop-shadow-sm"
            onError={(e) => e.currentTarget.src = 'images/placeholder.png'}
          />
        ) : (
          <div className={`w-full h-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'} rounded-md flex items-center justify-center`}>
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>No Image</span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="space-y-1.5 flex-grow flex flex-col">
        <h3 className="text-xs font-semibold break-words line-clamp-2 leading-tight min-h-[2.1rem]">
          {product_name}
        </h3>

        {/* NEW: Display the product size if available */}
        {size && (
          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {size}
          </p>
        )}

        <div className="flex-grow space-y-1">
          <div className="flex items-baseline gap-1.5">
            <span className={`text-base font-bold ${isOnSale ? 'text-red-500' : (isDark ? 'text-white' : 'text-black')}`}>
              ${price.toFixed(2)}
            </span>
            {isOnSale && parsedWasPrice && (
              <span className="text-xs line-through text-gray-400">
                ${parsedWasPrice.toFixed(2)}
              </span>
            )}
          </div>
          {(woolworthsPrice || colesPrice) && (
            <div className={`flex gap-2.5 pt-1 border-t ${isDark ? 'border-gray-700' : 'border-gray-200/50'}`}>
              <StorePrice store="woolworths" price={woolworthsPrice} />
              <StorePrice store="coles" price={colesPrice} />
            </div>
          )}
        </div>

        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} truncate font-medium uppercase tracking-wide pt-1`}>
          {category}
        </p>
      </div>

      {/* Quantity Controls */}
      <div className={`mt-auto pt-2 flex items-center justify-between ${isDark ? 'bg-gray-700/50' : 'bg-gray-100/70'} rounded-lg p-1`}>
        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={() => onQuantityChange(id, -1, price, parsedWasPrice, product_name)} // <-- Add product_name          disabled={selectedQuantity <= 0}
          className={`p-2 rounded-md transition-all duration-200 ${
            selectedQuantity <= 0
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-600 dark:text-gray-500'
              : isDark
                ? 'bg-gray-600 text-white hover:bg-gray-500'
                : 'bg-white hover:bg-gray-50 shadow-sm text-gray-700'
          }`}
        >
          <Minus size={14} />
        </motion.button>

        <motion.span
          className="font-bold text-base w-8 text-center"
          key={selectedQuantity}
        >
          {selectedQuantity}
        </motion.span>

        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={() => onQuantityChange(id, 1, price, parsedWasPrice, product_name)}
          className={`p-2 rounded-md transition-all duration-200 shadow-sm ${
            isDark
              ? 'bg-emerald-600 text-white hover:bg-emerald-500'
              : 'bg-emerald-500 text-white hover:bg-emerald-600'
          }`}
        >
          <Plus size={14} />
        </motion.button>
      </div>
    </motion.div>
  );
}

export default React.memo(ShopProductCard);