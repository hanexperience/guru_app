'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabaseClient'

interface PriceAlert {
  woolworths_product_id: string
  product_name: string
  was_price: string
  price: string
  save_amount: string
}

interface PriceAlertsProps {
  theme: 'light' | 'dark'
}

export default function PriceAlerts({ theme }: PriceAlertsProps) {
  const [alerts, setAlerts]   = useState<PriceAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)

  useEffect(() => {
    async function fetchPriceAlerts() {
      setLoading(true)
      setError(null)

      // 1) Ensure we have a logged-in Supabase session
      const {
        data: { session },
        error: sessionErr
      } = await supabase.auth.getSession()

      if (sessionErr || !session) {
        setError('Not logged in')
        setLoading(false)
        return
      }

      const userId = session.user.id

      // 2) Fetch this user’s saved grocery_items (woolworths_product_id & name)
      const { data: userItems, error: uiErr } = await supabase
        .from('grocery_items')
        .select('woolworths_product_id, item_name')
        .eq('user_id', userId)

      if (uiErr) {
        setError(uiErr.message)
        setLoading(false)
        return
      }

      // 3) Fetch all on-special Woolworths products
      const { data: specials, error: spErr } = await supabase
        .from('woolworths_products')
        .select('product_id, product_name, was_price, price, save_amount')
        .eq('on_special', true)

      if (spErr) {
        setError(spErr.message)
        setLoading(false)
        return
      }

      // 4) Compute the intersection
      const savedIds = new Set(userItems.map((i) => i.woolworths_product_id))
      const matched = specials
        .filter((s) => savedIds.has(s.product_id))
        .map((s) => ({
          woolworths_product_id: s.product_id,
          product_name:          s.product_name,
          was_price:             s.was_price,
          price:                 s.price,
          save_amount:           s.save_amount
        }))

      setAlerts(matched)
      setLoading(false)
    }

    fetchPriceAlerts()
  }, [])

  if (loading) return <div className="py-4 text-center text-gray-500">Loading price alerts…</div>
  if (error)   return <div className="py-4 text-center text-red-500">{error}</div>

  return (
    <div className={ theme === 'dark'
      ? 'bg-gray-700 text-gray-200 p-4 rounded-xl shadow'
      : 'bg-white text-gray-800 p-4 rounded-xl shadow' }>
      <h3 className="text-lg font-medium mb-4">Price Alerts</h3>
      {alerts.length === 0 ? (
        <p>No current specials for your items.</p>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div key={alert.woolworths_product_id} className="p-3 border rounded-lg">
              <div className="flex justify-between">
                <span className="font-medium">{alert.product_name}</span>
                <div>
                  <span className="line-through text-xs mr-2">{alert.was_price}</span>
                  <span className="text-sm">{alert.price}</span>
                </div>
              </div>
              <p className="text-xs">You save {alert.save_amount}</p>
            </div>
          ))}
        </div>
      )}
      <button
        onClick={() => window.location.reload()}
        className="mt-4 w-full py-2 text-sm rounded-lg bg-gray-200 hover:bg-gray-300"
      >
        Refresh Alerts
      </button>
    </div>
  )
}
