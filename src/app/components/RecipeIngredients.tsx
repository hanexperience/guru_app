import React from 'react';
import { motion } from 'framer-motion';
import { Check, ShoppingCart, Loader2 } from 'lucide-react';
import Image from 'next/image';
import WoolLogo from "@/public/woolworths.svg";
import ColesLogo from "@/public/coles.svg";

// Define Ingredient interface (can be imported from a shared types file)
interface Ingredient {
  name: string;
  amount?: string;
  woolworths_product_id?: number;
  coles_product_id?: number;
  woolworths_product_name?: string;
  coles_product_name?: string;
  woolworths_image_url?: string;
  coles_image_url?: string;
}
interface Meal {
    ingredients: Ingredient[];
}

interface RecipeIngredientsProps {
    meal: Meal;
    isShoppable: boolean;
    isStoreLoading: boolean;
    preferredStore: 'woolworths' | 'coles';
    onStoreChange: (store: 'woolworths' | 'coles') => void;
    checkedIngredients: Set<number>;
    onToggleIngredient: (index: number) => void;
    onAddSelectedToCart: () => void;
}

const RecipeIngredients: React.FC<RecipeIngredientsProps> = ({
    meal,
    isShoppable,
    isStoreLoading,
    preferredStore,
    onStoreChange,
    checkedIngredients,
    onToggleIngredient,
    onAddSelectedToCart
}) => {
    return (
        <section>
            {isShoppable ? (
                <>
                    {/* --- A. SHOPPABLE UI (New Format) --- */}
                    <div className="mb-6">
                        <h3 className="text-3xl font-bold text-gray-800 mb-4">Ingredients</h3>
                        <p className="text-slate-500 text-sm mb-3">Select your store to see products and add to cart.</p>
                        
                        {isStoreLoading ? (
                            <div className="h-12 bg-gray-100 rounded-lg animate-pulse"></div>
                        ) : (
                            <div className="flex gap-1 bg-slate-50 p-1 rounded-xl">
                                <button
                                    onClick={() => onStoreChange('woolworths')}
                                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-medium transition-all ${preferredStore === 'woolworths' ? 'bg-white text-green-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <Image src={WoolLogo} alt="Woolworths" width={20} height={20} />
                                    Woolworths
                                </button>
                                <button
                                    onClick={() => onStoreChange('coles')}
                                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-medium transition-all ${preferredStore === 'coles' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <Image src={ColesLogo} alt="Coles" width={20} height={20} />
                                    Coles
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Ingredient List with Checkboxes */}
                    <div className="space-y-3 flex-1">
                        {meal.ingredients.map((ing, index) => {
                            const product = {
                                name: (preferredStore === 'woolworths' ? ing.woolworths_product_name : ing.coles_product_name) || ing.name,
                                image: (preferredStore === 'woolworths' ? ing.woolworths_image_url : ing.coles_image_url) || null
                            };
                            const displayImage = product.image || "https://placehold.co/50x50/cccccc/ffffff?text=?";
                            const isChecked = checkedIngredients.has(index);

                            return (
                                <motion.div 
                                    key={index} 
                                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}
                                    className={`flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer ${isChecked ? 'bg-green-50 border-green-200' : 'bg-white border-slate-200 hover:border-slate-300'}`} 
                                    onClick={() => onToggleIngredient(index)}
                                >
                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0 ${isChecked ? 'bg-green-500 border-green-500' : 'border-slate-300'}`}>
                                        {isChecked && <Check size={12} className="text-white" />}
                                    </div>
                                    <Image src={displayImage} alt={product.name} width={40} height={40} className="rounded object-contain bg-white" />
                                    <div className="flex-1 min-w-0">
                                        <span className={`block font-medium ${isChecked ? 'text-green-700 line-through' : 'text-slate-800'}`}>
                                            {product.name}
                                        </span>
                                        <span className="text-sm text-slate-500">
                                            {ing.amount || ''}
                                        </span>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                    
                    <div className="mt-8 w-full"> 
                        <motion.button 
                            whileHover={{ scale: 1.02 }} 
                            whileTap={{ scale: 0.98 }} 
                            id="tour-recipe-cart-button"
                            onClick={onAddSelectedToCart}
                            disabled={checkedIngredients.size === 0}
                            className="w-full py-4 bg-blue-600 text-white rounded-2xl font-semibold hover:bg-blue-700 transition-colors flex-shrink-0 flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <ShoppingCart size={18} />
                            Add {checkedIngredients.size > 0 ? `${checkedIngredients.size} Selected` : 'Selected'} to Cart
                        </motion.button>
                    </div>
                </>
            ) : (
                <>
                    {/* --- B. SIMPLE LIST UI (Old Format) --- */}
                    <div className="mb-6">
                        <h3 className="text-3xl font-bold text-gray-800 mb-4">Ingredients</h3>
                        <p className="text-slate-500 text-sm mb-3">A simple checklist for your recipe.</p>
                    </div>
                    
                    <div className="space-y-4 flex-1">
                        {meal.ingredients.map((ing, index) => (
                            <motion.div 
                                key={index} 
                                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}
                                className="flex items-center gap-4"
                            >
                                <div className="w-5 h-5 rounded-full border-2 border-slate-300 flex-shrink-0 mt-1"></div>
                                <div className="flex-1 min-w-0">
                                    <span className="block font-medium text-slate-800">
                                        {ing.name}
                                    </span>
                                    {ing.amount && (
                                        <span className="text-sm text-slate-500">
                                            {ing.amount}
                                        </span>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </>
            )}
        </section>
    );
};

export default RecipeIngredients;