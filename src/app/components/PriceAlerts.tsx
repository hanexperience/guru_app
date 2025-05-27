'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown, ChevronUp, Minus, Plus, ShoppingCart, Loader } from 'lucide-react' // Added ShoppingCart
import Image from 'next/image'
import { supabase } from '@/lib/supabaseClient'

export interface PriceAlert {
  woolworths_product_id: string
  product_name: string
  image_url: string
  was_price: string // Keep as string for display, parse for math
  price: string       // Keep as string for display, parse for math
  save_amount: string // Keep as string for display, parse for math
}

export interface PriceAlertsProps {
  theme: 'light' | 'dark'
  selectedItems: Record<number, { quantity: number; price: number }>
  onQuantityChange: (id: number, delta: number, price: number) => void
  onAlertsLoaded?: (alerts: PriceAlert[]) => void
}

export default function PriceAlerts({
  theme,
  selectedItems,
  onQuantityChange,
  onAlertsLoaded,
}: PriceAlertsProps) {
  const [alerts, setAlerts] = useState<PriceAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [itemAddedFeedback, setItemAddedFeedback] = useState<number | null>(null); // For add to cart feedback

  useEffect(() => {
    async function fetchPriceAlerts() {
      setLoading(true);
      setError(null);

      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr || !sessionData.session) {
        setError('Not logged in. Please sign in to see personalized price alerts.');
        setLoading(false);
        onAlertsLoaded?.([]);
        return;
      }
      const userId = sessionData.session.user.id;

      // Corrected Supabase query for userItems
      const { data: userItems, error: uiErr } = await supabase
        .from('grocery_items')
        .select('woolworths_product_id')
        .eq('user_id', userId)
        .not('woolworths_product_id', 'is', null); // Corrected filter

      if (uiErr) {
        setError(`Failed to load your preferences: ${uiErr.message}`);
        setLoading(false);
        onAlertsLoaded?.([]);
        return;
      }

      if (!userItems || userItems.length === 0) {
        setError("You haven't saved any Woolworths items yet to track for specials. Add some from My Grocery Hub!");
        setLoading(false);
        onAlertsLoaded?.([]);
        return;
      }
      
      const savedIds = new Set(
        userItems.map((i) => String(i.woolworths_product_id)).filter(Boolean)
      );

      // Ensure savedIds is not empty before querying woolworths_products
      if (savedIds.size === 0) {
        setError("None of your saved items have valid product IDs for price tracking.");
        setLoading(false);
        onAlertsLoaded?.([]);
        return;
      }

      const { data: specials, error: spErr } = await supabase
        .from('woolworths_products')
        .select('product_id, product_name, was_price, price, save_amount, image_url')
        .eq('on_special', true)
        .in('product_id', Array.from(savedIds));

      if (spErr) {
        setError(`Failed to load specials: ${spErr.message}`);
        setLoading(false);
        onAlertsLoaded?.([]);
        return;
      }

      const matched: PriceAlert[] = (specials || [])
        .map((s) => ({
          woolworths_product_id: String(s.product_id),
          product_name: s.product_name,
          image_url: s.image_url || '/placeholder-image.png',
          was_price: String(s.was_price),
          price: String(s.price),
          save_amount: String(s.save_amount),
        }));

      setAlerts(matched);
      setLoading(false);
      onAlertsLoaded?.(matched);
      if (matched.length === 0 && !error) {
          // Check if there was an initial error loading preferences or specials
          if(!uiErr && !spErr) { 
            setError("No current specials found for your saved items. Check back later!");
          }
      }
    }
    fetchPriceAlerts();
  }, [onAlertsLoaded]); // Keep dependency array minimal, or ensure onAlertsLoaded is memoized

  const handleQtyChangeWithFeedback = (id: number, delta: number, price: number) => {
    onQuantityChange(id, delta, price);
    if (delta > 0) {
      setItemAddedFeedback(id);
      setTimeout(() => setItemAddedFeedback(null), 1000); // Feedback duration
    }
  };

  if (loading)
    return (
      <div className={`py-6 text-center rounded-xl shadow-lg ${theme === 'dark' ? 'bg-gray-800 text-gray-400' : 'bg-white text-gray-500'}`}>
        <Loader className="animate-spin inline-block mr-2" />
        Loading price alerts for your items…
      </div>
    )
  if (error && alerts.length === 0) // Show error only if there are no alerts to display
    return (
      <div className={`py-6 px-4 text-center rounded-xl shadow-lg ${theme === 'dark' ? 'bg-gray-800 text-red-400' : 'bg-red-50 text-red-600'}`}>
        ⚠️ {error}
      </div>
    )
  if (alerts.length === 0 && !loading) return (
    <div className={`py-6 text-center rounded-xl shadow-lg ${theme === 'dark' ? 'bg-gray-800 text-gray-400' : 'bg-white text-gray-500'}`}>
        No specials currently available for your tracked items.
    </div>
  )


  const displayed = showAll ? alerts : alerts.slice(0, 5);
  const canToggle = alerts.length > 5;
  const cardBg = theme === 'dark' ? 'bg-gray-800/90 backdrop-blur-sm text-white border border-gray-700/70' : 'bg-white/90 backdrop-blur-sm text-gray-900 border border-gray-200/70';
  const buttonBg = theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-200 hover:bg-gray-300';
  const buttonText = theme === 'dark' ? 'text-gray-300' : 'text-gray-700';

  return (
    <motion.div 
      layout // Animate layout changes when items appear/disappear
      className={`p-4 sm:p-6 rounded-xl shadow-2xl ${theme === 'dark' ? 'bg-gray-800/50' : 'bg-slate-100/50'} backdrop-blur-lg`} // Outer container with blur
    >
      <h3 className={`text-2xl font-semibold mb-6 ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>
        Special Offers For You
      </h3>

      {error && alerts.length > 0 && ( // Display error alongside alerts if some loaded but an error also occurred
         <div className={`mb-4 py-3 px-4 text-center rounded-lg ${theme === 'dark' ? 'bg-yellow-700/50 text-yellow-300' : 'bg-yellow-50 text-yellow-700'}`}>
            ℹ️ {error} (some alerts may still be displayed)
         </div>
      )}

      <motion.div 
        layout // Animate layout changes within the grid
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5" // Responsive grid
      >
        {displayed.map((alert) => {
          const priceNum = parseFloat(alert.price);
          const wasPriceNum = parseFloat(alert.was_price);
          const id = parseInt(alert.woolworths_product_id, 10);
          const qty = selectedItems[id]?.quantity || 0;
          const isAdded = itemAddedFeedback === id;

          return (
            <motion.div
              layout // Animate individual card layout changes
              key={id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 150, damping: 20 }}
              className={`${cardBg} relative rounded-xl shadow-lg p-4 flex flex-col group overflow-hidden hover:shadow-emerald-500/30 transition-shadow duration-300`}
            >
              {/* Sale Badge */}
              <div className="absolute top-0 right-0 bg-emerald-500 text-white text-xs font-semibold px-3 py-1 rounded-bl-lg z-10">
                SAVE ${parseFloat(alert.save_amount).toFixed(2)}
              </div>

              {alert.image_url && (
                <motion.div 
                  className="w-full h-36 relative mb-3 overflow-hidden rounded-md cursor-pointer"
                  whileHover={{ scale: 1.05 }} // Slight zoom for the container
                >
                  <Image
                    src={alert.image_url}
                    alt={alert.product_name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw" // Example sizes
                    className="object-contain group-hover:scale-110 transition-transform duration-300 ease-in-out" // Image zoom on group hover
                  />
                </motion.div>
              )}

              <div className="flex-1 space-y-1 mb-3">
                <h4 className="text-sm font-semibold truncate h-10" title={alert.product_name}> {/* Fixed height for title */}
                  {alert.product_name}
                </h4>
                <div className="flex items-baseline gap-2">
                  <span className={`text-xl font-bold ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>
                    ${priceNum.toFixed(2)}
                  </span>
                  {wasPriceNum > 0 && (
                    <span className={`text-xs line-through ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
                      ${wasPriceNum.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-auto flex items-center justify-between relative">
                <motion.button
                  whileTap={{ scale: 0.85, rotate: -10 }}
                  whileHover={{ scale: 1.1, backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)' }}
                  onClick={() => handleQtyChangeWithFeedback(id, -1, priceNum)}
                  disabled={qty === 0}
                  className={`w-9 h-9 flex items-center justify-center rounded-lg ${buttonBg} ${buttonText} transition-colors ${qty === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <Minus size={18} />
                </motion.button>

                <motion.span
                key={qty}
                initial={{ opacity: 0, y: isAdded ? -10 : 0, scale: isAdded ? 1.5 : 1 }} // Ensure y is a number
                animate={{ opacity: 1, y: 0, scale: 1 }} // Ensure y is a number
                exit={{ opacity: 0, y: isAdded ? 10 : 0 }} // Ensure y is a number
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
                className="font-medium text-lg tabular-nums w-8 text-center"
            >
                {qty}
            </motion.span>
                {isAdded && ( // Visual feedback for adding item
                  <motion.span
                  initial={{ opacity:1, y:0, scale:1, color: theme === 'dark' ? '#34D399' : '#10B981' }} // Ensure y is a number
                  animate={{ opacity:0, y:-20, scale:1.5 }} // Ensure y is a number
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className="absolute left-1/2 -translate-x-1/2 -top-5 text-emerald-500 font-bold"
              >
                +1
              </motion.span>
                )}

                <motion.button
                  whileTap={{ scale: 0.85, rotate: 10 }}
                  whileHover={{ scale: 1.1, backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)' }}
                  onClick={() => handleQtyChangeWithFeedback(id, 1, priceNum)}
                  className={`w-9 h-9 flex items-center justify-center rounded-lg ${buttonBg} ${buttonText} transition-colors`}
                >
                  <Plus size={18} />
                </motion.button>
              </div>
            </motion.div>
          )
        })}
      </motion.div>

      {canToggle && (
        <motion.button
          onClick={() => setShowAll((prev) => !prev)}
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.97 }}
          className={`mt-8 w-full flex items-center justify-center space-x-2 text-sm font-medium ${theme === 'dark' ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-600 hover:text-emerald-700'} py-2.5 rounded-lg ${theme === 'dark' ? 'bg-gray-700/50 hover:bg-gray-600/50' : 'bg-emerald-50 hover:bg-emerald-100'} transition-colors`}
        >
          {showAll ? (
            <> Show Less <ChevronUp size={18} /> </>
          ) : (
            <> Show {alerts.length - displayed.length} More Specials <ChevronDown size={18} /> </>
          )}
        </motion.button>
      )}
    </motion.div>
  )
}