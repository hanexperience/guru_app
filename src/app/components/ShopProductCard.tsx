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
  // adjust sizing / positioning via className
  return (
    <div className={`${className} w-6 h-6 rounded-full bg-white shadow-sm p-1 flex items-center justify-center`}>
      <Image src={src} alt={`${store} logo`} width={20} height={20} />
    </div>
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
      className={`${cardBg} ${cardHoverEffect} relative rounded-lg shadow-md p-4 flex flex-col transition-all duration-200`}
      whileHover={{ y: -5, boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >      
      {isOnSale && (
        <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full z-10 shadow-sm">
          SALE
        </div>
      )}
      
      <div className="absolute top-2 left-2 flex space-x-2 z-10">
        {woolworths && <Badge store="woolworths" className="" />}
        {coles && <Badge store="coles" className="" />}
      </div>

      {image_url && (
        <div className="w-full h-36 relative mb-3 flex items-center justify-center">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            className="relative w-full h-full"
          >
            <Image 
              src={image_url} 
              alt={product_name} 
              fill 
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              style={{ objectFit: 'contain' }} 
              className="transition-all duration-300"
            />
          </motion.div>
        </div>
      )}

      <div className="flex-1 space-y-2">
        <h3 className="text-sm font-semibold break-words line-clamp-2">{product_name}</h3>
        
        <div className="flex items-baseline gap-2">
          {isOnSale ? (
            <span className="text-lg font-bold text-red-500">${price.toFixed(2)}</span>
          ) : (
            <span className="text-lg font-bold">${price.toFixed(2)}</span>
          )}
          
          {parsedWasPrice != null && (
            <span className="text-xs line-through text-gray-400">
              ${parsedWasPrice.toFixed(2)}
            </span>
          )}
        </div>
        
        {parsedSaveAmount != null && (
          <p className="text-xs font-medium bg-green-100 text-green-700 inline-block px-2 py-1 rounded">
            Save ${parsedSaveAmount.toFixed(2)}
          </p>
        )}
        
        <p className={`text-xs ${isDark ? 'text-gray-300' : 'text-gray-500'} truncate`}>
          {category}
        </p>
      </div>

      {isRecommended && (
        <div className={`mt-2 mb-2 text-xs flex items-center ${isDark ? 'text-blue-300' : 'text-blue-600'}`}>
          <Zap size={14} className="mr-1" />
          <span>Recommended: {predicted_quantity}</span>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between bg-gray-100 rounded-lg p-1">
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => onQuantityChange(id, -1, price)}
          disabled={selectedQuantity <= 0}
          className={`p-2 rounded-md ${
            selectedQuantity <= 0 
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
              : isDark 
                ? 'bg-gray-700 text-white hover:bg-gray-600' 
                : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          <Minus size={16} />
        </motion.button>

        <motion.span 
          className="font-medium text-lg w-10 text-center"
          key={selectedQuantity}
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        >
          {selectedQuantity}
        </motion.span>

        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => onQuantityChange(id, 1, price)}
          className={`p-2 rounded-md ${
            isDark 
              ? 'bg-blue-600 text-white hover:bg-blue-500' 
              : 'bg-blue-500 text-white hover:bg-blue-400'
          }`}
        >
          <Plus size={16} />
        </motion.button>
      </div>

      {estimated_next_purchase && (
        <div className="mt-2 px-2 py-1 text-xs rounded-md bg-gray-100 text-gray-700">
          Est. next purchase: {estimated_next_purchase}
        </div>
      )}
    </motion.div>
  );
}

export default React.memo(ShopProductCard);