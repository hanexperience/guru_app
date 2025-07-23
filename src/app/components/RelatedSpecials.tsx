// components/RelatedSpecials.tsx

import React from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart, Star, Sparkles } from 'lucide-react';
import ShopProductCard from './ShopProductCard';
import { ShopProduct } from '../smart_groceries/types';

interface RelatedSpecialsProps {
  products: ShopProduct[];
  selectedItems: { [key: number]: { quantity: number } };
  onQuantityChange: (id: number, delta: number, price?: number, wasPrice?: number) => void;
  theme: 'light' | 'dark';
}

const RelatedSpecials: React.FC<RelatedSpecialsProps> = ({ 
  products, 
  selectedItems, 
  onQuantityChange, 
  theme 
}) => {
  if (!products || products.length === 0) {
    return null;
  }

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 20
      }
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={`
        w-full mt-12 mb-8 relative
        ${theme === 'dark' 
          ? 'bg-gradient-to-br from-gray-800/50 to-gray-900/50 border-gray-700' 
          : 'bg-gradient-to-br from-gray-50 to-white border-gray-200'
        }
        border rounded-2xl p-6 shadow-lg backdrop-blur-sm
      `}
    >
      {/* Decorative elements */}
      <div className="absolute top-4 right-4 opacity-10">
        <Sparkles size={24} className="text-emerald-500" />
      </div>
      
      {/* Header Section */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className={`
            p-2 rounded-full 
            ${theme === 'dark' 
              ? 'bg-emerald-500/20 text-emerald-400' 
              : 'bg-emerald-100 text-emerald-600'
            }
          `}>
            <Star size={20} fill="currentColor" />
          </div>
          <div>
            <h3 className={`
              text-xl font-bold
              ${theme === 'dark' ? 'text-gray-100' : 'text-gray-800'}
            `}>
              You might also like
            </h3>
            <p className={`
              text-sm
              ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}
            `}>
              Specially selected deals for you
            </p>
          </div>
        </div>
        
        <div className={`
          px-3 py-1 rounded-full text-xs font-medium
          ${theme === 'dark' 
            ? 'bg-emerald-500/20 text-emerald-400' 
            : 'bg-emerald-100 text-emerald-700'
          }
        `}>
          {products.length} deals
        </div>
      </div>

      {/* Products Grid - Responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {products.slice(0, 8).map((product, index) => (
          <motion.div
            key={product.id}
            variants={itemVariants}
            className={`
              relative rounded-xl overflow-hidden
              ${theme === 'dark' 
                ? 'bg-gray-800/50 border-gray-700 hover:bg-gray-800/70' 
                : 'bg-white border-gray-200 hover:bg-gray-50'
              }
              border transition-all duration-300 hover:shadow-lg hover:scale-105
            `}
          >
            <ShopProductCard
              id={product.db_id}
              product_name={product.product_name}
              price={product.price}
              was_price={product.was_price}
              save_amount={product.save_amount}
              category={product.canonical_department || 'Special Offer'}
              image_url={product.image_url}
              selectedQuantity={selectedItems[product.db_id]?.quantity || 0}
              onQuantityChange={onQuantityChange}
              theme={theme}
            />
            
            {/* Special Badge */}
            {product.save_amount && product.save_amount > 0 && (
              <div className="absolute top-2 left-2 z-10">
                <div className={`
                  px-2 py-1 rounded-full text-xs font-bold
                  bg-gradient-to-r from-red-500 to-orange-500 text-white
                  shadow-lg
                `}>
                  Save ${product.save_amount.toFixed(2)}
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Show More Button if there are more products */}
      {products.length > 8 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="flex justify-center mt-6"
        >
          <button
            className={`
              px-6 py-3 rounded-full font-medium transition-all duration-300
              ${theme === 'dark'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white'
              }
              hover:shadow-lg hover:scale-105 flex items-center space-x-2
            `}
          >
            <ShoppingCart size={16} />
            <span>View {products.length - 8} more deals</span>
          </button>
        </motion.div>
      )}
    </motion.div>
  );
};

export default RelatedSpecials;