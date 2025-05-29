import React from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { Minus, Plus, Zap } from 'lucide-react';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

export interface ShopProductCardProps {
  id: number;
  image_url?: string;
  product_name: string;
  price: number;
  was_price?: number | string;
  save_amount?: number | string;
  category: string;

  selectedQuantity: number;
  /**
   * delta should be +1 or -1; price passed ensures context updates store the correct price
   */
  onQuantityChange: (id: number, delta: number, price?: number) => void;

  theme: 'light' | 'dark';

  woolworths?: boolean;
  coles?: boolean;

  estimated_next_purchase?: string;
  predicted_quantity?: number;
}

const Badge: React.FC<{ store: 'woolworths' | 'coles'; className?: string }> = ({ store, className }) => {
  const src = store === "woolworths" ? WoolLogo : ColesLogo;
  return (
    <motion.div 
      className={`${className} w-7 h-7 rounded-full bg-white shadow-md p-1.5 flex items-center justify-center border border-gray-200`}
      whileHover={{ scale: 1.1 }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.2 }}
    >
      <Image src={src} alt={`${store} logo`} width={16} height={16} />
    </motion.div>
  );
};

function ShopProductCard({
  id,
  image_url,
  product_name,
  price,
  was_price,
  save_amount,
  category,
  selectedQuantity,
  onQuantityChange,
  theme,
  woolworths,
  coles,
  estimated_next_purchase,
  predicted_quantity,
}: ShopProductCardProps) {
  
  const isDark = theme === 'dark';
  const cardBg = isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900';
  const cardHoverEffect = isDark ? 'hover:bg-gray-750' : 'hover:bg-gray-50';

  const parsedWasPrice = was_price != null ? Number(was_price) : undefined;
  const parsedSaveAmount = save_amount != null ? Number(save_amount) : undefined;
  const isOnSale = parsedWasPrice != null && parsedWasPrice > price;
  
  // Determine if this is a recommended product based on predicted quantity
  const isRecommended = predicted_quantity && predicted_quantity > 0;

  return (
    <motion.div 
      className={`${cardBg} ${cardHoverEffect} relative rounded-xl shadow-md border border-gray-200 p-4 flex flex-col transition-all duration-300 aspect-square w-full max-w-xs mx-auto`}
      whileHover={{ 
        y: -8, 
        boxShadow: isDark ? '0 20px 40px rgba(0,0,0,0.3)' : '0 20px 40px rgba(0,0,0,0.12)',
        scale: 1.02
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >      
      {/* Sale Badge */}
      {isOnSale && (
        <motion.div 
          className="absolute -top-3 -right-3 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full z-20 shadow-lg"
          initial={{ scale: 0, rotate: -12 }}
          animate={{ scale: 1, rotate: -12 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 500 }}
        >
          SALE
        </motion.div>
      )}
      
      {/* Store Badges */}
      <div className="absolute top-3 left-3 flex space-x-2 z-10">
        {woolworths && <Badge store="woolworths" />}
        {coles && <Badge store="coles" />}
      </div>

      {/* Recommendation Badge */}
      {isRecommended && (
        <motion.div 
          className={`absolute -top-2 left-1/2 transform -translate-x-1/2 text-xs flex items-center px-2 py-1 rounded-full ${
            isDark ? 'bg-blue-600 text-blue-100' : 'bg-blue-500 text-white'
          } shadow-md z-10`}
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Zap size={12} className="mr-1" />
          <span className="font-medium">×{predicted_quantity}</span>
        </motion.div>
      )}

      {/* Product Image */}
      <div className="relative mb-3 flex items-center justify-center h-36 w-full">
        {image_url ? (
          <motion.div 
            whileHover={{ scale: 1.08 }}
            className="relative w-full h-full"
            transition={{ type: "spring", stiffness: 300 }}
          >
            <Image 
              src={image_url} 
              alt={product_name} 
              fill 
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              style={{ objectFit: 'contain' }} 
              className="transition-all duration-300 drop-shadow-sm"
            />
          </motion.div>
        ) : (
          <div className={`w-full h-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'} rounded-lg flex items-center justify-center`}>
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>No Image</span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="space-y-2 flex-shrink-0">
        <h3 className="text-sm font-semibold break-words line-clamp-2 leading-tight min-h-[2.5rem] flex items-center">
          {product_name}
        </h3>
        
        {/* Price Section */}
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <motion.span 
              className={`text-lg font-bold ${isOnSale ? 'text-red-500' : ''}`}
              key={price}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 400 }}
            >
              ${price.toFixed(2)}
            </motion.span>
            
            {parsedWasPrice != null && (
              <span className="text-xs line-through text-gray-400">
                ${parsedWasPrice.toFixed(2)}
              </span>
            )}
          </div>
          
          {parsedSaveAmount != null && (
            <motion.span 
              className="text-xs font-medium bg-green-100 text-green-700 px-2 py-1 rounded-full"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5 }}
            >
              Save ${parsedSaveAmount.toFixed(2)}
            </motion.span>
          )}
        </div>
        
        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} truncate font-medium uppercase tracking-wide`}>
          {category}
        </p>
      </div>

      {/* Quantity Controls */}
      <div className={`mt-4 flex items-center justify-between ${isDark ? 'bg-gray-700' : 'bg-gray-100'} rounded-lg p-1 flex-shrink-0`}>
        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={() => onQuantityChange(id, -1, price)}
          disabled={selectedQuantity <= 0}
          className={`p-2 rounded-md transition-all duration-200 ${
            selectedQuantity <= 0 
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
              : isDark 
                ? 'bg-gray-600 text-white hover:bg-gray-500 shadow-sm' 
                : 'bg-white hover:bg-gray-50 shadow-sm text-gray-700'
          }`}
        >
          <Minus size={16} />
        </motion.button>

        <motion.span 
          className="font-bold text-lg w-10 text-center"
          key={selectedQuantity}
          initial={{ scale: 0.8, y: -10 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 600, damping: 30 }}
        >
          {selectedQuantity}
        </motion.span>

        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={() => onQuantityChange(id, 1, price)}
          className={`p-2 rounded-md transition-all duration-200 shadow-sm ${
            isDark 
              ? 'bg-blue-600 text-white hover:bg-blue-500' 
              : 'bg-blue-500 text-white hover:bg-blue-400'
          }`}
        >
          <Plus size={16} />
        </motion.button>
      </div>

      {/* Estimated Purchase Date */}
      {estimated_next_purchase && (
        <motion.div 
          className={`mt-2 px-2 py-1 text-xs rounded-md text-center ${
            isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
          }`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          Next: {estimated_next_purchase}
        </motion.div>
      )}
    </motion.div>
  );
}

export default React.memo(ShopProductCard);