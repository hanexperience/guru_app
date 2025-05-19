'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react'
import Image from 'next/image'
import { supabase } from '@/lib/supabaseClient'

export interface PriceAlert {
  woolworths_product_id: string
  product_name: string
  image_url: string
  was_price: string
  price: string
  save_amount: string
}

export interface PriceAlertsProps {
  theme: 'light' | 'dark'
  /** Map of *numeric* groceryItem.id → { quantity, price } */
  selectedItems: Record<number, { quantity: number; price: number }>
  /** id here is numeric, to feed directly into handleQuantityChange */
  onQuantityChange: (id: number, delta: number, price: number) => void
  /** Called once, right after we’ve loaded & filtered the alerts */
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

  useEffect(() => {
    async function fetchPriceAlerts() {
      setLoading(true)
      setError(null)

      // 1. ensure logged in
      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession()
      if (sessionErr || !sessionData.session) {
        setError('Not logged in')
        setLoading(false)
        return
      }
      const userId = sessionData.session.user.id

      // 2. get user’s saved woolies IDs
      const { data: userItems, error: uiErr } = await supabase
        .from('grocery_items')
        .select('woolworths_product_id')
        .eq('user_id', userId)
      if (uiErr) {
        setError(uiErr.message)
        setLoading(false)
        return
      }
      const savedIds = new Set(
        userItems
          .map((i) => String(i.woolworths_product_id))
          .filter(Boolean)
      )

      // 3. load current specials
      const { data: specials, error: spErr } = await supabase
        .from('woolworths_products')
        .select(
          'product_id,product_name,was_price,price,save_amount,image_url'
        )
        .eq('on_special', true)
      if (spErr) {
        setError(spErr.message)
        setLoading(false)
        return
      }

      // 4. filter to only what user saved
      const matched: PriceAlert[] = specials
        .filter((s) => savedIds.has(String(s.product_id)))
        .map((s) => ({
          woolworths_product_id: String(s.product_id),
          product_name: s.product_name,
          image_url: s.image_url,
          was_price: String(s.was_price),
          price: String(s.price),
          save_amount: String(s.save_amount),
        }))

      setAlerts(matched)
      setLoading(false)
      onAlertsLoaded?.(matched)
    }
    fetchPriceAlerts()
  }, [])

  if (loading)
    return (
      <div className="py-4 text-center text-gray-500">
        Loading price alerts…
      </div>
    )
  if (error)
    return (
      <div className="py-4 text-center text-red-500">{error}</div>
    )

  const displayed = showAll ? alerts : alerts.slice(0, 5)
  const canToggle = alerts.length > 5
  const cardBg =
    theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'

  return (
    <div className="p-4 rounded-xl shadow-lg">
      <h3
        className={`text-xl font-semibold mb-4 ${
          theme === 'dark' ? 'text-gray-100' : 'text-gray-900'
        }`}
      >
        Price Alerts
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        {displayed.map((alert) => {
          const priceNum = parseFloat(alert.price)
          const id = parseInt(alert.woolworths_product_id, 10)
          const qty = selectedItems[id]?.quantity || 0

          return (
            <div
              key={id}
              className={`${cardBg} relative rounded-lg shadow p-4 flex flex-col hover:shadow-xl`}
            >
              {alert.image_url && (
                <div className="w-full h-32 relative mb-3 overflow-hidden rounded">
                  <Image
                    src={alert.image_url}
                    alt={alert.product_name}
                    fill
                    className="object-cover"
                  />
                </div>
              )}

              <div className="flex-1 space-y-1">
                <h4 className="text-sm font-semibold truncate">
                  {alert.product_name}
                </h4>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold">
                    ${priceNum.toFixed(2)}
                  </span>
                  <span className="text-xs line-through text-gray-400">
                    ${parseFloat(alert.was_price).toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-green-600">
                  Save ${parseFloat(alert.save_amount).toFixed(2)}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onQuantityChange(id, -1, priceNum)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-200 hover:bg-gray-300"
                >
                  <Minus size={16} />
                </motion.button>

                <span className="font-medium text-lg">{qty}</span>

                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onQuantityChange(id, 1, priceNum)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-200 hover:bg-gray-300"
                >
                  <Plus size={16} />
                </motion.button>
              </div>
            </div>
          )
        })}
      </div>

      {canToggle && (
        <button
          onClick={() => setShowAll((prev) => !prev)}
          className="mt-4 w-full flex items-center justify-center space-x-2 text-sm font-medium text-green-600 hover:text-green-800"
        >
          {showAll ? (
            <>
              Show Less <ChevronUp size={16} />
            </>
          ) : (
            <>
              Show More <ChevronDown size={16} />
            </>
          )}
        </button>
      )}
    </div>
  )
}
