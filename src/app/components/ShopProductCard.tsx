import React from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { Minus, Plus } from 'lucide-react';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo  from "@/public/coles.svg";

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
        <div className={`${className} w-6 h-6`}>
          <Image src={src} alt={`${store} logo`} width={24} height={24} />
        </div>
      );
    };

export default function ShopProductCard({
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
  const cardBg =
    theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-white text-gray-900';

  const parsedWasPrice = was_price != null ? Number(was_price) : undefined;
  const parsedSaveAmount = save_amount != null ? Number(save_amount) : undefined;

  return (
    <div className={`${cardBg} relative rounded-lg shadow p-4 flex flex-col`}>      
      {image_url && (
        <div className="w-full h-32 relative mb-2">
          <Image src={image_url} alt={product_name} fill style={{ objectFit: 'contain' }} />
        </div>
      )}

      <div className="flex-1 space-y-1">
        <h3 className="text-sm font-semibold break-words">{product_name}</h3>
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-bold">${price.toFixed(2)}</span>
          {parsedWasPrice != null && (
            <span className="text-xs line-through text-gray-400">
              ${parsedWasPrice.toFixed(2)}
            </span>
          )}
        </div>
        {parsedSaveAmount != null && (
          <p className="text-xs text-green-600">Save ${parsedSaveAmount.toFixed(2)}</p>
        )}
        <p className="text-xs text-gray-500 truncate">{category}</p>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => onQuantityChange(id, -1, price)}
          className="p-1 rounded bg-gray-200 hover:bg-gray-300"
        >
          <Minus size={16} />
        </motion.button>

        <span className="font-medium">{selectedQuantity}</span>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => onQuantityChange(id, 1, price)}
          className="p-1 rounded bg-gray-200 hover:bg-gray-300"
        >
          <Plus size={16} />
        </motion.button>
      </div>

      {woolworths && parsedWasPrice == null && <Badge store="woolworths" className="absolute top-2 left-2" />}

      {coles && parsedWasPrice == null && <Badge store="coles" className="absolute top-2 left-16" />}

      {estimated_next_purchase && (
        <div className="absolute top-2 right-2 bg-white/80 rounded px-2 py-1 text-xs text-gray-800">
          Next: {estimated_next_purchase} (Qty: {predicted_quantity ?? 0})
        </div>
      )}
    </div>
  );
}
