// new file: components/RelatedSpecials.tsx

import React from 'react';
import ShopProductCard from './ShopProductCard';
import { ShopProduct } from '../smart_groceries/types'; // Assuming you have a types file

interface RelatedSpecialsProps {
  products: ShopProduct[];
  // You'll need to pass down cart state and handlers from the main page
  selectedItems: { [key: number]: { quantity: number } };
  onQuantityChange: (id: number, delta: number, price?: number, wasPrice?: number) => void;
  theme: 'light' | 'dark';
}

const RelatedSpecials: React.FC<RelatedSpecialsProps> = ({ products, selectedItems, onQuantityChange, theme }) => {
  if (!products || products.length === 0) {
    return null; // Don't render anything if there are no related products
  }

  return (
    <div className="w-full p-4 mt-8 bg-gray-100 dark:bg-gray-800 rounded-lg">
      <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">You might also like...</h3>
      <div className="flex overflow-x-auto gap-4 pb-4">
        {products.map(p => (
          <div key={p.id} className="w-48 flex-shrink-0">
            <ShopProductCard
              id={p.db_id} // Or p.id, depending on your final data structure
              // Pass all the necessary props just like in ShopProductsSection
              product_name={p.product_name}
              price={p.price}
              was_price={p.was_price}
              save_amount={p.save_amount}
              category={p.canonical_department || 'Uncategorized'}
              image_url={p.image_url}
              selectedQuantity={selectedItems[p.db_id]?.quantity || 0}
              onQuantityChange={onQuantityChange}
              theme={theme}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default RelatedSpecials;