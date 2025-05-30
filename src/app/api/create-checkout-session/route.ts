// src/app/api/create-checkout-session/route.ts
import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

// Initialize Stripe & Supabase Admin
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2022-11-15' })
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: Request) {
  // 1) Authenticate the user via their JWT
  const auth = request.headers.get('authorization')?.split('Bearer ')[1]
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // 2) Verify JWT & get user ID
  const userRes = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`,
    { headers: { Authorization: `Bearer ${auth}` } }
  )
  if (!userRes.ok) return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  const { id: userId } = await userRes.json()

  // 3) Lookup or create Stripe Customer
  const { data: profile } = await supabaseAdmin
    .from('users')
    .select('stripe_customer_id')
    .eq('user_id', userId)
    .single()

  let customerId = profile?.stripe_customer_id
  if (!customerId) {
    const customer = await stripe.customers.create({ metadata: { supabaseUserId: userId } })
    customerId = customer.id
    await supabaseAdmin
      .from('users')
      .update({ stripe_customer_id: customerId })
      .eq('user_id', userId)
  }

  // 4) Create Stripe Checkout Session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
    // (if you didn’t set trial on the Price in Stripe)
    subscription_data: { trial_period_days: 30 },
    success_url: `${process.env.FRONTEND_URL}/billing-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.FRONTEND_URL}/billing?canceled=true`
  })

  return NextResponse.json({ sessionId: session.id })
}
