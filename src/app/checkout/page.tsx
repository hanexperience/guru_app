'use client'

import { useEffect, useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import { supabase } from '@/lib/supabaseClient'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

export default function CheckoutPage() {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function initCheckout() {
      // 1) Get user session & token
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return console.error('Not signed in')
      // 2) Call our API route
      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` }
      })
      if (!res.ok) return console.error('Error:', await res.json())
      const { sessionId } = await res.json()
      // 3) Redirect to Stripe Checkout
      const stripe = await stripePromise
      setLoading(false)
      stripe?.redirectToCheckout({ sessionId })
    }
    initCheckout()
  }, [])

  return <p>{loading ? 'Redirecting to payment…' : 'Loading…'}</p>
}
